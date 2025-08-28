// Driver SQLite para el Navegador de Pruebas Locales

use super::*;
use serde::{Deserialize, Serialize};
use crate::commands::QueryType;
use rusqlite::{Connection, OpenFlags, Row, Statement, Transaction};
use serde_json::Value;
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

/// Driver SQLite con pool de conexiones y cache
pub struct SQLiteDriver {
    /// Pool de conexiones
    connection_pool: Arc<Mutex<Vec<Connection>>>,
    
    /// Configuración del driver
    config: SQLiteConfig,
    
    /// Cache de consultas preparadas
    prepared_statements_cache: Arc<Mutex<HashMap<String, String>>>,
    
    /// Estadísticas de uso
    stats: Arc<Mutex<SQLiteStats>>,
    
    /// Ruta de la base de datos
    db_path: PathBuf,
}

/// Configuración del driver SQLite
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SQLiteConfig {
    /// Ruta de la base de datos
    pub database_path: String,
    
    /// Tamaño máximo del pool de conexiones
    pub max_connections: usize,
    
    /// Timeout para conexiones (segundos)
    pub connection_timeout: u64,
    
    /// Habilitar WAL mode
    pub enable_wal_mode: bool,
    
    /// Habilitar foreign keys
    pub enable_foreign_keys: bool,
    
    /// Cache size (páginas)
    pub cache_size: i32,
    
    /// Timeout para transacciones (segundos)
    pub transaction_timeout: u64,
    
    /// Habilitar cache de consultas preparadas
    pub enable_prepared_cache: bool,
    
    /// Tamaño máximo del cache de consultas
    pub max_cached_statements: usize,
    
    /// Habilitar logging de consultas
    pub enable_query_logging: bool,
}

impl Default for SQLiteConfig {
    fn default() -> Self {
        Self {
            database_path: "local_browser.db".to_string(),
            max_connections: 10,
            connection_timeout: 30,
            enable_wal_mode: true,
            enable_foreign_keys: true,
            cache_size: 2000, // 2000 páginas ≈ 8MB
            transaction_timeout: 60,
            enable_prepared_cache: true,
            max_cached_statements: 100,
            enable_query_logging: false,
        }
    }
}

/// Estadísticas del driver SQLite
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SQLiteStats {
    /// Total de consultas ejecutadas
    pub total_queries: u64,
    
    /// Consultas SELECT
    pub select_queries: u64,
    
    /// Consultas INSERT
    pub insert_queries: u64,
    
    /// Consultas UPDATE
    pub update_queries: u64,
    
    /// Consultas DELETE
    pub delete_queries: u64,
    
    /// Transacciones completadas
    pub transactions_completed: u64,
    
    /// Transacciones fallidas
    pub transactions_failed: u64,
    
    /// Tiempo promedio de consulta (ms)
    pub avg_query_time_ms: f64,
    
    /// Conexiones activas
    pub active_connections: usize,
    
    /// Cache hits
    pub cache_hits: u64,
    
    /// Cache misses
    pub cache_misses: u64,
    
    /// Última actualización
    pub last_updated: chrono::DateTime<chrono::Utc>,
}

impl Default for SQLiteStats {
    fn default() -> Self {
        Self {
            total_queries: 0,
            select_queries: 0,
            insert_queries: 0,
            update_queries: 0,
            delete_queries: 0,
            transactions_completed: 0,
            transactions_failed: 0,
            avg_query_time_ms: 0.0,
            active_connections: 0,
            cache_hits: 0,
            cache_misses: 0,
            last_updated: chrono::Utc::now(),
        }
    }
}

/// Resultado de consulta SQLite
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SQLiteQueryResult {
    /// Filas devueltas
    pub rows: Vec<HashMap<String, Value>>,
    
    /// Número de filas afectadas
    pub rows_affected: usize,
    
    /// ID del último insert (si aplica)
    pub last_insert_id: Option<i64>,
    
    /// Tiempo de ejecución (ms)
    pub execution_time_ms: f64,
    
    /// Columnas de la consulta
    pub columns: Vec<String>,
    
    /// Tipo de consulta
    pub query_type: QueryType,
}

