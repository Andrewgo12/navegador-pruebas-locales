// Configuración de ventanas para el Navegador de Pruebas Locales

use super::*;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Configuración global para la gestión de ventanas
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WindowConfig {
    /// Configuraciones por defecto para cada tipo de ventana
    pub default_configs: HashMap<WindowType, WindowTypeConfig>,
    
    /// Configuración general
    pub general: GeneralWindowConfig,
    
    /// Configuración de temas
    pub theme: WindowThemeConfig,
    
    /// Configuración de comportamiento
    pub behavior: WindowBehaviorConfig,
}

impl Default for WindowConfig {
    fn default() -> Self {
        let mut default_configs = HashMap::new();
        
        // Configurar cada tipo de ventana
        default_configs.insert(WindowType::Main, WindowTypeConfig {
            default_size: (1400.0, 900.0),
            min_size: (1000.0, 700.0),
            max_size: None,
            resizable: true,
            maximizable: true,
            minimizable: true,
            closable: true,
            center: true,
            always_on_top: false,
            decorations: true,
            transparent: false,
            visible: true,
            skip_taskbar: false,
            accept_first_mouse: false,
            title_bar_style: TitleBarStyle::Default,
        });
        
        default_configs.insert(WindowType::ProfileManager, WindowTypeConfig {
            default_size: (1000.0, 700.0),
            min_size: (800.0, 600.0),
            max_size: None,
            resizable: true,
            maximizable: true,
            minimizable: true,
            closable: true,
            center: true,
            always_on_top: false,
            decorations: true,
            transparent: false,
            visible: true,
            skip_taskbar: false,
            accept_first_mouse: false,
            title_bar_style: TitleBarStyle::Default,
        });
        
        default_configs.insert(WindowType::LogViewer, WindowTypeConfig {
            default_size: (1200.0, 800.0),
            min_size: (900.0, 650.0),
            max_size: None,
            resizable: true,
            maximizable: true,
            minimizable: true,
            closable: true,
            center: true,
            always_on_top: false,
            decorations: true,
            transparent: false,
            visible: true,
            skip_taskbar: false,
            accept_first_mouse: false,
            title_bar_style: TitleBarStyle::Default,
        });
        
        default_configs.insert(WindowType::SqlEditor, WindowTypeConfig {
            default_size: (1100.0, 750.0),
            min_size: (800.0, 600.0),
            max_size: None,
            resizable: true,
            maximizable: true,
            minimizable: true,
            closable: true,
            center: true,
            always_on_top: false,
            decorations: true,
            transparent: false,
            visible: true,
            skip_taskbar: false,
            accept_first_mouse: false,
            title_bar_style: TitleBarStyle::Default,
        });
        
        default_configs.insert(WindowType::DatabasePanel, WindowTypeConfig {
            default_size: (900.0, 600.0),
            min_size: (700.0, 500.0),
            max_size: None,
            resizable: true,
            maximizable: true,
            minimizable: true,
            closable: true,
            center: true,
            always_on_top: false,
            decorations: true,
            transparent: false,
            visible: true,
            skip_taskbar: false,
            accept_first_mouse: false,
            title_bar_style: TitleBarStyle::Default,
        });
        
        default_configs.insert(WindowType::Settings, WindowTypeConfig {
            default_size: (600.0, 500.0),
            min_size: (500.0, 400.0),
            max_size: Some((800.0, 700.0)),
            resizable: true,
            maximizable: false,
            minimizable: true,
            closable: true,
            center: true,
            always_on_top: false,
            decorations: true,
            transparent: false,
            visible: true,
            skip_taskbar: false,
            accept_first_mouse: false,
            title_bar_style: TitleBarStyle::Default,
        });
        
        default_configs.insert(WindowType::About, WindowTypeConfig {
            default_size: (400.0, 300.0),
            min_size: (350.0, 250.0),
            max_size: Some((500.0, 400.0)),
            resizable: false,
            maximizable: false,
            minimizable: false,
            closable: true,
            center: true,
            always_on_top: true,
            decorations: true,
            transparent: false,
            visible: true,
            skip_taskbar: true,
            accept_first_mouse: false,
            title_bar_style: TitleBarStyle::Default,
        });
        
        Self {
            default_configs,
            general: GeneralWindowConfig::default(),
            theme: WindowThemeConfig::default(),
            behavior: WindowBehaviorConfig::default(),
        }
    }
}

