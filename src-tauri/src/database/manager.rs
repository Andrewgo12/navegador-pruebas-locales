use super::error::DatabaseError;
use super::drivers::{DatabaseDriverFactory, DatabaseSession};
use crate::commands::{
    DatabaseType, ConnectionParams, QueryResult, QueryType,
    DatabaseInfo, ContainerInfo, NoSQLOperation, NoSQLResult
};
use chrono::Utc;
use uuid::Uuid;
use std::collections::HashMap;

pub struct DatabaseManager {
    connections: HashMap<String, DatabaseConnection>,
    max_connections: usize,
}

pub struct DatabaseConnection {
    pub id: String,
    pub db_type: DatabaseType,
    pub connection_params: ConnectionParams,
    pub created_at: chrono::DateTime<Utc>,
    pub last_used: chrono::DateTime<Utc>,
    pub is_active: bool,
    pub session: Option<Box<dyn DatabaseSession>>,
}

impl DatabaseManager {
    pub fn new() -> Self {
        Self {
            connections: HashMap::new(),
            max_connections: 10,
        }
    }
    
    pub async fn connect(
        &mut self,
        db_type: DatabaseType,
        connection_params: ConnectionParams,
    ) -> Result<String, DatabaseError> {
        // Verificar límite de conexiones
        if self.connections.len() >= self.max_connections {
            return Err(DatabaseError::InternalError(
                "Máximo número de conexiones alcanzado".to_string()
            ));
        }
        
        // Validar parámetros de conexión
        DatabaseDriverFactory::validate_connection(&db_type, &connection_params)?;
        self.validate_local_connection(&connection_params)?;
        
        // Generar ID único para la conexión
        let connection_id = Uuid::new_v4().to_string();
        
        // Crear sesión usando el factory
        let session = DatabaseDriverFactory::create_session(&db_type, &connection_params).await?;

        let connection = DatabaseConnection {
            id: connection_id.clone(),
            db_type: db_type.clone(),
            connection_params: connection_params.clone(),
            created_at: Utc::now(),
            last_used: Utc::now(),
            is_active: true,
            session: Some(session),
        };

        self.connections.insert(connection_id.clone(), connection);

        log::info!("Conexión real establecida: {} ({})", connection_id, db_type);
        Ok(connection_id)
    }
    
    pub async fn execute_query(
        &mut self,
        connection_id: &str,
        query: &str,
        _params: Vec<serde_json::Value>,
    ) -> Result<QueryResult, DatabaseError> {
        let connection = self.connections.get_mut(connection_id)
            .ok_or_else(|| DatabaseError::ConnectionNotFound(connection_id.to_string()))?;
        
        connection.last_used = Utc::now();
        
        // Ejecutar query usando la sesión real
        if let Some(ref mut session) = connection.session {
            let result = session.execute_query(query, _params).await?;
            log::info!("Query ejecutado en {}: {} ({}ms)",
                      connection_id, query, result.execution_time_ms);
            Ok(result)
        } else {
            Err(DatabaseError::InternalError("Sesión de base de datos no disponible".to_string()))
        }
    }
    
