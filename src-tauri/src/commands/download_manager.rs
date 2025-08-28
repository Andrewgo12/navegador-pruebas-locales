use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use tauri::{command, State, Window};
use tokio::fs::File;
use tokio::io::AsyncWriteExt;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Download {
    pub id: String,
    pub url: String,
    pub filename: String,
    pub file_path: String,
    pub total_bytes: u64,
    pub received_bytes: u64,
    pub status: DownloadStatus,
    pub start_time: i64,
    pub end_time: Option<i64>,
    pub speed: u64, // bytes per second
    pub error: Option<String>,
    pub mime_type: Option<String>,
    pub referrer: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum DownloadStatus {
    Pending,
    Downloading,
    Paused,
    Completed,
    Cancelled,
    Error,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DownloadProgress {
    pub id: String,
    pub received_bytes: u64,
    pub total_bytes: u64,
    pub percentage: f64,
    pub speed: u64,
    pub eta: Option<u64>, // seconds
}

pub type DownloadManager = Arc<Mutex<HashMap<String, Download>>>;

#[command]
pub async fn start_download(
    window: Window,
    downloads: State<'_, DownloadManager>,
    url: String,
    filename: Option<String>,
    save_path: Option<String>,
) -> Result<String, String> {
    let download_id = uuid::Uuid::new_v4().to_string();
    
    // Determinar nombre de archivo
    let file_name = filename.unwrap_or_else(|| {
        extract_filename_from_url(&url).unwrap_or_else(|| "download".to_string())
    });
    
    // Determinar ruta de guardado
    let downloads_dir = get_downloads_directory().await?;
    let file_path = save_path.unwrap_or_else(|| {
        downloads_dir.join(&file_name).to_string_lossy().to_string()
    });
    
    // Crear entrada de descarga
    let download = Download {
        id: download_id.clone(),
        url: url.clone(),
        filename: file_name,
        file_path: file_path.clone(),
        total_bytes: 0,
        received_bytes: 0,
        status: DownloadStatus::Pending,
        start_time: chrono::Utc::now().timestamp(),
        end_time: None,
        speed: 0,
        error: None,
        mime_type: None,
        referrer: None,
    };
    
    // Agregar a la lista de descargas
    {
        let mut downloads_map = downloads.lock().unwrap();
        downloads_map.insert(download_id.clone(), download.clone());
    }
    
    // Emitir evento de descarga iniciada
    window.emit("download-started", &download).map_err(|e| e.to_string())?;
    
    // Iniciar descarga en background
    let window_clone = window.clone();
    let downloads_clone = downloads.inner().clone();
    let download_id_clone = download_id.clone();
    let url_clone = url.clone();
    let file_path_clone = file_path.clone();
    
    tokio::spawn(async move {
        if let Err(e) = perform_download(
            window_clone,
            downloads_clone,
            download_id_clone,
            url_clone,
            file_path_clone,
        ).await {
            eprintln!("Error en descarga: {}", e);
        }
    });
    
    Ok(download_id)
}

#[command]
pub async fn pause_download(
    window: Window,
    downloads: State<'_, DownloadManager>,
    download_id: String,
) -> Result<bool, String> {
    let mut downloads_map = downloads.lock().unwrap();
    
    if let Some(download) = downloads_map.get_mut(&download_id) {
        if matches!(download.status, DownloadStatus::Downloading) {
            download.status = DownloadStatus::Paused;
            window.emit("download-paused", &download).map_err(|e| e.to_string())?;
            return Ok(true);
        }
    }
    
    Err("Descarga no encontrada o no se puede pausar".to_string())
}

#[command]
pub async fn resume_download(
    window: Window,
    downloads: State<'_, DownloadManager>,
    download_id: String,
) -> Result<bool, String> {
    let download = {
        let mut downloads_map = downloads.lock().unwrap();
        if let Some(download) = downloads_map.get_mut(&download_id) {
            if matches!(download.status, DownloadStatus::Paused) {
                download.status = DownloadStatus::Downloading;
                download.clone()
            } else {
                return Err("Descarga no encontrada o no se puede reanudar".to_string());
            }
        } else {
            return Err("Descarga no encontrada".to_string());
        }
    };
    
    // Reanudar descarga
    let window_clone = window.clone();
    let downloads_clone = downloads.inner().clone();
    let download_id_clone = download_id.clone();
    let url_clone = download.url.clone();
    let file_path_clone = download.file_path.clone();
    
    tokio::spawn(async move {
        if let Err(e) = perform_download(
            window_clone,
            downloads_clone,
            download_id_clone,
            url_clone,
            file_path_clone,
        ).await {
            eprintln!("Error reanudando descarga: {}", e);
        }
    });
    
    window.emit("download-resumed", &download).map_err(|e| e.to_string())?;
    Ok(true)
}

#[command]
pub async fn cancel_download(
    window: Window,
    downloads: State<'_, DownloadManager>,
    download_id: String,
) -> Result<bool, String> {
    let mut downloads_map = downloads.lock().unwrap();
    
    if let Some(download) = downloads_map.get_mut(&download_id) {
        download.status = DownloadStatus::Cancelled;
        download.end_time = Some(chrono::Utc::now().timestamp());
        
        window.emit("download-cancelled", &download).map_err(|e| e.to_string())?;
        return Ok(true);
    }
    
    Err("Descarga no encontrada".to_string())
}

#[command]
pub async fn get_download_info(
    downloads: State<'_, DownloadManager>,
    download_id: String,
) -> Result<Download, String> {
    let downloads_map = downloads.lock().unwrap();
    
    downloads_map
        .get(&download_id)
        .cloned()
        .ok_or_else(|| "Descarga no encontrada".to_string())
}

#[command]
pub async fn get_all_downloads(
    downloads: State<'_, DownloadManager>,
) -> Result<Vec<Download>, String> {
    let downloads_map = downloads.lock().unwrap();
    Ok(downloads_map.values().cloned().collect())
}

#[command]
pub async fn remove_download(
    window: Window,
    downloads: State<'_, DownloadManager>,
    download_id: String,
    delete_file: bool,
) -> Result<bool, String> {
    let download = {
        let mut downloads_map = downloads.lock().unwrap();
        downloads_map.remove(&download_id)
    };
    
    if let Some(download) = download {
        if delete_file && std::path::Path::new(&download.file_path).exists() {
            std::fs::remove_file(&download.file_path)
                .map_err(|e| format!("Error eliminando archivo: {}", e))?;
        }
        
        window.emit("download-removed", &download).map_err(|e| e.to_string())?;
        Ok(true)
    } else {
        Err("Descarga no encontrada".to_string())
    }
}

#[command]
pub async fn open_download_folder(file_path: String) -> Result<bool, String> {
    let path = PathBuf::from(&file_path);
    let folder_path = path.parent().ok_or("No se pudo obtener la carpeta")?;
    
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(folder_path)
            .spawn()
            .map_err(|e| format!("Error abriendo carpeta: {}", e))?;
    }
    
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(folder_path)
            .spawn()
            .map_err(|e| format!("Error abriendo carpeta: {}", e))?;
    }
    
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(folder_path)
            .spawn()
            .map_err(|e| format!("Error abriendo carpeta: {}", e))?;
    }
    
    Ok(true)
}

