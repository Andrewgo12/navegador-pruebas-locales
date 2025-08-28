// Manager principal del sistema de logging

use super::*;
use std::collections::VecDeque;
use std::sync::Arc;
use tokio::sync::RwLock;
use tokio::time::{interval, Duration};
use std::path::PathBuf;
use tokio::fs;

/// Manager principal del sistema de logging
pub struct LogManager {
    config: Arc<RwLock<LogConfig>>,
    entries: Arc<RwLock<VecDeque<LogEntry>>>,
    stats: Arc<RwLock<LogStats>>,
    appenders: Arc<RwLock<Vec<Box<dyn LogAppender + Send + Sync>>>>,
    filters: Arc<RwLock<Vec<Box<dyn LogFilter + Send + Sync>>>>,
    buffer: Arc<RwLock<VecDeque<LogEntry>>>,
    is_running: Arc<RwLock<bool>>,
}

impl LogManager {
    pub fn new(config: LogConfig) -> Self {
        Self {
            config: Arc::new(RwLock::new(config)),
            entries: Arc::new(RwLock::new(VecDeque::new())),
            stats: Arc::new(RwLock::new(LogStats::default())),
            appenders: Arc::new(RwLock::new(Vec::new())),
            filters: Arc::new(RwLock::new(Vec::new())),
            buffer: Arc::new(RwLock::new(VecDeque::new())),
            is_running: Arc::new(RwLock::new(false)),
        }
    }
    
    /// Inicializa el manager de logs
    pub async fn initialize(&self) -> Result<(), LogError> {
        let config = self.config.read().await;
        
        // Crear directorio de logs si no existe
        if config.file_logging {
            if let Some(ref file_path) = config.file_path {
                let path = PathBuf::from(file_path);
                if let Some(parent) = path.parent() {
                    fs::create_dir_all(parent).await?;
                }
            }
        }
        
        // Inicializar appenders
        self.setup_appenders().await?;
        
        // Inicializar filtros
        self.setup_filters().await?;
        
        // Iniciar tareas de background
        self.start_background_tasks().await;
        
        *self.is_running.write().await = true;
        
        log::info!("LogManager inicializado correctamente");
        Ok(())
    }
    
    /// Registra una nueva entrada de log
    pub async fn log(&self, entry: LogEntry) -> Result<(), LogError> {
        let config = self.config.read().await;
        
        // Verificar si el logging está habilitado
        if !config.enabled {
            return Ok(());
        }
        
        // Verificar nivel mínimo
        if entry.level < config.min_level {
            return Ok(());
        }
        
        // Verificar categoría habilitada
        if !config.categories_enabled.contains(&entry.category) {
            return Ok(());
        }
        
        // Verificar módulo habilitado
        if !self.is_module_enabled(&entry.module, &config.modules_enabled) {
            return Ok(());
        }
        
        // Aplicar filtros
        if !self.apply_filters(&entry).await {
            return Ok(());
        }
        
        drop(config);
        
        // Agregar al buffer
        let mut buffer = self.buffer.write().await;
        buffer.push_back(entry.clone());
        
        // Si el buffer está lleno, procesar inmediatamente
        let config = self.config.read().await;
        if buffer.len() >= config.buffer_size {
            drop(buffer);
            drop(config);
            self.flush_buffer().await?;
        }
        
        Ok(())
    }
    
    /// Obtiene entradas de log con filtros
    pub async fn get_entries(
        &self,
        filter: Option<&dyn LogFilter>,
        limit: Option<usize>,
        offset: Option<usize>,
    ) -> Vec<LogEntry> {
        let entries = self.entries.read().await;
        let mut filtered_entries: Vec<LogEntry> = entries.iter().cloned().collect();
        
        // Aplicar filtro si se proporciona
        if let Some(filter) = filter {
            filtered_entries.retain(|entry| filter.matches(entry));
        }
        
        // Ordenar por timestamp (más reciente primero)
        filtered_entries.sort_by(|a, b| b.timestamp.cmp(&a.timestamp));
        
        // Aplicar offset y limit
        let start = offset.unwrap_or(0);
        let end = if let Some(limit) = limit {
            std::cmp::min(start + limit, filtered_entries.len())
        } else {
            filtered_entries.len()
        };
        
        if start < filtered_entries.len() {
            filtered_entries[start..end].to_vec()
        } else {
            Vec::new()
        }
    }
    
