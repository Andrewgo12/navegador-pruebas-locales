use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use tauri::{command, State, Window};
use url::Url;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NavigationResult {
    pub success: bool,
    pub url: String,
    pub title: Option<String>,
    pub favicon: Option<String>,
    pub security_info: SecurityInfo,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SecurityInfo {
    pub is_secure: bool,
    pub certificate_valid: bool,
    pub protocol: String,
    pub warnings: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TabInfo {
    pub id: String,
    pub url: String,
    pub title: String,
    pub favicon: Option<String>,
    pub is_loading: bool,
    pub is_active: bool,
    pub is_pinned: bool,
    pub can_go_back: bool,
    pub can_go_forward: bool,
    pub zoom_level: f64,
    pub is_muted: bool,
    pub security_info: SecurityInfo,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HistoryEntry {
    pub id: String,
    pub url: String,
    pub title: String,
    pub favicon: Option<String>,
    pub visit_time: i64,
    pub visit_count: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bookmark {
    pub id: String,
    pub url: String,
    pub title: String,
    pub favicon: Option<String>,
    pub folder: Option<String>,
    pub created_at: i64,
    pub is_favorite: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DownloadInfo {
    pub id: String,
    pub url: String,
    pub filename: String,
    pub file_path: String,
    pub total_bytes: u64,
    pub received_bytes: u64,
    pub status: String, // "downloading", "paused", "completed", "cancelled", "error"
    pub start_time: i64,
    pub end_time: Option<i64>,
    pub error: Option<String>,
}

// Comandos de navegación
#[command]
pub async fn navigate_to_url(
    window: Window,
    tab_id: String,
    url: String,
) -> Result<NavigationResult, String> {
    // Validar URL
    let parsed_url = Url::parse(&url).map_err(|e| format!("URL inválida: {}", e))?;
    
    // Verificar seguridad
    let security_info = check_url_security(&parsed_url).await?;
    
    // Realizar navegación
    let result = NavigationResult {
        success: true,
        url: parsed_url.to_string(),
        title: None,
        favicon: None,
        security_info,
        error: None,
    };
    
    // Emitir evento de navegación
    window.emit("navigation-started", &result).map_err(|e| e.to_string())?;
    
    Ok(result)
}

#[command]
pub async fn reload_page(
    window: Window,
    tab_id: String,
    force_reload: bool,
) -> Result<bool, String> {
    // Implementar recarga
    window.emit("page-reload", &tab_id).map_err(|e| e.to_string())?;
    Ok(true)
}

#[command]
pub async fn go_back_in_history(
    window: Window,
    tab_id: String,
) -> Result<bool, String> {
    window.emit("history-back", &tab_id).map_err(|e| e.to_string())?;
    Ok(true)
}

#[command]
pub async fn go_forward_in_history(
    window: Window,
    tab_id: String,
) -> Result<bool, String> {
    window.emit("history-forward", &tab_id).map_err(|e| e.to_string())?;
    Ok(true)
}

// Comandos de pestañas
#[command]
pub async fn create_new_tab(
    window: Window,
    url: Option<String>,
) -> Result<TabInfo, String> {
    let tab_id = format!("tab-{}", uuid::Uuid::new_v4());
    let default_url = url.unwrap_or_else(|| "about:blank".to_string());
    
    let tab_info = TabInfo {
        id: tab_id.clone(),
        url: default_url,
        title: "Nueva pestaña".to_string(),
        favicon: None,
        is_loading: false,
        is_active: true,
        is_pinned: false,
        can_go_back: false,
        can_go_forward: false,
        zoom_level: 1.0,
        is_muted: false,
        security_info: SecurityInfo {
            is_secure: false,
            certificate_valid: false,
            protocol: "about".to_string(),
            warnings: vec![],
        },
    };
    
    window.emit("tab-created", &tab_info).map_err(|e| e.to_string())?;
    Ok(tab_info)
}

#[command]
pub async fn close_tab(
    window: Window,
    tab_id: String,
) -> Result<bool, String> {
    window.emit("tab-closed", &tab_id).map_err(|e| e.to_string())?;
    Ok(true)
}

#[command]
pub async fn duplicate_tab(
    window: Window,
    tab_id: String,
) -> Result<TabInfo, String> {
    let new_tab_id = format!("tab-{}", uuid::Uuid::new_v4());
    
    // Obtener información de la pestaña original
    let tab_info = TabInfo {
        id: new_tab_id,
        url: "about:blank".to_string(),
        title: "Pestaña duplicada".to_string(),
        favicon: None,
        is_loading: false,
        is_active: false,
        is_pinned: false,
        can_go_back: false,
        can_go_forward: false,
        zoom_level: 1.0,
        is_muted: false,
        security_info: SecurityInfo {
            is_secure: false,
            certificate_valid: false,
            protocol: "about".to_string(),
            warnings: vec![],
        },
    };
    
    window.emit("tab-duplicated", &tab_info).map_err(|e| e.to_string())?;
    Ok(tab_info)
}

#[command]
pub async fn pin_tab(
    window: Window,
    tab_id: String,
    pinned: bool,
) -> Result<bool, String> {
    window.emit("tab-pinned", (&tab_id, pinned)).map_err(|e| e.to_string())?;
    Ok(true)
}

#[command]
pub async fn set_tab_zoom(
    window: Window,
    tab_id: String,
    zoom_level: f64,
) -> Result<bool, String> {
    window.emit("tab-zoom-changed", (&tab_id, zoom_level)).map_err(|e| e.to_string())?;
    Ok(true)
}

#[command]
pub async fn mute_tab(
    window: Window,
    tab_id: String,
    muted: bool,
) -> Result<bool, String> {
    window.emit("tab-muted", (&tab_id, muted)).map_err(|e| e.to_string())?;
    Ok(true)
}

// Funciones auxiliares
async fn check_url_security(url: &Url) -> Result<SecurityInfo, String> {
    let is_secure = url.scheme() == "https" || url.scheme() == "file";
    let protocol = url.scheme().to_string();
    let mut warnings = Vec::new();
    
    if url.scheme() == "http" {
        warnings.push("Conexión no segura".to_string());
    }
    
    if url.host_str().is_none() {
        warnings.push("Host no válido".to_string());
    }
    
    Ok(SecurityInfo {
        is_secure,
        certificate_valid: is_secure,
        protocol,
        warnings,
    })
}

#[command]
pub async fn validate_url_for_navigation(url: String) -> Result<bool, String> {
    match Url::parse(&url) {
        Ok(parsed_url) => {
            // Verificar esquemas permitidos
            match parsed_url.scheme() {
                "http" | "https" | "file" => Ok(true),
                "localhost" => Ok(true),
                _ => {
                    if parsed_url.host_str().map_or(false, |h| h.starts_with("127.0.0.1") || h.starts_with("localhost")) {
                        Ok(true)
                    } else {
                        Err("Esquema de URL no permitido".to_string())
                    }
                }
            }
        }
        Err(e) => Err(format!("URL inválida: {}", e)),
    }
}

#[command]
pub async fn get_url_suggestions(
    query: String,
    history: Vec<HistoryEntry>,
    bookmarks: Vec<Bookmark>,
) -> Result<Vec<String>, String> {
    let mut suggestions = Vec::new();
    
    // Agregar sugerencias del historial
    for entry in history.iter().take(5) {
        if entry.url.contains(&query) || entry.title.contains(&query) {
            suggestions.push(entry.url.clone());
        }
    }
    
    // Agregar sugerencias de favoritos
    for bookmark in bookmarks.iter().take(5) {
        if bookmark.url.contains(&query) || bookmark.title.contains(&query) {
            suggestions.push(bookmark.url.clone());
        }
    }
    
    // Agregar sugerencias de URLs comunes
    if query.starts_with("localhost") || query.starts_with("127.0.0.1") {
        suggestions.push(format!("http://{}", query));
        suggestions.push(format!("https://{}", query));
    }
    
    // Remover duplicados
    suggestions.sort();
    suggestions.dedup();
    
    Ok(suggestions)
}
