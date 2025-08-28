// Comandos SQLite para el Navegador de Pruebas Locales

use crate::database::{SQLiteDriver, SQLiteConfig, SQLiteQueryResult, SQLiteConnectionInfo, SQLiteStats};
use tauri::State;
use serde_json::Value;
use std::sync::Mutex;
use std::collections::HashMap;

/// Estado global para drivers SQLite
pub type SQLiteDriversState<'a> = State<'a, Mutex<HashMap<String, SQLiteDriver>>>;

// =============================================================================
// COMANDOS DE CONEXIÓN
// =============================================================================

/// Crea una nueva conexión SQLite
#[tauri::command]
pub async fn create_sqlite_connection(
    connection_id: String,
    config: SQLiteConfig,
    drivers: SQLiteDriversState<'_>,
) -> Result<SQLiteConnectionInfo, String> {
    log::info!("Creando conexión SQLite: {}", connection_id);
    
    let driver = SQLiteDriver::new(config)
        .map_err(|e| format!("Error creando driver SQLite: {}", e))?;
    
    let connection_info = driver.get_connection_info()
        .map_err(|e| format!("Error obteniendo info de conexión: {}", e))?;
    
    let mut drivers_map = drivers.lock().unwrap();
    drivers_map.insert(connection_id.clone(), driver);
    
    log::info!("Conexión SQLite '{}' creada exitosamente", connection_id);
    Ok(connection_info)
}

/// Cierra una conexión SQLite
#[tauri::command]
pub async fn close_sqlite_connection(
    connection_id: String,
    drivers: SQLiteDriversState<'_>,
) -> Result<(), String> {
    log::info!("Cerrando conexión SQLite: {}", connection_id);
    
    let mut drivers_map = drivers.lock().unwrap();
    
    if let Some(driver) = drivers_map.remove(&connection_id) {
        driver.close()
            .map_err(|e| format!("Error cerrando conexión: {}", e))?;
        
        log::info!("Conexión SQLite '{}' cerrada exitosamente", connection_id);
        Ok(())
    } else {
        Err(format!("Conexión '{}' no encontrada", connection_id))
    }
}

/// Obtiene información de una conexión SQLite
#[tauri::command]
pub async fn get_sqlite_connection_info(
    connection_id: String,
    drivers: SQLiteDriversState<'_>,
) -> Result<SQLiteConnectionInfo, String> {
    log::debug!("Obteniendo info de conexión SQLite: {}", connection_id);
    
    let drivers_map = drivers.lock().unwrap();
    
    if let Some(driver) = drivers_map.get(&connection_id) {
        driver.get_connection_info()
            .map_err(|e| format!("Error obteniendo info de conexión: {}", e))
    } else {
        Err(format!("Conexión '{}' no encontrada", connection_id))
    }
}

/// Lista todas las conexiones SQLite activas
#[tauri::command]
pub async fn list_sqlite_connections(
    drivers: SQLiteDriversState<'_>,
) -> Result<Vec<String>, String> {
    let drivers_map = drivers.lock().unwrap();
    let connections: Vec<String> = drivers_map.keys().cloned().collect();
    
    log::debug!("Conexiones SQLite activas: {:?}", connections);
    Ok(connections)
}

/// Verifica la salud de una conexión SQLite
#[tauri::command]
pub async fn sqlite_health_check(
    connection_id: String,
    drivers: SQLiteDriversState<'_>,
) -> Result<bool, String> {
    log::debug!("Verificando salud de conexión SQLite: {}", connection_id);
    
    let drivers_map = drivers.lock().unwrap();
    
    if let Some(driver) = drivers_map.get(&connection_id) {
        driver.health_check()
            .map_err(|e| format!("Error en health check: {}", e))
    } else {
        Err(format!("Conexión '{}' no encontrada", connection_id))
    }
}

// =============================================================================
// COMANDOS DE CONSULTAS
// =============================================================================

