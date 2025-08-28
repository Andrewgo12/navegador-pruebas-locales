// Comandos de WebView para el Navegador de Pruebas Locales

use crate::webview::{WebViewManager, WebViewConfig, TabInfo};
use tauri::State;
use serde_json::Value;

/// Tipo de estado para el WebViewManager
pub type WebViewManagerState<'a> = State<'a, tokio::sync::Mutex<WebViewManager>>;

// =============================================================================
// COMANDOS DE GESTIÓN DE PESTAÑAS
// =============================================================================

/// Crea una nueva pestaña
#[tauri::command]
pub async fn create_tab(
    url: Option<String>,
    webview_manager: WebViewManagerState<'_>,
) -> Result<String, String> {
    log::info!("Creando nueva pestaña con URL: {:?}", url);
    
    let manager = webview_manager.lock().await;
    
    match manager.create_tab(url).await {
        Ok(tab_id) => {
            log::info!("Pestaña creada exitosamente: {}", tab_id);
            Ok(tab_id)
        }
        Err(e) => {
            log::error!("Error creando pestaña: {}", e);
            Err(format!("Error creando pestaña: {}", e))
        }
    }
}

/// Cierra una pestaña
#[tauri::command]
pub async fn close_tab(
    tab_id: String,
    webview_manager: WebViewManagerState<'_>,
) -> Result<(), String> {
    log::info!("Cerrando pestaña: {}", tab_id);
    
    let manager = webview_manager.lock().await;
    
    match manager.close_tab(&tab_id).await {
        Ok(()) => {
            log::info!("Pestaña cerrada exitosamente: {}", tab_id);
            Ok(())
        }
        Err(e) => {
            log::error!("Error cerrando pestaña: {}", e);
            Err(format!("Error cerrando pestaña: {}", e))
        }
    }
}

/// Navega a una URL en una pestaña específica
#[tauri::command]
pub async fn navigate_to(
    tab_id: String,
    url: String,
    webview_manager: WebViewManagerState<'_>,
) -> Result<(), String> {
    log::info!("Navegando en pestaña {} a: {}", tab_id, url);
    
    let manager = webview_manager.lock().await;
    
    match manager.navigate_to(&tab_id, &url).await {
        Ok(()) => {
            log::info!("Navegación exitosa en pestaña {}: {}", tab_id, url);
            Ok(())
        }
        Err(e) => {
            log::error!("Error navegando en pestaña {}: {}", tab_id, e);
            Err(format!("Error navegando: {}", e))
        }
    }
}

/// Recarga una pestaña
#[tauri::command]
pub async fn reload_tab(
    tab_id: String,
    webview_manager: WebViewManagerState<'_>,
) -> Result<(), String> {
    log::info!("Recargando pestaña: {}", tab_id);
    
    let manager = webview_manager.lock().await;
    
    match manager.reload_tab(&tab_id).await {
        Ok(()) => {
            log::info!("Pestaña recargada exitosamente: {}", tab_id);
            Ok(())
        }
        Err(e) => {
            log::error!("Error recargando pestaña: {}", e);
            Err(format!("Error recargando pestaña: {}", e))
        }
    }
}

/// Va hacia atrás en el historial
#[tauri::command]
pub async fn go_back(
    tab_id: String,
    webview_manager: WebViewManagerState<'_>,
) -> Result<(), String> {
    log::info!("Navegando hacia atrás en pestaña: {}", tab_id);
    
    let manager = webview_manager.lock().await;
    
    match manager.go_back(&tab_id).await {
        Ok(()) => {
            log::info!("Navegación hacia atrás exitosa en pestaña: {}", tab_id);
            Ok(())
        }
        Err(e) => {
            log::error!("Error navegando hacia atrás en pestaña {}: {}", tab_id, e);
            Err(format!("Error navegando hacia atrás: {}", e))
        }
    }
}

/// Va hacia adelante en el historial
#[tauri::command]
pub async fn go_forward(
    tab_id: String,
    webview_manager: WebViewManagerState<'_>,
) -> Result<(), String> {
    log::info!("Navegando hacia adelante en pestaña: {}", tab_id);
    
    let manager = webview_manager.lock().await;
    
    match manager.go_forward(&tab_id).await {
        Ok(()) => {
            log::info!("Navegación hacia adelante exitosa en pestaña: {}", tab_id);
            Ok(())
        }
        Err(e) => {
            log::error!("Error navegando hacia adelante en pestaña {}: {}", tab_id, e);
            Err(format!("Error navegando hacia adelante: {}", e))
        }
    }
}

/// Cambia la pestaña activa
#[tauri::command]
pub async fn set_active_tab(
    tab_id: String,
    webview_manager: WebViewManagerState<'_>,
) -> Result<(), String> {
    log::info!("Cambiando pestaña activa a: {}", tab_id);
    
    let manager = webview_manager.lock().await;
    
    match manager.set_active_tab(&tab_id).await {
        Ok(()) => {
            log::info!("Pestaña activa cambiada exitosamente a: {}", tab_id);
            Ok(())
        }
        Err(e) => {
            log::error!("Error cambiando pestaña activa: {}", e);
            Err(format!("Error cambiando pestaña activa: {}", e))
        }
    }
}

