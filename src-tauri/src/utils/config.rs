use crate::commands::{AppConfig, UiConfig, SecurityConfig, DatabaseConfig, PerformanceConfig};
use serde_json;
use std::fs;
use std::path::PathBuf;

/// Inicializa la configuración de la aplicación
pub fn init_config() -> Result<(), Box<dyn std::error::Error>> {
    let config_path = get_config_path()?;
    
    // Crear directorio de configuración si no existe
    if let Some(parent) = config_path.parent() {
        fs::create_dir_all(parent)?;
    }
    
    // Crear configuración por defecto si no existe
    if !config_path.exists() {
        let default_config = create_default_config();
        save_config(&default_config)?;
        log::info!("Configuración por defecto creada en: {:?}", config_path);
    }
    
    Ok(())
}

/// Carga la configuración desde el archivo
pub fn load_config() -> Result<AppConfig, Box<dyn std::error::Error>> {
    let config_path = get_config_path()?;
    
    if config_path.exists() {
        let content = fs::read_to_string(&config_path)?;
        let config: AppConfig = serde_json::from_str(&content)?;
        Ok(config)
    } else {
        Ok(create_default_config())
    }
}

/// Guarda la configuración al archivo
pub fn save_config(config: &AppConfig) -> Result<(), Box<dyn std::error::Error>> {
    let config_path = get_config_path()?;
    let content = serde_json::to_string_pretty(config)?;
    fs::write(&config_path, content)?;
    log::info!("Configuración guardada en: {:?}", config_path);
    Ok(())
}

/// Obtiene la ruta del archivo de configuración
fn get_config_path() -> Result<PathBuf, Box<dyn std::error::Error>> {
    let config_dir = dirs::config_dir()
        .ok_or("No se pudo obtener el directorio de configuración")?;
    
    let app_config_dir = config_dir.join("local-test-browser");
    Ok(app_config_dir.join("config.json"))
}

/// Crea la configuración por defecto
fn create_default_config() -> AppConfig {
    AppConfig {
        version: env!("CARGO_PKG_VERSION").to_string(),
        ui: UiConfig {
            theme: "light".to_string(),
            show_dev_tools: false,
            default_zoom: 1.0,
            show_bookmarks_bar: true,
        },
        security: SecurityConfig {
            allow_file_protocol: true,
            allow_localhost: true,
            block_external_domains: true,
            enable_sandbox: true,
        },
        database: DatabaseConfig {
            default_connection_timeout: 30,
            max_query_results: 1000,
            enable_query_logging: true,
        },
        performance: PerformanceConfig {
            max_tabs: 10,
            enable_cache: true,
            cache_size: "100MB".to_string(),
        },
        profiles: vec![
            // Perfil SQLite por defecto
            crate::commands::ConnectionProfile {
                id: uuid::Uuid::new_v4().to_string(),
                name: "SQLite Local".to_string(),
                database_type: crate::commands::DatabaseType::SQLite,
                connection_params: crate::commands::ConnectionParams {
                    host: "".to_string(),
                    port: 0,
                    database: "./test.db".to_string(),
                    username: None,
                    password: None,
                    ssl_mode: None,
                    additional_params: std::collections::HashMap::new(),
                },
                created_at: chrono::Utc::now().to_rfc3339(),
                last_connected: None,
                is_favorite: true,
            },
        ],
    }
}
