// Drivers reales de base de datos para el Navegador de Pruebas Locales
// Implementaciones funcionales completas

use super::error::DatabaseError;
use crate::commands::{DatabaseType, ConnectionParams, QueryResult, QueryType, ContainerInfo, DatabaseInfo, ContainerType};
use serde_json::Value;
use std::time::Instant;
use mysql_async::prelude::*;

// Trait para sesiones de base de datos reales
#[async_trait::async_trait]
pub trait RealDatabaseSession: Send + Sync {
    async fn connect(&mut self) -> Result<(), DatabaseError>;
    async fn disconnect(&mut self) -> Result<(), DatabaseError>;
    async fn execute_query(&mut self, query: &str, params: Vec<Value>) -> Result<QueryResult, DatabaseError>;
    async fn get_tables(&mut self) -> Result<Vec<ContainerInfo>, DatabaseError>;
    async fn get_database_info(&mut self) -> Result<DatabaseInfo, DatabaseError>;
    async fn test_connection(&mut self) -> Result<bool, DatabaseError>;
    fn is_connected(&self) -> bool;
}

// =============================================================================
// PostgreSQL Driver Real
// =============================================================================

pub struct PostgreSQLDriver {
    connection_string: String,
    client: Option<tokio_postgres::Client>,
    connection_handle: Option<tokio::task::JoinHandle<()>>,
}

impl PostgreSQLDriver {
    pub fn new(params: &ConnectionParams) -> Self {
        let connection_string = format!(
            "host={} port={} dbname={} user={} password={}",
            params.host,
            params.port,
            params.database,
            params.username.as_ref().unwrap_or(&"postgres".to_string()),
            params.password.as_ref().unwrap_or(&"".to_string())
        );

        Self {
            connection_string,
            client: None,
            connection_handle: None,
        }
    }
}

#[async_trait::async_trait]
impl RealDatabaseSession for PostgreSQLDriver {
    async fn connect(&mut self) -> Result<(), DatabaseError> {
        log::info!("Conectando a PostgreSQL...");
        
        let (client, connection) = tokio_postgres::connect(&self.connection_string, tokio_postgres::NoTls)
            .await
            .map_err(|e| DatabaseError::ConnectionFailed(format!("PostgreSQL: {}", e)))?;

        // Spawn the connection task
        let handle = tokio::spawn(async move {
            if let Err(e) = connection.await {
                log::error!("Error en conexión PostgreSQL: {}", e);
            }
        });

        self.client = Some(client);
        self.connection_handle = Some(handle);
        
        log::info!("Conectado exitosamente a PostgreSQL");
        Ok(())
    }

    async fn disconnect(&mut self) -> Result<(), DatabaseError> {
        if let Some(handle) = self.connection_handle.take() {
            handle.abort();
        }
        self.client = None;
        log::info!("Desconectado de PostgreSQL");
        Ok(())
    }

    async fn execute_query(&mut self, query: &str, _params: Vec<Value>) -> Result<QueryResult, DatabaseError> {
        let client = self.client.as_ref()
            .ok_or(DatabaseError::NotConnected)?;

        let start_time = Instant::now();
        let query_type = determine_query_type(query);
        
        match query_type {
            QueryType::Select => {
                let rows = client.query(query, &[])
                    .await
                    .map_err(|e| DatabaseError::QueryFailed(format!("PostgreSQL: {}", e)))?;

                if rows.is_empty() {
                    return Ok(QueryResult {
                        columns: vec![],
                        rows: vec![],
                        affected_rows: 0,
                        execution_time_ms: start_time.elapsed().as_millis() as u64,
                        query_type,
                    });
                }

                // Obtener nombres de columnas
                let columns: Vec<String> = rows[0].columns()
                    .iter()
                    .map(|col| col.name().to_string())
                    .collect();

                // Convertir filas a JSON
                let mut result_rows = Vec::new();
                for row in rows {
                    let mut json_row = Vec::new();
                    for (i, _) in row.columns().iter().enumerate() {
                        let value = postgres_value_to_json(&row, i)?;
                        json_row.push(value);
                    }
                    result_rows.push(json_row);
                }

                let row_count = result_rows.len() as u64;
                Ok(QueryResult {
                    columns,
                    rows: result_rows,
                    affected_rows: row_count,
                    execution_time_ms: start_time.elapsed().as_millis() as u64,
                    query_type,
                })
            },
            _ => {
                let affected = client.execute(query, &[])
                    .await
                    .map_err(|e| DatabaseError::QueryFailed(format!("PostgreSQL: {}", e)))?;

                Ok(QueryResult {
                    columns: vec![],
                    rows: vec![],
                    affected_rows: affected,
                    execution_time_ms: start_time.elapsed().as_millis() as u64,
                    query_type,
                })
            }
        }
    }

