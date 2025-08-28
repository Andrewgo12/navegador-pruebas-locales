// Comandos de gestión de ventanas para el Navegador de Pruebas Locales

use crate::window::{WindowManager, WindowType, CreateWindowOptions, WindowState, WindowConfig};
use tauri::State;
use serde_json::Value;

/// Tipo de estado para el WindowManager
pub type WindowManagerState<'a> = State<'a, tokio::sync::Mutex<WindowManager>>;

// =============================================================================
// COMANDOS DE GESTIÓN DE VENTANAS
// =============================================================================

/// Crea una nueva ventana
#[tauri::command]
pub async fn create_window(
    window_type: String,
    label: Option<String>,
    title: Option<String>,
    url: Option<String>,
    width: Option<f64>,
    height: Option<f64>,
    x: Option<f64>,
    y: Option<f64>,
    center: Option<bool>,
    resizable: Option<bool>,
    maximizable: Option<bool>,
    always_on_top: Option<bool>,
    parent: Option<String>,
    window_manager: WindowManagerState<'_>,
) -> Result<String, String> {
    log::info!("Creando ventana: {}", window_type);
    
    let wt = match window_type.as_str() {
        "main" => WindowType::Main,
        "profile-manager" => WindowType::ProfileManager,
        "log-viewer" => WindowType::LogViewer,
        "sql-editor" => WindowType::SqlEditor,
        "database-panel" => WindowType::DatabasePanel,
        "settings" => WindowType::Settings,
        "about" => WindowType::About,
        _ => return Err(format!("Tipo de ventana no válido: {}", window_type)),
    };
    
    let options = CreateWindowOptions::new(wt)
        .with_label(label.unwrap_or_else(|| format!("{}-{}", window_type, chrono::Utc::now().timestamp_millis())))
        .with_title(title.unwrap_or_else(|| window_type.clone()))
        .with_url(url.unwrap_or_else(|| format!("{}.html", window_type)))
        .with_size(width.unwrap_or(1200.0), height.unwrap_or(800.0))
        .with_center(center.unwrap_or(true))
        .with_resizable(resizable.unwrap_or(true));
    
    let options = if let (Some(x), Some(y)) = (x, y) {
        options.with_position(x, y)
    } else {
        options
    };
    
    let options = if let Some(maximizable) = maximizable {
        CreateWindowOptions { maximizable: Some(maximizable), ..options }
    } else {
        options
    };
    
    let options = if let Some(always_on_top) = always_on_top {
        options.with_always_on_top(always_on_top)
    } else {
        options
    };
    
    let options = if let Some(parent) = parent {
        options.with_parent(parent)
    } else {
        options
    };
    
    let manager = window_manager.lock().await;
    
    match manager.create_window(options).await {
        Ok(label) => {
            log::info!("Ventana creada exitosamente: {}", label);
            Ok(label)
        }
        Err(e) => {
            log::error!("Error creando ventana: {}", e);
            Err(format!("Error creando ventana: {}", e))
        }
    }
}

/// Cierra una ventana
#[tauri::command]
pub async fn close_window(
    label: String,
    window_manager: WindowManagerState<'_>,
) -> Result<(), String> {
    log::info!("Cerrando ventana: {}", label);
    
    let manager = window_manager.lock().await;
    
    match manager.close_window(&label).await {
        Ok(()) => {
            log::info!("Ventana cerrada exitosamente: {}", label);
            Ok(())
        }
        Err(e) => {
            log::error!("Error cerrando ventana: {}", e);
            Err(format!("Error cerrando ventana: {}", e))
        }
    }
}

/// Enfoca una ventana
#[tauri::command]
pub async fn focus_window(
    label: String,
    window_manager: WindowManagerState<'_>,
) -> Result<(), String> {
    log::debug!("Enfocando ventana: {}", label);
    
    let manager = window_manager.lock().await;
    
    match manager.focus_window(&label).await {
        Ok(()) => {
            log::debug!("Ventana enfocada exitosamente: {}", label);
            Ok(())
        }
        Err(e) => {
            log::error!("Error enfocando ventana: {}", e);
            Err(format!("Error enfocando ventana: {}", e))
        }
    }
}

