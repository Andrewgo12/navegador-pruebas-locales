/**
 * Comandos del Navegador - Navegador de Pruebas Locales
 * Comandos Tauri para todas las funcionalidades del navegador
 */

use crate::browser::{BrowserManager, BrowserTab, BrowserStats};
use crate::browser::bookmarks::{Bookmark, BookmarkFolder, BookmarkSearchResult};
use crate::browser::history::{HistoryEntry, HistorySearchResult, HistoryStats};
use crate::browser::downloads::{Download, DownloadProgress};
use crate::browser::storage::{Cookie, StorageEntry};
use crate::browser::devtools::{ConsoleMessage, NetworkRequest, PerformanceMetric, ConsoleLevel};

use tauri::State;
use std::sync::Arc;
use tokio::sync::RwLock;
use chrono::{DateTime, Utc};
use serde_json::Value;

pub type BrowserManagerState<'a> = State<'a, Arc<RwLock<BrowserManager>>>;

// === COMANDOS DE PESTAÑAS ===

/// Crear nueva pestaña
#[tauri::command]
pub async fn create_browser_tab(
    browser_manager: BrowserManagerState<'_>,
    url: Option<String>,
    title: Option<String>,
) -> Result<String, String> {
    let mut manager = browser_manager.write().await;
    manager.create_tab(url, title)
}

/// Cerrar pestaña
#[tauri::command]
pub async fn close_browser_tab(
    browser_manager: BrowserManagerState<'_>,
    tab_id: String,
) -> Result<(), String> {
    let mut manager = browser_manager.write().await;
    manager.close_tab(&tab_id).await
}

/// Navegar en pestaña
#[tauri::command]
pub async fn navigate_browser_tab(
    browser_manager: BrowserManagerState<'_>,
    tab_id: String,
    url: String,
    title: Option<String>,
) -> Result<(), String> {
    let mut manager = browser_manager.write().await;
    manager.navigate_tab(&tab_id, &url, title).await
}

/// Establecer pestaña activa
#[tauri::command]
pub async fn set_active_browser_tab(
    browser_manager: BrowserManagerState<'_>,
    tab_id: String,
) -> Result<(), String> {
    let mut manager = browser_manager.write().await;
    manager.set_active_tab(&tab_id)
}

/// Obtener todas las pestañas
#[tauri::command]
pub async fn get_all_browser_tabs(
    browser_manager: BrowserManagerState<'_>,
) -> Result<Vec<BrowserTab>, String> {
    let manager = browser_manager.read().await;
    Ok(manager.get_all_tabs().into_iter().cloned().collect())
}

/// Obtener pestaña activa
#[tauri::command]
pub async fn get_active_browser_tab(
    browser_manager: BrowserManagerState<'_>,
) -> Result<Option<BrowserTab>, String> {
    let manager = browser_manager.read().await;
    Ok(manager.get_active_tab().cloned())
}

// === COMANDOS DE MARCADORES ===

/// Agregar marcador
#[tauri::command]
pub async fn add_bookmark(
    browser_manager: BrowserManagerState<'_>,
    title: String,
    url: String,
    tags: Vec<String>,
    folder_id: Option<String>,
) -> Result<String, String> {
    let manager = browser_manager.read().await;
    let mut bookmark_manager = manager.bookmark_manager.write().await;
    bookmark_manager.add_bookmark(title, url, tags, folder_id)
}

/// Eliminar marcador
#[tauri::command]
pub async fn remove_bookmark(
    browser_manager: BrowserManagerState<'_>,
    id: String,
) -> Result<(), String> {
    let manager = browser_manager.read().await;
    let mut bookmark_manager = manager.bookmark_manager.write().await;
    bookmark_manager.remove_bookmark(&id)
}

/// Buscar marcadores
#[tauri::command]
pub async fn search_bookmarks(
    browser_manager: BrowserManagerState<'_>,
    query: String,
    limit: Option<usize>,
) -> Result<BookmarkSearchResult, String> {
    let manager = browser_manager.read().await;
    let bookmark_manager = manager.bookmark_manager.read().await;
    Ok(bookmark_manager.search_bookmarks(&query, limit))
}

/// Obtener marcadores favoritos
#[tauri::command]
pub async fn get_favorite_bookmarks(
    browser_manager: BrowserManagerState<'_>,
) -> Result<Vec<Bookmark>, String> {
    let manager = browser_manager.read().await;
    let bookmark_manager = manager.bookmark_manager.read().await;
    Ok(bookmark_manager.get_favorite_bookmarks())
}

