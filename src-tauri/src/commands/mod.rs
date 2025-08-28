use serde::{Deserialize, Serialize};
use std::collections::HashMap;

// Re-exportar comandos de submódulos
pub mod browser;
pub mod browser_navigation;
pub mod config;
pub mod database;
pub mod download_manager;
pub mod file_system;
pub mod files;
pub mod logging;
pub mod native_browser;
pub mod network;
pub mod permissions;
pub mod profiles;
pub mod schema;
pub mod security;
pub mod security_policies;
pub mod sqlite;
pub mod system;
pub mod testing;
pub mod webview;
pub mod window;

// Re-exportar funciones de comandos
pub use browser::*;
pub use browser_navigation::*;
pub use config::*;
pub use database::*;
pub use download_manager::*;
pub use file_system::*;
pub use files::*;
pub use logging::*;
pub use native_browser::*;
pub use network::*;
pub use permissions::*;
pub use profiles::*;
pub use schema::*;
pub use security::*;
pub use security_policies::*;
pub use sqlite::*;
pub use system::*;
pub use testing::*;
pub use webview::*;
pub use window::*;

// Tipos comunes para comandos
#[derive(Debug, Serialize, Deserialize)]
pub struct CommandResult<T> {
    pub success: bool,
    pub data: Option<T>,
    pub error: Option<String>,
}

impl<T> CommandResult<T> {
    pub fn success(data: T) -> Self {
        Self {
            success: true,
            data: Some(data),
            error: None,
        }
    }

    pub fn error(message: String) -> Self {
        Self {
            success: false,
            data: None,
            error: Some(message),
        }
    }
}

// Tipos para parámetros de conexión
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionParams {
    pub host: String,
    pub port: u16,
    pub database: String,
    pub username: Option<String>,
    pub password: Option<String>,
    pub ssl_mode: Option<String>,
    pub additional_params: HashMap<String, String>,
}

// Tipos de base de datos soportados
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "lowercase")]
pub enum DatabaseType {
    SQLite,
    PostgreSQL,
    MySQL,
    SQLServer,
    Oracle,
    MongoDB,
    Redis,
    Cassandra,
}

impl std::fmt::Display for DatabaseType {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            DatabaseType::SQLite => write!(f, "SQLite"),
            DatabaseType::PostgreSQL => write!(f, "PostgreSQL"),
            DatabaseType::MySQL => write!(f, "MySQL"),
            DatabaseType::SQLServer => write!(f, "SQL Server"),
            DatabaseType::Oracle => write!(f, "Oracle"),
            DatabaseType::MongoDB => write!(f, "MongoDB"),
            DatabaseType::Redis => write!(f, "Redis"),
            DatabaseType::Cassandra => write!(f, "Cassandra"),
        }
    }
}

// Resultado de consultas SQL
#[derive(Debug, Serialize, Deserialize)]
pub struct QueryResult {
    pub columns: Vec<String>,
    pub rows: Vec<Vec<serde_json::Value>>,
    pub affected_rows: u64,
    pub execution_time_ms: u64,
    pub query_type: QueryType,
}

// Resultado de operaciones NoSQL
#[derive(Debug, Serialize, Deserialize)]
pub struct NoSQLResult {
    pub documents: Vec<serde_json::Value>,
    pub count: u64,
    pub execution_time_ms: u64,
    pub operation_type: String,
}

// Tipos de consulta
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum QueryType {
    Select,
    Insert,
    Update,
    Delete,
    Create,
    Drop,
    Alter,
    DDL,
    Other,
}

// Información de contenedores (tablas/colecciones)
#[derive(Debug, Serialize, Deserialize)]
pub struct ContainerInfo {
    pub name: String,
    pub container_type: ContainerType,
    pub row_count: Option<u64>,
    pub size_bytes: Option<u64>,
    pub schema: Option<serde_json::Value>,
    pub created_at: Option<String>,
}

// Tipos de contenedores
#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ContainerType {
    Table,
    View,
    Collection,
    Keyspace,
    Index,
}

// Información de base de datos
#[derive(Debug, Serialize, Deserialize)]
pub struct DatabaseInfo {
    pub name: String,
    pub version: String,
    pub db_type: DatabaseType,
    pub size_bytes: Option<u64>,
    pub connection_count: u32,
    pub uptime_seconds: Option<u64>,
}

// Perfil de conexión
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionProfile {
    pub id: String,
    pub name: String,
    pub database_type: DatabaseType,
    pub connection_params: ConnectionParams,
    pub created_at: String,
    pub last_connected: Option<String>,
    pub is_favorite: bool,
}

// Operación NoSQL
#[derive(Debug, Serialize, Deserialize)]
pub struct NoSQLOperation {
    pub operation_type: String,
    pub collection: Option<String>,
    pub query: serde_json::Value,
    pub options: Option<serde_json::Value>,
}

// Información del sistema
#[derive(Debug, Serialize, Deserialize)]
pub struct SystemInfo {
    pub platform: String,
    pub version: String,
    pub arch: String,
    pub rust_version: String,
    pub tauri_version: String,
}

// Configuración de la aplicación
#[derive(Debug, Serialize, Deserialize)]
pub struct AppConfig {
    pub version: String,
    pub ui: UiConfig,
    pub security: SecurityConfig,
    pub database: DatabaseConfig,
    pub performance: PerformanceConfig,
    pub profiles: Vec<ConnectionProfile>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct UiConfig {
    pub theme: String,
    pub show_dev_tools: bool,
    pub default_zoom: f64,
    pub show_bookmarks_bar: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SecurityConfig {
    pub allow_file_protocol: bool,
    pub allow_localhost: bool,
    pub block_external_domains: bool,
    pub enable_sandbox: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct DatabaseConfig {
    pub default_connection_timeout: u64,
    pub max_query_results: u64,
    pub enable_query_logging: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct PerformanceConfig {
    pub max_tabs: u32,
    pub enable_cache: bool,
    pub cache_size: String,
}

// Entrada de log
#[derive(Debug, Serialize, Deserialize)]
pub struct LogEntry {
    pub timestamp: String,
    pub level: String,
    pub message: String,
    pub module: Option<String>,
}

// Validación de URL
#[derive(Debug, Serialize, Deserialize)]
pub struct UrlValidation {
    pub is_valid: bool,
    pub normalized_url: String,
    pub error: Option<String>,
}

// Resultado de validación de seguridad
#[derive(Debug, Serialize, Deserialize)]
pub struct SecurityValidationResult {
    pub is_valid: bool,
    pub normalized_url: String,
    pub reason: Option<String>,
    pub threat_level: Option<String>,
}

// Estado de seguridad
#[derive(Debug, Serialize, Deserialize)]
pub struct SecurityStatus {
    pub enabled: bool,
    pub policies_active: u32,
    pub threats_detected: u32,
    pub last_scan: String,
}