/// Configuración específica para un tipo de ventana
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WindowTypeConfig {
    pub default_size: (f64, f64),
    pub min_size: (f64, f64),
    pub max_size: Option<(f64, f64)>,
    pub resizable: bool,
    pub maximizable: bool,
    pub minimizable: bool,
    pub closable: bool,
    pub center: bool,
    pub always_on_top: bool,
    pub decorations: bool,
    pub transparent: bool,
    pub visible: bool,
    pub skip_taskbar: bool,
    pub accept_first_mouse: bool,
    pub title_bar_style: TitleBarStyle,
}

/// Configuración general de ventanas
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GeneralWindowConfig {
    /// Permitir múltiples instancias del mismo tipo de ventana
    pub allow_multiple_instances: HashMap<WindowType, bool>,
    
    /// Recordar posición y tamaño de ventanas
    pub remember_window_state: bool,
    
    /// Restaurar ventanas al iniciar
    pub restore_windows_on_startup: bool,
    
    /// Confirmar antes de cerrar ventanas
    pub confirm_close: HashMap<WindowType, bool>,
    
    /// Minimizar a la bandeja del sistema
    pub minimize_to_tray: bool,
    
    /// Cerrar a la bandeja del sistema
    pub close_to_tray: bool,
}

impl Default for GeneralWindowConfig {
    fn default() -> Self {
        let mut allow_multiple = HashMap::new();
        allow_multiple.insert(WindowType::Main, false);
        allow_multiple.insert(WindowType::ProfileManager, false);
        allow_multiple.insert(WindowType::LogViewer, false);
        allow_multiple.insert(WindowType::SqlEditor, true);
        allow_multiple.insert(WindowType::DatabasePanel, true);
        allow_multiple.insert(WindowType::Settings, false);
        allow_multiple.insert(WindowType::About, false);
        
        let mut confirm_close = HashMap::new();
        confirm_close.insert(WindowType::Main, true);
        confirm_close.insert(WindowType::ProfileManager, false);
        confirm_close.insert(WindowType::LogViewer, false);
        confirm_close.insert(WindowType::SqlEditor, true);
        confirm_close.insert(WindowType::DatabasePanel, false);
        confirm_close.insert(WindowType::Settings, false);
        confirm_close.insert(WindowType::About, false);
        
        Self {
            allow_multiple_instances: allow_multiple,
            remember_window_state: true,
            restore_windows_on_startup: false,
            confirm_close,
            minimize_to_tray: false,
            close_to_tray: false,
        }
    }
}

/// Configuración de tema para ventanas
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WindowThemeConfig {
    /// Tema por defecto
    pub default_theme: WindowTheme,
    
    /// Temas específicos por tipo de ventana
    pub window_themes: HashMap<WindowType, WindowTheme>,
    
    /// Seguir el tema del sistema
    pub follow_system_theme: bool,
    
    /// Transparencia de ventanas
    pub window_opacity: f64,
    
    /// Efectos visuales
    pub visual_effects: bool,
}

impl Default for WindowThemeConfig {
    fn default() -> Self {
        Self {
            default_theme: WindowTheme::Dark,
            window_themes: HashMap::new(),
            follow_system_theme: true,
            window_opacity: 1.0,
            visual_effects: true,
        }
    }
}

/// Configuración de comportamiento de ventanas
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WindowBehaviorConfig {
    /// Animaciones de ventanas
    pub enable_animations: bool,
    
    /// Duración de animaciones (ms)
    pub animation_duration: u32,
    
    /// Auto-enfoque de ventanas nuevas
    pub auto_focus_new_windows: bool,
    
    /// Mantener ventanas en primer plano
    pub keep_windows_on_top: bool,
    
    /// Agrupar ventanas en la barra de tareas
    pub group_windows_in_taskbar: bool,
    
    /// Mostrar ventanas en todos los escritorios virtuales
    pub show_on_all_workspaces: bool,
    
    /// Comportamiento al cerrar la última ventana
    pub close_behavior: CloseBehavior,
}

