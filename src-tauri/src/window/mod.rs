// Módulo de gestión de ventanas para el Navegador de Pruebas Locales

use tauri::{AppHandle, Manager, Window, WebviewWindow};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

pub mod manager;
pub mod config;

pub use manager::WindowManager;
pub use config::WindowConfig;

/// Tipos de ventana disponibles en la aplicación
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum WindowType {
    Main,
    ProfileManager,
    LogViewer,
    SqlEditor,
    DatabasePanel,
    Settings,
    About,
}

impl WindowType {
    pub fn as_str(&self) -> &'static str {
        match self {
            WindowType::Main => "main",
            WindowType::ProfileManager => "profile-manager",
            WindowType::LogViewer => "log-viewer",
            WindowType::SqlEditor => "sql-editor",
            WindowType::DatabasePanel => "database-panel",
            WindowType::Settings => "settings",
            WindowType::About => "about",
        }
    }
    
    pub fn title(&self) -> &'static str {
        match self {
            WindowType::Main => "Navegador de Pruebas Locales",
            WindowType::ProfileManager => "Gestor de Perfiles",
            WindowType::LogViewer => "Visor de Logs",
            WindowType::SqlEditor => "Editor SQL",
            WindowType::DatabasePanel => "Panel de Base de Datos",
            WindowType::Settings => "Configuración",
            WindowType::About => "Acerca de",
        }
    }
    
    pub fn default_size(&self) -> (f64, f64) {
        match self {
            WindowType::Main => (1400.0, 900.0),
            WindowType::ProfileManager => (1000.0, 700.0),
            WindowType::LogViewer => (1200.0, 800.0),
            WindowType::SqlEditor => (1100.0, 750.0),
            WindowType::DatabasePanel => (900.0, 600.0),
            WindowType::Settings => (600.0, 500.0),
            WindowType::About => (400.0, 300.0),
        }
    }
    
    pub fn min_size(&self) -> (f64, f64) {
        match self {
            WindowType::Main => (1000.0, 700.0),
            WindowType::ProfileManager => (800.0, 600.0),
            WindowType::LogViewer => (900.0, 650.0),
            WindowType::SqlEditor => (800.0, 600.0),
            WindowType::DatabasePanel => (700.0, 500.0),
            WindowType::Settings => (500.0, 400.0),
            WindowType::About => (350.0, 250.0),
        }
    }
    
    pub fn is_resizable(&self) -> bool {
        match self {
            WindowType::About => false,
            _ => true,
        }
    }
    
    pub fn is_maximizable(&self) -> bool {
        match self {
            WindowType::About | WindowType::Settings => false,
            _ => true,
        }
    }
    
    pub fn default_url(&self) -> &'static str {
        match self {
            WindowType::Main => "index.html",
            WindowType::ProfileManager => "profile-manager.html",
            WindowType::LogViewer => "log-viewer.html",
            WindowType::SqlEditor => "sql-editor.html",
            WindowType::DatabasePanel => "database-panel.html",
            WindowType::Settings => "settings.html",
            WindowType::About => "about.html",
        }
    }
}

/// Estado de una ventana
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WindowState {
    pub window_type: WindowType,
    pub label: String,
    pub title: String,
    pub url: String,
    pub is_visible: bool,
    pub is_focused: bool,
    pub is_minimized: bool,
    pub is_maximized: bool,
    pub position: Option<(i32, i32)>,
    pub size: Option<(u32, u32)>,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub last_focused_at: Option<chrono::DateTime<chrono::Utc>>,
}

impl WindowState {
    pub fn new(window_type: WindowType, label: String, title: String, url: String) -> Self {
        Self {
            window_type,
            label,
            title,
            url,
            is_visible: true,
            is_focused: false,
            is_minimized: false,
            is_maximized: false,
            position: None,
            size: None,
            created_at: chrono::Utc::now(),
            last_focused_at: None,
        }
    }
    
    pub fn update_from_window(&mut self, _window: &WebviewWindow) -> Result<(), Box<dyn std::error::Error>> {
        // Por ahora, no actualizamos desde la ventana real
        // Esto se puede implementar más tarde con la API correcta
        Ok(())
    }
}

/// Errores relacionados con la gestión de ventanas
#[derive(Debug, thiserror::Error)]
pub enum WindowError {
    #[error("Ventana no encontrada: {0}")]
    WindowNotFound(String),
    