    /// Obtiene estadísticas de logging
    pub async fn get_stats(&self) -> LogStats {
        let mut stats = self.stats.read().await.clone();
        
        // Actualizar estadísticas en tiempo real
        let entries = self.entries.read().await;
        stats.total_entries = entries.len();
        
        // Calcular distribuciones
        stats.entries_by_level.clear();
        stats.entries_by_category.clear();
        stats.entries_by_module.clear();
        
        for entry in entries.iter() {
            *stats.entries_by_level.entry(entry.level).or_insert(0) += 1;
            *stats.entries_by_category.entry(entry.category.clone()).or_insert(0) += 1;
            *stats.entries_by_module.entry(entry.module.clone()).or_insert(0) += 1;
        }
        
        // Calcular timestamps
        if let Some(first) = entries.front() {
            stats.oldest_entry = Some(first.timestamp);
        }
        if let Some(last) = entries.back() {
            stats.newest_entry = Some(last.timestamp);
        }
        
        // Calcular promedio por hora
        if let (Some(oldest), Some(newest)) = (stats.oldest_entry, stats.newest_entry) {
            let duration_hours = (newest - oldest).num_hours() as f64;
            if duration_hours > 0.0 {
                stats.average_entries_per_hour = stats.total_entries as f64 / duration_hours;
            }
        }
        
        // Calcular uso de memoria aproximado
        stats.memory_usage_bytes = entries.len() * std::mem::size_of::<LogEntry>();
        
        stats
    }
    
    /// Limpia entradas antiguas
    pub async fn cleanup(&self) -> Result<usize, LogError> {
        let config = self.config.read().await;
        let mut entries = self.entries.write().await;
        
        let initial_count = entries.len();
        
        // Mantener solo las entradas más recientes
        while entries.len() > config.max_entries {
            entries.pop_front();
        }
        
        let removed_count = initial_count - entries.len();
        
        if removed_count > 0 {
            log::info!("Limpieza de logs completada: {} entradas removidas", removed_count);
        }
        
        Ok(removed_count)
    }
    
    /// Exporta logs a archivo
    pub async fn export_logs(
        &self,
        file_path: &str,
        format: ExportFormat,
        filter: Option<&dyn LogFilter>,
    ) -> Result<usize, LogError> {
        let entries = self.get_entries(filter, None, None).await;
        
        let content = match format {
            ExportFormat::Json => serde_json::to_string_pretty(&entries)?,
            ExportFormat::Csv => self.entries_to_csv(&entries),
            ExportFormat::Text => self.entries_to_text(&entries),
        };
        
        fs::write(file_path, content).await?;
        
        log::info!("Logs exportados a {}: {} entradas", file_path, entries.len());
        Ok(entries.len())
    }
    
    /// Actualiza la configuración
    pub async fn update_config(&self, new_config: LogConfig) -> Result<(), LogError> {
        let mut config = self.config.write().await;
        *config = new_config;
        
        // Reinicializar appenders si es necesario
        self.setup_appenders().await?;
        
        log::info!("Configuración de logging actualizada");
        Ok(())
    }
    
    /// Obtiene la configuración actual
    pub async fn get_config(&self) -> LogConfig {
        self.config.read().await.clone()
    }
    
