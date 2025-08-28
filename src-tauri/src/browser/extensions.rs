/**
 * Sistema de Extensiones - Navegador de Pruebas Locales
 * Sistema de plugins y extensiones como en navegadores modernos
 */

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use chrono::{DateTime, Utc};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Extension {
    pub id: String,
    pub name: String,
    pub version: String,
    pub description: String,
    pub author: String,
    pub homepage: Option<String>,
    pub icon_path: Option<PathBuf>,
    pub manifest_path: PathBuf,
    pub enabled: bool,
    pub installed_at: DateTime<Utc>,
    pub last_updated: DateTime<Utc>,
    pub permissions: Vec<String>,
    pub content_scripts: Vec<ContentScript>,
    pub background_scripts: Vec<String>,
    pub popup_html: Option<String>,
    pub options_page: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ContentScript {
    pub matches: Vec<String>, // URL patterns
    pub js_files: Vec<String>,
    pub css_files: Vec<String>,
    pub run_at: RunAt,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum RunAt {
    DocumentStart,
    DocumentEnd,
    DocumentIdle,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExtensionManifest {
    pub name: String,
    pub version: String,
    pub description: String,
    pub author: String,
    pub homepage: Option<String>,
    pub permissions: Vec<String>,
    pub content_scripts: Option<Vec<ContentScript>>,
    pub background: Option<ExtensionBackground>,
    pub browser_action: Option<BrowserAction>,
    pub options_page: Option<String>,
    pub minimum_browser_version: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExtensionBackground {
    pub scripts: Vec<String>,
    pub persistent: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrowserAction {
    pub default_title: String,
    pub default_icon: Option<String>,
    pub default_popup: Option<String>,
}

/// Manager de extensiones
pub struct ExtensionManager {
    extensions: HashMap<String, Extension>,
    extensions_directory: PathBuf,
    enabled_extensions: HashMap<String, bool>,
    extension_contexts: HashMap<String, ExtensionContext>,
}

#[derive(Debug)]
pub struct ExtensionContext {
    pub extension_id: String,
    pub storage: HashMap<String, serde_json::Value>,
    pub active_tabs: Vec<String>,
    pub message_handlers: HashMap<String, String>, // message_type -> handler_function
}

impl ExtensionManager {
    pub fn new(extensions_directory: PathBuf) -> Self {
        Self {
            extensions: HashMap::new(),
            extensions_directory,
            enabled_extensions: HashMap::new(),
            extension_contexts: HashMap::new(),
        }
    }

    /// Instalar extensión desde archivo
    pub async fn install_extension(&mut self, extension_path: &PathBuf) -> Result<String, String> {
        // Leer manifest
        let manifest_path = extension_path.join("manifest.json");
        let manifest_content = tokio::fs::read_to_string(&manifest_path).await
            .map_err(|e| format!("Error leyendo manifest: {}", e))?;

        let manifest: ExtensionManifest = serde_json::from_str(&manifest_content)
            .map_err(|e| format!("Error parseando manifest: {}", e))?;

        // Validar permisos
        self.validate_permissions(&manifest.permissions)?;

        // Generar ID único
        let id = Uuid::new_v4().to_string();

        // Crear directorio de la extensión
        let extension_dir = self.extensions_directory.join(&id);
        tokio::fs::create_dir_all(&extension_dir).await
            .map_err(|e| format!("Error creando directorio: {}", e))?;

        // Copiar archivos de la extensión
        self.copy_extension_files(extension_path, &extension_dir).await?;

        // Crear objeto Extension
        let extension = Extension {
            id: id.clone(),
            name: manifest.name.clone(),
            version: manifest.version,
            description: manifest.description,
            author: manifest.author,
            homepage: manifest.homepage,
            icon_path: None,
            manifest_path: extension_dir.join("manifest.json"),
            enabled: true,
            installed_at: Utc::now(),
            last_updated: Utc::now(),
            permissions: manifest.permissions,
            content_scripts: manifest.content_scripts.unwrap_or_default(),
            background_scripts: manifest.background.map(|b| b.scripts).unwrap_or_default(),
            popup_html: manifest.browser_action.and_then(|ba| ba.default_popup),
            options_page: manifest.options_page,
        };

        // Crear contexto de extensión
        let context = ExtensionContext {
            extension_id: id.clone(),
            storage: HashMap::new(),
            active_tabs: Vec::new(),
            message_handlers: HashMap::new(),
        };

        self.extensions.insert(id.clone(), extension);
        self.extension_contexts.insert(id.clone(), context);
        self.enabled_extensions.insert(id.clone(), true);

        log::info!("Extensión instalada: {} ({})", manifest.name, id);
        Ok(id)
    }

    /// Desinstalar extensión
    pub async fn uninstall_extension(&mut self, id: &str) -> Result<(), String> {
        // Deshabilitar primero
        self.disable_extension(id)?;

        // Eliminar archivos
        if let Some(extension) = self.extensions.get(id) {
            let extension_dir = extension.manifest_path.parent().unwrap();
            tokio::fs::remove_dir_all(extension_dir).await
                .map_err(|e| format!("Error eliminando archivos: {}", e))?;
        }

        // Remover de estructuras
        self.extensions.remove(id);
        self.extension_contexts.remove(id);
        self.enabled_extensions.remove(id);

        log::info!("Extensión desinstalada: {}", id);
        Ok(())
    }

    /// Habilitar extensión
    pub fn enable_extension(&mut self, id: &str) -> Result<(), String> {
        if self.extensions.contains_key(id) {
            self.enabled_extensions.insert(id.to_string(), true);
            log::info!("Extensión habilitada: {}", id);
            Ok(())
        } else {
            Err("Extensión no encontrada".to_string())
        }
    }

    /// Deshabilitar extensión
    pub fn disable_extension(&mut self, id: &str) -> Result<(), String> {
        if self.extensions.contains_key(id) {
            self.enabled_extensions.insert(id.to_string(), false);
            
            // Limpiar contexto activo
            if let Some(context) = self.extension_contexts.get_mut(id) {
                context.active_tabs.clear();
                context.message_handlers.clear();
            }
            
            log::info!("Extensión deshabilitada: {}", id);
            Ok(())
        } else {
            Err("Extensión no encontrada".to_string())
        }
    }

    /// Obtener extensiones instaladas
    pub fn get_installed_extensions(&self) -> Vec<&Extension> {
        self.extensions.values().collect()
    }

    /// Obtener extensiones habilitadas
    pub fn get_enabled_extensions(&self) -> Vec<&Extension> {
        self.extensions
            .values()
            .filter(|ext| *self.enabled_extensions.get(&ext.id).unwrap_or(&false))
            .collect()
    }

    /// Ejecutar content scripts para una URL
    pub fn get_content_scripts_for_url(&self, url: &str) -> Vec<(String, &ContentScript)> {
        let mut scripts = Vec::new();

        for extension in self.get_enabled_extensions() {
            for content_script in &extension.content_scripts {
                if self.url_matches_patterns(url, &content_script.matches) {
                    scripts.push((extension.id.clone(), content_script));
                }
            }
        }

        scripts
    }

    /// Enviar mensaje a extensión
    pub fn send_message_to_extension(&mut self, extension_id: &str, message_type: &str, data: serde_json::Value) -> Result<(), String> {
        if let Some(context) = self.extension_contexts.get_mut(extension_id) {
            if let Some(_handler) = context.message_handlers.get(message_type) {
                // Aquí se ejecutaría el handler de la extensión
                log::debug!("Mensaje enviado a extensión {}: {}", extension_id, message_type);
                Ok(())
            } else {
                Err("Handler de mensaje no encontrado".to_string())
            }
        } else {
            Err("Contexto de extensión no encontrado".to_string())
        }
    }

    /// Obtener estadísticas de extensiones
    pub fn get_extension_stats(&self) -> serde_json::Value {
        serde_json::json!({
            "total_installed": self.extensions.len(),
            "total_enabled": self.get_enabled_extensions().len(),
            "total_disabled": self.extensions.len() - self.get_enabled_extensions().len(),
            "extensions": self.extensions.values().map(|ext| {
                serde_json::json!({
                    "id": ext.id,
                    "name": ext.name,
                    "version": ext.version,
                    "enabled": self.enabled_extensions.get(&ext.id).unwrap_or(&false),
                    "permissions_count": ext.permissions.len(),
                    "content_scripts_count": ext.content_scripts.len()
                })
            }).collect::<Vec<_>>()
        })
    }

    // Métodos privados
    fn validate_permissions(&self, permissions: &[String]) -> Result<(), String> {
        let allowed_permissions = vec![
            "storage",
            "tabs",
            "activeTab",
            "bookmarks",
            "history",
            "downloads",
            "notifications",
        ];

        for permission in permissions {
            if !allowed_permissions.contains(&permission.as_str()) {
                return Err(format!("Permiso no permitido: {}", permission));
            }
        }

        Ok(())
    }

    async fn copy_extension_files(&self, source: &PathBuf, dest: &PathBuf) -> Result<(), String> {
        // Implementación simplificada - en producción sería más robusta
        let mut entries = tokio::fs::read_dir(source).await
            .map_err(|e| format!("Error leyendo directorio fuente: {}", e))?;

        while let Some(entry) = entries.next_entry().await
            .map_err(|e| format!("Error iterando archivos: {}", e))? {
            
            let source_path = entry.path();
            let dest_path = dest.join(entry.file_name());

            if source_path.is_file() {
                tokio::fs::copy(&source_path, &dest_path).await
                    .map_err(|e| format!("Error copiando archivo: {}", e))?;
            }
        }

        Ok(())
    }

    fn url_matches_patterns(&self, url: &str, patterns: &[String]) -> bool {
        for pattern in patterns {
            if self.url_matches_pattern(url, pattern) {
                return true;
            }
        }
        false
    }

    fn url_matches_pattern(&self, url: &str, pattern: &str) -> bool {
        // Implementación simplificada de pattern matching
        if pattern == "*" {
            return true;
        }
        
        if pattern.contains("*") {
            let pattern_parts: Vec<&str> = pattern.split('*').collect();
            if pattern_parts.len() == 2 {
                let prefix = pattern_parts[0];
                let suffix = pattern_parts[1];
                return url.starts_with(prefix) && url.ends_with(suffix);
            }
        }
        
        url == pattern
    }
}

impl Default for ExtensionManager {
    fn default() -> Self {
        let extensions_dir = dirs::data_dir()
            .unwrap_or_else(|| std::env::current_dir().unwrap())
            .join("Navegador Pruebas Locales")
            .join("extensions");
        
        Self::new(extensions_dir)
    }
}