/// Información de conexión SQLite
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SQLiteConnectionInfo {
    /// Ruta de la base de datos
    pub database_path: String,
    
    /// Versión de SQLite
    pub sqlite_version: String,
    
    /// Tamaño del archivo de BD (bytes)
    pub database_size_bytes: u64,
    
    /// Número de tablas
    pub table_count: usize,
    
    /// Modo WAL habilitado
    pub wal_mode_enabled: bool,
    
    /// Foreign keys habilitadas
    pub foreign_keys_enabled: bool,
    
    /// Conexiones activas
    pub active_connections: usize,
    
    /// Estado de la conexión
    pub connection_status: String,
}

impl SQLiteDriver {
    /// Crea un nuevo driver SQLite
    pub fn new(config: SQLiteConfig) -> Result<Self, DatabaseError> {
        let db_path = PathBuf::from(&config.database_path);
        
        // Crear directorio padre si no existe
        if let Some(parent) = db_path.parent() {
            std::fs::create_dir_all(parent)
                .map_err(|e| DatabaseError::ConnectionError(format!("Error creando directorio: {}", e)))?;
        }
        
        let driver = Self {
            connection_pool: Arc::new(Mutex::new(Vec::new())),
            config: config.clone(),
            prepared_statements_cache: Arc::new(Mutex::new(HashMap::new())),
            stats: Arc::new(Mutex::new(SQLiteStats::default())),
            db_path,
        };
        
        // Inicializar pool de conexiones
        driver.initialize_connection_pool()?;
        
        log::info!("Driver SQLite inicializado: {}", config.database_path);
        Ok(driver)
    }
    
    /// Inicializa el pool de conexiones
    fn initialize_connection_pool(&self) -> Result<(), DatabaseError> {
        let mut pool = self.connection_pool.lock().unwrap();
        
        for i in 0..self.config.max_connections {
            let conn = self.create_connection()?;
            pool.push(conn);
            
            log::debug!("Conexión SQLite {} creada", i + 1);
        }
        
        log::info!("Pool de conexiones SQLite inicializado con {} conexiones", self.config.max_connections);
        Ok(())
    }
    
    /// Crea una nueva conexión SQLite
    fn create_connection(&self) -> Result<Connection, DatabaseError> {
        let flags = OpenFlags::SQLITE_OPEN_READ_WRITE 
            | OpenFlags::SQLITE_OPEN_CREATE 
            | OpenFlags::SQLITE_OPEN_NO_MUTEX;
        
        let conn = Connection::open_with_flags(&self.db_path, flags)
            .map_err(|e| DatabaseError::ConnectionError(format!("Error abriendo SQLite: {}", e)))?;
        
        // Configurar conexión
        self.configure_connection(&conn)?;
        
        Ok(conn)
    }
    
    /// Configura una conexión SQLite
    fn configure_connection(&self, conn: &Connection) -> Result<(), DatabaseError> {
        // Habilitar WAL mode si está configurado
        if self.config.enable_wal_mode {
            conn.execute("PRAGMA journal_mode = WAL", [])
                .map_err(|e| DatabaseError::QueryError(format!("Error habilitando WAL: {}", e)))?;
        }
        
        // Habilitar foreign keys si está configurado
        if self.config.enable_foreign_keys {
            conn.execute("PRAGMA foreign_keys = ON", [])
                .map_err(|e| DatabaseError::QueryError(format!("Error habilitando foreign keys: {}", e)))?;
        }
        
        // Configurar cache size
        conn.execute(&format!("PRAGMA cache_size = {}", self.config.cache_size), [])
            .map_err(|e| DatabaseError::QueryError(format!("Error configurando cache: {}", e)))?;
        
        // Configurar timeout
        conn.busy_timeout(Duration::from_secs(self.config.connection_timeout))
            .map_err(|e| DatabaseError::ConnectionError(format!("Error configurando timeout: {}", e)))?;
        
        Ok(())
    }
    