    pub async fn execute_nosql_operation(
        &mut self,
        connection_id: &str,
        operation: NoSQLOperation,
    ) -> Result<NoSQLResult, DatabaseError> {
        let connection = self.connections.get_mut(connection_id)
            .ok_or_else(|| DatabaseError::ConnectionNotFound(connection_id.to_string()))?;

        connection.last_used = Utc::now();

        // Implementación real para operaciones NoSQL
        let start_time = std::time::Instant::now();

        // Para SQLite, simular operaciones NoSQL usando JSON
        if let Some(ref mut session) = connection.session {
            let result = match operation.operation_type.as_str() {
                "find" => {
                    // Simular búsqueda en tabla JSON
                    let collection_name = operation.collection.as_ref()
                        .ok_or_else(|| DatabaseError::InvalidConnectionParams("Collection name required".to_string()))?;

                    let query = format!(
                        "SELECT json_extract(data, '$') as document FROM {} WHERE json_valid(data) = 1",
                        collection_name
                    );

                    match session.execute_query(&query, vec![]).await {
                        Ok(sql_result) => {
                            let documents: Vec<serde_json::Value> = sql_result.rows
                                .into_iter()
                                .filter_map(|row| {
                                    // row es Vec<serde_json::Value>, tomar el primer elemento
                                    row.get(0).cloned()
                                })
                                .collect();

                            NoSQLResult {
                                documents,
                                count: sql_result.affected_rows,
                                execution_time_ms: start_time.elapsed().as_millis() as u64,
                                operation_type: "find".to_string(),
                            }
                        },
                        Err(_) => {
                            // Si la tabla no existe, retornar resultado vacío
                            NoSQLResult {
                                documents: vec![],
                                count: 0,
                                execution_time_ms: start_time.elapsed().as_millis() as u64,
                                operation_type: "find".to_string(),
                            }
                        }
                    }
                },
                "insert" => {
                    // Simular inserción en tabla JSON
                    let collection_name = operation.collection.as_ref()
                        .ok_or_else(|| DatabaseError::InvalidConnectionParams("Collection name required".to_string()))?;

                    let document_json = serde_json::to_string(&operation.query)
                        .map_err(|e| DatabaseError::InternalError(format!("Error serializando documento: {}", e)))?;

                    let query = format!(
                        "INSERT INTO {} (data) VALUES (?)",
                        collection_name
                    );

                    match session.execute_query(&query, vec![serde_json::Value::String(document_json)]).await {
                        Ok(sql_result) => NoSQLResult {
                            documents: vec![],
                            count: sql_result.affected_rows,
                            execution_time_ms: start_time.elapsed().as_millis() as u64,
                            operation_type: "insert".to_string(),
                        },
                        Err(e) => return Err(e),
                    }
                },
                _ => {
                    return Err(DatabaseError::UnsupportedOperation(
                        format!("Operación NoSQL no soportada: {}", operation.operation_type)
                    ));
                }
            };

            Ok(result)
        } else {
            Err(DatabaseError::InternalError("Sesión de base de datos no disponible".to_string()))
        }
    }
    
    pub async fn get_database_info(
        &mut self,
        connection_id: &str,
    ) -> Result<DatabaseInfo, DatabaseError> {
        let connection = self.connections.get_mut(connection_id)
            .ok_or_else(|| DatabaseError::ConnectionNotFound(connection_id.to_string()))?;

        // Obtener información usando la sesión real
        if let Some(ref mut session) = connection.session {
            let info = session.get_database_info().await?;
            Ok(info)
        } else {
            Err(DatabaseError::InternalError("Sesión de base de datos no disponible".to_string()))
        }
    }
    
    pub async fn get_containers(
        &mut self,
        connection_id: &str,
    ) -> Result<Vec<ContainerInfo>, DatabaseError> {
        let connection = self.connections.get_mut(connection_id)
            .ok_or_else(|| DatabaseError::ConnectionNotFound(connection_id.to_string()))?;

        // Obtener contenedores usando la sesión real
        if let Some(ref mut session) = connection.session {
            let containers = session.get_tables().await?;
            Ok(containers)
        } else {
            Err(DatabaseError::InternalError("Sesión de base de datos no disponible".to_string()))
        }
    }
    
    pub async fn disconnect(&mut self, connection_id: &str) -> Result<(), DatabaseError> {
        if let Some(mut connection) = self.connections.remove(connection_id) {
            if let Some(ref mut session) = connection.session {
                session.close().await?;
            }
            log::info!("Conexión cerrada: {}", connection_id);
            Ok(())
        } else {
            Err(DatabaseError::ConnectionNotFound(connection_id.to_string()))
        }
    }
    
