// Módulo de gestión de WebView para el Navegador de Pruebas Locales

use tauri::{AppHandle, Manager, WebviewWindow, WebviewUrl, WebviewWindowBuilder};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use url::Url;

pub mod manager;
pub mod navigation;
pub mod security;
pub mod sandbox;

pub use manager::WebViewManager;
pub use navigation::{NavigationManager, NavigationEntry};
pub use security::SecurityManager as WebViewSecurityManager;
pub use sandbox::{SandboxManager, SandboxConfig, IsolatedProcess, SecurityPolicy};

/// Configuración del WebView
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WebViewConfig {
    /// Habilitar JavaScript
    pub javascript_enabled: bool,
    
    /// Habilitar DevTools
    pub devtools_enabled: bool,
    
    /// User Agent personalizado
    pub user_agent: Option<String>,
    
    /// Zoom por defecto
    pub default_zoom: f64,
    
    /// Habilitar zoom
    pub zoom_enabled: bool,
    
    /// Habilitar context menu
    pub context_menu_enabled: bool,
    
    /// Habilitar drag and drop
    pub drag_drop_enabled: bool,
    
    /// Directorio base para archivos locales
    pub local_base_directory: Option<PathBuf>,
    
    /// URLs permitidas (patrones)
    pub allowed_url_patterns: Vec<String>,
    
    /// Headers HTTP personalizados
    pub custom_headers: HashMap<String, String>,
    
    /// Configuración de seguridad
    pub security: WebViewSecurityConfig,
}

impl Default for WebViewConfig {
    fn default() -> Self {
        Self {
            javascript_enabled: true,
            devtools_enabled: false,
            user_agent: Some("LocalTestBrowser/1.0".to_string()),
            default_zoom: 1.0,
            zoom_enabled: true,
            context_menu_enabled: true,
            drag_drop_enabled: false,
            local_base_directory: None,
            allowed_url_patterns: vec![
                "file://*".to_string(),
                "http://127.0.0.1:*".to_string(),
                "http://localhost:*".to_string(),
                "https://127.0.0.1:*".to_string(),
                "https://localhost:*".to_string(),
            ],
            custom_headers: HashMap::new(),
            security: WebViewSecurityConfig::default(),
        }
    }
}

/// Configuración de seguridad del WebView
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WebViewSecurityConfig {
    /// Bloquear acceso a Internet
    pub block_internet_access: bool,
    
    /// Permitir solo localhost
    pub localhost_only: bool,
    
    /// Validar certificados SSL
    pub validate_ssl_certificates: bool,
    
    /// Bloquear contenido mixto
    pub block_mixed_content: bool,
    
    /// Habilitar CORS
    pub enable_cors: bool,
    
    /// Políticas de Content Security Policy
    pub csp_policies: Vec<String>,
    
    /// Bloquear popups
    pub block_popups: bool,
    
    /// Bloquear descargas
    pub block_downloads: bool,

    /// Habilitar sandbox por pestaña
    pub enable_tab_sandbox: bool,

    /// Aislar procesos por pestaña
    pub isolate_tab_processes: bool,

    /// Bloquear acceso al sistema de archivos
    pub block_file_system_access: bool,

    /// Bloquear APIs del navegador
    pub block_browser_apis: bool,

    /// Deshabilitar WebGL
    pub disable_webgl: bool,

    /// Deshabilitar WebRTC
    pub disable_webrtc: bool,

    /// Bloquear acceso a medios (cámara/micrófono)
    pub block_media_access: bool,

    /// Bloquear geolocalización
    pub block_geolocation: bool,

    /// Bloquear notificaciones
    pub block_notifications: bool,

    /// Bloquear almacenamiento local
    pub block_local_storage: bool,
}

