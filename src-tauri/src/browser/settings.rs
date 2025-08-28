/**
 * Configuración del Navegador - Navegador de Pruebas Locales
 * Sistema de configuración avanzada como en navegadores modernos
 */

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrowserSettings {
    // General
    pub startup: StartupSettings,
    pub appearance: AppearanceSettings,
    pub privacy: PrivacySettings,
    pub security: SecuritySettings,
    pub advanced: AdvancedSettings,
    pub downloads: DownloadSettings,
    pub extensions: ExtensionSettings,
    pub developer: DeveloperSettings,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StartupSettings {
    pub restore_tabs: bool,
    pub startup_action: StartupAction,
    pub homepage: String,
    pub new_tab_page: String,
    pub show_home_button: bool,
    pub preload_pages: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum StartupAction {
    OpenHomepage,
    RestoreSession,
    OpenNewTab,
    OpenSpecificPages(Vec<String>),
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppearanceSettings {
    pub theme: Theme,
    pub custom_css: Option<String>,
    pub font_family: String,
    pub font_size: u8,
    pub zoom_level: f64,
    pub show_bookmarks_bar: bool,
    pub show_status_bar: bool,
    pub compact_mode: bool,
    pub animations_enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum Theme {
    Light,
    Dark,
    Auto,
    Custom(String),
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PrivacySettings {
    pub clear_data_on_exit: bool,
    pub clear_history_days: Option<u32>,
    pub clear_cookies_on_exit: bool,
    pub clear_cache_on_exit: bool,
    pub clear_downloads_on_exit: bool,
    pub block_third_party_cookies: bool,
    pub enable_do_not_track: bool,
    pub private_mode_default: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SecuritySettings {
    pub block_external_requests: bool,
    pub allowed_domains: Vec<String>,
    pub blocked_domains: Vec<String>,
    pub enable_content_security_policy: bool,
    pub block_mixed_content: bool,
    pub enable_strict_transport_security: bool,
    pub sandbox_mode: SandboxMode,
    pub javascript_enabled: bool,
    pub images_enabled: bool,
    pub plugins_enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SandboxMode {
    Disabled,
    Basic,
    Strict,
    Maximum,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AdvancedSettings {
    pub max_tabs: u32,
    pub max_history_entries: u32,
    pub max_cache_size_mb: u32,
    pub enable_hardware_acceleration: bool,
    pub enable_background_processing: bool,
    pub network_timeout_seconds: u32,
    pub user_agent: Option<String>,
    pub proxy_settings: Option<ProxySettings>,
    pub experimental_features: HashMap<String, bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProxySettings {
    pub proxy_type: ProxyType,
    pub host: String,
    pub port: u16,
    pub username: Option<String>,
    pub password: Option<String>,
    pub bypass_list: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ProxyType {
    None,
    Http,
    Https,
    Socks4,
    Socks5,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DownloadSettings {
    pub default_directory: PathBuf,
    pub ask_where_to_save: bool,
    pub max_concurrent_downloads: u8,
    pub max_download_size_mb: u32,
    pub auto_open_downloads: bool,
    pub scan_downloads_for_malware: bool,
    pub allowed_file_types: Vec<String>,
    pub blocked_file_types: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExtensionSettings {
    pub extensions_enabled: bool,
    pub auto_update_extensions: bool,
    pub allow_developer_mode: bool,
    pub extension_directory: PathBuf,
    pub max_extensions: u32,
    pub allowed_permissions: Vec<String>,
    pub blocked_permissions: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeveloperSettings {
    pub devtools_enabled: bool,
    pub console_logging: bool,
    pub network_logging: bool,
    pub performance_monitoring: bool,
    pub source_maps_enabled: bool,
    pub debug_mode: bool,
    pub verbose_logging: bool,
    pub experimental_apis: bool,
}

/// Manager de configuración del navegador
pub struct SettingsManager {
    settings: BrowserSettings,
    settings_file: PathBuf,
    watchers: HashMap<String, Box<dyn Fn(&BrowserSettings) + Send + Sync>>,
}

impl SettingsManager {
    pub fn new(settings_file: PathBuf) -> Self {
        Self {
            settings: BrowserSettings::default(),
            settings_file,
            watchers: HashMap::new(),
        }
    }

    /// Cargar configuración desde archivo
    pub async fn load_settings(&mut self) -> Result<(), String> {
        if self.settings_file.exists() {
            let content = tokio::fs::read_to_string(&self.settings_file).await
                .map_err(|e| format!("Error leyendo configuración: {}", e))?;
            
            self.settings = serde_json::from_str(&content)
                .map_err(|e| format!("Error parseando configuración: {}", e))?;
            
            log::info!("Configuración cargada desde: {:?}", self.settings_file);
        } else {
            // Crear configuración por defecto
            self.save_settings().await?;
            log::info!("Configuración por defecto creada");
        }
        
        Ok(())
    }

    /// Guardar configuración a archivo
    pub async fn save_settings(&self) -> Result<(), String> {
        // Crear directorio si no existe
        if let Some(parent) = self.settings_file.parent() {
            tokio::fs::create_dir_all(parent).await
                .map_err(|e| format!("Error creando directorio: {}", e))?;
        }

        let content = serde_json::to_string_pretty(&self.settings)
            .map_err(|e| format!("Error serializando configuración: {}", e))?;
        
        tokio::fs::write(&self.settings_file, content).await
            .map_err(|e| format!("Error guardando configuración: {}", e))?;
        
        log::info!("Configuración guardada en: {:?}", self.settings_file);
        Ok(())
    }

    /// Obtener configuración actual
    pub fn get_settings(&self) -> &BrowserSettings {
        &self.settings
    }

    /// Actualizar configuración
    pub async fn update_settings(&mut self, new_settings: BrowserSettings) -> Result<(), String> {
        self.settings = new_settings;
        self.save_settings().await?;
        
        // Notificar a watchers
        for (_, watcher) in &self.watchers {
            watcher(&self.settings);
        }
        
        Ok(())
    }

    /// Actualizar configuración parcial
    pub async fn update_partial_settings(&mut self, updates: serde_json::Value) -> Result<(), String> {
        // Merge con configuración actual
        let current_json = serde_json::to_value(&self.settings)
            .map_err(|e| format!("Error serializando configuración actual: {}", e))?;
        
        let merged = self.merge_json(current_json, updates);
        
        self.settings = serde_json::from_value(merged)
            .map_err(|e| format!("Error deserializando configuración actualizada: {}", e))?;
        
        self.save_settings().await?;
        
        // Notificar a watchers
        for (_, watcher) in &self.watchers {
            watcher(&self.settings);
        }
        
        Ok(())
    }

    /// Resetear a configuración por defecto
    pub async fn reset_to_defaults(&mut self) -> Result<(), String> {
        self.settings = BrowserSettings::default();
        self.save_settings().await?;
        
        // Notificar a watchers
        for (_, watcher) in &self.watchers {
            watcher(&self.settings);
        }
        
        log::info!("Configuración reseteada a valores por defecto");
        Ok(())
    }

    /// Exportar configuración
    pub fn export_settings(&self, format: &str) -> Result<String, String> {
        match format {
            "json" => {
                serde_json::to_string_pretty(&self.settings)
                    .map_err(|e| format!("Error exportando configuración: {}", e))
            },
            _ => Err("Formato de exportación no soportado".to_string())
        }
    }

    /// Importar configuración
    pub async fn import_settings(&mut self, content: &str, format: &str) -> Result<(), String> {
        let new_settings = match format {
            "json" => {
                serde_json::from_str(content)
                    .map_err(|e| format!("Error importando configuración: {}", e))?
            },
            _ => return Err("Formato de importación no soportado".to_string())
        };

        self.update_settings(new_settings).await?;
        log::info!("Configuración importada exitosamente");
        Ok(())
    }

    /// Validar configuración
    pub fn validate_settings(&self) -> Result<(), Vec<String>> {
        let mut errors = Vec::new();

        // Validar configuración general
        if self.settings.advanced.max_tabs == 0 {
            errors.push("El número máximo de pestañas debe ser mayor a 0".to_string());
        }

        if self.settings.advanced.max_tabs > 100 {
            errors.push("El número máximo de pestañas no puede ser mayor a 100".to_string());
        }

        if self.settings.appearance.zoom_level < 0.25 || self.settings.appearance.zoom_level > 5.0 {
            errors.push("El nivel de zoom debe estar entre 0.25 y 5.0".to_string());
        }

        // Validar directorios
        if !self.settings.downloads.default_directory.exists() {
            errors.push("El directorio de descargas no existe".to_string());
        }

        if !self.settings.extensions.extension_directory.exists() {
            errors.push("El directorio de extensiones no existe".to_string());
        }

        // Validar URLs
        if !self.is_valid_local_url(&self.settings.startup.homepage) {
            errors.push("La página de inicio debe ser una URL local válida".to_string());
        }

        if errors.is_empty() {
            Ok(())
        } else {
            Err(errors)
        }
    }

    // Métodos privados
    fn merge_json(&self, mut base: serde_json::Value, update: serde_json::Value) -> serde_json::Value {
        if let (Some(base_obj), Some(update_obj)) = (base.as_object_mut(), update.as_object()) {
            for (key, value) in update_obj {
                if let Some(base_value) = base_obj.get_mut(key) {
                    if base_value.is_object() && value.is_object() {
                        *base_value = self.merge_json(base_value.clone(), value.clone());
                    } else {
                        *base_value = value.clone();
                    }
                } else {
                    base_obj.insert(key.clone(), value.clone());
                }
            }
        }
        base
    }

    fn is_valid_local_url(&self, url: &str) -> bool {
        url.starts_with("http://localhost") ||
        url.starts_with("https://localhost") ||
        url.starts_with("http://127.0.0.1") ||
        url.starts_with("https://127.0.0.1") ||
        url.starts_with("file://") ||
        url == "about:blank"
    }
}

impl Default for BrowserSettings {
    fn default() -> Self {
        let download_dir = dirs::download_dir()
            .unwrap_or_else(|| std::env::current_dir().unwrap())
            .join("Navegador Pruebas Locales");

        let extensions_dir = dirs::data_dir()
            .unwrap_or_else(|| std::env::current_dir().unwrap())
            .join("Navegador Pruebas Locales")
            .join("extensions");

        Self {
            startup: StartupSettings {
                restore_tabs: true,
                startup_action: StartupAction::OpenHomepage,
                homepage: "http://localhost:3000".to_string(),
                new_tab_page: "about:blank".to_string(),
                show_home_button: true,
                preload_pages: false,
            },
            appearance: AppearanceSettings {
                theme: Theme::Dark,
                custom_css: None,
                font_family: "system-ui".to_string(),
                font_size: 14,
                zoom_level: 1.0,
                show_bookmarks_bar: true,
                show_status_bar: true,
                compact_mode: false,
                animations_enabled: true,
            },
            privacy: PrivacySettings {
                clear_data_on_exit: false,
                clear_history_days: Some(90),
                clear_cookies_on_exit: false,
                clear_cache_on_exit: false,
                clear_downloads_on_exit: false,
                block_third_party_cookies: true,
                enable_do_not_track: true,
                private_mode_default: false,
            },
            security: SecuritySettings {
                block_external_requests: true,
                allowed_domains: vec![
                    "localhost".to_string(),
                    "127.0.0.1".to_string(),
                ],
                blocked_domains: Vec::new(),
                enable_content_security_policy: true,
                block_mixed_content: true,
                enable_strict_transport_security: true,
                sandbox_mode: SandboxMode::Basic,
                javascript_enabled: true,
                images_enabled: true,
                plugins_enabled: false,
            },
            advanced: AdvancedSettings {
                max_tabs: 20,
                max_history_entries: 10000,
                max_cache_size_mb: 200,
                enable_hardware_acceleration: true,
                enable_background_processing: false,
                network_timeout_seconds: 30,
                user_agent: Some("Mozilla/5.0 (LocalTestBrowser/1.0.0) AppleWebKit/537.36".to_string()),
                proxy_settings: None,
                experimental_features: HashMap::new(),
            },
            downloads: DownloadSettings {
                default_directory: download_dir,
                ask_where_to_save: false,
                max_concurrent_downloads: 3,
                max_download_size_mb: 100,
                auto_open_downloads: false,
                scan_downloads_for_malware: false,
                allowed_file_types: vec![
                    "html".to_string(), "css".to_string(), "js".to_string(),
                    "json".to_string(), "xml".to_string(), "txt".to_string(),
                    "pdf".to_string(), "png".to_string(), "jpg".to_string(),
                    "gif".to_string(), "svg".to_string(), "ico".to_string(),
                ],
                blocked_file_types: vec![
                    "exe".to_string(), "bat".to_string(), "cmd".to_string(),
                    "scr".to_string(), "com".to_string(), "pif".to_string(),
                ],
            },
            extensions: ExtensionSettings {
                extensions_enabled: true,
                auto_update_extensions: false,
                allow_developer_mode: true,
                extension_directory: extensions_dir,
                max_extensions: 50,
                allowed_permissions: vec![
                    "storage".to_string(),
                    "tabs".to_string(),
                    "activeTab".to_string(),
                    "bookmarks".to_string(),
                    "history".to_string(),
                    "downloads".to_string(),
                    "notifications".to_string(),
                ],
                blocked_permissions: vec![
                    "webRequest".to_string(),
                    "webRequestBlocking".to_string(),
                    "proxy".to_string(),
                ],
            },
            developer: DeveloperSettings {
                devtools_enabled: true,
                console_logging: true,
                network_logging: true,
                performance_monitoring: true,
                source_maps_enabled: true,
                debug_mode: false,
                verbose_logging: false,
                experimental_apis: false,
            },
        }
    }
}

impl Default for SettingsManager {
    fn default() -> Self {
        let settings_file = dirs::config_dir()
            .unwrap_or_else(|| std::env::current_dir().unwrap())
            .join("Navegador Pruebas Locales")
            .join("settings.json");
        
        Self::new(settings_file)
    }
}