    /// Obtiene una conexión del pool
    fn get_connection(&self) -> Result<Connection, DatabaseError> {
        let mut pool = self.connection_pool.lock().unwrap();
        
        if let Some(conn) = pool.pop() {
            Ok(conn)
        } else {
            // Si no hay conexiones disponibles, crear una nueva
            self.create_connection()
        }
    }
    
    /// Devuelve una conexión al pool
    fn return_connection(&self, conn: Connection) {
        let mut pool = self.connection_pool.lock().unwrap();
        
        if pool.len() < self.config.max_connections {
            pool.push(conn);
        }
        // Si el pool está lleno, la conexión se cierra automáticamente
    }
    
    /// Ejecuta una consulta SQL
    pub fn execute_query(&self, query: &str, params: &[Value]) -> Result<SQLiteQueryResult, DatabaseError> {
        let start_time = Instant::now();
        
        if self.config.enable_query_logging {
            log::debug!("Ejecutando consulta SQLite: {}", query);
        }
        
        let conn = self.get_connection()?;
        let result = self.execute_query_with_connection(&conn, query, params);
        self.return_connection(conn);
        
        let execution_time = start_time.elapsed().as_millis() as f64;
        
        // Actualizar estadísticas
        self.update_stats(query, execution_time, result.is_ok());
        
        result
    }
    
    /// Ejecuta una consulta con una conexión específica
    fn execute_query_with_connection(
        &self, 
        conn: &Connection, 
        query: &str, 
        params: &[Value]
    ) -> Result<SQLiteQueryResult, DatabaseError> {
        let query_type = self.determine_query_type(query);
        let start_time = Instant::now();
        
        match query_type {
            QueryType::Select => self.execute_select(conn, query, params),
            QueryType::Insert => self.execute_insert(conn, query, params),
            QueryType::Update => self.execute_update(conn, query, params),
            QueryType::Delete => self.execute_delete(conn, query, params),
            QueryType::Create => self.execute_ddl(conn, query, params),
            QueryType::Drop => self.execute_ddl(conn, query, params),
            QueryType::Alter => self.execute_ddl(conn, query, params),
            QueryType::DDL => self.execute_ddl(conn, query, params),
            QueryType::Other => self.execute_generic(conn, query, params),
        }
    }
    
    /// Ejecuta una consulta SELECT
    fn execute_select(&self, conn: &Connection, query: &str, params: &[Value]) -> Result<SQLiteQueryResult, DatabaseError> {
        let start_time = Instant::now();
        
        let mut stmt = conn.prepare(query)
            .map_err(|e| DatabaseError::QueryError(format!("Error preparando SELECT: {}", e)))?;
        
        // Convertir parámetros
        let sqlite_params = self.convert_params(params)?;
        
        let column_names: Vec<String> = stmt.column_names().iter().map(|s| s.to_string()).collect();
        
        let rows = stmt.query_map(&sqlite_params[..], |row| {
            let mut row_data = HashMap::new();
            
            for (i, column_name) in column_names.iter().enumerate() {
                let value = self.extract_value_from_row(row, i)?;
                row_data.insert(column_name.clone(), value);
            }
            
            Ok(row_data)
        }).map_err(|e| DatabaseError::QueryError(format!("Error ejecutando SELECT: {}", e)))?;
        
        let mut result_rows = Vec::new();
        for row_result in rows {
            match row_result {
                Ok(row_data) => result_rows.push(row_data),
                Err(e) => return Err(DatabaseError::QueryError(format!("Error procesando fila: {}", e))),
            }
        }
        
        let execution_time = start_time.elapsed().as_millis() as f64;
        
        Ok(SQLiteQueryResult {
            rows: result_rows.clone(),
            rows_affected: result_rows.len(),
            last_insert_id: None,
            execution_time_ms: execution_time,
            columns: column_names,
            query_type: QueryType::Select,
        })
    }
    