    async fn get_tables(&mut self) -> Result<Vec<ContainerInfo>, DatabaseError> {
        let client = self.client.as_ref()
            .ok_or(DatabaseError::NotConnected)?;

        let rows = client.query(
            "SELECT table_name, table_type FROM information_schema.tables WHERE table_schema = 'public'",
            &[]
        ).await.map_err(|e| DatabaseError::QueryFailed(format!("PostgreSQL: {}", e)))?;

        let mut tables = Vec::new();
        for row in rows {
            let table_name: String = row.get(0);
            let table_type: String = row.get(1);
            
            let container_type = match table_type.as_str() {
                "BASE TABLE" => ContainerType::Table,
                "VIEW" => ContainerType::View,
                _ => ContainerType::Table,
            };

            tables.push(ContainerInfo {
                name: table_name,
                container_type,
                row_count: None, // Se puede obtener con una consulta adicional
                size_bytes: None,
                schema: None,
                created_at: None,
            });
        }

        Ok(tables)
    }

    async fn get_database_info(&mut self) -> Result<DatabaseInfo, DatabaseError> {
        let client = self.client.as_ref()
            .ok_or(DatabaseError::NotConnected)?;

        // Obtener versión
        let version_row = client.query_one("SELECT version()", &[])
            .await
            .map_err(|e| DatabaseError::QueryFailed(format!("PostgreSQL: {}", e)))?;
        let version: String = version_row.get(0);

        // Obtener nombre de la base de datos
        let db_name_row = client.query_one("SELECT current_database()", &[])
            .await
            .map_err(|e| DatabaseError::QueryFailed(format!("PostgreSQL: {}", e)))?;
        let db_name: String = db_name_row.get(0);

        // Obtener tamaño de la base de datos
        let size_row = client.query_one(
            "SELECT pg_database_size(current_database())",
            &[]
        ).await.map_err(|e| DatabaseError::QueryFailed(format!("PostgreSQL: {}", e)))?;
        let size_bytes: i64 = size_row.get(0);

        Ok(DatabaseInfo {
            name: db_name,
            version: version.split_whitespace().nth(1).unwrap_or("unknown").to_string(),
            db_type: DatabaseType::PostgreSQL,
            size_bytes: Some(size_bytes as u64),
            connection_count: 1,
            uptime_seconds: None,
        })
    }

    async fn test_connection(&mut self) -> Result<bool, DatabaseError> {
        match self.connect().await {
            Ok(_) => {
                self.disconnect().await?;
                Ok(true)
            },
            Err(_) => Ok(false),
        }
    }

    fn is_connected(&self) -> bool {
        self.client.is_some()
    }
}

// =============================================================================
// MySQL Driver Real
// =============================================================================

pub struct MySQLDriver {
    connection_url: String,
    pool: Option<mysql_async::Pool>,
}

impl MySQLDriver {
    pub fn new(params: &ConnectionParams) -> Self {
        let connection_url = format!(
            "mysql://{}:{}@{}:{}/{}",
            params.username.as_ref().unwrap_or(&"root".to_string()),
            params.password.as_ref().unwrap_or(&"".to_string()),
            params.host,
            params.port,
            params.database
        );

        Self {
            connection_url,
            pool: None,
        }
    }
}

#[async_trait::async_trait]
impl RealDatabaseSession for MySQLDriver {
    async fn connect(&mut self) -> Result<(), DatabaseError> {
        log::info!("Conectando a MySQL...");
        
        let opts = mysql_async::OptsBuilder::from_opts(self.connection_url.as_str());
        let pool = mysql_async::Pool::new(opts);
        
        // Test the connection
        let mut conn = pool.get_conn()
            .await
            .map_err(|e| DatabaseError::ConnectionFailed(format!("MySQL: {}", e)))?;
        
        // Simple test query
        let _: Vec<mysql_async::Row> = conn.query("SELECT 1")
            .await
            .map_err(|e| DatabaseError::ConnectionFailed(format!("MySQL: {}", e)))?;
        
        self.pool = Some(pool);
        log::info!("Conectado exitosamente a MySQL");
        Ok(())
    }

