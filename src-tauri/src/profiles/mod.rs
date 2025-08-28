// Sistema de Perfiles de Conexión para el Navegador de Pruebas Locales
// Gestiona múltiples conexiones con grupos, favoritos y configuraciones personalizadas

pub mod manager;

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use chrono::{DateTime, Utc};
use uuid::Uuid;

use crate::commands::{DatabaseType, ConnectionParams};

pub use manager::ProfileManager;

/// Perfil de conexión de base de datos
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionProfile {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub db_type: DatabaseType,
    pub connection_params: ConnectionParams,
    pub group_id: Option<String>,
    pub is_favorite: bool,
    pub color: Option<String>,
    pub icon: Option<String>,
    pub tags: Vec<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub last_used: Option<DateTime<Utc>>,
    pub use_count: u32,
    pub auto_connect: bool,
    pub read_only: bool,
    pub timeout_seconds: Option<u32>,
    pub max_connections: Option<u32>,
    pub custom_settings: HashMap<String, serde_json::Value>,
}

impl ConnectionProfile {
    pub fn new(name: String, db_type: DatabaseType, connection_params: ConnectionParams) -> Self {
        let now = Utc::now();
        Self {
            id: Uuid::new_v4().to_string(),
            name,
            description: None,
            db_type,
            connection_params,
            group_id: None,
            is_favorite: false,
            color: None,
            icon: None,
            tags: Vec::new(),
            created_at: now,
            updated_at: now,
            last_used: None,
            use_count: 0,
            auto_connect: false,
            read_only: false,
            timeout_seconds: None,
            max_connections: None,
            custom_settings: HashMap::new(),
        }
    }
    
    pub fn update_last_used(&mut self) {
        self.last_used = Some(Utc::now());
        self.updated_at = Utc::now();
        self.use_count += 1;
    }
    
    pub fn set_group(&mut self, group_id: Option<String>) {
        self.group_id = group_id;
        self.updated_at = Utc::now();
    }
    
    pub fn toggle_favorite(&mut self) {
        self.is_favorite = !self.is_favorite;
        self.updated_at = Utc::now();
    }
    
    pub fn add_tag(&mut self, tag: String) {
        if !self.tags.contains(&tag) {
            self.tags.push(tag);
            self.updated_at = Utc::now();
        }
    }
    
    pub fn remove_tag(&mut self, tag: &str) {
        self.tags.retain(|t| t != tag);
        self.updated_at = Utc::now();
    }
    
    pub fn set_custom_setting(&mut self, key: String, value: serde_json::Value) {
        self.custom_settings.insert(key, value);
        self.updated_at = Utc::now();
    }
}