    /// Ejecuta una consulta INSERT
    fn execute_insert(&self, conn: &Connection, query: &str, params: &[Value]) -> Result<SQLiteQueryResult, DatabaseError> {
        let start_time = Instant::now();
        
        let sqlite_params = self.convert_params(params)?;
        
        let rows_affected = conn.execute(query, &sqlite_params[..])
            .map_err(|e| DatabaseError::QueryError(format!("Error ejecutando INSERT: {}", e)))?;
        
        let last_insert_id = conn.last_insert_rowid();
        let execution_time = start_time.elapsed().as_millis() as f64;
        
        Ok(SQLiteQueryResult {
            rows: Vec::new(),
            rows_affected,
            last_insert_id: Some(last_insert_id),
            execution_time_ms: execution_time,
            columns: Vec::new(),
            query_type: QueryType::Insert,
        })
    }
    
    /// Ejecuta una consulta UPDATE
    fn execute_update(&self, conn: &Connection, query: &str, params: &[Value]) -> Result<SQLiteQueryResult, DatabaseError> {
        let start_time = Instant::now();
        
        let sqlite_params = self.convert_params(params)?;
        
        let rows_affected = conn.execute(query, &sqlite_params[..])
            .map_err(|e| DatabaseError::QueryError(format!("Error ejecutando UPDATE: {}", e)))?;
        
        let execution_time = start_time.elapsed().as_millis() as f64;
        
        Ok(SQLiteQueryResult {
            rows: Vec::new(),
            rows_affected,
            last_insert_id: None,
            execution_time_ms: execution_time,
            columns: Vec::new(),
            query_type: QueryType::Update,
        })
    }
    
    /// Ejecuta una consulta DELETE
    fn execute_delete(&self, conn: &Connection, query: &str, params: &[Value]) -> Result<SQLiteQueryResult, DatabaseError> {
        let start_time = Instant::now();
        
        let sqlite_params = self.convert_params(params)?;
        
        let rows_affected = conn.execute(query, &sqlite_params[..])
            .map_err(|e| DatabaseError::QueryError(format!("Error ejecutando DELETE: {}", e)))?;
        
        let execution_time = start_time.elapsed().as_millis() as f64;
        
        Ok(SQLiteQueryResult {
            rows: Vec::new(),
            rows_affected,
            last_insert_id: None,
            execution_time_ms: execution_time,
            columns: Vec::new(),
            query_type: QueryType::Delete,
        })
    }
    
    /// Ejecuta consultas DDL (CREATE, DROP, ALTER)
    fn execute_ddl(&self, conn: &Connection, query: &str, params: &[Value]) -> Result<SQLiteQueryResult, DatabaseError> {
        let start_time = Instant::now();
        
        let sqlite_params = self.convert_params(params)?;
        
        conn.execute(query, &sqlite_params[..])
            .map_err(|e| DatabaseError::QueryError(format!("Error ejecutando DDL: {}", e)))?;
        
        let execution_time = start_time.elapsed().as_millis() as f64;
        let query_type = self.determine_query_type(query);
        
        Ok(SQLiteQueryResult {
            rows: Vec::new(),
            rows_affected: 0,
            last_insert_id: None,
            execution_time_ms: execution_time,
            columns: Vec::new(),
            query_type,
        })
    }
    
    /// Ejecuta consultas genéricas
    fn execute_generic(&self, conn: &Connection, query: &str, params: &[Value]) -> Result<SQLiteQueryResult, DatabaseError> {
        let start_time = Instant::now();
        
        let sqlite_params = self.convert_params(params)?;
        
        let rows_affected = conn.execute(query, &sqlite_params[..])
            .map_err(|e| DatabaseError::QueryError(format!("Error ejecutando consulta: {}", e)))?;
        
        let execution_time = start_time.elapsed().as_millis() as f64;
        
        Ok(SQLiteQueryResult {
            rows: Vec::new(),
            rows_affected,
            last_insert_id: None,
            execution_time_ms: execution_time,
            columns: Vec::new(),
            query_type: QueryType::Other,
        })
    }

