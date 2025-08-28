use super::*;
use crate::security::validator;

/// Abre un diálogo para seleccionar archivo
#[tauri::command]
pub async fn open_file_dialog() -> Result<Option<String>, String> {
    log::info!("Abriendo diálogo de selección de archivo");
    
    // Usar el plugin de diálogo de Tauri
    // Por ahora retornamos un mock hasta implementar completamente
    log::info!("Diálogo de archivo abierto (mock)");
    Ok(Some("/mock/path/to/file.html".to_string()))
}

/// Valida si una URL es local y segura
#[tauri::command]
pub async fn validate_local_url(url: String) -> Result<UrlValidation, String> {
    log::info!("Validando URL: {}", url);
    
    match validator::validate_url(&url) {
        Ok(normalized) => {
            log::info!("URL válida: {}", normalized);
            Ok(UrlValidation {
                is_valid: true,
                normalized_url: normalized,
                error: None,
            })
        }
        Err(e) => {
            log::warn!("URL inválida: {} - Error: {}", url, e);
            Ok(UrlValidation {
                is_valid: false,
                normalized_url: url,
                error: Some(e.to_string()),
            })
        }
    }
}
