/**
 * Sistema de Descargas - Navegador de Pruebas Locales
 * Gestión completa de descargas como en navegadores modernos
 */

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use chrono::{DateTime, Utc};
use uuid::Uuid;
use tokio::fs;
use tokio::io::AsyncWriteExt;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum DownloadState {
    Pending,
    InProgress,
    Completed,
    Failed,
    Cancelled,
    Paused,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Download {
    pub id: String,
    pub url: String,
    pub filename: String,
    pub file_path: PathBuf,
    pub total_bytes: Option<u64>,
    pub downloaded_bytes: u64,
    pub state: DownloadState,
    pub start_time: DateTime<Utc>,
    pub end_time: Option<DateTime<Utc>>,
    pub speed_bytes_per_sec: u64,
    pub mime_type: Option<String>,
    pub referrer: Option<String>,
    pub error_message: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DownloadProgress {
    pub download_id: String,
    pub downloaded_bytes: u64,
    pub total_bytes: Option<u64>,
    pub speed_bytes_per_sec: u64,
    pub eta_seconds: Option<u64>,
    pub percentage: f64,
}

/// Manager de descargas
pub struct DownloadManager {
    downloads: HashMap<String, Download>,
    active_downloads: HashMap<String, tokio::task::JoinHandle<()>>,
    download_directory: PathBuf,
    max_concurrent_downloads: usize,
    max_download_size: u64, // bytes
}

impl DownloadManager {
    pub fn new(download_directory: PathBuf, max_concurrent: usize, max_size: u64) -> Self {
        Self {
            downloads: HashMap::new(),
            active_downloads: HashMap::new(),
            download_directory,
            max_concurrent_downloads: max_concurrent,
            max_download_size: max_size,
        }
    }

    /// Iniciar descarga
    pub async fn start_download(&mut self, url: String, filename: Option<String>, referrer: Option<String>) -> Result<String, String> {
        // Validar que la URL sea local
        if !self.is_local_url(&url) {
            return Err("Solo se permiten descargas desde URLs locales".to_string());
        }

        // Verificar límite de descargas concurrentes
        if self.active_downloads.len() >= self.max_concurrent_downloads {
            return Err("Máximo número de descargas concurrentes alcanzado".to_string());
        }

        let id = Uuid::new_v4().to_string();
        let filename = filename.unwrap_or_else(|| self.extract_filename_from_url(&url));
        let file_path = self.download_directory.join(&filename);

        // Verificar que el archivo no existe
        if file_path.exists() {
            return Err("El archivo ya existe".to_string());
        }

        let download = Download {
            id: id.clone(),
            url: url.clone(),
            filename,
            file_path: file_path.clone(),
            total_bytes: None,
            downloaded_bytes: 0,
            state: DownloadState::Pending,
            start_time: Utc::now(),
            end_time: None,
            speed_bytes_per_sec: 0,
            mime_type: None,
            referrer,
            error_message: None,
        };

        self.downloads.insert(id.clone(), download);

        // Iniciar descarga en background
        let download_task = self.create_download_task(id.clone(), url, file_path);
        self.active_downloads.insert(id.clone(), download_task);

        Ok(id)
    }

    /// Pausar descarga
    pub fn pause_download(&mut self, id: &str) -> Result<(), String> {
        if let Some(handle) = self.active_downloads.remove(id) {
            handle.abort();
            
            if let Some(download) = self.downloads.get_mut(id) {
                download.state = DownloadState::Paused;
            }
            Ok(())
        } else {
            Err("Descarga no encontrada o no está activa".to_string())
        }
    }

    /// Cancelar descarga
    pub async fn cancel_download(&mut self, id: &str) -> Result<(), String> {
        if let Some(handle) = self.active_downloads.remove(id) {
            handle.abort();
        }

        if let Some(download) = self.downloads.get_mut(id) {
            download.state = DownloadState::Cancelled;
            download.end_time = Some(Utc::now());

            // Eliminar archivo parcial
            if download.file_path.exists() {
                if let Err(e) = fs::remove_file(&download.file_path).await {
                    log::warn!("Error eliminando archivo parcial: {}", e);
                }
            }
            Ok(())
        } else {
            Err("Descarga no encontrada".to_string())
        }
    }

    /// Obtener progreso de descarga
    pub fn get_download_progress(&self, id: &str) -> Option<DownloadProgress> {
        if let Some(download) = self.downloads.get(id) {
            let percentage = if let Some(total) = download.total_bytes {
                if total > 0 {
                    (download.downloaded_bytes as f64 / total as f64) * 100.0
                } else {
                    0.0
                }
            } else {
                0.0
            };

            let eta_seconds = if download.speed_bytes_per_sec > 0 && download.total_bytes.is_some() {
                let remaining = download.total_bytes.unwrap() - download.downloaded_bytes;
                Some(remaining / download.speed_bytes_per_sec)
            } else {
                None
            };

            Some(DownloadProgress {
                download_id: id.to_string(),
                downloaded_bytes: download.downloaded_bytes,
                total_bytes: download.total_bytes,
                speed_bytes_per_sec: download.speed_bytes_per_sec,
                eta_seconds,
                percentage,
            })
        } else {
            None
        }
    }

    /// Obtener todas las descargas
    pub fn get_all_downloads(&self) -> Vec<&Download> {
        self.downloads.values().collect()
    }

    /// Obtener descargas activas
    pub fn get_active_downloads(&self) -> Vec<&Download> {
        self.downloads
            .values()
            .filter(|d| matches!(d.state, DownloadState::InProgress | DownloadState::Pending))
            .collect()
    }

    /// Limpiar descargas completadas
    pub fn clear_completed_downloads(&mut self) -> usize {
        let initial_count = self.downloads.len();
        
        self.downloads.retain(|_, download| {
            !matches!(download.state, DownloadState::Completed | DownloadState::Failed | DownloadState::Cancelled)
        });

        initial_count - self.downloads.len()
    }

    // Métodos privados
    fn is_local_url(&self, url: &str) -> bool {
        url.starts_with("http://localhost") ||
        url.starts_with("https://localhost") ||
        url.starts_with("http://127.0.0.1") ||
        url.starts_with("https://127.0.0.1") ||
        url.starts_with("file://")
    }

    fn extract_filename_from_url(&self, url: &str) -> String {
        if let Some(filename) = url.split('/').last() {
            if filename.contains('.') && !filename.is_empty() {
                filename.to_string()
            } else {
                format!("download_{}.html", Uuid::new_v4().to_string()[..8].to_string())
            }
        } else {
            format!("download_{}.html", Uuid::new_v4().to_string()[..8].to_string())
        }
    }

    fn create_download_task(&self, id: String, url: String, file_path: PathBuf) -> tokio::task::JoinHandle<()> {
        tokio::spawn(async move {
            // Implementación de descarga real
            log::info!("Iniciando descarga: {} -> {:?}", url, file_path);
            
            // Simular descarga para URLs locales
            match Self::download_file(&url, &file_path).await {
                Ok(_) => {
                    log::info!("Descarga completada: {}", id);
                },
                Err(e) => {
                    log::error!("Error en descarga {}: {}", id, e);
                }
            }
        })
    }

    async fn download_file(url: &str, file_path: &PathBuf) -> Result<(), String> {
        // Para URLs file://, copiar archivo
        if url.starts_with("file://") {
            let source_path = url.strip_prefix("file://").unwrap();
            fs::copy(source_path, file_path).await
                .map_err(|e| format!("Error copiando archivo: {}", e))?;
            return Ok(());
        }

        // Para URLs HTTP locales, usar reqwest
        let client = reqwest::Client::new();
        let response = client.get(url).send().await
            .map_err(|e| format!("Error descargando: {}", e))?;

        if !response.status().is_success() {
            return Err(format!("Error HTTP: {}", response.status()));
        }

        let content = response.bytes().await
            .map_err(|e| format!("Error leyendo contenido: {}", e))?;

        let mut file = fs::File::create(file_path).await
            .map_err(|e| format!("Error creando archivo: {}", e))?;

        file.write_all(&content).await
            .map_err(|e| format!("Error escribiendo archivo: {}", e))?;

        Ok(())
    }
}

impl Default for DownloadManager {
    fn default() -> Self {
        let download_dir = dirs::download_dir()
            .unwrap_or_else(|| std::env::current_dir().unwrap())
            .join("Navegador Pruebas Locales");
        
        Self::new(download_dir, 3, 100 * 1024 * 1024) // 3 descargas concurrentes, 100MB máximo
    }
}
