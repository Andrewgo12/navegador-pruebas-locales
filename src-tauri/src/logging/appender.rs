// Appenders para el sistema de logging
// Definen dónde y cómo se escriben los logs

use super::*;
use async_trait::async_trait;
use std::path::PathBuf;
use std::collections::VecDeque;
use tokio::fs::{File, OpenOptions};
use tokio::io::{AsyncWriteExt, BufWriter};
use std::sync::Arc;
use tokio::sync::Mutex;

/// Trait para appenders de logs
#[async_trait]
pub trait LogAppender {
    async fn append(&self, entry: &LogEntry) -> Result<(), LogError>;
    async fn flush(&self) -> Result<(), LogError>;
    fn name(&self) -> &str;
}

/// Appender para consola/stdout
pub struct ConsoleAppender {
    name: String,
}

impl ConsoleAppender {
    pub fn new() -> Self {
        Self {
            name: "console".to_string(),
        }
    }
}

#[async_trait]
impl LogAppender for ConsoleAppender {
    async fn append(&self, entry: &LogEntry) -> Result<(), LogError> {
        let formatted = format!(
            "[{}] {} {} {}: {}",
            entry.formatted_timestamp(),
            entry.level.icon(),
            entry.level.as_str(),
            entry.category.as_str(),
            entry.message
        );
        
        // Usar diferentes streams según el nivel
        match entry.level {
            LogLevel::Error | LogLevel::Fatal => {
                eprintln!("{}", formatted);
            }
            _ => {
                println!("{}", formatted);
            }
        }
        
        // Mostrar detalles si existen
        if let Some(ref details) = entry.details {
            println!("  └─ {}", details);
        }
        
        // Mostrar ubicación en modo debug
        if let Some(location) = entry.formatted_location() {
            println!("  📍 {}", location);
        }
        
        Ok(())
    }
    
    async fn flush(&self) -> Result<(), LogError> {
        // stdout/stderr se flushean automáticamente
        Ok(())
    }
    
    fn name(&self) -> &str {
        &self.name
    }
}

/// Appender para archivos
pub struct FileAppender {
    name: String,
    file_path: PathBuf,
    writer: Arc<Mutex<Option<BufWriter<File>>>>,
    max_size_bytes: u64,
    rotation_enabled: bool,
    current_size: Arc<Mutex<u64>>,
}

impl FileAppender {
    pub fn new(
        file_path: String,
        max_size_mb: u32,
        rotation_enabled: bool,
    ) -> Result<Self, LogError> {
        let path = PathBuf::from(&file_path);
        
        Ok(Self {
            name: format!("file:{}", file_path),
            file_path: path,
            writer: Arc::new(Mutex::new(None)),
            max_size_bytes: (max_size_mb as u64) * 1024 * 1024,
            rotation_enabled,
            current_size: Arc::new(Mutex::new(0)),
        })
    }
    
    async fn ensure_writer(&self) -> Result<(), LogError> {
        let mut writer_guard = self.writer.lock().await;
        
        if writer_guard.is_none() {
            // Crear directorio padre si no existe
            if let Some(parent) = self.file_path.parent() {
                tokio::fs::create_dir_all(parent).await?;
            }
            
            let file = OpenOptions::new()
                .create(true)
                .append(true)
                .open(&self.file_path)
                .await?;
            
            // Obtener tamaño actual del archivo
            let metadata = file.metadata().await?;
            *self.current_size.lock().await = metadata.len();
            
            *writer_guard = Some(BufWriter::new(file));
        }
        
        Ok(())
    }
    
    async fn rotate_if_needed(&self) -> Result<(), LogError> {
        if !self.rotation_enabled {
            return Ok(());
        }
        
        let current_size = *self.current_size.lock().await;
        
        if current_size >= self.max_size_bytes {
            // Cerrar writer actual
            {
                let mut writer_guard = self.writer.lock().await;
                if let Some(mut writer) = writer_guard.take() {
                    writer.flush().await?;
                }
            }
            
            // Rotar archivos
            self.rotate_files().await?;
            
            // Reset del tamaño
            *self.current_size.lock().await = 0;
        }
        
        Ok(())
    }
    
    async fn rotate_files(&self) -> Result<(), LogError> {
        // Implementar rotación de archivos (log.1, log.2, etc.)
        let base_path = &self.file_path;
        let base_name = base_path.file_stem().unwrap().to_str().unwrap();
        let extension = base_path.extension().map(|e| e.to_str().unwrap()).unwrap_or("");
        let parent = base_path.parent().unwrap();
        
        // Mover archivos existentes
        for i in (1..10).rev() {
            let old_file = parent.join(format!("{}.{}.{}", base_name, i, extension));
            let new_file = parent.join(format!("{}.{}.{}", base_name, i + 1, extension));
            
            if old_file.exists() {
                tokio::fs::rename(old_file, new_file).await?;
            }
        }
        
        // Mover archivo actual a .1
        let rotated_file = parent.join(format!("{}.1.{}", base_name, extension));
        if base_path.exists() {
            tokio::fs::rename(base_path, rotated_file).await?;
        }
        
        Ok(())
    }
}