/// Obtiene información de una pestaña
#[tauri::command]
pub async fn get_tab_info(
    tab_id: String,
    webview_manager: WebViewManagerState<'_>,
) -> Result<Option<TabInfo>, String> {
    log::debug!("Obteniendo información de pestaña: {}", tab_id);
    
    let manager = webview_manager.lock().await;
    let tab_info = manager.get_tab_info(&tab_id).await;
    
    Ok(tab_info)
}

/// Obtiene todas las pestañas
#[tauri::command]
pub async fn get_all_tabs(
    webview_manager: WebViewManagerState<'_>,
) -> Result<Value, String> {
    log::debug!("Obteniendo todas las pestañas");
    
    let manager = webview_manager.lock().await;
    let tabs = manager.get_all_tabs().await;
    
    match serde_json::to_value(tabs) {
        Ok(value) => Ok(value),
        Err(e) => Err(format!("Error serializando pestañas: {}", e)),
    }
}

/// Obtiene la pestaña activa
#[tauri::command]
pub async fn get_active_tab(
    webview_manager: WebViewManagerState<'_>,
) -> Result<Option<String>, String> {
    log::debug!("Obteniendo pestaña activa");
    
    let manager = webview_manager.lock().await;
    let active_tab = manager.get_active_tab().await;
    
    Ok(active_tab)
}

// =============================================================================
// COMANDOS DE CONFIGURACIÓN
// =============================================================================

/// Obtiene la configuración del WebView
#[tauri::command]
pub async fn get_webview_config(
    webview_manager: WebViewManagerState<'_>,
) -> Result<WebViewConfig, String> {
    log::debug!("Obteniendo configuración de WebView");
    
    let manager = webview_manager.lock().await;
    let config = manager.get_config().await;
    
    Ok(config)
}

/// Actualiza la configuración del WebView
#[tauri::command]
pub async fn update_webview_config(
    config: WebViewConfig,
    webview_manager: WebViewManagerState<'_>,
) -> Result<(), String> {
    log::info!("Actualizando configuración de WebView");
    
    let manager = webview_manager.lock().await;
    
    match manager.update_config(config).await {
        Ok(()) => {
            log::info!("Configuración de WebView actualizada exitosamente");
            Ok(())
        }
        Err(e) => {
            log::error!("Error actualizando configuración de WebView: {}", e);
            Err(format!("Error actualizando configuración: {}", e))
        }
    }
}

// =============================================================================
// COMANDOS DE JAVASCRIPT
// =============================================================================

/// Ejecuta JavaScript en una pestaña
#[tauri::command]
pub async fn execute_javascript(
    tab_id: String,
    script: String,
    webview_manager: WebViewManagerState<'_>,
) -> Result<(), String> {
    log::info!("Ejecutando JavaScript en pestaña {}: {}", tab_id, script);
    
    let manager = webview_manager.lock().await;
    
    match manager.execute_javascript(&tab_id, &script).await {
        Ok(()) => {
            log::info!("JavaScript ejecutado exitosamente en pestaña: {}", tab_id);
            Ok(())
        }
        Err(e) => {
            log::error!("Error ejecutando JavaScript en pestaña {}: {}", tab_id, e);
            Err(format!("Error ejecutando JavaScript: {}", e))
        }
    }
}

/// Establece el zoom de una pestaña
#[tauri::command]
pub async fn set_zoom(
    tab_id: String,
    zoom_factor: f64,
    webview_manager: WebViewManagerState<'_>,
) -> Result<(), String> {
    log::info!("Estableciendo zoom {} en pestaña: {}", zoom_factor, tab_id);
    
    let manager = webview_manager.lock().await;
    
    match manager.set_zoom(&tab_id, zoom_factor).await {
        Ok(()) => {
            log::info!("Zoom establecido exitosamente en pestaña: {}", tab_id);
            Ok(())
        }
        Err(e) => {
            log::error!("Error estableciendo zoom en pestaña {}: {}", tab_id, e);
            Err(format!("Error estableciendo zoom: {}", e))
        }
    }
}

// =============================================================================
// COMANDOS DE UTILIDAD
// =============================================================================

/// Valida si una URL es permitida
#[tauri::command]
pub async fn validate_url(
    url: String,
    webview_manager: WebViewManagerState<'_>,
) -> Result<bool, String> {
    log::debug!("Validando URL: {}", url);
    
    let manager = webview_manager.lock().await;
    let config = manager.get_config().await;
    
    let is_allowed = crate::webview::WebViewUtils::is_url_allowed(&url, &config);
    
    Ok(is_allowed)
}