impl Default for WebViewSecurityConfig {
    fn default() -> Self {
        Self {
            block_internet_access: true,
            localhost_only: true,
            validate_ssl_certificates: false, // Para localhost
            block_mixed_content: true,
            enable_cors: true,
            csp_policies: vec![
                "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:".to_string(),
                "connect-src 'self' ws://localhost:* ws://127.0.0.1:* http://localhost:* http://127.0.0.1:* https://localhost:* https://127.0.0.1:*".to_string(),
            ],
            block_popups: true,
            block_downloads: false,
            enable_tab_sandbox: true,
            isolate_tab_processes: true,
            block_file_system_access: false, // Permitir archivos locales
            block_browser_apis: true,
            disable_webgl: true,
            disable_webrtc: true,
            block_media_access: true,
            block_geolocation: true,
            block_notifications: true,
            block_local_storage: false, // Permitir para funcionalidad básica
        }
    }
}

/// Estado de navegación del WebView
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NavigationState {
    pub current_url: String,
    pub title: String,
    pub can_go_back: bool,
    pub can_go_forward: bool,
    pub is_loading: bool,
    pub load_progress: f64,
    pub favicon_url: Option<String>,
    pub last_updated: chrono::DateTime<chrono::Utc>,
}

impl Default for NavigationState {
    fn default() -> Self {
        Self {
            current_url: "about:blank".to_string(),
            title: "Nueva pestaña".to_string(),
            can_go_back: false,
            can_go_forward: false,
            is_loading: false,
            load_progress: 0.0,
            favicon_url: None,
            last_updated: chrono::Utc::now(),
        }
    }
}

/// Información de una pestaña del WebView
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TabInfo {
    pub id: String,
    pub label: String,
    pub navigation_state: NavigationState,
    pub config: WebViewConfig,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub last_accessed: chrono::DateTime<chrono::Utc>,
    pub is_active: bool,
    pub process_id: Option<String>,
}

impl TabInfo {
    pub fn new(id: String, label: String) -> Self {
        let now = chrono::Utc::now();
        Self {
            id,
            label,
            navigation_state: NavigationState::default(),
            config: WebViewConfig::default(),
            created_at: now,
            last_accessed: now,
            is_active: false,
            process_id: None,
        }
    }
}

/// Eventos del WebView
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum WebViewEvent {
    /// Navegación iniciada
    NavigationStarted {
        tab_id: String,
        url: String,
    },
    
    /// Navegación completada
    NavigationCompleted {
        tab_id: String,
        url: String,
        title: String,
    },
    
    /// Error de navegación
    NavigationError {
        tab_id: String,
        url: String,
        error: String,
    },
    
    /// Progreso de carga
    LoadProgress {
        tab_id: String,
        progress: f64,
    },
    
    /// Título actualizado
    TitleChanged {
        tab_id: String,
        title: String,
    },
    
    /// Favicon actualizado
    FaviconChanged {
        tab_id: String,
        favicon_url: String,
    },
    
    /// Nueva ventana solicitada
    NewWindowRequested {
        tab_id: String,
        url: String,
        target: String,
    },
    
    /// Descarga iniciada
    DownloadStarted {
        tab_id: String,
        url: String,
        filename: String,
    },
    
    /// Alerta de JavaScript
    JavaScriptAlert {
        tab_id: String,
        message: String,
    },
    
    /// Confirmación de JavaScript
    JavaScriptConfirm {
        tab_id: String,
        message: String,
    },
    
    /// Prompt de JavaScript
    JavaScriptPrompt {
        tab_id: String,
        message: String,
        default_value: String,
    },
}

/// Errores del WebView
#[derive(Debug, thiserror::Error)]
pub enum WebViewError {
    #[error("WebView no encontrado: {0}")]
    WebViewNotFound(String),
    
    #[error("URL no válida: {0}")]
    InvalidUrl(String),
    
    #[error("URL no permitida: {0}")]
    UrlNotAllowed(String),
    
    #[error("Error de navegación: {0}")]
    NavigationError(String),
    