#[async_trait]
impl LogAppender for FileAppender {
    async fn append(&self, entry: &LogEntry) -> Result<(), LogError> {
        self.ensure_writer().await?;
        self.rotate_if_needed().await?;
        
        let formatted = format!(
            "[{}] {} {} {} {}: {}\n",
            entry.formatted_timestamp(),
            entry.level.as_str(),
            entry.category.as_str(),
            entry.module,
            entry.thread_id.as_ref().unwrap_or(&"main".to_string()),
            entry.message
        );
        
        let mut writer_guard = self.writer.lock().await;
        if let Some(ref mut writer) = writer_guard.as_mut() {
            writer.write_all(formatted.as_bytes()).await?;
            
            // Escribir detalles si existen
            if let Some(ref details) = entry.details {
                writer.write_all(format!("  Details: {}\n", details).as_bytes()).await?;
            }
            
            // Escribir ubicación si existe
            if let Some(location) = entry.formatted_location() {
                writer.write_all(format!("  Location: {}\n", location).as_bytes()).await?;
            }
            
            // Escribir metadata si existe
            if !entry.metadata.is_empty() {
                writer.write_all(format!("  Metadata: {:?}\n", entry.metadata).as_bytes()).await?;
            }
            
            writer.write_all(b"\n").await?;
            
            // Actualizar tamaño
            let written_bytes = formatted.len() as u64;
            *self.current_size.lock().await += written_bytes;
        }
        
        Ok(())
    }
    
    async fn flush(&self) -> Result<(), LogError> {
        let mut writer_guard = self.writer.lock().await;
        if let Some(ref mut writer) = writer_guard.as_mut() {
            writer.flush().await?;
        }
        Ok(())
    }
    
    fn name(&self) -> &str {
        &self.name
    }
}

/// Appender para almacenamiento en memoria (útil para debugging)
pub struct MemoryAppender {
    name: String,
    entries: Arc<Mutex<VecDeque<LogEntry>>>,
    max_entries: usize,
}

impl MemoryAppender {
    pub fn new(max_entries: usize) -> Self {
        Self {
            name: "memory".to_string(),
            entries: Arc::new(Mutex::new(VecDeque::new())),
            max_entries,
        }
    }
    
    pub async fn get_entries(&self) -> Vec<LogEntry> {
        let entries = self.entries.lock().await;
        entries.iter().cloned().collect()
    }
    
    pub async fn clear(&self) {
        let mut entries = self.entries.lock().await;
        entries.clear();
    }
    
    pub async fn get_count(&self) -> usize {
        let entries = self.entries.lock().await;
        entries.len()
    }
}

#[async_trait]
impl LogAppender for MemoryAppender {
    async fn append(&self, entry: &LogEntry) -> Result<(), LogError> {
        let mut entries = self.entries.lock().await;
        
        entries.push_back(entry.clone());
        
        // Mantener solo las entradas más recientes
        while entries.len() > self.max_entries {
            entries.pop_front();
        }
        
        Ok(())
    }
    
    async fn flush(&self) -> Result<(), LogError> {
        // No hay nada que flushear en memoria
        Ok(())
    }
    
    fn name(&self) -> &str {
        &self.name
    }
}

/// Appender para envío de logs por red (webhook, syslog, etc.)
pub struct NetworkAppender {
    name: String,
    endpoint: String,
    client: reqwest::Client,
    buffer: Arc<Mutex<Vec<LogEntry>>>,
    batch_size: usize,
}

impl NetworkAppender {
    pub fn new(endpoint: String, batch_size: usize) -> Self {
        Self {
            name: format!("network:{}", endpoint),
            endpoint,
            client: reqwest::Client::new(),
            buffer: Arc::new(Mutex::new(Vec::new())),
            batch_size,
        }
    }
    
    async fn send_batch(&self, entries: Vec<LogEntry>) -> Result<(), LogError> {
        let payload = serde_json::json!({
            "timestamp": Utc::now().to_rfc3339(),
            "source": "navegador-pruebas-locales",
            "entries": entries
        });
        
        let response = self.client
            .post(&self.endpoint)
            .json(&payload)
            .send()
            .await
            .map_err(|e| LogError::IoError(std::io::Error::new(
                std::io::ErrorKind::Other,
                format!("Network error: {}", e)
            )))?;
        
        if !response.status().is_success() {
            return Err(LogError::IoError(std::io::Error::new(
                std::io::ErrorKind::Other,
                format!("HTTP error: {}", response.status())
            )));
        }
        
        Ok(())
    }
}

#[async_trait]
impl LogAppender for NetworkAppender {
    async fn append(&self, entry: &LogEntry) -> Result<(), LogError> {
        let mut buffer = self.buffer.lock().await;
        buffer.push(entry.clone());
        
        // Enviar batch si se alcanza el tamaño
        if buffer.len() >= self.batch_size {
            let entries_to_send = buffer.drain(..).collect();
            drop(buffer);
            
            // Enviar en background para no bloquear
            let appender = self.clone();
            tokio::spawn(async move {
                if let Err(e) = appender.send_batch(entries_to_send).await {
                    eprintln!("Error enviando logs por red: {}", e);
                }
            });
        }
        
        Ok(())
    }
    
    async fn flush(&self) -> Result<(), LogError> {
        let mut buffer = self.buffer.lock().await;
        if !buffer.is_empty() {
            let entries_to_send = buffer.drain(..).collect();
            drop(buffer);
            self.send_batch(entries_to_send).await?;
        }
        Ok(())
    }
    
    fn name(&self) -> &str {
        &self.name
    }
}

// Implementar Clone para NetworkAppender
impl Clone for NetworkAppender {
    fn clone(&self) -> Self {
        Self {
            name: self.name.clone(),
            endpoint: self.endpoint.clone(),
            client: self.client.clone(),
            buffer: Arc::new(Mutex::new(Vec::new())),
            batch_size: self.batch_size,
        }
    }
}
