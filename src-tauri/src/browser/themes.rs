/**
 * Sistema de Temas - Navegador de Pruebas Locales
 * Personalización visual como en navegadores modernos
 */

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use chrono::{DateTime, Utc};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Theme {
    pub id: String,
    pub name: String,
    pub description: String,
    pub author: String,
    pub version: String,
    pub colors: ColorScheme,
    pub typography: Typography,
    pub layout: LayoutSettings,
    pub animations: AnimationSettings,
    pub custom_css: Option<String>,
    pub created_at: DateTime<Utc>,
    pub is_built_in: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ColorScheme {
    // Colores principales
    pub primary: String,
    pub primary_hover: String,
    pub secondary: String,
    pub accent: String,
    
    // Fondos
    pub bg_primary: String,
    pub bg_secondary: String,
    pub bg_tertiary: String,
    pub bg_input: String,
    pub bg_hover: String,
    pub bg_active: String,
    
    // Texto
    pub text_primary: String,
    pub text_secondary: String,
    pub text_muted: String,
    pub text_inverse: String,
    
    // Bordes
    pub border_color: String,
    pub border_focus: String,
    
    // Estados
    pub success_color: String,
    pub warning_color: String,
    pub error_color: String,
    pub info_color: String,
    
    // Fondos de estado
    pub success_bg: String,
    pub warning_bg: String,
    pub error_bg: String,
    pub info_bg: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Typography {
    pub font_family_primary: String,
    pub font_family_monospace: String,
    pub font_size_base: u8,
    pub font_size_small: u8,
    pub font_size_large: u8,
    pub line_height: f32,
    pub font_weight_normal: u16,
    pub font_weight_bold: u16,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LayoutSettings {
    pub border_radius: u8,
    pub spacing_small: u8,
    pub spacing_medium: u8,
    pub spacing_large: u8,
    pub toolbar_height: u8,
    pub tab_height: u8,
    pub sidebar_width: u16,
    pub compact_mode: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AnimationSettings {
    pub enabled: bool,
    pub duration_fast: u16, // ms
    pub duration_normal: u16, // ms
    pub duration_slow: u16, // ms
    pub easing: String,
    pub reduce_motion: bool,
}

/// Manager de temas
pub struct ThemeManager {
    themes: HashMap<String, Theme>,
    active_theme_id: String,
    themes_directory: PathBuf,
    custom_themes: HashMap<String, Theme>,
}

impl ThemeManager {
    pub fn new(themes_directory: PathBuf) -> Self {
        let mut manager = Self {
            themes: HashMap::new(),
            active_theme_id: "dark".to_string(),
            themes_directory,
            custom_themes: HashMap::new(),
        };

        manager.load_built_in_themes();
        manager
    }

    /// Cargar temas incorporados
    fn load_built_in_themes(&mut self) {
        // Tema Oscuro (por defecto)
        let dark_theme = Theme {
            id: "dark".to_string(),
            name: "Oscuro".to_string(),
            description: "Tema oscuro moderno para desarrollo".to_string(),
            author: "Navegador Team".to_string(),
            version: "1.0.0".to_string(),
            colors: ColorScheme {
                primary: "#0066cc".to_string(),
                primary_hover: "#0052a3".to_string(),
                secondary: "#404040".to_string(),
                accent: "#ff6b35".to_string(),
                bg_primary: "#1a1a1a".to_string(),
                bg_secondary: "#2d2d2d".to_string(),
                bg_tertiary: "#3d3d3d".to_string(),
                bg_input: "#2d2d2d".to_string(),
                bg_hover: "#404040".to_string(),
                bg_active: "#4d4d4d".to_string(),
                text_primary: "#ffffff".to_string(),
                text_secondary: "#cccccc".to_string(),
                text_muted: "#888888".to_string(),
                text_inverse: "#000000".to_string(),
                border_color: "#404040".to_string(),
                border_focus: "#0066cc".to_string(),
                success_color: "#00cc66".to_string(),
                warning_color: "#ff9900".to_string(),
                error_color: "#ff3333".to_string(),
                info_color: "#3399ff".to_string(),
                success_bg: "rgba(0, 204, 102, 0.1)".to_string(),
                warning_bg: "rgba(255, 153, 0, 0.1)".to_string(),
                error_bg: "rgba(255, 51, 51, 0.1)".to_string(),
                info_bg: "rgba(51, 153, 255, 0.1)".to_string(),
            },
            typography: Typography::default(),
            layout: LayoutSettings::default(),
            animations: AnimationSettings::default(),
            custom_css: None,
            created_at: Utc::now(),
            is_built_in: true,
        };

        // Tema Claro
        let light_theme = Theme {
            id: "light".to_string(),
            name: "Claro".to_string(),
            description: "Tema claro para uso diurno".to_string(),
            author: "Navegador Team".to_string(),
            version: "1.0.0".to_string(),
            colors: ColorScheme {
                primary: "#0066cc".to_string(),
                primary_hover: "#0052a3".to_string(),
                secondary: "#e0e0e0".to_string(),
                accent: "#ff6b35".to_string(),
                bg_primary: "#ffffff".to_string(),
                bg_secondary: "#f5f5f5".to_string(),
                bg_tertiary: "#e0e0e0".to_string(),
                bg_input: "#ffffff".to_string(),
                bg_hover: "#f0f0f0".to_string(),
                bg_active: "#e8e8e8".to_string(),
                text_primary: "#000000".to_string(),
                text_secondary: "#333333".to_string(),
                text_muted: "#666666".to_string(),
                text_inverse: "#ffffff".to_string(),
                border_color: "#d0d0d0".to_string(),
                border_focus: "#0066cc".to_string(),
                success_color: "#00aa44".to_string(),
                warning_color: "#ff8800".to_string(),
                error_color: "#cc0000".to_string(),
                info_color: "#0066cc".to_string(),
                success_bg: "rgba(0, 170, 68, 0.1)".to_string(),
                warning_bg: "rgba(255, 136, 0, 0.1)".to_string(),
                error_bg: "rgba(204, 0, 0, 0.1)".to_string(),
                info_bg: "rgba(0, 102, 204, 0.1)".to_string(),
            },
            typography: Typography::default(),
            layout: LayoutSettings::default(),
            animations: AnimationSettings::default(),
            custom_css: None,
            created_at: Utc::now(),
            is_built_in: true,
        };

        // Tema Opera GX Style
        let gx_theme = Theme {
            id: "opera-gx".to_string(),
            name: "Gaming Style".to_string(),
            description: "Tema inspirado en Opera GX para gamers".to_string(),
            author: "Navegador Team".to_string(),
            version: "1.0.0".to_string(),
            colors: ColorScheme {
                primary: "#ff1744".to_string(),
                primary_hover: "#d50000".to_string(),
                secondary: "#1a1a2e".to_string(),
                accent: "#00d4aa".to_string(),
                bg_primary: "#0f0f23".to_string(),
                bg_secondary: "#16213e".to_string(),
                bg_tertiary: "#1a1a2e".to_string(),
                bg_input: "#16213e".to_string(),
                bg_hover: "#1e2749".to_string(),
                bg_active: "#252d54".to_string(),
                text_primary: "#ffffff".to_string(),
                text_secondary: "#b8c5d6".to_string(),
                text_muted: "#7a8499".to_string(),
                text_inverse: "#000000".to_string(),
                border_color: "#2a3441".to_string(),
                border_focus: "#ff1744".to_string(),
                success_color: "#00d4aa".to_string(),
                warning_color: "#ffab00".to_string(),
                error_color: "#ff1744".to_string(),
                info_color: "#2196f3".to_string(),
                success_bg: "rgba(0, 212, 170, 0.1)".to_string(),
                warning_bg: "rgba(255, 171, 0, 0.1)".to_string(),
                error_bg: "rgba(255, 23, 68, 0.1)".to_string(),
                info_bg: "rgba(33, 150, 243, 0.1)".to_string(),
            },
            typography: Typography::default(),
            layout: LayoutSettings::default(),
            animations: AnimationSettings {
                enabled: true,
                duration_fast: 150,
                duration_normal: 250,
                duration_slow: 400,
                easing: "cubic-bezier(0.4, 0, 0.2, 1)".to_string(),
                reduce_motion: false,
            },
            custom_css: Some(r#"
                .tab {
                    background: linear-gradient(135deg, #16213e 0%, #1a1a2e 100%);
                    border: 1px solid #ff1744;
                }
                .tab.active {
                    background: linear-gradient(135deg, #ff1744 0%, #d50000 100%);
                    color: white;
                }
                .browser-toolbar {
                    background: linear-gradient(90deg, #0f0f23 0%, #16213e 100%);
                }
            "#.to_string()),
            created_at: Utc::now(),
            is_built_in: true,
        };

        self.themes.insert("dark".to_string(), dark_theme);
        self.themes.insert("light".to_string(), light_theme);
        self.themes.insert("opera-gx".to_string(), gx_theme);
    }

    /// Obtener tema activo
    pub fn get_active_theme(&self) -> Option<&Theme> {
        self.themes.get(&self.active_theme_id)
    }

    /// Establecer tema activo
    pub fn set_active_theme(&mut self, theme_id: &str) -> Result<(), String> {
        if self.themes.contains_key(theme_id) {
            self.active_theme_id = theme_id.to_string();
            log::info!("Tema activo cambiado a: {}", theme_id);
            Ok(())
        } else {
            Err("Tema no encontrado".to_string())
        }
    }

    /// Obtener todos los temas
    pub fn get_all_themes(&self) -> Vec<&Theme> {
        self.themes.values().collect()
    }

    /// Instalar tema personalizado
    pub async fn install_custom_theme(&mut self, theme_file: &PathBuf) -> Result<String, String> {
        let content = tokio::fs::read_to_string(theme_file).await
            .map_err(|e| format!("Error leyendo archivo de tema: {}", e))?;

        let theme: Theme = serde_json::from_str(&content)
            .map_err(|e| format!("Error parseando tema: {}", e))?;

        // Validar tema
        self.validate_theme(&theme)?;

        // Instalar tema
        let theme_id = theme.id.clone();
        self.themes.insert(theme_id.clone(), theme);

        log::info!("Tema personalizado instalado: {}", theme_id);
        Ok(theme_id)
    }

    /// Crear tema personalizado
    pub fn create_custom_theme(&mut self, name: String, base_theme_id: &str, customizations: ThemeCustomizations) -> Result<String, String> {
        let base_theme = self.themes.get(base_theme_id)
            .ok_or("Tema base no encontrado")?
            .clone();

        let id = uuid::Uuid::new_v4().to_string();
        let mut custom_theme = base_theme;
        
        // Aplicar personalizaciones
        custom_theme.id = id.clone();
        custom_theme.name = name;
        custom_theme.author = "Usuario".to_string();
        custom_theme.created_at = Utc::now();
        custom_theme.is_built_in = false;

        // Aplicar colores personalizados
        if let Some(colors) = customizations.colors {
            self.apply_color_customizations(&mut custom_theme.colors, colors);
        }

        // Aplicar tipografía personalizada
        if let Some(typography) = customizations.typography {
            self.apply_typography_customizations(&mut custom_theme.typography, typography);
        }

        // Aplicar CSS personalizado
        if let Some(css) = customizations.custom_css {
            custom_theme.custom_css = Some(css);
        }

        self.themes.insert(id.clone(), custom_theme);
        log::info!("Tema personalizado creado: {}", id);
        Ok(id)
    }

    /// Exportar tema
    pub fn export_theme(&self, theme_id: &str) -> Result<String, String> {
        if let Some(theme) = self.themes.get(theme_id) {
            serde_json::to_string_pretty(theme)
                .map_err(|e| format!("Error exportando tema: {}", e))
        } else {
            Err("Tema no encontrado".to_string())
        }
    }

    /// Generar CSS para tema
    pub fn generate_theme_css(&self, theme_id: &str) -> Result<String, String> {
        let theme = self.themes.get(theme_id)
            .ok_or("Tema no encontrado")?;

        let mut css = String::new();

        // Variables CSS
        css.push_str(":root {\n");
        css.push_str(&format!("  --primary-color: {};\n", theme.colors.primary));
        css.push_str(&format!("  --primary-hover: {};\n", theme.colors.primary_hover));
        css.push_str(&format!("  --secondary-color: {};\n", theme.colors.secondary));
        css.push_str(&format!("  --accent-color: {};\n", theme.colors.accent));
        css.push_str(&format!("  --bg-primary: {};\n", theme.colors.bg_primary));
        css.push_str(&format!("  --bg-secondary: {};\n", theme.colors.bg_secondary));
        css.push_str(&format!("  --bg-tertiary: {};\n", theme.colors.bg_tertiary));
        css.push_str(&format!("  --bg-input: {};\n", theme.colors.bg_input));
        css.push_str(&format!("  --bg-hover: {};\n", theme.colors.bg_hover));
        css.push_str(&format!("  --bg-active: {};\n", theme.colors.bg_active));
        css.push_str(&format!("  --text-primary: {};\n", theme.colors.text_primary));
        css.push_str(&format!("  --text-secondary: {};\n", theme.colors.text_secondary));
        css.push_str(&format!("  --text-muted: {};\n", theme.colors.text_muted));
        css.push_str(&format!("  --text-inverse: {};\n", theme.colors.text_inverse));
        css.push_str(&format!("  --border-color: {};\n", theme.colors.border_color));
        css.push_str(&format!("  --border-focus: {};\n", theme.colors.border_focus));
        css.push_str(&format!("  --success-color: {};\n", theme.colors.success_color));
        css.push_str(&format!("  --warning-color: {};\n", theme.colors.warning_color));
        css.push_str(&format!("  --error-color: {};\n", theme.colors.error_color));
        css.push_str(&format!("  --info-color: {};\n", theme.colors.info_color));
        css.push_str(&format!("  --success-bg: {};\n", theme.colors.success_bg));
        css.push_str(&format!("  --warning-bg: {};\n", theme.colors.warning_bg));
        css.push_str(&format!("  --error-bg: {};\n", theme.colors.error_bg));
        css.push_str(&format!("  --info-bg: {};\n", theme.colors.info_bg));

        // Tipografía
        css.push_str(&format!("  --font-family-primary: {};\n", theme.typography.font_family_primary));
        css.push_str(&format!("  --font-family-monospace: {};\n", theme.typography.font_family_monospace));
        css.push_str(&format!("  --font-size-base: {}px;\n", theme.typography.font_size_base));
        css.push_str(&format!("  --font-size-small: {}px;\n", theme.typography.font_size_small));
        css.push_str(&format!("  --font-size-large: {}px;\n", theme.typography.font_size_large));
        css.push_str(&format!("  --line-height: {};\n", theme.typography.line_height));

        // Layout
        css.push_str(&format!("  --border-radius: {}px;\n", theme.layout.border_radius));
        css.push_str(&format!("  --spacing-small: {}px;\n", theme.layout.spacing_small));
        css.push_str(&format!("  --spacing-medium: {}px;\n", theme.layout.spacing_medium));
        css.push_str(&format!("  --spacing-large: {}px;\n", theme.layout.spacing_large));
        css.push_str(&format!("  --toolbar-height: {}px;\n", theme.layout.toolbar_height));
        css.push_str(&format!("  --tab-height: {}px;\n", theme.layout.tab_height));
        css.push_str(&format!("  --sidebar-width: {}px;\n", theme.layout.sidebar_width));

        // Animaciones
        if theme.animations.enabled {
            css.push_str(&format!("  --animation-duration-fast: {}ms;\n", theme.animations.duration_fast));
            css.push_str(&format!("  --animation-duration-normal: {}ms;\n", theme.animations.duration_normal));
            css.push_str(&format!("  --animation-duration-slow: {}ms;\n", theme.animations.duration_slow));
            css.push_str(&format!("  --animation-easing: {};\n", theme.animations.easing));
        } else {
            css.push_str("  --animation-duration-fast: 0ms;\n");
            css.push_str("  --animation-duration-normal: 0ms;\n");
            css.push_str("  --animation-duration-slow: 0ms;\n");
        }

        css.push_str("}\n\n");

        // CSS personalizado
        if let Some(custom_css) = &theme.custom_css {
            css.push_str(custom_css);
            css.push_str("\n");
        }

        Ok(css)
    }

    /// Validar tema
    fn validate_theme(&self, theme: &Theme) -> Result<(), String> {
        // Validar ID único
        if self.themes.contains_key(&theme.id) {
            return Err("Ya existe un tema con ese ID".to_string());
        }

        // Validar colores (formato hex)
        let colors = [
            &theme.colors.primary,
            &theme.colors.bg_primary,
            &theme.colors.text_primary,
        ];

        for color in colors {
            if !self.is_valid_color(color) {
                return Err(format!("Color inválido: {}", color));
            }
        }

        Ok(())
    }

    fn is_valid_color(&self, color: &str) -> bool {
        // Validación básica de colores CSS
        color.starts_with('#') && color.len() == 7 ||
        color.starts_with("rgb") ||
        color.starts_with("rgba") ||
        color.starts_with("hsl") ||
        color.starts_with("hsla")
    }

    fn apply_color_customizations(&self, colors: &mut ColorScheme, customizations: HashMap<String, String>) {
        for (key, value) in customizations {
            match key.as_str() {
                "primary" => colors.primary = value,
                "bg_primary" => colors.bg_primary = value,
                "text_primary" => colors.text_primary = value,
                // Agregar más campos según necesidad
                _ => {}
            }
        }
    }

    fn apply_typography_customizations(&self, typography: &mut Typography, customizations: HashMap<String, serde_json::Value>) {
        for (key, value) in customizations {
            match key.as_str() {
                "font_family_primary" => {
                    if let Some(font) = value.as_str() {
                        typography.font_family_primary = font.to_string();
                    }
                },
                "font_size_base" => {
                    if let Some(size) = value.as_u64() {
                        typography.font_size_base = size as u8;
                    }
                },
                _ => {}
            }
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ThemeCustomizations {
    pub colors: Option<HashMap<String, String>>,
    pub typography: Option<HashMap<String, serde_json::Value>>,
    pub custom_css: Option<String>,
}

impl Default for Typography {
    fn default() -> Self {
        Self {
            font_family_primary: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif".to_string(),
            font_family_monospace: "'Fira Code', 'Consolas', 'Monaco', monospace".to_string(),
            font_size_base: 14,
            font_size_small: 12,
            font_size_large: 16,
            line_height: 1.5,
            font_weight_normal: 400,
            font_weight_bold: 600,
        }
    }
}

impl Default for LayoutSettings {
    fn default() -> Self {
        Self {
            border_radius: 6,
            spacing_small: 8,
            spacing_medium: 16,
            spacing_large: 24,
            toolbar_height: 48,
            tab_height: 36,
            sidebar_width: 350,
            compact_mode: false,
        }
    }
}

impl Default for AnimationSettings {
    fn default() -> Self {
        Self {
            enabled: true,
            duration_fast: 150,
            duration_normal: 250,
            duration_slow: 400,
            easing: "ease".to_string(),
            reduce_motion: false,
        }
    }
}

impl Default for ThemeManager {
    fn default() -> Self {
        let themes_dir = dirs::data_dir()
            .unwrap_or_else(|| std::env::current_dir().unwrap())
            .join("Navegador Pruebas Locales")
            .join("themes");
        
        Self::new(themes_dir)
    }
}