impl Default for WindowBehaviorConfig {
    fn default() -> Self {
        Self {
            enable_animations: true,
            animation_duration: 200,
            auto_focus_new_windows: true,
            keep_windows_on_top: false,
            group_windows_in_taskbar: true,
            show_on_all_workspaces: false,
            close_behavior: CloseBehavior::ExitApplication,
        }
    }
}

/// Temas disponibles para ventanas
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum WindowTheme {
    Light,
    Dark,
    Auto,
}

/// Estilos de barra de título
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TitleBarStyle {
    Default,
    Hidden,
    Transparent,
    Overlay,
}

/// Comportamiento al cerrar ventanas
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum CloseBehavior {
    ExitApplication,
    MinimizeToTray,
    HideWindow,
    AskUser,
}

impl WindowConfig {
    /// Obtiene la configuración para un tipo de ventana específico
    pub fn get_window_config(&self, window_type: &WindowType) -> Option<&WindowTypeConfig> {
        self.default_configs.get(window_type)
    }
    
    /// Actualiza la configuración para un tipo de ventana
    pub fn set_window_config(&mut self, window_type: WindowType, config: WindowTypeConfig) {
        self.default_configs.insert(window_type, config);
    }
    
    /// Verifica si se permiten múltiples instancias de un tipo de ventana
    pub fn allows_multiple_instances(&self, window_type: &WindowType) -> bool {
        self.general
            .allow_multiple_instances
            .get(window_type)
            .copied()
            .unwrap_or(false)
    }
    
    /// Verifica si se debe confirmar antes de cerrar una ventana
    pub fn should_confirm_close(&self, window_type: &WindowType) -> bool {
        self.general
            .confirm_close
            .get(window_type)
            .copied()
            .unwrap_or(false)
    }
    
    /// Obtiene el tema para un tipo de ventana
    pub fn get_window_theme(&self, window_type: &WindowType) -> WindowTheme {
        self.theme
            .window_themes
            .get(window_type)
            .copied()
            .unwrap_or(self.theme.default_theme)
    }
    
    /// Valida la configuración
    pub fn validate(&self) -> Result<(), WindowError> {
        // Validar tamaños de ventana
        for (window_type, config) in &self.default_configs {
            if config.default_size.0 <= 0.0 || config.default_size.1 <= 0.0 {
                return Err(WindowError::InvalidConfiguration(
                    format!("Tamaño por defecto inválido para {:?}", window_type),
                ));
            }
            
            if config.min_size.0 <= 0.0 || config.min_size.1 <= 0.0 {
                return Err(WindowError::InvalidConfiguration(
                    format!("Tamaño mínimo inválido para {:?}", window_type),
                ));
            }
            
            if let Some(max_size) = config.max_size {
                if max_size.0 < config.min_size.0 || max_size.1 < config.min_size.1 {
                    return Err(WindowError::InvalidConfiguration(
                        format!("Tamaño máximo menor que mínimo para {:?}", window_type),
                    ));
                }
            }
        }
        
        // Validar opacidad
        if self.theme.window_opacity < 0.0 || self.theme.window_opacity > 1.0 {
            return Err(WindowError::InvalidConfiguration(
                "La opacidad debe estar entre 0.0 y 1.0".to_string(),
            ));
        }
        
        Ok(())
    }
    
    /// Carga la configuración desde un archivo
    pub async fn load_from_file(path: &std::path::Path) -> Result<Self, WindowError> {
        let content = tokio::fs::read_to_string(path).await?;
        let config: WindowConfig = serde_json::from_str(&content)?;
        config.validate()?;
        Ok(config)
    }
    
    /// Guarda la configuración a un archivo
    pub async fn save_to_file(&self, path: &std::path::Path) -> Result<(), WindowError> {
        self.validate()?;
        let content = serde_json::to_string_pretty(self)?;
        tokio::fs::write(path, content).await?;
        Ok(())
    }
}