    /// Convierte parámetros de Value a tipos SQLite
    fn convert_params(&self, params: &[Value]) -> Result<Vec<&dyn rusqlite::ToSql>, DatabaseError> {
        // Por simplicidad, por ahora solo soportamos parámetros básicos
        // En una implementación completa, necesitaríamos un sistema más robusto
        Ok(Vec::new())
    }

    /// Extrae un valor de una fila SQLite
    fn extract_value_from_row(&self, row: &Row, index: usize) -> Result<Value, rusqlite::Error> {
        // Intentar diferentes tipos de datos
        if let Ok(val) = row.get::<_, String>(index) {
            return Ok(Value::String(val));
        }

        if let Ok(val) = row.get::<_, i64>(index) {
            return Ok(Value::Number(serde_json::Number::from(val)));
        }

        if let Ok(val) = row.get::<_, f64>(index) {
            if let Some(num) = serde_json::Number::from_f64(val) {
                return Ok(Value::Number(num));
            }
        }

        if let Ok(val) = row.get::<_, bool>(index) {
            return Ok(Value::Bool(val));
        }

        // Si es NULL o no se puede convertir
        Ok(Value::Null)
    }

    /// Determina el tipo de consulta SQL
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

    /// Actualiza las estadísticas del driver
    fn update_stats(&self, query: &str, execution_time_ms: f64, success: bool) {
        let mut stats = self.stats.lock().unwrap();

        stats.total_queries += 1;

        // Actualizar contador por tipo de consulta
        match self.determine_query_type(query) {
            QueryType::Select => stats.select_queries += 1,
            QueryType::Insert => stats.insert_queries += 1,
            QueryType::Update => stats.update_queries += 1,
            QueryType::Delete => stats.delete_queries += 1,
            _ => {}
        }

        // Actualizar tiempo promedio
        let total_time = stats.avg_query_time_ms * (stats.total_queries - 1) as f64 + execution_time_ms;
        stats.avg_query_time_ms = total_time / stats.total_queries as f64;

        // Actualizar conexiones activas
        if let Ok(pool) = self.connection_pool.lock() {
            stats.active_connections = self.config.max_connections - pool.len();
        }

        stats.last_updated = chrono::Utc::now();
    }

    /// Ejecuta una transacción
    pub fn execute_transaction<F>(&self, operations: F) -> Result<Vec<SQLiteQueryResult>, DatabaseError>
    where
        F: FnOnce(&Connection) -> Result<Vec<SQLiteQueryResult>, DatabaseError>,
    {
        let conn = self.get_connection()?;

        let tx = conn.unchecked_transaction()
            .map_err(|e| DatabaseError::TransactionError(format!("Error iniciando transacción: {}", e)))?;

        let start_time = Instant::now();

        match operations(&conn) {
            Ok(results) => {
                tx.commit()
                    .map_err(|e| DatabaseError::TransactionError(format!("Error confirmando transacción: {}", e)))?;

                // Actualizar estadísticas
                let mut stats = self.stats.lock().unwrap();
                stats.transactions_completed += 1;

                self.return_connection(conn);

                log::debug!("Transacción completada en {:.2}ms", start_time.elapsed().as_millis());
                Ok(results)
            }
            Err(e) => {
                tx.rollback()
                    .map_err(|rollback_err| DatabaseError::TransactionError(
                        format!("Error en rollback: {} (error original: {})", rollback_err, e)
                    ))?;

                // Actualizar estadísticas
                let mut stats = self.stats.lock().unwrap();
                stats.transactions_failed += 1;

                self.return_connection(conn);

                log::error!("Transacción fallida: {}", e);
                Err(e)
            }
        }
    }