#[command]
pub async fn get_download_statistics(
    downloads: State<'_, DownloadManager>,
) -> Result<HashMap<String, u64>, String> {
    let downloads_map = downloads.lock().unwrap();
    let mut stats = HashMap::new();
    
    let mut total_downloads = 0;
    let mut completed_downloads = 0;
    let mut active_downloads = 0;
    let mut total_bytes = 0;
    
    for download in downloads_map.values() {
        total_downloads += 1;
        total_bytes += download.received_bytes;
        
        match download.status {
            DownloadStatus::Completed => completed_downloads += 1,
            DownloadStatus::Downloading => active_downloads += 1,
            _ => {}
        }
    }
    
    stats.insert("total_downloads".to_string(), total_downloads);
    stats.insert("completed_downloads".to_string(), completed_downloads);
    stats.insert("active_downloads".to_string(), active_downloads);
    stats.insert("total_bytes".to_string(), total_bytes);
    
    Ok(stats)
}

// Funciones auxiliares
async fn perform_download(
    window: Window,
    downloads: Arc<Mutex<HashMap<String, Download>>>,
    download_id: String,
    url: String,
    file_path: String,
) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    // Actualizar estado a descargando
    {
        let mut downloads_map = downloads.lock().unwrap();
        if let Some(download) = downloads_map.get_mut(&download_id) {
            download.status = DownloadStatus::Downloading;
        }
    }
    
    // Realizar descarga HTTP
    let client = reqwest::Client::new();
    let mut response = client.get(&url).send().await?;
    
    if !response.status().is_success() {
        return Err(format!("Error HTTP: {}", response.status()).into());
    }
    
    let total_size = response.content_length().unwrap_or(0);
    
    // Actualizar tamaño total
    {
        let mut downloads_map = downloads.lock().unwrap();
        if let Some(download) = downloads_map.get_mut(&download_id) {
            download.total_bytes = total_size;
        }
    }
    
    // Crear archivo
    let mut file = File::create(&file_path).await?;
    let mut received_bytes = 0u64;
    let start_time = std::time::Instant::now();
    
    // Descargar por chunks
    while let Some(chunk) = response.chunk().await? {
        // Verificar si la descarga fue cancelada o pausada
        {
            let downloads_map = downloads.lock().unwrap();
            if let Some(download) = downloads_map.get(&download_id) {
                match download.status {
                    DownloadStatus::Cancelled => return Ok(()),
                    DownloadStatus::Paused => return Ok(()),
                    _ => {}
                }
            }
        }
        
        file.write_all(&chunk).await?;
        received_bytes += chunk.len() as u64;
        
        // Calcular velocidad
        let elapsed = start_time.elapsed().as_secs();
        let speed = if elapsed > 0 { received_bytes / elapsed } else { 0 };
        
        // Actualizar progreso
        {
            let mut downloads_map = downloads.lock().unwrap();
            if let Some(download) = downloads_map.get_mut(&download_id) {
                download.received_bytes = received_bytes;
                download.speed = speed;
            }
        }
        
        // Emitir progreso
        let progress = DownloadProgress {
            id: download_id.clone(),
            received_bytes,
            total_bytes: total_size,
            percentage: if total_size > 0 { (received_bytes as f64 / total_size as f64) * 100.0 } else { 0.0 },
            speed,
            eta: if speed > 0 && total_size > received_bytes { 
                Some((total_size - received_bytes) / speed) 
            } else { 
                None 
            },
        };
        
        window.emit("download-progress", &progress).ok();
    }
    
    // Marcar como completado
    {
        let mut downloads_map = downloads.lock().unwrap();
        if let Some(download) = downloads_map.get_mut(&download_id) {
            download.status = DownloadStatus::Completed;
            download.end_time = Some(chrono::Utc::now().timestamp());
        }
    }
    
    window.emit("download-completed", &download_id).ok();
    Ok(())
}

async fn get_downloads_directory() -> Result<PathBuf, String> {
    let home_dir = dirs::home_dir().ok_or("No se pudo obtener el directorio home")?;
    let downloads_dir = home_dir.join("Downloads");
    
    if !downloads_dir.exists() {
        std::fs::create_dir_all(&downloads_dir)
            .map_err(|e| format!("Error creando directorio de descargas: {}", e))?;
    }
    
    Ok(downloads_dir)
}

fn extract_filename_from_url(url: &str) -> Option<String> {
    url::Url::parse(url)
        .ok()?
        .path_segments()?
        .last()?
        .split('?')
        .next()
        .map(|s| s.to_string())
}