    /// Busca en los logs
    pub async fn search(
        &self,
        query: &str,
        case_sensitive: bool,
        regex: bool,
        limit: Option<usize>,
    ) -> Result<Vec<LogEntry>, LogError> {
        let entries = self.entries.read().await;
        let mut results = Vec::new();
        
        for entry in entries.iter() {
            let matches = if regex {
                // Búsqueda con regex
                match regex::Regex::new(query) {
                    Ok(re) => re.is_match(&entry.message) || 
                             entry.details.as_ref().map_or(false, |d| re.is_match(d)),
                    Err(_) => return Err(LogError::InvalidFilter(format!("Regex inválido: {}", query))),
                }
            } else {
                // Búsqueda de texto simple
                let search_query = if case_sensitive { query.to_string() } else { query.to_lowercase() };
                let message = if case_sensitive { entry.message.clone() } else { entry.message.to_lowercase() };
                let details = entry.details.as_ref().map(|d| if case_sensitive { d.clone() } else { d.to_lowercase() });
                
                message.contains(&search_query) || 
                details.map_or(false, |d| d.contains(&search_query))
            };
            
            if matches {
                results.push(entry.clone());
                
                if let Some(limit) = limit {
                    if results.len() >= limit {
                        break;
                    }
                }
            }
        }
        
        // Ordenar por timestamp (más reciente primero)
        results.sort_by(|a, b| b.timestamp.cmp(&a.timestamp));
        
        Ok(results)
    }
    
    /// Detiene el manager de logs
    pub async fn shutdown(&self) -> Result<(), LogError> {
        *self.is_running.write().await = false;
        
        // Flush final del buffer
        self.flush_buffer().await?;
        
        log::info!("LogManager detenido correctamente");
        Ok(())
    }
    
    // Métodos privados
    
    async fn setup_appenders(&self) -> Result<(), LogError> {
        let config = self.config.read().await;
        let mut appenders = self.appenders.write().await;
        
        appenders.clear();
        
        // Console appender
        if config.console_logging {
            appenders.push(Box::new(crate::logging::appender::ConsoleAppender::new()));
        }

        // File appender
        if config.file_logging {
            if let Some(ref file_path) = config.file_path {
                let file_appender = crate::logging::appender::FileAppender::new(
                    file_path.clone(),
                    config.file_max_size_mb,
                    config.file_rotation,
                )?;
                appenders.push(Box::new(file_appender));
            }
        }
        
        Ok(())
    }
    
    async fn setup_filters(&self) -> Result<(), LogError> {
        let config = self.config.read().await;
        let mut filters = self.filters.write().await;
        
        filters.clear();
        
        // Filtro de nivel
        filters.push(Box::new(crate::logging::filter::LevelFilter::new(config.min_level)));

        // Filtro de categorías
        filters.push(Box::new(crate::logging::filter::CategoryFilter::new(config.categories_enabled.clone())));

        // Filtro de módulos
        filters.push(Box::new(crate::logging::filter::ModuleFilter::new(config.modules_enabled.clone())));
        
        Ok(())
    }
    
    async fn start_background_tasks(&self) {
        // Clonar los Arc necesarios para las tareas de background
        let flush_config = self.config.clone();
        let flush_buffer = self.buffer.clone();
        let flush_entries = self.entries.clone();
        let flush_appenders = self.appenders.clone();
        let flush_is_running = self.is_running.clone();

        // Tarea de flush periódico
        tokio::spawn(async move {
            let mut interval = interval(Duration::from_millis(
                flush_config.read().await.flush_interval_ms
            ));

            loop {
                interval.tick().await;

                if !*flush_is_running.read().await {
                    break;
                }

                // Flush buffer logic
                let mut buffer = flush_buffer.write().await;
                if !buffer.is_empty() {
                    let entries_to_process: Vec<LogEntry> = buffer.drain(..).collect();
                    drop(buffer);

                    // Agregar a la colección principal
                    let mut entries = flush_entries.write().await;
                    for entry in &entries_to_process {
                        entries.push_back(entry.clone());
                    }
                    drop(entries);

                    // Enviar a appenders
                    let appenders = flush_appenders.read().await;
                    for appender in appenders.iter() {
                        for entry in &entries_to_process {
                            if let Err(e) = appender.append(entry).await {
                                eprintln!("Error en appender: {}", e);
                            }
                        }
                    }
                }
            }
        });

        // Clonar para tarea de limpieza
        let cleanup_config = self.config.clone();
        let cleanup_entries = self.entries.clone();
        let cleanup_is_running = self.is_running.clone();

        // Tarea de limpieza periódica
        tokio::spawn(async move {
            let mut interval = interval(Duration::from_secs(
                cleanup_config.read().await.cleanup_interval_hours as u64 * 3600
            ));

            loop {
                interval.tick().await;

                if !*cleanup_is_running.read().await {
                    break;
                }

                if cleanup_config.read().await.auto_cleanup {
                    let mut entries = cleanup_entries.write().await;
                    let max_entries = cleanup_config.read().await.max_entries;

                    while entries.len() > max_entries {
                        entries.pop_front();
                    }
                }
            }
        });
    }
    