    #[error("Error de Tauri: {0}")]
    TauriError(#[from] tauri::Error),
    
    #[error("Tipo de ventana no válido: {0}")]
    InvalidWindowType(String),
    
    #[error("Configuración de ventana inválida: {0}")]
    InvalidConfiguration(String),
    
    #[error("Error de serialización: {0}")]
    SerializationError(#[from] serde_json::Error),
    
    #[error("Error de E/O: {0}")]
    IoError(#[from] std::io::Error),
}

/// Configuración para crear una nueva ventana
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateWindowOptions {
    pub window_type: WindowType,
    pub label: Option<String>,
    pub title: Option<String>,
    pub url: Option<String>,
    pub width: Option<f64>,
    pub height: Option<f64>,
    pub min_width: Option<f64>,
    pub min_height: Option<f64>,
    pub x: Option<f64>,
    pub y: Option<f64>,
    pub resizable: Option<bool>,
    pub maximizable: Option<bool>,
    pub minimizable: Option<bool>,
    pub closable: Option<bool>,
    pub center: Option<bool>,
    pub always_on_top: Option<bool>,
    pub decorations: Option<bool>,
    pub transparent: Option<bool>,
    pub visible: Option<bool>,
    pub parent: Option<String>,
}

impl Default for CreateWindowOptions {
    fn default() -> Self {
        Self {
            window_type: WindowType::Main,
            label: None,
            title: None,
            url: None,
            width: None,
            height: None,
            min_width: None,
            min_height: None,
            x: None,
            y: None,
            resizable: None,
            maximizable: None,
            minimizable: None,
            closable: None,
            center: None,
            always_on_top: None,
            decorations: None,
            transparent: None,
            visible: None,
            parent: None,
        }
    }
}

impl CreateWindowOptions {
    pub fn new(window_type: WindowType) -> Self {
        Self {
            window_type,
            ..Default::default()
        }
    }
    
    pub fn with_label(mut self, label: String) -> Self {
        self.label = Some(label);
        self
    }
    
    pub fn with_title(mut self, title: String) -> Self {
        self.title = Some(title);
        self
    }
    
    pub fn with_url(mut self, url: String) -> Self {
        self.url = Some(url);
        self
    }
    
    pub fn with_size(mut self, width: f64, height: f64) -> Self {
        self.width = Some(width);
        self.height = Some(height);
        self
    }
    
    pub fn with_position(mut self, x: f64, y: f64) -> Self {
        self.x = Some(x);
        self.y = Some(y);
        self
    }
    
    pub fn with_center(mut self, center: bool) -> Self {
        self.center = Some(center);
        self
    }
    
    pub fn with_resizable(mut self, resizable: bool) -> Self {
        self.resizable = Some(resizable);
        self
    }
    
    pub fn with_always_on_top(mut self, always_on_top: bool) -> Self {
        self.always_on_top = Some(always_on_top);
        self
    }
    
    pub fn with_parent(mut self, parent: String) -> Self {
        self.parent = Some(parent);
        self
    }
}

/// Eventos de ventana
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum WindowEvent {
    Created { label: String, window_type: WindowType },
    Closed { label: String, window_type: WindowType },
    Focused { label: String, window_type: WindowType },
    Blurred { label: String, window_type: WindowType },
    Moved { label: String, position: (i32, i32) },
    Resized { label: String, size: (u32, u32) },
    Minimized { label: String },
    Maximized { label: String },
    Restored { label: String },
}

/// Utilidades para trabajar con ventanas
pub struct WindowUtils;

impl WindowUtils {
    /// Genera un label único para una ventana
    pub fn generate_label(window_type: &WindowType) -> String {
        let timestamp = chrono::Utc::now().timestamp_millis();
        format!("{}-{}", window_type.as_str(), timestamp)
    }
    
    /// Valida si una URL es permitida para el navegador
    pub fn is_url_allowed(url: &str) -> bool {
        if url.starts_with("file://") {
            return true;
        }
        
        if url.starts_with("http://127.0.0.1") || url.starts_with("http://localhost") {
            return true;
        }
        
        if url.starts_with("https://127.0.0.1") || url.starts_with("https://localhost") {
            return true;
        }
        
        // URLs relativas para archivos locales
        if !url.contains("://") {
            return true;
        }
        
        false
    }
    
    /// Sanitiza una URL para uso seguro
    pub fn sanitize_url(url: &str) -> String {
        if Self::is_url_allowed(url) {
            url.to_string()
        } else {
            "about:blank".to_string()
        }
    }
    
    /// Calcula la posición centrada para una ventana
    pub fn calculate_center_position(
        window_size: (f64, f64),
        screen_size: Option<(f64, f64)>,
    ) -> (f64, f64) {
        let screen = screen_size.unwrap_or((1920.0, 1080.0));
        let x = (screen.0 - window_size.0) / 2.0;
        let y = (screen.1 - window_size.1) / 2.0;
        (x.max(0.0), y.max(0.0))
    }
    
    /// Valida las dimensiones de una ventana
    pub fn validate_window_size(
        width: f64,
        height: f64,
        min_size: Option<(f64, f64)>,
        max_size: Option<(f64, f64)>,
    ) -> Result<(f64, f64), WindowError> {
        let mut final_width = width;
        let mut final_height = height;
        
        if let Some((min_w, min_h)) = min_size {
            final_width = final_width.max(min_w);
            final_height = final_height.max(min_h);
        }
        
        if let Some((max_w, max_h)) = max_size {
            final_width = final_width.min(max_w);
            final_height = final_height.min(max_h);
        }
        
        if final_width <= 0.0 || final_height <= 0.0 {
            return Err(WindowError::InvalidConfiguration(
                "Las dimensiones de la ventana deben ser positivas".to_string(),
            ));
        }
        
        Ok((final_width, final_height))
    }
}