/// Grupo de perfiles de conexión
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionGroup {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub color: Option<String>,
    pub icon: Option<String>,
    pub parent_id: Option<String>,
    pub sort_order: i32,
    pub is_expanded: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl ConnectionGroup {
    pub fn new(name: String) -> Self {
        let now = Utc::now();
        Self {
            id: Uuid::new_v4().to_string(),
            name,
            description: None,
            color: None,
            icon: None,
            parent_id: None,
            sort_order: 0,
            is_expanded: true,
            created_at: now,
            updated_at: now,
        }
    }
}

/// Configuración de exportación/importación
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProfileExportData {
    pub version: String,
    pub exported_at: DateTime<Utc>,
    pub profiles: Vec<ConnectionProfile>,
    pub groups: Vec<ConnectionGroup>,
    pub metadata: HashMap<String, serde_json::Value>,
}

/// Filtros para búsqueda de perfiles
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProfileFilter {
    pub search_term: Option<String>,
    pub db_types: Option<Vec<DatabaseType>>,
    pub group_ids: Option<Vec<String>>,
    pub tags: Option<Vec<String>>,
    pub is_favorite: Option<bool>,
    pub recently_used: Option<bool>,
    pub auto_connect: Option<bool>,
}

impl Default for ProfileFilter {
    fn default() -> Self {
        Self {
            search_term: None,
            db_types: None,
            group_ids: None,
            tags: None,
            is_favorite: None,
            recently_used: None,
            auto_connect: None,
        }
    }
}

/// Estadísticas de uso de perfiles
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProfileStats {
    pub total_profiles: usize,
    pub total_groups: usize,
    pub favorites_count: usize,
    pub most_used_profile: Option<String>,
    pub recently_used: Vec<String>,
    pub db_type_distribution: HashMap<DatabaseType, usize>,
    pub tags_usage: HashMap<String, usize>,
}

/// Errores del sistema de perfiles
#[derive(Debug, thiserror::Error)]
pub enum ProfileError {
    #[error("Perfil no encontrado: {0}")]
    ProfileNotFound(String),
    
    #[error("Grupo no encontrado: {0}")]
    GroupNotFound(String),
    
    #[error("Nombre de perfil duplicado: {0}")]
    DuplicateProfileName(String),
    
    #[error("Nombre de grupo duplicado: {0}")]
    DuplicateGroupName(String),
    
    #[error("Error de validación: {0}")]
    ValidationError(String),
    
    #[error("Error de serialización: {0}")]
    SerializationError(#[from] serde_json::Error),
    
    #[error("Error de IO: {0}")]
    IoError(#[from] std::io::Error),
    
    #[error("Referencia circular en grupos: {0}")]
    CircularReference(String),
    
    #[error("Grupo tiene perfiles asociados: {0}")]
    GroupHasProfiles(String),
}

/// Configuración del sistema de perfiles
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProfilesConfig {
    pub auto_backup: bool,
    pub backup_interval_hours: u32,
    pub max_backups: u32,
    pub auto_connect_on_startup: bool,
    pub remember_last_used: bool,
    pub encrypt_passwords: bool,
    pub default_timeout_seconds: u32,
    pub max_recent_profiles: usize,
}

impl Default for ProfilesConfig {
    fn default() -> Self {
        Self {
            auto_backup: true,
            backup_interval_hours: 24,
            max_backups: 10,
            auto_connect_on_startup: false,
            remember_last_used: true,
            encrypt_passwords: true,
            default_timeout_seconds: 30,
            max_recent_profiles: 10,
        }
    }
}

/// Resultado de validación de perfil
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProfileValidationResult {
    pub is_valid: bool,
    pub errors: Vec<String>,
    pub warnings: Vec<String>,
    pub suggestions: Vec<String>,
}

impl ProfileValidationResult {
    pub fn new() -> Self {
        Self {
            is_valid: true,
            errors: Vec::new(),
            warnings: Vec::new(),
            suggestions: Vec::new(),
        }
    }
    
    pub fn add_error(&mut self, error: String) {
        self.errors.push(error);
        self.is_valid = false;
    }
    
    pub fn add_warning(&mut self, warning: String) {
        self.warnings.push(warning);
    }
    
    pub fn add_suggestion(&mut self, suggestion: String) {
        self.suggestions.push(suggestion);
    }
}

/// Plantillas de perfiles predefinidas
pub struct ProfileTemplates;

impl ProfileTemplates {
    pub fn sqlite_local() -> ConnectionProfile {
        ConnectionProfile::new(
            "SQLite Local".to_string(),
            DatabaseType::SQLite,
            ConnectionParams {
                host: "".to_string(),
                port: 0,
                database: "./database.db".to_string(),
                username: None,
                password: None,
                ssl_mode: None,
                additional_params: HashMap::new(),
            }
        )
    }
    
    pub fn postgresql_local() -> ConnectionProfile {
        ConnectionProfile::new(
            "PostgreSQL Local".to_string(),
            DatabaseType::PostgreSQL,
            ConnectionParams {
                host: "localhost".to_string(),
                port: 5432,
                database: "postgres".to_string(),
                username: Some("postgres".to_string()),
                password: None,
                ssl_mode: None,
                additional_params: HashMap::new(),
            }
        )
    }
    
    pub fn mysql_local() -> ConnectionProfile {
        ConnectionProfile::new(
            "MySQL Local".to_string(),
            DatabaseType::MySQL,
            ConnectionParams {
                host: "localhost".to_string(),
                port: 3306,
                database: "mysql".to_string(),
                username: Some("root".to_string()),
                password: None,
                ssl_mode: None,
                additional_params: HashMap::new(),
            }
        )
    }
    
    pub fn get_all_templates() -> Vec<ConnectionProfile> {
        vec![
            Self::sqlite_local(),
            Self::postgresql_local(),
            Self::mysql_local(),
        ]
    }
}