    async fn flush_buffer(&self) -> Result<(), LogError> {
        let mut buffer = self.buffer.write().await;
        
        if buffer.is_empty() {
            return Ok(());
        }
        
        let entries_to_process: Vec<LogEntry> = buffer.drain(..).collect();
        drop(buffer);
        
        // Agregar a la colección principal
        let mut entries = self.entries.write().await;
        for entry in &entries_to_process {
            entries.push_back(entry.clone());
        }
        drop(entries);
        
        // Enviar a appenders
        let appenders = self.appenders.read().await;
        for appender in appenders.iter() {
            for entry in &entries_to_process {
                if let Err(e) = appender.append(entry).await {
                    eprintln!("Error en appender: {}", e);
                }
            }
        }
        
        Ok(())
    }
    
    async fn apply_filters(&self, entry: &LogEntry) -> bool {
        let filters = self.filters.read().await;
        
        for filter in filters.iter() {
            if !filter.matches(entry) {
                return false;
            }
        }
        
        true
    }
    
    fn is_module_enabled(&self, module: &str, enabled_modules: &[String]) -> bool {
        if enabled_modules.contains(&"*".to_string()) {
            return true;
        }
        
        for enabled in enabled_modules {
            if enabled == module || module.starts_with(&format!("{}::", enabled)) {
                return true;
            }
        }
        
        false
    }
    
    fn entries_to_csv(&self, entries: &[LogEntry]) -> String {
        let mut csv = String::from("timestamp,level,category,module,message,details,file,line,function\n");
        
        for entry in entries {
            csv.push_str(&format!(
                "{},{},{},{},{},{},{},{},{}\n",
                entry.formatted_timestamp(),
                entry.level.as_str(),
                entry.category.as_str(),
                entry.module,
                entry.message.replace(',', ";").replace('\n', " "),
                entry.details.as_ref().unwrap_or(&String::new()).replace(',', ";").replace('\n', " "),
                entry.file.as_ref().unwrap_or(&String::new()),
                entry.line.unwrap_or(0),
                entry.function.as_ref().unwrap_or(&String::new())
            ));
        }
        
        csv
    }
    
    fn entries_to_text(&self, entries: &[LogEntry]) -> String {
        let mut text = String::new();
        
        for entry in entries {
            text.push_str(&format!(
                "[{}] {} {} {}: {}\n",
                entry.formatted_timestamp(),
                entry.level.as_str(),
                entry.category.as_str(),
                entry.module,
                entry.message
            ));
            
            if let Some(ref details) = entry.details {
                text.push_str(&format!("  Details: {}\n", details));
            }
            
            if let Some(location) = entry.formatted_location() {
                text.push_str(&format!("  Location: {}\n", location));
            }
            
            text.push('\n');
        }
        
        text
    }
}

/// Formatos de exportación disponibles
#[derive(Debug, Clone, Copy)]
pub enum ExportFormat {
    Json,
    Csv,
    Text,
}

// Implementaciones de appenders y filtros básicos serán importadas
// cuando se implementen los módulos correspondientes