/// Sanitiza una URL para WebView
#[tauri::command]
pub async fn sanitize_webview_url(
    url: String,
    webview_manager: WebViewManagerState<'_>,
) -> Result<String, String> {
    log::debug!("Sanitizando URL para WebView: {}", url);

    let manager = webview_manager.lock().await;
    let config = manager.get_config().await;

    match crate::webview::WebViewUtils::sanitize_url(&url, &config) {
        Ok(sanitized) => Ok(sanitized),
        Err(e) => Err(format!("Error sanitizando URL: {}", e)),
    }
}

/// Convierte una ruta de archivo a URL
#[tauri::command]
pub async fn file_path_to_url(file_path: String) -> Result<String, String> {
    log::debug!("Convirtiendo ruta de archivo a URL: {}", file_path);
    
    let path = std::path::Path::new(&file_path);
    
    match crate::webview::WebViewUtils::file_path_to_url(path) {
        Ok(url) => {
            log::debug!("Ruta convertida a URL: {}", url);
            Ok(url)
        }
        Err(e) => {
            log::error!("Error convirtiendo ruta a URL: {}", e);
            Err(format!("Error convirtiendo ruta: {}", e))
        }
    }
}

/// Extrae el nombre de archivo de una URL
#[tauri::command]
pub async fn extract_filename_from_url(url: String) -> Result<Option<String>, String> {
    log::debug!("Extrayendo nombre de archivo de URL: {}", url);
    
    let filename = crate::webview::WebViewUtils::extract_filename_from_url(&url);
    
    Ok(filename)
}

/// Genera un ID único para una pestaña
#[tauri::command]
pub async fn generate_tab_id() -> Result<String, String> {
    let tab_id = crate::webview::WebViewUtils::generate_tab_id();
    Ok(tab_id)
}

// =============================================================================
// COMANDOS DE SANDBOX
// =============================================================================

/// Obtiene estadísticas del sandbox
#[tauri::command]
pub async fn get_sandbox_stats(
    webview_manager: WebViewManagerState<'_>,
) -> Result<serde_json::Value, String> {
    log::debug!("Obteniendo estadísticas del sandbox");

    let manager = webview_manager.lock().await;

    match manager.get_sandbox_stats().await {
        Ok(stats) => {
            match serde_json::to_value(stats) {
                Ok(value) => Ok(value),
                Err(e) => Err(format!("Error serializando estadísticas: {}", e)),
            }
        }
        Err(e) => {
            log::error!("Error obteniendo estadísticas del sandbox: {}", e);
            Err(format!("Error obteniendo estadísticas: {}", e))
        }
    }
}

/// Obtiene información de un proceso aislado
#[tauri::command]
pub async fn get_process_info(
    process_id: String,
    webview_manager: WebViewManagerState<'_>,
) -> Result<Option<serde_json::Value>, String> {
    log::debug!("Obteniendo información del proceso: {}", process_id);

    let manager = webview_manager.lock().await;
    let process_info = manager.get_process_info(&process_id).await;

    match process_info {
        Some(info) => {
            match serde_json::to_value(info) {
                Ok(value) => Ok(Some(value)),
                Err(e) => Err(format!("Error serializando información del proceso: {}", e)),
            }
        }
        None => Ok(None),
    }
}

/// Obtiene todos los procesos activos
#[tauri::command]
pub async fn get_active_processes(
    webview_manager: WebViewManagerState<'_>,
) -> Result<serde_json::Value, String> {
    log::debug!("Obteniendo procesos activos");

    let manager = webview_manager.lock().await;
    let processes = manager.get_active_processes().await;

    match serde_json::to_value(processes) {
        Ok(value) => Ok(value),
        Err(e) => Err(format!("Error serializando procesos: {}", e)),
    }
}

/// Limpia procesos inactivos
#[tauri::command]
pub async fn cleanup_inactive_processes(
    webview_manager: WebViewManagerState<'_>,
) -> Result<u32, String> {
    log::info!("Limpiando procesos inactivos");

    let manager = webview_manager.lock().await;
    let cleaned = manager.cleanup_inactive_processes().await;

    log::info!("Procesos inactivos limpiados: {}", cleaned);
    Ok(cleaned)
}

/// Actualiza la configuración del sandbox
#[tauri::command]
pub async fn update_sandbox_config(
    config: serde_json::Value,
    webview_manager: WebViewManagerState<'_>,
) -> Result<(), String> {
    log::info!("Actualizando configuración del sandbox");

    let sandbox_config: crate::webview::SandboxConfig = match serde_json::from_value(config) {
        Ok(config) => config,
        Err(e) => return Err(format!("Error deserializando configuración: {}", e)),
    };

    let manager = webview_manager.lock().await;

    match manager.update_sandbox_config(sandbox_config).await {
        Ok(()) => {
            log::info!("Configuración del sandbox actualizada exitosamente");
            Ok(())
        }
        Err(e) => {
            log::error!("Error actualizando configuración del sandbox: {}", e);
            Err(format!("Error actualizando configuración: {}", e))
        }
    }
}