    #[error("Error de Tauri: {0}")]
    TauriError(#[from] tauri::Error),
    
    #[error("Error de URL: {0}")]
    UrlError(#[from] url::ParseError),
    
    #[error("Error de serialización: {0}")]
    SerializationError(#[from] serde_json::Error),
    
    #[error("Error de E/O: {0}")]
    IoError(#[from] std::io::Error),
    
    #[error("Configuración inválida: {0}")]
    InvalidConfiguration(String),
    
    #[error("Operación no permitida: {0}")]
    OperationNotAllowed(String),

    #[error("Error de sandbox: {0}")]
    SandboxError(String),
}

/// Utilidades para el WebView
pub struct WebViewUtils;

impl WebViewUtils {
    /// Valida si una URL es permitida según la configuración
    pub fn is_url_allowed(url: &str, config: &WebViewConfig) -> bool {
        // Verificar patrones permitidos
        for pattern in &config.allowed_url_patterns {
            if Self::matches_pattern(url, pattern) {
                return true;
            }
        }
        
        false
    }
    
    /// Verifica si una URL coincide con un patrón
    fn matches_pattern(url: &str, pattern: &str) -> bool {
        if pattern.ends_with('*') {
            let prefix = &pattern[..pattern.len() - 1];
            url.starts_with(prefix)
        } else {
            url == pattern
        }
    }
    
    /// Sanitiza una URL para uso seguro
    pub fn sanitize_url(url: &str, config: &WebViewConfig) -> Result<String, WebViewError> {
        // Parsear URL
        let parsed_url = Url::parse(url).map_err(|_| WebViewError::InvalidUrl(url.to_string()))?;
        
        // Verificar si está permitida
        if !Self::is_url_allowed(url, config) {
            return Err(WebViewError::UrlNotAllowed(url.to_string()));
        }
        
        // Verificar restricciones de seguridad
        if config.security.block_internet_access {
            match parsed_url.scheme() {
                "http" | "https" => {
                    if let Some(host) = parsed_url.host_str() {
                        if !Self::is_localhost(host) {
                            return Err(WebViewError::UrlNotAllowed(
                                format!("Acceso a Internet bloqueado: {}", url)
                            ));
                        }
                    }
                }
                "file" => {
                    // Permitir archivos locales
                }
                _ => {
                    return Err(WebViewError::UrlNotAllowed(
                        format!("Esquema no permitido: {}", parsed_url.scheme())
                    ));
                }
            }
        }
        
        Ok(url.to_string())
    }
    
    /// Verifica si un host es localhost
    fn is_localhost(host: &str) -> bool {
        matches!(host, "localhost" | "127.0.0.1" | "::1" | "0.0.0.0")
    }
    
    /// Genera un ID único para una pestaña
    pub fn generate_tab_id() -> String {
        format!("tab-{}", uuid::Uuid::new_v4())
    }
    
    /// Convierte una ruta de archivo a URL file://
    pub fn file_path_to_url(path: &std::path::Path) -> Result<String, WebViewError> {
        let absolute_path = path.canonicalize()?;
        let url = format!("file://{}", absolute_path.display());
        Ok(url)
    }
    
    /// Extrae el nombre de archivo de una URL
    pub fn extract_filename_from_url(url: &str) -> Option<String> {
        if let Ok(parsed_url) = Url::parse(url) {
            if let Some(segments) = parsed_url.path_segments() {
                if let Some(filename) = segments.last() {
                    if !filename.is_empty() {
                        return Some(filename.to_string());
                    }
                }
            }
        }
        None
    }
    
    /// Valida la configuración del WebView
    pub fn validate_config(config: &WebViewConfig) -> Result<(), WebViewError> {
        // Validar zoom
        if config.default_zoom <= 0.0 || config.default_zoom > 5.0 {
            return Err(WebViewError::InvalidConfiguration(
                "El zoom debe estar entre 0.1 y 5.0".to_string()
            ));
        }
        
        // Validar patrones de URL
        for pattern in &config.allowed_url_patterns {
            if pattern.is_empty() {
                return Err(WebViewError::InvalidConfiguration(
                    "Los patrones de URL no pueden estar vacíos".to_string()
                ));
            }
        }
        
        // Validar directorio base
        if let Some(ref base_dir) = config.local_base_directory {
            if !base_dir.exists() {
                return Err(WebViewError::InvalidConfiguration(
                    format!("El directorio base no existe: {}", base_dir.display())
                ));
            }
        }
        
        Ok(())
    }
}
