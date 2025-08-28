/**
 * Módulo Principal del Navegador - Navegador de Pruebas Locales
 * Integración completa de todas las funcionalidades del navegador
 */

pub mod bookmarks;
pub mod history;
pub mod storage;
pub mod downloads;
pub mod extensions;
pub mod devtools;
pub mod notifications;
pub mod settings;
pub mod search;
pub mod sync;
pub mod themes;

use bookmarks::BookmarkManager;
use history::HistoryManager;
use storage::StorageManager;
use downloads::DownloadManager;
use extensions::ExtensionManager;
use devtools::DevToolsManager;
use notifications::NotificationManager;
use settings::SettingsManager;
use search::SearchEngine;
use sync::SyncManager;
use themes::ThemeManager;

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::RwLock;
use chrono::{DateTime, Utc};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrowserTab {
    pub id: String,
    pub title: String,
    pub url: String,
    pub favicon_url: Option<String>,
    pub is_active: bool,
    pub is_loading: bool,
    pub is_muted: bool,
    pub created_at: DateTime<Utc>,
    pub last_accessed: DateTime<Utc>,
    pub zoom_level: f64,
    pub user_agent: Option<String>,
    pub security_state: SecurityState,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SecurityState {
    Secure,
    Insecure,
    Unknown,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrowserSession {
    pub id: String,
    pub tabs: Vec<String>, // tab IDs
    pub active_tab_id: Option<String>,
    pub created_at: DateTime<Utc>,
    pub last_activity: DateTime<Utc>,
    pub profile_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrowserStats {
    pub total_tabs: usize,
    pub active_tabs: usize,
    pub total_bookmarks: usize,
    pub history_entries: usize,
    pub cache_size_bytes: usize,
    pub cookies_count: usize,
    pub extensions_count: usize,
    pub memory_usage_mb: f64,
    pub uptime_seconds: u64,
}

/// Manager principal del navegador que integra todos los componentes
pub struct BrowserManager {
    // Componentes principales
    pub bookmark_manager: Arc<RwLock<BookmarkManager>>,
    pub history_manager: Arc<RwLock<HistoryManager>>,
    pub storage_manager: Arc<RwLock<StorageManager>>,
    pub download_manager: Arc<RwLock<DownloadManager>>,
    pub extension_manager: Arc<RwLock<ExtensionManager>>,
    pub devtools_manager: Arc<RwLock<DevToolsManager>>,
    pub notification_manager: Arc<RwLock<NotificationManager>>,
    pub settings_manager: Arc<RwLock<SettingsManager>>,
    pub search_engine: Arc<RwLock<SearchEngine>>,
    pub sync_manager: Arc<RwLock<SyncManager>>,
    pub theme_manager: Arc<RwLock<ThemeManager>>,
    
    // Estado del navegador
    pub tabs: HashMap<String, BrowserTab>,
    sessions: HashMap<String, BrowserSession>,
    active_session_id: Option<String>,
    start_time: DateTime<Utc>,
    
    // Configuración
    config: BrowserConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BrowserConfig {
    pub max_tabs: usize,
    pub max_history_entries: usize,
    pub max_cache_size_mb: usize,
    pub max_concurrent_downloads: usize,
    pub enable_extensions: bool,
    pub enable_devtools: bool,
    pub default_zoom_level: f64,
    pub user_agent: String,
    pub download_directory: PathBuf,
}

impl BrowserManager {
    pub fn new(config: BrowserConfig) -> Self {
        let download_dir = config.download_directory.clone();
        let extensions_dir = dirs::data_dir()
            .unwrap_or_else(|| std::env::current_dir().unwrap())
            .join("Navegador Pruebas Locales")
            .join("extensions");

        Self {
            bookmark_manager: Arc::new(RwLock::new(BookmarkManager::new())),
            history_manager: Arc::new(RwLock::new(HistoryManager::new(config.max_history_entries, 90))),
            storage_manager: Arc::new(RwLock::new(StorageManager::new(config.max_cache_size_mb * 1024 * 1024))),
            download_manager: Arc::new(RwLock::new(DownloadManager::new(download_dir, config.max_concurrent_downloads, 100 * 1024 * 1024))),
            extension_manager: Arc::new(RwLock::new(ExtensionManager::new(extensions_dir))),
            devtools_manager: Arc::new(RwLock::new(DevToolsManager::new())),
            notification_manager: Arc::new(RwLock::new(NotificationManager::new(100, 24))),
            settings_manager: Arc::new(RwLock::new(SettingsManager::default())),
            search_engine: Arc::new(RwLock::new(SearchEngine::new())),
            sync_manager: Arc::new(RwLock::new(SyncManager::default())),
            theme_manager: Arc::new(RwLock::new(ThemeManager::default())),
            tabs: HashMap::new(),
            sessions: HashMap::new(),
            active_session_id: None,
            start_time: Utc::now(),
            config,
        }
    }

    // === GESTIÓN DE PESTAÑAS ===

    /// Crear nueva pestaña
    pub fn create_tab(&mut self, url: Option<String>, title: Option<String>) -> Result<String, String> {
        if self.tabs.len() >= self.config.max_tabs {
            return Err("Máximo número de pestañas alcanzado".to_string());
        }

        let id = uuid::Uuid::new_v4().to_string();
        let now = Utc::now();

        let tab = BrowserTab {
            id: id.clone(),
            title: title.unwrap_or_else(|| "Nueva pestaña".to_string()),
            url: url.unwrap_or_else(|| "about:blank".to_string()),
            favicon_url: None,
            is_active: false,
            is_loading: false,
            is_muted: false,
            created_at: now,
            last_accessed: now,
            zoom_level: self.config.default_zoom_level,
            user_agent: Some(self.config.user_agent.clone()),
            security_state: SecurityState::Unknown,
        };

        self.tabs.insert(id.clone(), tab);

        // Agregar a sesión activa
        if let Some(session_id) = &self.active_session_id {
            if let Some(session) = self.sessions.get_mut(session_id) {
                session.tabs.push(id.clone());
                session.last_activity = now;
            }
        }

        log::info!("Nueva pestaña creada: {}", id);
        Ok(id)
    }

    /// Cerrar pestaña
    pub async fn close_tab(&mut self, tab_id: &str) -> Result<(), String> {
        if let Some(_tab) = self.tabs.remove(tab_id) {
            // Limpiar datos de DevTools
            self.devtools_manager.write().await.cleanup_tab_data(tab_id);
            
            // Limpiar sessionStorage
            let domain = self.extract_domain_from_tab(tab_id).await;
            if let Some(domain) = domain {
                self.storage_manager.write().await.clear_session_storage(&domain);
            }

            // Remover de sesión
            if let Some(session_id) = &self.active_session_id {
                if let Some(session) = self.sessions.get_mut(session_id) {
                    session.tabs.retain(|id| id != tab_id);
                    session.last_activity = Utc::now();
                }
            }

            log::info!("Pestaña cerrada: {}", tab_id);
            Ok(())
        } else {
            Err("Pestaña no encontrada".to_string())
        }
    }

    /// Navegar en pestaña
    pub async fn navigate_tab(&mut self, tab_id: &str, url: &str, title: Option<String>) -> Result<(), String> {
        if let Some(tab) = self.tabs.get_mut(tab_id) {
            // Agregar al historial
            self.history_manager.write().await.add_entry(
                url.to_string(),
                title.clone().unwrap_or_else(|| tab.title.clone()),
                tab_id.to_string(),
                Some(tab.url.clone())
            );

            // Actualizar pestaña
            tab.url = url.to_string();
            if let Some(new_title) = title {
                tab.title = new_title;
            }
            tab.last_accessed = Utc::now();
            tab.is_loading = true;
            tab.security_state = if url.starts_with("https://") {
                SecurityState::Secure
            } else if url.starts_with("http://") {
                SecurityState::Insecure
            } else {
                SecurityState::Unknown
            };

            log::info!("Navegación en pestaña {}: {}", tab_id, url);
            Ok(())
        } else {
            Err("Pestaña no encontrada".to_string())
        }
    }

    /// Establecer pestaña activa
    pub fn set_active_tab(&mut self, tab_id: &str) -> Result<(), String> {
        // Desactivar todas las pestañas
        for tab in self.tabs.values_mut() {
            tab.is_active = false;
        }

        // Activar la pestaña especificada
        if let Some(tab) = self.tabs.get_mut(tab_id) {
            tab.is_active = true;
            tab.last_accessed = Utc::now();

            // Actualizar sesión activa
            if let Some(session_id) = &self.active_session_id {
                if let Some(session) = self.sessions.get_mut(session_id) {
                    session.active_tab_id = Some(tab_id.to_string());
                    session.last_activity = Utc::now();
                }
            }

            Ok(())
        } else {
            Err("Pestaña no encontrada".to_string())
        }
    }

    /// Obtener todas las pestañas
    pub fn get_all_tabs(&self) -> Vec<&BrowserTab> {
        self.tabs.values().collect()
    }

    /// Obtener pestaña activa
    pub fn get_active_tab(&self) -> Option<&BrowserTab> {
        self.tabs.values().find(|tab| tab.is_active)
    }

    // === GESTIÓN DE SESIONES ===

    /// Crear nueva sesión
    pub fn create_session(&mut self, profile_id: String) -> String {
        let id = uuid::Uuid::new_v4().to_string();
        let now = Utc::now();

        let session = BrowserSession {
            id: id.clone(),
            tabs: Vec::new(),
            active_tab_id: None,
            created_at: now,
            last_activity: now,
            profile_id,
        };

        self.sessions.insert(id.clone(), session);
        self.active_session_id = Some(id.clone());

        log::info!("Nueva sesión creada: {}", id);
        id
    }

    /// Obtener estadísticas del navegador
    pub async fn get_browser_stats(&self) -> BrowserStats {
        let bookmark_manager = self.bookmark_manager.read().await;
        let history_manager = self.history_manager.read().await;
        let storage_manager = self.storage_manager.read().await;
        let extension_manager = self.extension_manager.read().await;

        let storage_stats = storage_manager.get_storage_stats();
        let uptime = Utc::now().signed_duration_since(self.start_time).num_seconds() as u64;

        BrowserStats {
            total_tabs: self.tabs.len(),
            active_tabs: self.tabs.values().filter(|t| t.is_active).count(),
            total_bookmarks: bookmark_manager.get_folders().len(), // Aproximación
            history_entries: history_manager.get_recent(1).len(), // Aproximación
            cache_size_bytes: storage_stats["cache"]["size_bytes"].as_u64().unwrap_or(0) as usize,
            cookies_count: storage_stats["cookies"]["total"].as_u64().unwrap_or(0) as usize,
            extensions_count: extension_manager.get_installed_extensions().len(),
            memory_usage_mb: self.estimate_memory_usage(),
            uptime_seconds: uptime,
        }
    }

    // Métodos privados
    async fn extract_domain_from_tab(&self, tab_id: &str) -> Option<String> {
        if let Some(tab) = self.tabs.get(tab_id) {
            if let Ok(url) = url::Url::parse(&tab.url) {
                url.host_str().map(|s| s.to_string())
            } else {
                None
            }
        } else {
            None
        }
    }

    fn estimate_memory_usage(&self) -> f64 {
        // Estimación básica de uso de memoria
        let base_memory = 50.0; // MB base
        let per_tab_memory = 15.0; // MB por pestaña
        let tabs_memory = self.tabs.len() as f64 * per_tab_memory;
        
        base_memory + tabs_memory
    }
}

impl Default for BrowserConfig {
    fn default() -> Self {
        let download_dir = dirs::download_dir()
            .unwrap_or_else(|| std::env::current_dir().unwrap())
            .join("Navegador Pruebas Locales");

        Self {
            max_tabs: 20,
            max_history_entries: 10000,
            max_cache_size_mb: 200,
            max_concurrent_downloads: 3,
            enable_extensions: true,
            enable_devtools: true,
            default_zoom_level: 1.0,
            user_agent: format!(
                "Mozilla/5.0 (LocalTestBrowser/1.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            ),
            download_directory: download_dir,
        }
    }
}

impl Default for BrowserManager {
    fn default() -> Self {
        Self::new(BrowserConfig::default())
    }
}
