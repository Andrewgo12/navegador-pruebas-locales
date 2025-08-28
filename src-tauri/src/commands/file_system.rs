use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use tauri::{command, Window};
use tauri_plugin_dialog::{DialogExt, MessageDialogKind};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileInfo {
    pub path: String,
    pub name: String,
    pub size: u64,
    pub modified: i64,
    pub is_directory: bool,
    pub extension: Option<String>,
    pub mime_type: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PermissionRequest {
    pub permission_type: String, // "read", "write", "execute"
    pub path: String,
    pub reason: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PermissionResult {
    pub granted: bool,
    pub path: String,
    pub permission_type: String,
    pub timestamp: i64,
}

// Comandos de sistema de archivos
#[command]
pub async fn request_file_permission(
    window: Window,
    permission_type: String,
    path: String,
    reason: String,
) -> Result<PermissionResult, String> {
    // Mostrar diálogo de permisos al usuario
    let message = format!(
        "La aplicación solicita permiso para {} el archivo:\n{}\n\nRazón: {}",
        permission_type, path, reason
    );
    
    let response = window
        .dialog()
        .message(message)
        .kind(MessageDialogKind::Question)
        .ok_button_label("Permitir")
        .cancel_button_label("Denegar")
        .blocking_show();
    
    let granted = response;
    
    let result = PermissionResult {
        granted,
        path: path.clone(),
        permission_type: permission_type.clone(),
        timestamp: chrono::Utc::now().timestamp(),
    };
    
    // Registrar la decisión de permisos
    window.emit("permission-decision", &result).map_err(|e| e.to_string())?;
    
    Ok(result)
}

#[command]
pub async fn open_file_dialog_with_permissions(
    window: Window,
    filters: Option<Vec<String>>,
    multiple: bool,
) -> Result<Vec<FileInfo>, String> {
    // Solicitar permiso para abrir archivos
    let permission = request_file_permission(
        window.clone(),
        "read".to_string(),
        "user-selected-files".to_string(),
        "Abrir archivos seleccionados por el usuario".to_string(),
    ).await?;
    
    if !permission.granted {
        return Err("Permiso denegado para abrir archivos".to_string());
    }
    
    // Abrir diálogo de archivos
    let mut dialog = window.dialog().file();
    
    if let Some(filter_list) = filters {
        for filter in filter_list {
            dialog = dialog.add_filter(&filter, &[&filter]);
        }
    }
    
    let files = if multiple {
        dialog.pick_files().await.map_err(|e| e.to_string())?
    } else {
        if let Some(file) = dialog.pick_file().await.map_err(|e| e.to_string())? {
            vec![file]
        } else {
            vec![]
        }
    };
    
    let mut file_infos = Vec::new();
    
    for file_path in files {
        if let Ok(metadata) = std::fs::metadata(&file_path) {
            let file_info = FileInfo {
                path: file_path.to_string_lossy().to_string(),
                name: file_path.file_name()
                    .unwrap_or_default()
                    .to_string_lossy()
                    .to_string(),
                size: metadata.len(),
                modified: metadata
                    .modified()
                    .unwrap_or(std::time::SystemTime::UNIX_EPOCH)
                    .duration_since(std::time::SystemTime::UNIX_EPOCH)
                    .unwrap_or_default()
                    .as_secs() as i64,
                is_directory: metadata.is_dir(),
                extension: file_path.extension()
                    .map(|ext| ext.to_string_lossy().to_string()),
                mime_type: get_mime_type(&file_path),
            };
            file_infos.push(file_info);
        }
    }
    
    Ok(file_infos)
}

#[command]
pub async fn save_file_dialog_with_permissions(
    window: Window,
    default_name: Option<String>,
    content: String,
) -> Result<String, String> {
    // Abrir diálogo para guardar archivo
    let mut dialog = window.dialog().file();
    
    if let Some(name) = default_name {
        dialog = dialog.set_file_name(&name);
    }
    
    let file_path = dialog
        .save_file()
        .await
        .map_err(|e| e.to_string())?
        .ok_or("No se seleccionó archivo")?;
    
    // Solicitar permiso para escribir
    let permission = request_file_permission(
        window.clone(),
        "write".to_string(),
        file_path.to_string_lossy().to_string(),
        "Guardar archivo seleccionado por el usuario".to_string(),
    ).await?;
    
    if !permission.granted {
        return Err("Permiso denegado para guardar archivo".to_string());
    }
    
    // Escribir archivo
    std::fs::write(&file_path, content).map_err(|e| format!("Error escribiendo archivo: {}", e))?;
    
    Ok(file_path.to_string_lossy().to_string())
}

#[command]
pub async fn read_file_with_permissions(
    window: Window,
    file_path: String,
) -> Result<String, String> {
    // Solicitar permiso para leer
    let permission = request_file_permission(
        window.clone(),
        "read".to_string(),
        file_path.clone(),
        "Leer contenido del archivo".to_string(),
    ).await?;
    
    if !permission.granted {
        return Err("Permiso denegado para leer archivo".to_string());
    }
    
    // Leer archivo
    let content = std::fs::read_to_string(&file_path)
        .map_err(|e| format!("Error leyendo archivo: {}", e))?;
    
    Ok(content)
}

#[command]
pub async fn write_file_with_permissions(
    window: Window,
    file_path: String,
    content: String,
) -> Result<bool, String> {
    // Solicitar permiso para escribir
    let permission = request_file_permission(
        window.clone(),
        "write".to_string(),
        file_path.clone(),
        "Escribir contenido al archivo".to_string(),
    ).await?;
    
    if !permission.granted {
        return Err("Permiso denegado para escribir archivo".to_string());
    }
    
    // Escribir archivo
    std::fs::write(&file_path, content)
        .map_err(|e| format!("Error escribiendo archivo: {}", e))?;
    
    Ok(true)
}

#[command]
pub async fn pick_folder_with_permissions(
    window: Window,
) -> Result<String, String> {
    // Solicitar permiso para acceder a carpetas
    let permission = request_file_permission(
        window.clone(),
        "read".to_string(),
        "user-selected-folder".to_string(),
        "Acceder a carpeta seleccionada por el usuario".to_string(),
    ).await?;
    
    if !permission.granted {
        return Err("Permiso denegado para acceder a carpetas".to_string());
    }
    
    // Abrir diálogo de carpetas
    let folder_path = window
        .dialog()
        .file()
        .pick_folder()
        .await
        .map_err(|e| e.to_string())?
        .ok_or("No se seleccionó carpeta")?;
    
    Ok(folder_path.to_string_lossy().to_string())
}

#[command]
pub async fn list_directory_with_permissions(
    window: Window,
    dir_path: String,
) -> Result<Vec<FileInfo>, String> {
    // Solicitar permiso para listar directorio
    let permission = request_file_permission(
        window.clone(),
        "read".to_string(),
        dir_path.clone(),
        "Listar contenido del directorio".to_string(),
    ).await?;
    
    if !permission.granted {
        return Err("Permiso denegado para listar directorio".to_string());
    }
    
    let path = PathBuf::from(&dir_path);
    let entries = std::fs::read_dir(&path)
        .map_err(|e| format!("Error leyendo directorio: {}", e))?;
    
    let mut file_infos = Vec::new();
    
    for entry in entries {
        if let Ok(entry) = entry {
            if let Ok(metadata) = entry.metadata() {
                let file_info = FileInfo {
                    path: entry.path().to_string_lossy().to_string(),
                    name: entry.file_name().to_string_lossy().to_string(),
                    size: metadata.len(),
                    modified: metadata
                        .modified()
                        .unwrap_or(std::time::SystemTime::UNIX_EPOCH)
                        .duration_since(std::time::SystemTime::UNIX_EPOCH)
                        .unwrap_or_default()
                        .as_secs() as i64,
                    is_directory: metadata.is_dir(),
                    extension: entry.path().extension()
                        .map(|ext| ext.to_string_lossy().to_string()),
                    mime_type: get_mime_type(&entry.path()),
                };
                file_infos.push(file_info);
            }
        }
    }
    
    Ok(file_infos)
}

#[command]
pub async fn convert_file_to_url(file_path: String) -> Result<String, String> {
    let path = PathBuf::from(&file_path);
    
    if !path.exists() {
        return Err("El archivo no existe".to_string());
    }
    
    let canonical_path = path.canonicalize()
        .map_err(|e| format!("Error obteniendo ruta canónica: {}", e))?;
    
    let url = format!("file://{}", canonical_path.to_string_lossy());
    Ok(url)
}

// Funciones auxiliares
fn get_mime_type(path: &PathBuf) -> Option<String> {
    match path.extension()?.to_str()? {
        "html" | "htm" => Some("text/html".to_string()),
        "css" => Some("text/css".to_string()),
        "js" => Some("application/javascript".to_string()),
        "json" => Some("application/json".to_string()),
        "txt" => Some("text/plain".to_string()),
        "pdf" => Some("application/pdf".to_string()),
        "png" => Some("image/png".to_string()),
        "jpg" | "jpeg" => Some("image/jpeg".to_string()),
        "gif" => Some("image/gif".to_string()),
        "svg" => Some("image/svg+xml".to_string()),
        "mp4" => Some("video/mp4".to_string()),
        "mp3" => Some("audio/mpeg".to_string()),
        _ => None,
    }
}