/// Alternar favorito
#[tauri::command]
pub async fn toggle_bookmark_favorite(
    browser_manager: BrowserManagerState<'_>,
    id: String,
) -> Result<bool, String> {
    let manager = browser_manager.read().await;
    let mut bookmark_manager = manager.bookmark_manager.write().await;
    bookmark_manager.toggle_favorite(&id)
}

/// Crear carpeta de marcadores
#[tauri::command]
pub async fn create_bookmark_folder(
    browser_manager: BrowserManagerState<'_>,
    name: String,
    parent_id: Option<String>,
) -> Result<String, String> {
    let manager = browser_manager.read().await;
    let mut bookmark_manager = manager.bookmark_manager.write().await;
    bookmark_manager.create_folder(name, parent_id)
}

// === COMANDOS DE HISTORIAL ===

/// Buscar en historial
#[tauri::command]
pub async fn search_history(
    browser_manager: BrowserManagerState<'_>,
    query: String,
    limit: Option<usize>,
    date_from: Option<DateTime<Utc>>,
    date_to: Option<DateTime<Utc>>,
) -> Result<HistorySearchResult, String> {
    let manager = browser_manager.read().await;
    let history_manager = manager.history_manager.read().await;
    Ok(history_manager.search(&query, limit, date_from, date_to))
}

/// Obtener historial reciente
#[tauri::command]
pub async fn get_recent_history(
    browser_manager: BrowserManagerState<'_>,
    limit: usize,
) -> Result<Vec<HistoryEntry>, String> {
    let manager = browser_manager.read().await;
    let history_manager = manager.history_manager.read().await;
    Ok(history_manager.get_recent(limit))
}

/// Obtener estadísticas de historial
#[tauri::command]
pub async fn get_history_stats(
    browser_manager: BrowserManagerState<'_>,
) -> Result<HistoryStats, String> {
    let manager = browser_manager.read().await;
    let history_manager = manager.history_manager.read().await;
    Ok(history_manager.get_stats())
}

/// Limpiar historial
#[tauri::command]
pub async fn clear_history(
    browser_manager: BrowserManagerState<'_>,
    date_from: Option<DateTime<Utc>>,
    date_to: Option<DateTime<Utc>>,
) -> Result<usize, String> {
    let manager = browser_manager.read().await;
    let mut history_manager = manager.history_manager.write().await;
    Ok(history_manager.clear_history(date_from, date_to))
}

// === COMANDOS DE DESCARGAS ===

/// Iniciar descarga
#[tauri::command]
pub async fn start_download(
    browser_manager: BrowserManagerState<'_>,
    url: String,
    filename: Option<String>,
    referrer: Option<String>,
) -> Result<String, String> {
    let manager = browser_manager.read().await;
    let mut download_manager = manager.download_manager.write().await;
    download_manager.start_download(url, filename, referrer).await
}

/// Pausar descarga
#[tauri::command]
pub async fn pause_download(
    browser_manager: BrowserManagerState<'_>,
    id: String,
) -> Result<(), String> {
    let manager = browser_manager.read().await;
    let mut download_manager = manager.download_manager.write().await;
    download_manager.pause_download(&id)
}

/// Cancelar descarga
#[tauri::command]
pub async fn cancel_download(
    browser_manager: BrowserManagerState<'_>,
    id: String,
) -> Result<(), String> {
    let manager = browser_manager.read().await;
    let mut download_manager = manager.download_manager.write().await;
    download_manager.cancel_download(&id).await
}

/// Obtener progreso de descarga
#[tauri::command]
pub async fn get_download_progress(
    browser_manager: BrowserManagerState<'_>,
    id: String,
) -> Result<Option<DownloadProgress>, String> {
    let manager = browser_manager.read().await;
    let download_manager = manager.download_manager.read().await;
    Ok(download_manager.get_download_progress(&id))
}

/// Obtener todas las descargas
#[tauri::command]
pub async fn get_all_downloads(
    browser_manager: BrowserManagerState<'_>,
) -> Result<Vec<Download>, String> {
    let manager = browser_manager.read().await;
    let download_manager = manager.download_manager.read().await;
    Ok(download_manager.get_all_downloads().into_iter().cloned().collect())
}

// === COMANDOS DE ALMACENAMIENTO ===