/// Ejecuta una consulta SQL
#[tauri::command]
pub async fn execute_sqlite_query(
    connection_id: String,
    query: String,
    params: Vec<Value>,
    drivers: SQLiteDriversState<'_>,
) -> Result<SQLiteQueryResult, String> {
    log::debug!("Ejecutando consulta SQLite en '{}': {}", connection_id, query);
    
    let drivers_map = drivers.lock().unwrap();
    
    if let Some(driver) = drivers_map.get(&connection_id) {
        driver.execute_query(&query, &params)
            .map_err(|e| format!("Error ejecutando consulta: {}", e))
    } else {
        Err(format!("Conexión '{}' no encontrada", connection_id))
    }
}

/// Ejecuta múltiples consultas en una transacción
#[tauri::command]
pub async fn execute_sqlite_transaction(
    connection_id: String,
    queries: Vec<String>,
    params_list: Vec<Vec<Value>>,
    drivers: SQLiteDriversState<'_>,
) -> Result<Vec<SQLiteQueryResult>, String> {
    log::info!("Ejecutando transacción SQLite en '{}' con {} consultas", connection_id, queries.len());
    
    if queries.len() != params_list.len() {
        return Err("El número de consultas debe coincidir con el número de listas de parámetros".to_string());
    }
    
    let drivers_map = drivers.lock().unwrap();
    
    if let Some(driver) = drivers_map.get(&connection_id) {
        driver.execute_transaction(|conn| {
            let mut results = Vec::new();
            
            for (query, params) in queries.iter().zip(params_list.iter()) {
                let result = driver.execute_query(query, params)?;
                results.push(result);
            }
            
            Ok(results)
        }).map_err(|e| format!("Error ejecutando transacción: {}", e))
    } else {
        Err(format!("Conexión '{}' no encontrada", connection_id))
    }
}

/// Obtiene el esquema de la base de datos
#[tauri::command]
pub async fn get_sqlite_schema(
    connection_id: String,
    drivers: SQLiteDriversState<'_>,
) -> Result<Vec<HashMap<String, Value>>, String> {
    log::debug!("Obteniendo esquema SQLite de: {}", connection_id);
    
    let drivers_map = drivers.lock().unwrap();
    
    if let Some(driver) = drivers_map.get(&connection_id) {
        let schema_query = "SELECT name, type, sql FROM sqlite_master WHERE type IN ('table', 'view', 'index') ORDER BY type, name";
        
        let result = driver.execute_query(schema_query, &[])
            .map_err(|e| format!("Error obteniendo esquema: {}", e))?;
        
        Ok(result.rows)
    } else {
        Err(format!("Conexión '{}' no encontrada", connection_id))
    }
}

/// Obtiene las tablas de la base de datos
#[tauri::command]
pub async fn get_sqlite_tables(
    connection_id: String,
    drivers: SQLiteDriversState<'_>,
) -> Result<Vec<String>, String> {
    log::debug!("Obteniendo tablas SQLite de: {}", connection_id);
    
    let drivers_map = drivers.lock().unwrap();
    
    if let Some(driver) = drivers_map.get(&connection_id) {
        let tables_query = "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name";
        
        let result = driver.execute_query(tables_query, &[])
            .map_err(|e| format!("Error obteniendo tablas: {}", e))?;
        
        let tables: Vec<String> = result.rows.iter()
            .filter_map(|row| row.get("name"))
            .filter_map(|v| v.as_str())
            .map(|s| s.to_string())
            .collect();
        
        Ok(tables)
    } else {
        Err(format!("Conexión '{}' no encontrada", connection_id))
    }
}

/// Obtiene las columnas de una tabla
#[tauri::command]
pub async fn get_sqlite_table_columns(
    connection_id: String,
    table_name: String,
    drivers: SQLiteDriversState<'_>,
) -> Result<Vec<HashMap<String, Value>>, String> {
    log::debug!("Obteniendo columnas de tabla '{}' en: {}", table_name, connection_id);
    
    let drivers_map = drivers.lock().unwrap();
    
    if let Some(driver) = drivers_map.get(&connection_id) {
        let columns_query = format!("PRAGMA table_info({})", table_name);
        
        let result = driver.execute_query(&columns_query, &[])
            .map_err(|e| format!("Error obteniendo columnas: {}", e))?;
        
        Ok(result.rows)
    } else {
        Err(format!("Conexión '{}' no encontrada", connection_id))
    }
}

