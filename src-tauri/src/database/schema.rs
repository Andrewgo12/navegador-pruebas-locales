// Sistema de esquemas y migraciones para el Navegador de Pruebas Locales

use super::*;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Manager de esquemas de base de datos
pub struct SchemaManager {
    /// Driver SQLite
    sqlite_driver: SQLiteDriver,
    
    /// Versión actual del esquema
    current_version: u32,
    
    /// Migraciones disponibles
    migrations: Vec<Migration>,
}

/// Definición de una migración
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Migration {
    /// Versión de la migración
    pub version: u32,
    
    /// Nombre descriptivo
    pub name: String,
    
    /// Descripción de la migración
    pub description: String,
    
    /// SQL para aplicar la migración
    pub up_sql: String,
    
    /// SQL para revertir la migración
    pub down_sql: String,
    
    /// Timestamp de creación
    pub created_at: chrono::DateTime<chrono::Utc>,
}

/// Información de tabla
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TableInfo {
    /// Nombre de la tabla
    pub name: String,
    
    /// Descripción de la tabla
    pub description: String,
    
    /// Columnas de la tabla
    pub columns: Vec<ColumnInfo>,
    
    /// Índices de la tabla
    pub indexes: Vec<IndexInfo>,
    
    /// Claves foráneas
    pub foreign_keys: Vec<ForeignKeyInfo>,
}

/// Información de columna
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ColumnInfo {
    /// Nombre de la columna
    pub name: String,
    
    /// Tipo de datos
    pub data_type: String,
    
    /// Si es clave primaria
    pub is_primary_key: bool,
    
    /// Si permite NULL
    pub is_nullable: bool,
    
    /// Valor por defecto
    pub default_value: Option<String>,
    
    /// Descripción de la columna
    pub description: String,
}

/// Información de índice
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IndexInfo {
    /// Nombre del índice
    pub name: String,
    
    /// Columnas del índice
    pub columns: Vec<String>,
    
    /// Si es único
    pub is_unique: bool,
    
    /// Descripción del índice
    pub description: String,
}

/// Información de clave foránea
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ForeignKeyInfo {
    /// Nombre de la clave foránea
    pub name: String,
    
    /// Columna local
    pub local_column: String,
    
    /// Tabla referenciada
    pub foreign_table: String,
    
    /// Columna referenciada
    pub foreign_column: String,
    
    /// Acción en DELETE
    pub on_delete: String,
    
    /// Acción en UPDATE
    pub on_update: String,
}

impl SchemaManager {
    /// Crea un nuevo manager de esquemas
    pub fn new(sqlite_driver: SQLiteDriver) -> Self {
        Self {
            sqlite_driver,
            current_version: 0,
            migrations: Vec::new(),
        }
    }
    
    /// Inicializa el sistema de esquemas
    pub async fn initialize(&mut self) -> Result<(), DatabaseError> {
        log::info!("Inicializando SchemaManager");
        
        // Crear tabla de migraciones si no existe
        self.create_migrations_table().await?;
        
        // Cargar versión actual
        self.load_current_version().await?;
        
        // Cargar migraciones predefinidas
        self.load_predefined_migrations();
        
        log::info!("SchemaManager inicializado. Versión actual: {}", self.current_version);
        Ok(())
    }
    
    /// Crea la tabla de migraciones
    async fn create_migrations_table(&self) -> Result<(), DatabaseError> {
        let create_sql = r#"
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT,
                applied_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                execution_time_ms REAL
            )
        "#;
        
        self.sqlite_driver.execute_query(create_sql, &[])?;
        