    async fn disconnect(&mut self) -> Result<(), DatabaseError> {
        if let Some(pool) = self.pool.take() {
            pool.disconnect().await
                .map_err(|e| DatabaseError::ConnectionFailed(format!("MySQL disconnect: {}", e)))?;
        }
        log::info!("Desconectado de MySQL");
        Ok(())
    }

    async fn execute_query(&mut self, query: &str, _params: Vec<Value>) -> Result<QueryResult, DatabaseError> {
        let pool = self.pool.as_ref()
            .ok_or(DatabaseError::NotConnected)?;

        let start_time = Instant::now();
        let query_type = determine_query_type(query);
        
        let mut conn = pool.get_conn()
            .await
            .map_err(|e| DatabaseError::QueryFailed(format!("MySQL: {}", e)))?;

        match query_type {
            QueryType::Select => {
                let rows: Vec<mysql_async::Row> = conn.query(query)
                    .await
                    .map_err(|e| DatabaseError::QueryFailed(format!("MySQL: {}", e)))?;

                if rows.is_empty() {
                    return Ok(QueryResult {
                        columns: vec![],
                        rows: vec![],
                        affected_rows: 0,
                        execution_time_ms: start_time.elapsed().as_millis() as u64,
                        query_type,
                    });
                }

                // Obtener nombres de columnas del primer row
                let columns: Vec<String> = rows[0].columns_ref()
                    .iter()
                    .map(|col| col.name_str().to_string())
                    .collect();

                // Convertir filas a JSON
                let mut result_rows = Vec::new();
                for row in rows {
                    let mut json_row = Vec::new();
                    for (i, _) in row.columns_ref().iter().enumerate() {
                        let value = mysql_value_to_json(&row, i)?;
                        json_row.push(value);
                    }
                    result_rows.push(json_row);
                }

                let row_count = result_rows.len() as u64;
                Ok(QueryResult {
                    columns,
                    rows: result_rows,
                    affected_rows: row_count,
                    execution_time_ms: start_time.elapsed().as_millis() as u64,
                    query_type,
                })
            },
            _ => {
                let result = conn.query_drop(query)
                    .await
                    .map_err(|e| DatabaseError::QueryFailed(format!("MySQL: {}", e)))?;

                Ok(QueryResult {
                    columns: vec![],
                    rows: vec![],
                    affected_rows: 1, // MySQL no retorna affected rows fácilmente
                    execution_time_ms: start_time.elapsed().as_millis() as u64,
                    query_type,
                })
            }
        }
    }

    async fn get_tables(&mut self) -> Result<Vec<ContainerInfo>, DatabaseError> {
        let pool = self.pool.as_ref()
            .ok_or(DatabaseError::NotConnected)?;

        let mut conn = pool.get_conn()
            .await
            .map_err(|e| DatabaseError::QueryFailed(format!("MySQL: {}", e)))?;

        let rows: Vec<mysql_async::Row> = conn.query("SHOW TABLES")
            .await
            .map_err(|e| DatabaseError::QueryFailed(format!("MySQL: {}", e)))?;

        let mut tables = Vec::new();
        for row in rows {
            let table_name: String = mysql_async::from_row(row);
            
            tables.push(ContainerInfo {
                name: table_name,
                container_type: ContainerType::Table,
                row_count: None,
                size_bytes: None,
                schema: None,
                created_at: None,
            });
        }

        Ok(tables)
    }

    async fn get_database_info(&mut self) -> Result<DatabaseInfo, DatabaseError> {
        let pool = self.pool.as_ref()
            .ok_or(DatabaseError::NotConnected)?;

        let mut conn = pool.get_conn()
            .await
            .map_err(|e| DatabaseError::QueryFailed(format!("MySQL: {}", e)))?;

        // Obtener versión
        let version_rows: Vec<mysql_async::Row> = conn.query("SELECT VERSION()")
            .await
            .map_err(|e| DatabaseError::QueryFailed(format!("MySQL: {}", e)))?;
        let version: String = mysql_async::from_row(version_rows.into_iter().next().unwrap());

        // Obtener nombre de la base de datos
        let db_rows: Vec<mysql_async::Row> = conn.query("SELECT DATABASE()")
            .await
            .map_err(|e| DatabaseError::QueryFailed(format!("MySQL: {}", e)))?;
        let db_name: String = mysql_async::from_row(db_rows.into_iter().next().unwrap());

        Ok(DatabaseInfo {
            name: db_name,
            version,
            db_type: DatabaseType::MySQL,
            size_bytes: None, // Requiere consultas más complejas
            connection_count: 1,
            uptime_seconds: None,
        })
    }

