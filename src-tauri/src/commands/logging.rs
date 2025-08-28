// Comandos de logging para el Navegador de Pruebas Locales

use crate::logging::{LogManager, LogEntry, LogLevel, LogCategory, LogConfig, LogStats};
use crate::logging::filter::FilterBuilder;
use crate::logging::manager::ExportFormat;
use tauri::State;
// use serde_json::Value; // No utilizado por ahora
use chrono::{DateTime, Utc};

/// Tipo de estado para el LogManager
pub type LogManagerState<'a> = State<'a, tokio::sync::Mutex<LogManager>>;

/// Registra un mensaje de información
#[tauri::command]
pub async fn log_info(message: String) -> Result<(), String> {
    log::info!("Frontend: {}", message);
    Ok(())
}

/// Registra un mensaje de advertencia
#[tauri::command]
pub async fn log_warning(message: String) -> Result<(), String> {
    log::warn!("Frontend: {}", message);
    Ok(())
}

/// Registra un mensaje de error
#[tauri::command]
pub async fn log_error(message: String) -> Result<(), String> {
    log::error!("Frontend: {}", message);
    Ok(())
}

/// Obtiene entradas de log con filtros opcionales
#[tauri::command]
pub async fn get_log_entries(
    level: Option<String>,
    category: Option<String>,
    module: Option<String>,
    start_time: Option<String>,
    end_time: Option<String>,
    search: Option<String>,
    limit: Option<usize>,
    offset: Option<usize>,
    log_manager: LogManagerState<'_>,
) -> Result<Vec<LogEntry>, String> {
    log::info!("Obteniendo entradas de log con filtros");

    let manager = log_manager.lock().await;

    // Construir filtro
    let mut filter_builder = FilterBuilder::new();

    // Filtro por nivel
    if let Some(level_str) = level {
        if let Some(log_level) = LogLevel::from_str(&level_str) {
            filter_builder = filter_builder.level(log_level);
        }
    }

    // Filtro por categoría
    if let Some(category_str) = category {
        let log_category = LogCategory::from_str(&category_str);
        filter_builder = filter_builder.categories(vec![log_category]);
    }

    // Filtro por módulo
    if let Some(module_str) = module {
        filter_builder = filter_builder.modules(vec![module_str]);
    }

    // Filtro por tiempo
    let start_dt = start_time.and_then(|s| DateTime::parse_from_rfc3339(&s).ok().map(|dt| dt.with_timezone(&Utc)));
    let end_dt = end_time.and_then(|s| DateTime::parse_from_rfc3339(&s).ok().map(|dt| dt.with_timezone(&Utc)));

    if start_dt.is_some() || end_dt.is_some() {
        filter_builder = filter_builder.time_range(start_dt, end_dt);
    }

    // Filtro por búsqueda (regex)
    if let Some(search_term) = search {
        if !search_term.is_empty() {
            filter_builder = filter_builder.regex(&search_term, true)
                .map_err(|e| format!("Error en filtro de búsqueda: {}", e))?;
        }
    }

    let composite_filter = filter_builder.build_and();
    let entries = manager.get_entries(Some(&composite_filter), limit, offset).await;

    log::info!("Entradas de log obtenidas: {}", entries.len());
    Ok(entries)
}

/// Obtiene estadísticas de logging
#[tauri::command]
pub async fn get_log_stats(
    log_manager: LogManagerState<'_>,
) -> Result<LogStats, String> {
    log::info!("Obteniendo estadísticas de logging");

    let manager = log_manager.lock().await;
    let stats = manager.get_stats().await;

    log::info!("Estadísticas obtenidas - Total: {} entradas", stats.total_entries);
    Ok(stats)
}

/// Busca en los logs
#[tauri::command]
pub async fn search_logs(
    query: String,
    case_sensitive: Option<bool>,
    regex: Option<bool>,
    limit: Option<usize>,
    log_manager: LogManagerState<'_>,
) -> Result<Vec<LogEntry>, String> {
    log::info!("Buscando en logs: '{}'", query);

    let manager = log_manager.lock().await;

    match manager.search(
        &query,
        case_sensitive.unwrap_or(false),
        regex.unwrap_or(false),
        limit,
    ).await {
        Ok(results) => {
            log::info!("Búsqueda completada: {} resultados", results.len());
            Ok(results)
        }
        Err(e) => {
            log::error!("Error en búsqueda: {}", e);
            Err(format!("Error en búsqueda: {}", e))
        }
    }
}