/// Establecer cookie
#[tauri::command]
pub async fn set_cookie(
    browser_manager: BrowserManagerState<'_>,
    domain: String,
    cookie: Cookie,
) -> Result<(), String> {
    let manager = browser_manager.read().await;
    let mut storage_manager = manager.storage_manager.write().await;
    storage_manager.set_cookie(&domain, cookie)
}

/// Obtener cookies de dominio
#[tauri::command]
pub async fn get_cookies_for_domain(
    browser_manager: BrowserManagerState<'_>,
    domain: String,
) -> Result<Vec<Cookie>, String> {
    let manager = browser_manager.read().await;
    let storage_manager = manager.storage_manager.read().await;
    Ok(storage_manager.get_cookies_for_domain(&domain).into_iter().cloned().collect())
}

/// Establecer localStorage
#[tauri::command]
pub async fn set_local_storage(
    browser_manager: BrowserManagerState<'_>,
    domain: String,
    key: String,
    value: String,
) -> Result<(), String> {
    let manager = browser_manager.read().await;
    let mut storage_manager = manager.storage_manager.write().await;
    storage_manager.set_local_storage(&domain, &key, &value)
}

/// Obtener localStorage
#[tauri::command]
pub async fn get_local_storage(
    browser_manager: BrowserManagerState<'_>,
    domain: String,
    key: String,
) -> Result<Option<String>, String> {
    let manager = browser_manager.read().await;
    let mut storage_manager = manager.storage_manager.write().await;
    Ok(storage_manager.get_local_storage(&domain, &key))
}

/// Obtener estadísticas de almacenamiento
#[tauri::command]
pub async fn get_storage_stats(
    browser_manager: BrowserManagerState<'_>,
) -> Result<Value, String> {
    let manager = browser_manager.read().await;
    let storage_manager = manager.storage_manager.read().await;
    Ok(storage_manager.get_storage_stats())
}

// === COMANDOS DE DEVTOOLS ===

/// Agregar mensaje de consola
#[tauri::command]
pub async fn add_console_message(
    browser_manager: BrowserManagerState<'_>,
    tab_id: String,
    level: String,
    message: String,
    source: String,
    line: Option<u32>,
    column: Option<u32>,
) -> Result<String, String> {
    let manager = browser_manager.read().await;
    let mut devtools_manager = manager.devtools_manager.write().await;
    
    let console_level = match level.as_str() {
        "log" => ConsoleLevel::Log,
        "info" => ConsoleLevel::Info,
        "warn" => ConsoleLevel::Warn,
        "error" => ConsoleLevel::Error,
        "debug" => ConsoleLevel::Debug,
        "trace" => ConsoleLevel::Trace,
        _ => ConsoleLevel::Log,
    };
    
    Ok(devtools_manager.add_console_message(&tab_id, console_level, message, source, line, column))
}

/// Obtener mensajes de consola
#[tauri::command]
pub async fn get_console_messages(
    browser_manager: BrowserManagerState<'_>,
    tab_id: String,
    level_filter: Option<String>,
) -> Result<Vec<ConsoleMessage>, String> {
    let manager = browser_manager.read().await;
    let devtools_manager = manager.devtools_manager.read().await;
    
    let filter = level_filter.map(|level| match level.as_str() {
        "log" => ConsoleLevel::Log,
        "info" => ConsoleLevel::Info,
        "warn" => ConsoleLevel::Warn,
        "error" => ConsoleLevel::Error,
        "debug" => ConsoleLevel::Debug,
        "trace" => ConsoleLevel::Trace,
        _ => ConsoleLevel::Log,
    });
    
    Ok(devtools_manager.get_console_messages(&tab_id, filter).into_iter().cloned().collect())
}

/// Limpiar consola
#[tauri::command]
pub async fn clear_console(
    browser_manager: BrowserManagerState<'_>,
    tab_id: String,
) -> Result<usize, String> {
    let manager = browser_manager.read().await;
    let mut devtools_manager = manager.devtools_manager.write().await;
    Ok(devtools_manager.clear_console(&tab_id))
}

/// Registrar request de red
#[tauri::command]
pub async fn log_network_request(
    browser_manager: BrowserManagerState<'_>,
    tab_id: String,
    url: String,
    method: String,
    request_headers: std::collections::HashMap<String, String>,
) -> Result<String, String> {
    let manager = browser_manager.read().await;
    let mut devtools_manager = manager.devtools_manager.write().await;
    Ok(devtools_manager.log_network_request(&tab_id, url, method, request_headers))
}