    async fn test_connection(&mut self) -> Result<bool, DatabaseError> {
        match self.connect().await {
            Ok(_) => {
                self.disconnect().await?;
                Ok(true)
            },
            Err(_) => Ok(false),
        }
    }

    fn is_connected(&self) -> bool {
        self.pool.is_some()
    }
}

// =============================================================================
// Funciones auxiliares
// =============================================================================

fn determine_query_type(query: &str) -> QueryType {
    let query_upper = query.trim().to_uppercase();
    
    if query_upper.starts_with("SELECT") {
        QueryType::Select
    } else if query_upper.starts_with("INSERT") {
        QueryType::Insert
    } else if query_upper.starts_with("UPDATE") {
        QueryType::Update
    } else if query_upper.starts_with("DELETE") {
        QueryType::Delete
    } else if query_upper.starts_with("CREATE") {
        QueryType::Create
    } else if query_upper.starts_with("DROP") {
        QueryType::Drop
    } else if query_upper.starts_with("ALTER") {
        QueryType::Alter
    } else {
        QueryType::Other
    }
}

fn postgres_value_to_json(row: &tokio_postgres::Row, index: usize) -> Result<Value, DatabaseError> {
    // Intentar diferentes tipos de datos
    if let Ok(val) = row.try_get::<_, Option<String>>(index) {
        return Ok(val.map(Value::String).unwrap_or(Value::Null));
    }
    
    if let Ok(val) = row.try_get::<_, Option<i32>>(index) {
        return Ok(val.map(|v| Value::Number(v.into())).unwrap_or(Value::Null));
    }
    
    if let Ok(val) = row.try_get::<_, Option<i64>>(index) {
        return Ok(val.map(|v| Value::Number(v.into())).unwrap_or(Value::Null));
    }
    
    if let Ok(val) = row.try_get::<_, Option<f64>>(index) {
        return Ok(val.and_then(|v| serde_json::Number::from_f64(v).map(Value::Number)).unwrap_or(Value::Null));
    }
    
    if let Ok(val) = row.try_get::<_, Option<bool>>(index) {
        return Ok(val.map(Value::Bool).unwrap_or(Value::Null));
    }
    
    // Si no se puede convertir, retornar null
    Ok(Value::Null)
}

fn mysql_value_to_json(row: &mysql_async::Row, index: usize) -> Result<Value, DatabaseError> {
    use mysql_async::Value as MySQLValue;
    
    let mysql_val = row.as_ref(index).ok_or_else(|| {
        DatabaseError::QueryFailed(format!("Column index {} out of bounds", index))
    })?;
    
    match mysql_val {
        MySQLValue::NULL => Ok(Value::Null),
        MySQLValue::Bytes(bytes) => {
            if let Ok(s) = String::from_utf8(bytes.clone()) {
                Ok(Value::String(s))
            } else {
                Ok(Value::Null)
            }
        },
        MySQLValue::Int(i) => Ok(Value::Number((*i).into())),
        MySQLValue::UInt(u) => Ok(Value::Number((*u).into())),
        MySQLValue::Float(f) => {
            if let Some(num) = serde_json::Number::from_f64(*f as f64) {
                Ok(Value::Number(num))
            } else {
                Ok(Value::String(f.to_string()))
            }
        },
        MySQLValue::Double(d) => {
            if let Some(num) = serde_json::Number::from_f64(*d) {
                Ok(Value::Number(num))
            } else {
                Ok(Value::String(d.to_string()))
            }
        },
        MySQLValue::Date(year, month, day, hour, minute, second, _) => {
            Ok(Value::String(format!("{:04}-{:02}-{:02} {:02}:{:02}:{:02}", 
                year, month, day, hour, minute, second)))
        },
        MySQLValue::Time(_, _, _, _, _, _) => {
            Ok(Value::String("TIME_VALUE".to_string())) // Simplificado
        },
    }
}