// =============================================================================
// COMANDOS DE CONFIGURACIÓN Y ESTADÍSTICAS
// =============================================================================

/// Obtiene las estadísticas de una conexión SQLite
#[tauri::command]
pub async fn get_sqlite_stats(
    connection_id: String,
    drivers: SQLiteDriversState<'_>,
) -> Result<SQLiteStats, String> {
    log::debug!("Obteniendo estadísticas SQLite de: {}", connection_id);
    
    let drivers_map = drivers.lock().unwrap();
    
    if let Some(driver) = drivers_map.get(&connection_id) {
        Ok(driver.get_stats())
    } else {
        Err(format!("Conexión '{}' no encontrada", connection_id))
    }
}

/// Obtiene la configuración de una conexión SQLite
#[tauri::command]
pub async fn get_sqlite_config(
    connection_id: String,
    drivers: SQLiteDriversState<'_>,
) -> Result<SQLiteConfig, String> {
    log::debug!("Obteniendo configuración SQLite de: {}", connection_id);
    
    let drivers_map = drivers.lock().unwrap();
    
    if let Some(driver) = drivers_map.get(&connection_id) {
        Ok(driver.get_config())
    } else {
        Err(format!("Conexión '{}' no encontrada", connection_id))
    }
}

/// Optimiza una base de datos SQLite
#[tauri::command]
pub async fn optimize_sqlite_database(
    connection_id: String,
    drivers: SQLiteDriversState<'_>,
) -> Result<(), String> {
    log::info!("Optimizando base de datos SQLite: {}", connection_id);
    
    let drivers_map = drivers.lock().unwrap();
    
    if let Some(driver) = drivers_map.get(&connection_id) {
        driver.optimize()
            .map_err(|e| format!("Error optimizando base de datos: {}", e))?;
        
        log::info!("Base de datos SQLite '{}' optimizada exitosamente", connection_id);
        Ok(())
    } else {
        Err(format!("Conexión '{}' no encontrada", connection_id))
    }
}

// =============================================================================
// COMANDOS DE UTILIDAD
// =============================================================================

/// Crea una configuración SQLite por defecto
#[tauri::command]
pub async fn create_default_sqlite_config() -> Result<SQLiteConfig, String> {
    Ok(SQLiteConfig::default())
}

/// Valida una configuración SQLite
#[tauri::command]
pub async fn validate_sqlite_config(config: SQLiteConfig) -> Result<bool, String> {
    // Validaciones básicas
    if config.database_path.is_empty() {
        return Err("La ruta de la base de datos no puede estar vacía".to_string());
    }
    
    if config.max_connections == 0 {
        return Err("max_connections debe ser mayor que 0".to_string());
    }
    
    if config.connection_timeout == 0 {
        return Err("connection_timeout debe ser mayor que 0".to_string());
    }
    
    if config.cache_size < 0 {
        return Err("cache_size debe ser mayor o igual a 0".to_string());
    }
    
    Ok(true)
}

/// Obtiene información sobre SQLite
#[tauri::command]
pub async fn get_sqlite_version() -> Result<String, String> {
    Ok(rusqlite::version().to_string())
}

/// Obtiene estadísticas globales de todas las conexiones
#[tauri::command]
pub async fn get_all_sqlite_stats(
    drivers: SQLiteDriversState<'_>,
) -> Result<HashMap<String, SQLiteStats>, String> {
    let drivers_map = drivers.lock().unwrap();
    let mut all_stats = HashMap::new();
    
    for (connection_id, driver) in drivers_map.iter() {
        all_stats.insert(connection_id.clone(), driver.get_stats());
    }
    
    Ok(all_stats)
}