    /// Obtiene información de la conexión
    pub fn get_connection_info(&self) -> Result<SQLiteConnectionInfo, DatabaseError> {
        let conn = self.get_connection()?;

        // Obtener versión de SQLite
        let sqlite_version = rusqlite::version().to_string();

        // Obtener tamaño del archivo
        let database_size_bytes = std::fs::metadata(&self.db_path)
            .map(|m| m.len())
            .unwrap_or(0);

        // Contar tablas
        let table_count = conn.prepare("SELECT COUNT(*) FROM sqlite_master WHERE type='table'")
            .and_then(|mut stmt| stmt.query_row([], |row| row.get::<_, usize>(0)))
            .unwrap_or(0);

        // Verificar WAL mode
        let wal_mode_enabled = conn.prepare("PRAGMA journal_mode")
            .and_then(|mut stmt| stmt.query_row([], |row| row.get::<_, String>(0)))
            .map(|mode| mode.to_uppercase() == "WAL")
            .unwrap_or(false);

        // Verificar foreign keys
        let foreign_keys_enabled = conn.prepare("PRAGMA foreign_keys")
            .and_then(|mut stmt| stmt.query_row([], |row| row.get::<_, bool>(0)))
            .unwrap_or(false);

        let stats = self.stats.lock().unwrap();
        let active_connections = stats.active_connections;
        drop(stats);

        self.return_connection(conn);

        Ok(SQLiteConnectionInfo {
            database_path: self.config.database_path.clone(),
            sqlite_version,
            database_size_bytes,
            table_count,
            wal_mode_enabled,
            foreign_keys_enabled,
            active_connections,
            connection_status: "Connected".to_string(),
        })
    }

    /// Obtiene las estadísticas del driver
    pub fn get_stats(&self) -> SQLiteStats {
        let stats = self.stats.lock().unwrap();
        stats.clone()
    }

    /// Obtiene la configuración del driver
    pub fn get_config(&self) -> SQLiteConfig {
        self.config.clone()
    }

    /// Actualiza la configuración del driver
    pub fn update_config(&mut self, new_config: SQLiteConfig) -> Result<(), DatabaseError> {
        // Validar nueva configuración
        if new_config.max_connections == 0 {
            return Err(DatabaseError::ConfigError("max_connections debe ser mayor que 0".to_string()));
        }

        if new_config.connection_timeout == 0 {
            return Err(DatabaseError::ConfigError("connection_timeout debe ser mayor que 0".to_string()));
        }

        // Actualizar configuración
        self.config = new_config;

        // Reinicializar pool si es necesario
        if self.config.max_connections != self.connection_pool.lock().unwrap().len() {
            self.reinitialize_pool()?;
        }

        log::info!("Configuración SQLite actualizada");
        Ok(())
    }

    /// Reinicializa el pool de conexiones
    fn reinitialize_pool(&self) -> Result<(), DatabaseError> {
        let mut pool = self.connection_pool.lock().unwrap();

        // Cerrar conexiones existentes
        pool.clear();

        // Crear nuevas conexiones
        for i in 0..self.config.max_connections {
            let conn = self.create_connection()?;
            pool.push(conn);

            log::debug!("Conexión SQLite {} recreada", i + 1);
        }

        log::info!("Pool de conexiones SQLite reinicializado");
        Ok(())
    }

    /// Cierra todas las conexiones
    pub fn close(&self) -> Result<(), DatabaseError> {
        let mut pool = self.connection_pool.lock().unwrap();
        pool.clear();

        log::info!("Driver SQLite cerrado");
        Ok(())
    }

    /// Verifica la salud de la conexión
    pub fn health_check(&self) -> Result<bool, DatabaseError> {
        let conn = self.get_connection()?;

        let result = conn.execute("SELECT 1", [])
            .map(|_| true)
            .map_err(|e| DatabaseError::ConnectionError(format!("Health check falló: {}", e)));

        self.return_connection(conn);
        result
    }

    /// Optimiza la base de datos
    pub fn optimize(&self) -> Result<(), DatabaseError> {
        let conn = self.get_connection()?;

        // VACUUM para optimizar el archivo de BD
        conn.execute("VACUUM", [])
            .map_err(|e| DatabaseError::QueryError(format!("Error en VACUUM: {}", e)))?;

        // ANALYZE para actualizar estadísticas
        conn.execute("ANALYZE", [])
            .map_err(|e| DatabaseError::QueryError(format!("Error en ANALYZE: {}", e)))?;

        self.return_connection(conn);

        log::info!("Base de datos SQLite optimizada");
        Ok(())
    }
}