/// Minimiza una ventana
#[tauri::command]
pub async fn minimize_window(
    label: String,
    window_manager: WindowManagerState<'_>,
) -> Result<(), String> {
    log::debug!("Minimizando ventana: {}", label);
    
    let manager = window_manager.lock().await;
    
    match manager.minimize_window(&label).await {
        Ok(()) => {
            log::debug!("Ventana minimizada exitosamente: {}", label);
            Ok(())
        }
        Err(e) => {
            log::error!("Error minimizando ventana: {}", e);
            Err(format!("Error minimizando ventana: {}", e))
        }
    }
}

/// Maximiza una ventana
#[tauri::command]
pub async fn maximize_window(
    label: String,
    window_manager: WindowManagerState<'_>,
) -> Result<(), String> {
    log::debug!("Maximizando ventana: {}", label);
    
    let manager = window_manager.lock().await;
    
    match manager.maximize_window(&label).await {
        Ok(()) => {
            log::debug!("Ventana maximizada exitosamente: {}", label);
            Ok(())
        }
        Err(e) => {
            log::error!("Error maximizando ventana: {}", e);
            Err(format!("Error maximizando ventana: {}", e))
        }
    }
}

/// Restaura una ventana
#[tauri::command]
pub async fn restore_window(
    label: String,
    window_manager: WindowManagerState<'_>,
) -> Result<(), String> {
    log::debug!("Restaurando ventana: {}", label);
    
    let manager = window_manager.lock().await;
    
    match manager.restore_window(&label).await {
        Ok(()) => {
            log::debug!("Ventana restaurada exitosamente: {}", label);
            Ok(())
        }
        Err(e) => {
            log::error!("Error restaurando ventana: {}", e);
            Err(format!("Error restaurando ventana: {}", e))
        }
    }
}

/// Obtiene el estado de una ventana
#[tauri::command]
pub async fn get_window_state(
    label: String,
    window_manager: WindowManagerState<'_>,
) -> Result<Option<WindowState>, String> {
    log::debug!("Obteniendo estado de ventana: {}", label);
    
    let manager = window_manager.lock().await;
    let state = manager.get_window_state(&label).await;
    
    Ok(state)
}

/// Obtiene todas las ventanas
#[tauri::command]
pub async fn get_all_windows(
    window_manager: WindowManagerState<'_>,
) -> Result<Value, String> {
    log::debug!("Obteniendo todas las ventanas");
    
    let manager = window_manager.lock().await;
    let windows = manager.get_all_windows().await;
    
    match serde_json::to_value(windows) {
        Ok(value) => Ok(value),
        Err(e) => Err(format!("Error serializando ventanas: {}", e)),
    }
}

/// Obtiene ventanas por tipo
#[tauri::command]
pub async fn get_windows_by_type(
    window_type: String,
    window_manager: WindowManagerState<'_>,
) -> Result<Vec<WindowState>, String> {
    log::debug!("Obteniendo ventanas por tipo: {}", window_type);
    
    let wt = match window_type.as_str() {
        "main" => WindowType::Main,
        "profile-manager" => WindowType::ProfileManager,
        "log-viewer" => WindowType::LogViewer,
        "sql-editor" => WindowType::SqlEditor,
        "database-panel" => WindowType::DatabasePanel,
        "settings" => WindowType::Settings,
        "about" => WindowType::About,
        _ => return Err(format!("Tipo de ventana no válido: {}", window_type)),
    };
    
    let manager = window_manager.lock().await;
    let windows = manager.get_windows_by_type(wt).await;
    
    Ok(windows)
}