/// Limpia entradas de log antiguas
#[tauri::command]
pub async fn cleanup_logs(
    log_manager: LogManagerState<'_>,
) -> Result<usize, String> {
    log::info!("Iniciando limpieza de logs");

    let manager = log_manager.lock().await;

    match manager.cleanup().await {
        Ok(removed_count) => {
            log::info!("Limpieza completada: {} entradas removidas", removed_count);
            Ok(removed_count)
        }
        Err(e) => {
            log::error!("Error en limpieza: {}", e);
            Err(format!("Error en limpieza: {}", e))
        }
    }
}

/// Exporta logs a archivo
#[tauri::command]
pub async fn export_logs(
    file_path: String,
    format: String,
    level: Option<String>,
    category: Option<String>,
    start_time: Option<String>,
    end_time: Option<String>,
    log_manager: LogManagerState<'_>,
) -> Result<usize, String> {
    log::info!("Exportando logs a: {} en formato: {}", file_path, format);

    let manager = log_manager.lock().await;

    // Determinar formato de exportación
    let export_format = match format.to_lowercase().as_str() {
        "json" => ExportFormat::Json,
        "csv" => ExportFormat::Csv,
        "text" | "txt" => ExportFormat::Text,
        _ => return Err(format!("Formato no soportado: {}", format)),
    };

    // Construir filtro si se especifica
    let filter = if level.is_some() || category.is_some() || start_time.is_some() || end_time.is_some() {
        let mut filter_builder = FilterBuilder::new();

        if let Some(level_str) = level {
            if let Some(log_level) = LogLevel::from_str(&level_str) {
                filter_builder = filter_builder.level(log_level);
            }
        }

        if let Some(category_str) = category {
            let log_category = LogCategory::from_str(&category_str);
            filter_builder = filter_builder.categories(vec![log_category]);
        }

        let start_dt = start_time.and_then(|s| DateTime::parse_from_rfc3339(&s).ok().map(|dt| dt.with_timezone(&Utc)));
        let end_dt = end_time.and_then(|s| DateTime::parse_from_rfc3339(&s).ok().map(|dt| dt.with_timezone(&Utc)));

        if start_dt.is_some() || end_dt.is_some() {
            filter_builder = filter_builder.time_range(start_dt, end_dt);
        }

        Some(filter_builder.build_and())
    } else {
        None
    };

    match manager.export_logs(&file_path, export_format, filter.as_ref().map(|f| f as &dyn crate::logging::filter::LogFilter)).await {
        Ok(count) => {
            log::info!("Exportación completada: {} entradas", count);
            Ok(count)
        }
        Err(e) => {
            log::error!("Error en exportación: {}", e);
            Err(format!("Error en exportación: {}", e))
        }
    }
}

/// Obtiene la configuración de logging
#[tauri::command]
pub async fn get_log_config(
    log_manager: LogManagerState<'_>,
) -> Result<LogConfig, String> {
    log::info!("Obteniendo configuración de logging");

    let manager = log_manager.lock().await;
    let config = manager.get_config().await;

    Ok(config)
}

/// Actualiza la configuración de logging
#[tauri::command]
pub async fn update_log_config(
    config: LogConfig,
    log_manager: LogManagerState<'_>,
) -> Result<(), String> {
    log::info!("Actualizando configuración de logging");

    let manager = log_manager.lock().await;

    match manager.update_config(config).await {
        Ok(()) => {
            log::info!("Configuración actualizada correctamente");
            Ok(())
        }
        Err(e) => {
            log::error!("Error actualizando configuración: {}", e);
            Err(format!("Error actualizando configuración: {}", e))
        }
    }
}

/// Obtiene logs recientes (últimas N entradas)
#[tauri::command]
pub async fn get_recent_logs(
    count: Option<usize>,
    log_manager: LogManagerState<'_>,
) -> Result<Vec<LogEntry>, String> {
    log::info!("Obteniendo logs recientes");

    let manager = log_manager.lock().await;
    let entries = manager.get_entries(None, count, None).await;

    log::info!("Logs recientes obtenidos: {}", entries.len());
    Ok(entries)
}

/// Obtiene logs de errores únicamente
#[tauri::command]
pub async fn get_error_logs(
    limit: Option<usize>,
    log_manager: LogManagerState<'_>,
) -> Result<Vec<LogEntry>, String> {
    log::info!("Obteniendo logs de errores");

    let filter = FilterBuilder::new()
        .level(LogLevel::Error)
        .build_and();

    let manager = log_manager.lock().await;
    let entries = manager.get_entries(Some(&filter), limit, None).await;

    log::info!("Logs de errores obtenidos: {}", entries.len());
    Ok(entries)
}