/// Obtener requests de red
#[tauri::command]
pub async fn get_network_requests(
    browser_manager: BrowserManagerState<'_>,
    tab_id: String,
) -> Result<Vec<NetworkRequest>, String> {
    let manager = browser_manager.read().await;
    let devtools_manager = manager.devtools_manager.read().await;
    Ok(devtools_manager.get_network_requests(&tab_id).into_iter().cloned().collect())
}

/// Registrar métrica de rendimiento
#[tauri::command]
pub async fn record_performance_metric(
    browser_manager: BrowserManagerState<'_>,
    tab_id: String,
    name: String,
    value: f64,
    unit: String,
    url: String,
) -> Result<(), String> {
    let manager = browser_manager.read().await;
    let mut devtools_manager = manager.devtools_manager.write().await;
    devtools_manager.record_performance_metric(&tab_id, name, value, unit, url);
    Ok(())
}

/// Obtener métricas de rendimiento
#[tauri::command]
pub async fn get_performance_metrics(
    browser_manager: BrowserManagerState<'_>,
    tab_id: String,
) -> Result<Vec<PerformanceMetric>, String> {
    let manager = browser_manager.read().await;
    let devtools_manager = manager.devtools_manager.read().await;
    Ok(devtools_manager.get_performance_metrics(&tab_id).into_iter().cloned().collect())
}

// === COMANDOS DE EXTENSIONES ===

/// Instalar extensión
#[tauri::command]
pub async fn install_extension(
    browser_manager: BrowserManagerState<'_>,
    extension_path: String,
) -> Result<String, String> {
    let manager = browser_manager.read().await;
    let mut extension_manager = manager.extension_manager.write().await;
    let path = std::path::PathBuf::from(extension_path);
    extension_manager.install_extension(&path).await
}

/// Habilitar extensión
#[tauri::command]
pub async fn enable_extension(
    browser_manager: BrowserManagerState<'_>,
    id: String,
) -> Result<(), String> {
    let manager = browser_manager.read().await;
    let mut extension_manager = manager.extension_manager.write().await;
    extension_manager.enable_extension(&id)
}

/// Deshabilitar extensión
#[tauri::command]
pub async fn disable_extension(
    browser_manager: BrowserManagerState<'_>,
    id: String,
) -> Result<(), String> {
    let manager = browser_manager.read().await;
    let mut extension_manager = manager.extension_manager.write().await;
    extension_manager.disable_extension(&id)
}

/// Obtener estadísticas de extensiones
#[tauri::command]
pub async fn get_extension_stats(
    browser_manager: BrowserManagerState<'_>,
) -> Result<Value, String> {
    let manager = browser_manager.read().await;
    let extension_manager = manager.extension_manager.read().await;
    Ok(extension_manager.get_extension_stats())
}

// === COMANDOS GENERALES ===

/// Obtener estadísticas del navegador
#[tauri::command]
pub async fn get_browser_stats(
    browser_manager: BrowserManagerState<'_>,
) -> Result<BrowserStats, String> {
    let manager = browser_manager.read().await;
    Ok(manager.get_browser_stats().await)
}

/// Crear nueva sesión
#[tauri::command]
pub async fn create_browser_session(
    browser_manager: BrowserManagerState<'_>,
    profile_id: String,
) -> Result<String, String> {
    let mut manager = browser_manager.write().await;
    Ok(manager.create_session(profile_id))
}

/// Establecer zoom de pestaña
#[tauri::command]
pub async fn set_tab_zoom(
    browser_manager: BrowserManagerState<'_>,
    tab_id: String,
    zoom_level: f64,
) -> Result<(), String> {
    let mut manager = browser_manager.write().await;
    
    if let Some(tab) = manager.tabs.get_mut(&tab_id) {
        tab.zoom_level = zoom_level.clamp(0.25, 5.0); // Límites razonables
        Ok(())
    } else {
        Err("Pestaña no encontrada".to_string())
    }
}

/// Silenciar/desilenciar pestaña
#[tauri::command]
pub async fn toggle_tab_mute(
    browser_manager: BrowserManagerState<'_>,
    tab_id: String,
) -> Result<bool, String> {
    let mut manager = browser_manager.write().await;
    
    if let Some(tab) = manager.tabs.get_mut(&tab_id) {
        tab.is_muted = !tab.is_muted;
        Ok(tab.is_muted)
    } else {
        Err("Pestaña no encontrada".to_string())
    }
}