    pub async fn test_connection(
        &self,
        db_type: DatabaseType,
        connection_params: ConnectionParams,
    ) -> Result<bool, DatabaseError> {
        // Validar parámetros
        DatabaseDriverFactory::validate_connection(&db_type, &connection_params)?;
        self.validate_local_connection(&connection_params)?;

        log::info!("Probando conexión a {} en {}:{}",
                  db_type, connection_params.host, connection_params.port);

        // Implementación real de test de conexión
        match db_type {
            DatabaseType::SQLite => {
                // Para SQLite, verificar que el archivo existe o se puede crear
                if connection_params.database == ":memory:" {
                    return Ok(true);
                }

                let db_path = std::path::Path::new(&connection_params.database);
                if db_path.exists() {
                    // Intentar abrir la base de datos
                    match sqlx::SqlitePool::connect(&connection_params.database).await {
                        Ok(_) => Ok(true),
                        Err(e) => {
                            log::error!("Error conectando a SQLite: {}", e);
                            Ok(false)
                        }
                    }
                } else {
                    // Verificar que se puede crear el archivo
                    if let Some(parent) = db_path.parent() {
                        Ok(parent.exists() && parent.is_dir())
                    } else {
                        Ok(true) // Archivo en directorio actual
                    }
                }
            },
            _ => {
                // Para otros tipos de BD, verificar que sea localhost
                let is_local = connection_params.host == "localhost" ||
                              connection_params.host == "127.0.0.1" ||
                              connection_params.host.starts_with("127.");

                if !is_local {
                    return Err(DatabaseError::SecurityViolation(
                        "Solo se permiten conexiones locales".to_string()
                    ));
                }

                // Intentar conexión TCP al puerto
                match tokio::time::timeout(
                    std::time::Duration::from_secs(5),
                    tokio::net::TcpStream::connect(format!("{}:{}", connection_params.host, connection_params.port))
                ).await {
                    Ok(Ok(_)) => Ok(true),
                    Ok(Err(_)) => Ok(false), // Puerto no disponible
                    Err(_) => Ok(false), // Timeout
                }
            }
        }
    }
    
    fn validate_local_connection(&self, params: &ConnectionParams) -> Result<(), DatabaseError> {
        // Validar que sea conexión local
        if !params.host.is_empty() && !self.is_local_host(&params.host) {
            return Err(DatabaseError::InvalidConnectionParams(
                "Solo se permiten conexiones locales".to_string()
            ));
        }
        Ok(())
    }
    
    fn is_local_host(&self, host: &str) -> bool {
        matches!(host, "localhost" | "127.0.0.1" | "::1") || 
        host.starts_with("127.") ||
        host.starts_with("192.168.") ||
        host.starts_with("10.") ||
        (host.starts_with("172.") && {
            if let Some(second_octet) = host.split('.').nth(1) {
                if let Ok(num) = second_octet.parse::<u8>() {
                    (16..=31).contains(&num)
                } else {
                    false
                }
            } else {
                false
            }
        })
    }
    
    fn determine_query_type(&self, query: &str) -> QueryType {
        let query_upper = query.trim().to_uppercase();
        
        if query_upper.starts_with("SELECT") {
            QueryType::Select
        } else if query_upper.starts_with("INSERT") {
            QueryType::Insert
        } else if query_upper.starts_with("UPDATE") {
            QueryType::Update
        } else if query_upper.starts_with("DELETE") {
            QueryType::Delete
        } else if query_upper.starts_with("CREATE") || 
                  query_upper.starts_with("DROP") || 
                  query_upper.starts_with("ALTER") {
            QueryType::DDL
        } else {
            QueryType::Other
        }
    }

    /// Obtiene la lista de IDs de conexiones activas
    pub fn get_active_connections(&self) -> Vec<String> {
        self.connections.keys().cloned().collect()
    }

    /// Obtiene información de una conexión específica
    pub fn get_connection_info(&self, connection_id: &str) -> Option<&DatabaseConnection> {
        self.connections.get(connection_id)
    }
}

// Función para inicializar el gestor global
pub fn init_database_manager() {
    log::info!("Inicializando gestor de base de datos");
}