        log::debug!("Tabla de migraciones creada/verificada");
        Ok(())
    }
    
    /// Carga la versión actual del esquema
    async fn load_current_version(&mut self) -> Result<(), DatabaseError> {
        let version_sql = "SELECT MAX(version) as current_version FROM schema_migrations";
        
        let result = self.sqlite_driver.execute_query(version_sql, &[])?;
        
        if let Some(row) = result.rows.first() {
            if let Some(version_value) = row.get("current_version") {
                if !version_value.is_null() {
                    self.current_version = version_value.as_u64().unwrap_or(0) as u32;
                }
            }
        }
        
        log::debug!("Versión actual del esquema: {}", self.current_version);
        Ok(())
    }
    
    /// Carga las migraciones predefinidas
    fn load_predefined_migrations(&mut self) {
        self.migrations = vec![
            // Migración 1: Tablas básicas del navegador
            Migration {
                version: 1,
                name: "create_browser_tables".to_string(),
                description: "Crear tablas básicas del navegador".to_string(),
                up_sql: r#"
                    -- Tabla de historial de navegación
                    CREATE TABLE navigation_history (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        tab_id TEXT NOT NULL,
                        url TEXT NOT NULL,
                        title TEXT,
                        visited_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        visit_count INTEGER DEFAULT 1,
                        favicon_url TEXT,
                        INDEX idx_tab_id (tab_id),
                        INDEX idx_visited_at (visited_at)
                    );
                    
                    -- Tabla de marcadores
                    CREATE TABLE bookmarks (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        title TEXT NOT NULL,
                        url TEXT NOT NULL UNIQUE,
                        description TEXT,
                        tags TEXT,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        is_favorite BOOLEAN DEFAULT FALSE,
                        INDEX idx_url (url),
                        INDEX idx_created_at (created_at)
                    );
                    
                    -- Tabla de pestañas
                    CREATE TABLE tabs (
                        id TEXT PRIMARY KEY,
                        title TEXT NOT NULL,
                        url TEXT NOT NULL,
                        is_active BOOLEAN DEFAULT FALSE,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        last_accessed DATETIME DEFAULT CURRENT_TIMESTAMP,
                        position INTEGER DEFAULT 0,
                        INDEX idx_created_at (created_at),
                        INDEX idx_last_accessed (last_accessed)
                    );
                "#.to_string(),
                down_sql: r#"
                    DROP TABLE IF EXISTS navigation_history;
                    DROP TABLE IF EXISTS bookmarks;
                    DROP TABLE IF EXISTS tabs;
                "#.to_string(),
                created_at: chrono::Utc::now(),
            },
            
            // Migración 2: Tablas de seguridad
            Migration {
                version: 2,
                name: "create_security_tables".to_string(),
                description: "Crear tablas de seguridad y logs".to_string(),
                up_sql: r#"
                    -- Tabla de logs de seguridad
                    CREATE TABLE security_logs (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        event_type TEXT NOT NULL,
                        severity TEXT NOT NULL,
                        message TEXT NOT NULL,
                        details TEXT,
                        tab_id TEXT,
                        url TEXT,
                        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                        INDEX idx_event_type (event_type),
                        INDEX idx_severity (severity),
                        INDEX idx_timestamp (timestamp)
                    );
                    
                    -- Tabla de configuraciones de seguridad
                    CREATE TABLE security_configs (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        config_key TEXT NOT NULL UNIQUE,
                        config_value TEXT NOT NULL,
                        description TEXT,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        INDEX idx_config_key (config_key)
                    );
                    
                    -- Tabla de violaciones de permisos
                    CREATE TABLE permission_violations (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        permission_type TEXT NOT NULL,
                        tab_id TEXT,
                        url TEXT,
                        blocked_reason TEXT,
                        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                        INDEX idx_permission_type (permission_type),
                        INDEX idx_timestamp (timestamp)
                    );
                "#.to_string(),
                down_sql: r#"
                    DROP TABLE IF EXISTS security_logs;
                    DROP TABLE IF EXISTS security_configs;
                    DROP TABLE IF EXISTS permission_violations;
                "#.to_string(),
                created_at: chrono::Utc::now(),
            },
            
            // Migración 3: Tablas de perfiles y configuración
            Migration {
                version: 3,
                name: "create_profile_tables".to_string(),
                description: "Crear tablas de perfiles de usuario".to_string(),
                up_sql: r#"
                    -- Tabla de perfiles
                    CREATE TABLE profiles (
                        id TEXT PRIMARY KEY,
                        name TEXT NOT NULL,
                        description TEXT,
                        is_default BOOLEAN DEFAULT FALSE,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        settings TEXT, -- JSON con configuraciones
                        INDEX idx_name (name),
                        INDEX idx_created_at (created_at)
                    );
                    
                    -- Tabla de configuraciones de aplicación
                    CREATE TABLE app_settings (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        profile_id TEXT,
                        setting_key TEXT NOT NULL,
                        setting_value TEXT NOT NULL,
                        setting_type TEXT DEFAULT 'string',
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
                        UNIQUE(profile_id, setting_key),
                        INDEX idx_profile_setting (profile_id, setting_key)
                    );
                "#.to_string(),
                down_sql: r#"
                    DROP TABLE IF EXISTS app_settings;
                    DROP TABLE IF EXISTS profiles;
                "#.to_string(),
                created_at: chrono::Utc::now(),
            },
            
            // Migración 4: Tablas de estadísticas y métricas
            Migration {
                version: 4,
                name: "create_metrics_tables".to_string(),
                description: "Crear tablas de estadísticas y métricas".to_string(),
                up_sql: r#"
                    -- Tabla de métricas de uso
                    CREATE TABLE usage_metrics (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        metric_name TEXT NOT NULL,
                        metric_value REAL NOT NULL,
                        metric_type TEXT DEFAULT 'counter',
                        tags TEXT, -- JSON con etiquetas adicionales
                        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                        INDEX idx_metric_name (metric_name),
                        INDEX idx_timestamp (timestamp)
                    );
                    
                    -- Tabla de sesiones
                    CREATE TABLE sessions (
                        id TEXT PRIMARY KEY,
                        profile_id TEXT,
                        started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        ended_at DATETIME,
                        duration_seconds INTEGER,
                        tabs_opened INTEGER DEFAULT 0,
                        pages_visited INTEGER DEFAULT 0,
                        FOREIGN KEY (profile_id) REFERENCES profiles(id),
                        INDEX idx_started_at (started_at),
                        INDEX idx_profile_id (profile_id)
                    );
                    
                    -- Tabla de errores y crashes
                    CREATE TABLE error_logs (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        error_type TEXT NOT NULL,
                        error_message TEXT NOT NULL,
                        stack_trace TEXT,
                        context TEXT, -- JSON con contexto adicional
                        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                        resolved BOOLEAN DEFAULT FALSE,
                        INDEX idx_error_type (error_type),
                        INDEX idx_timestamp (timestamp)
                    );
                "#.to_string(),
                down_sql: r#"
                    DROP TABLE IF EXISTS usage_metrics;
                    DROP TABLE IF EXISTS sessions;
                    DROP TABLE IF EXISTS error_logs;
                "#.to_string(),
                created_at: chrono::Utc::now(),
            },
        ];
        
        log::info!("Cargadas {} migraciones predefinidas", self.migrations.len());
    }
    
    /// Aplica todas las migraciones pendientes
    pub async fn migrate(&mut self) -> Result<Vec<u32>, DatabaseError> {
        log::info!("Iniciando migración desde versión {}", self.current_version);
        
        let mut applied_migrations = Vec::new();
        
        for migration in &self.migrations {
            if migration.version > self.current_version {
                log::info!("Aplicando migración {}: {}", migration.version, migration.name);
                
                let start_time = std::time::Instant::now();
                
                // Ejecutar migración en transacción
                self.sqlite_driver.execute_transaction(|_conn| {
                    // Ejecutar SQL de migración
                    let result = self.sqlite_driver.execute_query(&migration.up_sql, &[])?;
                    
                    // Registrar migración aplicada
                    let insert_sql = r#"
                        INSERT INTO schema_migrations (version, name, description, execution_time_ms)
                        VALUES (?, ?, ?, ?)
                    "#;
                    
                    let execution_time = start_time.elapsed().as_millis() as f64;
                    
                    self.sqlite_driver.execute_query(insert_sql, &[
                        serde_json::Value::Number(serde_json::Number::from(migration.version)),
                        serde_json::Value::String(migration.name.clone()),
                        serde_json::Value::String(migration.description.clone()),
                        serde_json::Value::Number(serde_json::Number::from_f64(execution_time).unwrap()),
                    ])?;
                    
                    Ok(vec![result])
                })?;
                
                applied_migrations.push(migration.version);
                self.current_version = migration.version;
                
                log::info!("Migración {} aplicada exitosamente en {:.2}ms", 
                          migration.version, start_time.elapsed().as_millis());
            }
        }
        
        if applied_migrations.is_empty() {
            log::info!("No hay migraciones pendientes");
        } else {
            log::info!("Aplicadas {} migraciones: {:?}", applied_migrations.len(), applied_migrations);
        }
        
        Ok(applied_migrations)
    }
    
    /// Revierte una migración específica
    pub async fn rollback(&mut self, target_version: u32) -> Result<Vec<u32>, DatabaseError> {
        log::info!("Iniciando rollback a versión {}", target_version);
        
        if target_version >= self.current_version {
            return Err(DatabaseError::ValidationError(
                "La versión objetivo debe ser menor que la versión actual".to_string()
            ));
        }
        
        let mut reverted_migrations = Vec::new();
        
        // Revertir migraciones en orden descendente
        for migration in self.migrations.iter().rev() {
            if migration.version > target_version && migration.version <= self.current_version {
                log::info!("Revirtiendo migración {}: {}", migration.version, migration.name);
                
                // Ejecutar rollback en transacción
                self.sqlite_driver.execute_transaction(|_conn| {
                    // Ejecutar SQL de rollback
                    self.sqlite_driver.execute_query(&migration.down_sql, &[])?;
                    
                    // Eliminar registro de migración
                    let delete_sql = "DELETE FROM schema_migrations WHERE version = ?";
                    self.sqlite_driver.execute_query(delete_sql, &[
                        serde_json::Value::Number(serde_json::Number::from(migration.version))
                    ])?;
                    
                    Ok(vec![])
                })?;
                
                reverted_migrations.push(migration.version);
                
                log::info!("Migración {} revertida exitosamente", migration.version);
            }
        }
        
        // Actualizar versión actual
        self.load_current_version().await?;
        
        log::info!("Rollback completado. Versión actual: {}", self.current_version);
        Ok(reverted_migrations)
    }
    
    /// Obtiene información de todas las tablas
    pub async fn get_tables_info(&self) -> Result<Vec<TableInfo>, DatabaseError> {
        let tables_sql = "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name";
        
        let result = self.sqlite_driver.execute_query(tables_sql, &[])?;
        
        let mut tables_info = Vec::new();
        
        for row in result.rows {
            if let Some(table_name) = row.get("name").and_then(|v| v.as_str()) {
                let table_info = self.get_table_info(table_name).await?;
                tables_info.push(table_info);
            }
        }
        
        Ok(tables_info)
    }
    
    /// Obtiene información de una tabla específica
    pub async fn get_table_info(&self, table_name: &str) -> Result<TableInfo, DatabaseError> {
        // Obtener información de columnas
        let columns_sql = format!("PRAGMA table_info({})", table_name);
        let columns_result = self.sqlite_driver.execute_query(&columns_sql, &[])?;
        
        let mut columns = Vec::new();
        for row in columns_result.rows {
            let column = ColumnInfo {
                name: row.get("name").and_then(|v| v.as_str()).unwrap_or("").to_string(),
                data_type: row.get("type").and_then(|v| v.as_str()).unwrap_or("").to_string(),
                is_primary_key: row.get("pk").and_then(|v| v.as_u64()).unwrap_or(0) > 0,
                is_nullable: row.get("notnull").and_then(|v| v.as_u64()).unwrap_or(0) == 0,
                default_value: row.get("dflt_value").and_then(|v| v.as_str()).map(|s| s.to_string()),
                description: "".to_string(), // SQLite no almacena descripciones de columnas
            };
            columns.push(column);
        }
        
        // Obtener información de índices
        let indexes_sql = format!("PRAGMA index_list({})", table_name);
        let indexes_result = self.sqlite_driver.execute_query(&indexes_sql, &[])?;
        
        let mut indexes = Vec::new();
        for row in indexes_result.rows {
            if let Some(index_name) = row.get("name").and_then(|v| v.as_str()) {
                let index_info_sql = format!("PRAGMA index_info({})", index_name);
                let index_info_result = self.sqlite_driver.execute_query(&index_info_sql, &[])?;
                
                let mut index_columns = Vec::new();
                for info_row in index_info_result.rows {
                    if let Some(col_name) = info_row.get("name").and_then(|v| v.as_str()) {
                        index_columns.push(col_name.to_string());
                    }
                }
                
                let index = IndexInfo {
                    name: index_name.to_string(),
                    columns: index_columns,
                    is_unique: row.get("unique").and_then(|v| v.as_u64()).unwrap_or(0) > 0,
                    description: "".to_string(),
                };
                indexes.push(index);
            }
        }
        
        // Obtener información de claves foráneas
        let fk_sql = format!("PRAGMA foreign_key_list({})", table_name);
        let fk_result = self.sqlite_driver.execute_query(&fk_sql, &[])?;
        
        let mut foreign_keys = Vec::new();
        for row in fk_result.rows {
            let fk = ForeignKeyInfo {
                name: format!("fk_{}_{}", table_name, row.get("id").and_then(|v| v.as_u64()).unwrap_or(0)),
                local_column: row.get("from").and_then(|v| v.as_str()).unwrap_or("").to_string(),
                foreign_table: row.get("table").and_then(|v| v.as_str()).unwrap_or("").to_string(),
                foreign_column: row.get("to").and_then(|v| v.as_str()).unwrap_or("").to_string(),
                on_delete: row.get("on_delete").and_then(|v| v.as_str()).unwrap_or("NO ACTION").to_string(),
                on_update: row.get("on_update").and_then(|v| v.as_str()).unwrap_or("NO ACTION").to_string(),
            };
            foreign_keys.push(fk);
        }
        
        Ok(TableInfo {
            name: table_name.to_string(),
            description: format!("Tabla {}", table_name),
            columns,
            indexes,
            foreign_keys,
        })
    }
    
    /// Obtiene el estado de las migraciones
    pub async fn get_migration_status(&self) -> Result<Vec<(u32, String, bool)>, DatabaseError> {
        let applied_sql = "SELECT version, name FROM schema_migrations ORDER BY version";
        let applied_result = self.sqlite_driver.execute_query(applied_sql, &[])?;
        
        let mut applied_versions = HashMap::new();
        for row in applied_result.rows {
            if let (Some(version), Some(name)) = (
                row.get("version").and_then(|v| v.as_u64()),
                row.get("name").and_then(|v| v.as_str())
            ) {
                applied_versions.insert(version as u32, name.to_string());
            }
        }
        
        let mut status = Vec::new();
        for migration in &self.migrations {
            let is_applied = applied_versions.contains_key(&migration.version);
            status.push((migration.version, migration.name.clone(), is_applied));
        }
        
        Ok(status)
    }
    
    /// Obtiene la versión actual del esquema
    pub fn get_current_version(&self) -> u32 {
        self.current_version
    }
    
    /// Obtiene todas las migraciones disponibles
    pub fn get_available_migrations(&self) -> &[Migration] {
        &self.migrations
    }
}
