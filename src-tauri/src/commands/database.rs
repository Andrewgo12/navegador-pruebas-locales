use super::*;
use crate::database::manager::DatabaseManager;
use tauri::State;
use tokio::sync::Mutex;

// Estado global del gestor de base de datos
type DatabaseManagerState<'a> = State<'a, Mutex<DatabaseManager>>;

/// Conecta a una base de datos
#[tauri::command]
pub async fn connect_database(
    db_type: DatabaseType,
    connection_params: ConnectionParams,
    manager: DatabaseManagerState<'_>,
) -> Result<String, String> {
    log::info!("Conectando a base de datos: {:?}", db_type);
    
    let mut manager = manager.lock().await;
    
    match manager.connect(db_type, connection_params).await {
        Ok(connection_id) => {
            log::info!("Conexión establecida exitosamente: {}", connection_id);
            Ok(connection_id)
        }
        Err(e) => {
            log::error!("Error conectando a base de datos: {}", e);
            Err(e.to_string())
        }
    }
}

/// Ejecuta una consulta SQL
#[tauri::command]
pub async fn execute_query(
    connection_id: String,
    query: String,
    params: Vec<serde_json::Value>,
    manager: DatabaseManagerState<'_>,
) -> Result<QueryResult, String> {
    log::info!("Ejecutando consulta en conexión: {}", connection_id);
    log::debug!("Query: {}", query);
    
    let mut manager = manager.lock().await;
    
    match manager.execute_query(&connection_id, &query, params).await {
        Ok(result) => {
            log::info!("Consulta ejecutada exitosamente. Filas afectadas: {}", result.affected_rows);
            Ok(result)
        }
        Err(e) => {
            log::error!("Error ejecutando consulta: {}", e);
            Err(e.to_string())
        }
    }
}

/// Ejecuta una operación NoSQL
#[tauri::command]
pub async fn execute_nosql_operation(
    connection_id: String,
    operation: NoSQLOperation,
    manager: DatabaseManagerState<'_>,
) -> Result<NoSQLResult, String> {
    log::info!("Ejecutando operación NoSQL en conexión: {}", connection_id);
    log::debug!("Operación: {:?}", operation);
    
    let mut manager = manager.lock().await;
    
    match manager.execute_nosql_operation(&connection_id, operation).await {
        Ok(result) => {
            log::info!("Operación NoSQL ejecutada exitosamente. Documentos: {}", result.count);
            Ok(result)
        }
        Err(e) => {
            log::error!("Error ejecutando operación NoSQL: {}", e);
            Err(e.to_string())
        }
    }
}

/// Obtiene información de la base de datos
#[tauri::command]
pub async fn get_database_info(
    connection_id: String,
    manager: DatabaseManagerState<'_>,
) -> Result<DatabaseInfo, String> {
    log::info!("Obteniendo información de base de datos: {}", connection_id);
    
    let mut manager = manager.lock().await;
    
    match manager.get_database_info(&connection_id).await {
        Ok(info) => {
            log::info!("Información obtenida: {} v{}", info.name, info.version);
            Ok(info)
        }
        Err(e) => {
            log::error!("Error obteniendo información de BD: {}", e);
            Err(e.to_string())
        }
    }
}

/// Obtiene lista de tablas o colecciones
#[tauri::command]
pub async fn get_collections_or_tables(
    connection_id: String,
    manager: DatabaseManagerState<'_>,
) -> Result<Vec<ContainerInfo>, String> {
    log::info!("Obteniendo contenedores de: {}", connection_id);
    
    let mut manager = manager.lock().await;

    match manager.get_containers(&connection_id).await {
        Ok(containers) => {
            log::info!("Encontrados {} contenedores", containers.len());
            Ok(containers)
        }
        Err(e) => {
            log::error!("Error obteniendo contenedores: {}", e);
            Err(e.to_string())
        }
    }
}

/// Desconecta de una base de datos
#[tauri::command]
pub async fn disconnect_database(
    connection_id: String,
    manager: DatabaseManagerState<'_>,
) -> Result<(), String> {
    log::info!("Desconectando de base de datos: {}", connection_id);
    
    let mut manager = manager.lock().await;
    
    match manager.disconnect(&connection_id).await {
        Ok(_) => {
            log::info!("Desconexión exitosa: {}", connection_id);
            Ok(())
        }
        Err(e) => {
            log::error!("Error desconectando: {}", e);
            Err(e.to_string())
        }
    }
}

/// Prueba una conexión sin guardarla
#[tauri::command]
pub async fn test_connection(
    db_type: DatabaseType,
    connection_params: ConnectionParams,
    manager: DatabaseManagerState<'_>,
) -> Result<bool, String> {
    log::info!("Probando conexión a: {:?}", db_type);
    
    let manager = manager.lock().await;
    
    match manager.test_connection(db_type, connection_params).await {
        Ok(success) => {
            if success {
                log::info!("Prueba de conexión exitosa");
            } else {
                log::warn!("Prueba de conexión falló");
            }
            Ok(success)
        }
        Err(e) => {
            log::error!("Error probando conexión: {}", e);
            Err(e.to_string())
        }
    }
}

/// Obtiene la lista de conexiones activas
#[tauri::command]
pub async fn get_active_connections(
    manager: DatabaseManagerState<'_>,
) -> Result<Vec<String>, String> {
    log::info!("Obteniendo lista de conexiones activas");

    let manager = manager.lock().await;
    let connections = manager.get_active_connections();

    log::info!("Conexiones activas encontradas: {}", connections.len());
    Ok(connections)
}

/// Obtiene información detallada de una conexión
#[tauri::command]
pub async fn get_connection_info(
    connection_id: String,
    manager: DatabaseManagerState<'_>,
) -> Result<serde_json::Value, String> {
    log::info!("Obteniendo información de conexión: {}", connection_id);

    let manager = manager.lock().await;

    match manager.get_connection_info(&connection_id) {
        Some(info) => {
            let connection_info = serde_json::json!({
                "id": connection_id,
                "db_type": format!("{:?}", info.db_type),
                "host": info.connection_params.host,
                "port": info.connection_params.port,
                "database": info.connection_params.database,
                "connected_at": info.created_at.to_rfc3339(),
                "last_used": info.last_used.to_rfc3339(),
                "is_active": true
            });

            log::info!("Información de conexión obtenida correctamente");
            Ok(connection_info)
        }
        None => {
            log::warn!("Conexión no encontrada: {}", connection_id);
            Err(format!("Conexión no encontrada: {}", connection_id))
        }
    }
}