/// Actualiza el estado de una ventana
#[tauri::command]
pub async fn update_window_state(
    label: String,
    window_manager: WindowManagerState<'_>,
) -> Result<(), String> {
    log::debug!("Actualizando estado de ventana: {}", label);
    
    let manager = window_manager.lock().await;
    
    match manager.update_window_state(&label).await {
        Ok(()) => {
            log::debug!("Estado de ventana actualizado: {}", label);
            Ok(())
        }
        Err(e) => {
            log::error!("Error actualizando estado de ventana: {}", e);
            Err(format!("Error actualizando estado de ventana: {}", e))
        }
    }
}

/// Obtiene la configuración de ventanas
#[tauri::command]
pub async fn get_window_config(
    window_manager: WindowManagerState<'_>,
) -> Result<WindowConfig, String> {
    log::debug!("Obteniendo configuración de ventanas");
    
    let manager = window_manager.lock().await;
    let config = manager.get_config().await;
    
    Ok(config)
}

/// Actualiza la configuración de ventanas
#[tauri::command]
pub async fn update_window_config(
    config: WindowConfig,
    window_manager: WindowManagerState<'_>,
) -> Result<(), String> {
    log::info!("Actualizando configuración de ventanas");
    
    let manager = window_manager.lock().await;
    
    match manager.update_config(config).await {
        Ok(()) => {
            log::info!("Configuración de ventanas actualizada exitosamente");
            Ok(())
        }
        Err(e) => {
            log::error!("Error actualizando configuración de ventanas: {}", e);
            Err(format!("Error actualizando configuración de ventanas: {}", e))
        }
    }
}

// =============================================================================
// COMANDOS DE UTILIDAD
// =============================================================================

/// Verifica si una URL es permitida
#[tauri::command]
pub async fn is_url_allowed(url: String) -> Result<bool, String> {
    Ok(crate::window::WindowUtils::is_url_allowed(&url))
}

/// Sanitiza una URL
#[tauri::command]
pub async fn sanitize_url(url: String) -> Result<String, String> {
    Ok(crate::window::WindowUtils::sanitize_url(&url))
}

/// Genera un label único para una ventana
#[tauri::command]
pub async fn generate_window_label(window_type: String) -> Result<String, String> {
    let wt = match window_type.as_str() {
        "main" => WindowType::Main,
        "profile-manager" => WindowType::ProfileManager,
        "log-viewer" => WindowType::LogViewer,
        "sql-editor" => WindowType::SqlEditor,
        "database-panel" => WindowType::DatabasePanel,
        "settings" => WindowType::Settings,
        "about" => WindowType::About,
        _ => return Err(format!("Tipo de ventana no válido: {}", window_type)),
    };
    
    Ok(crate::window::WindowUtils::generate_label(&wt))
}

/// Calcula la posición centrada para una ventana
#[tauri::command]
pub async fn calculate_center_position(
    window_width: f64,
    window_height: f64,
    screen_width: Option<f64>,
    screen_height: Option<f64>,
) -> Result<(f64, f64), String> {
    let screen_size = if let (Some(w), Some(h)) = (screen_width, screen_height) {
        Some((w, h))
    } else {
        None
    };
    
    let position = crate::window::WindowUtils::calculate_center_position(
        (window_width, window_height),
        screen_size,
    );
    
    Ok(position)
}

/// Valida las dimensiones de una ventana
#[tauri::command]
pub async fn validate_window_size(
    width: f64,
    height: f64,
    min_width: Option<f64>,
    min_height: Option<f64>,
    max_width: Option<f64>,
    max_height: Option<f64>,
) -> Result<(f64, f64), String> {
    let min_size = if let (Some(min_w), Some(min_h)) = (min_width, min_height) {
        Some((min_w, min_h))
    } else {
        None
    };
    
    let max_size = if let (Some(max_w), Some(max_h)) = (max_width, max_height) {
        Some((max_w, max_h))
    } else {
        None
    };
    
    match crate::window::WindowUtils::validate_window_size(width, height, min_size, max_size) {
        Ok(size) => Ok(size),
        Err(e) => Err(format!("Error validando tamaño de ventana: {}", e)),
    }
}
