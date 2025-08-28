// Sistema de navegación para WebView

use super::*;
use std::collections::VecDeque;
use std::path::PathBuf;

/// Manager de navegación para WebViews
pub struct NavigationManager {
    /// Historial de navegación por pestaña
    history: HashMap<String, NavigationHistory>,
    
    /// Configuración de navegación
    config: NavigationConfig,
}

/// Historial de navegación para una pestaña
#[derive(Debug, Clone)]
pub struct NavigationHistory {
    /// Entradas del historial
    entries: VecDeque<NavigationEntry>,
    
    /// Índice actual en el historial
    current_index: Option<usize>,
    
    /// Tamaño máximo del historial
    max_size: usize,
}

/// Entrada del historial de navegación
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NavigationEntry {
    pub url: String,
    pub title: String,
    pub timestamp: chrono::DateTime<chrono::Utc>,
    pub favicon_url: Option<String>,
    pub scroll_position: Option<(f64, f64)>,
}

/// Configuración de navegación
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NavigationConfig {
    /// Tamaño máximo del historial por pestaña
    pub max_history_size: usize,
    
    /// Habilitar guardado de posición de scroll
    pub save_scroll_position: bool,
    
    /// Timeout para navegación (segundos)
    pub navigation_timeout: u64,
    
    /// Habilitar cache de páginas
    pub enable_page_cache: bool,
    
    /// Directorio de cache
    pub cache_directory: Option<PathBuf>,
    
    /// Tamaño máximo de cache (MB)
    pub max_cache_size_mb: u64,
}

impl Default for NavigationConfig {
    fn default() -> Self {
        Self {
            max_history_size: 100,
            save_scroll_position: true,
            navigation_timeout: 30,
            enable_page_cache: false,
            cache_directory: None,
            max_cache_size_mb: 100,
        }
    }
}

impl NavigationHistory {
    pub fn new(max_size: usize) -> Self {
        Self {
            entries: VecDeque::new(),
            current_index: None,
            max_size,
        }
    }
    
    /// Agrega una nueva entrada al historial
    pub fn add_entry(&mut self, entry: NavigationEntry) {
        // Si estamos en el medio del historial, eliminar entradas posteriores
        if let Some(current) = self.current_index {
            let entries_to_remove = self.entries.len() - current - 1;
            for _ in 0..entries_to_remove {
                self.entries.pop_back();
            }
        }
        
        // Agregar nueva entrada
        self.entries.push_back(entry);
        self.current_index = Some(self.entries.len() - 1);
        
        // Mantener tamaño máximo
        while self.entries.len() > self.max_size {
            self.entries.pop_front();
            if let Some(ref mut index) = self.current_index {
                *index = index.saturating_sub(1);
            }
        }
    }
    
    /// Navega hacia atrás en el historial
    pub fn go_back(&mut self) -> Option<&NavigationEntry> {
        if let Some(current) = self.current_index {
            if current > 0 {
                self.current_index = Some(current - 1);
                return self.entries.get(current - 1);
            }
        }
        None
    }
    
    /// Navega hacia adelante en el historial
    pub fn go_forward(&mut self) -> Option<&NavigationEntry> {
        if let Some(current) = self.current_index {
            if current + 1 < self.entries.len() {
                self.current_index = Some(current + 1);
                return self.entries.get(current + 1);
            }
        }
        None
    }
    
    /// Obtiene la entrada actual
    pub fn current_entry(&self) -> Option<&NavigationEntry> {
        if let Some(index) = self.current_index {
            self.entries.get(index)
        } else {
            None
        }
    }
    
    /// Verifica si se puede navegar hacia atrás
    pub fn can_go_back(&self) -> bool {
        self.current_index.map_or(false, |index| index > 0)
    }
    
    /// Verifica si se puede navegar hacia adelante
    pub fn can_go_forward(&self) -> bool {
        self.current_index.map_or(false, |index| index + 1 < self.entries.len())
    }
    
    /// Obtiene todas las entradas del historial
    pub fn get_entries(&self) -> Vec<&NavigationEntry> {
        self.entries.iter().collect()
    }
    
    /// Limpia el historial
    pub fn clear(&mut self) {
        self.entries.clear();
        self.current_index = None;
    }
}

impl NavigationManager {
    pub fn new(config: NavigationConfig) -> Self {
        Self {
            history: HashMap::new(),
            config,
        }
    }
    
    /// Inicializa el manager de navegación
    pub fn initialize(&mut self) -> Result<(), WebViewError> {
        // Crear directorio de cache si está habilitado
        if self.config.enable_page_cache {
            if let Some(ref cache_dir) = self.config.cache_directory {
                std::fs::create_dir_all(cache_dir)?;
            }
        }
        
        log::info!("NavigationManager inicializado");
        Ok(())
    }
    
    /// Registra una nueva navegación
    pub fn navigate_to(&mut self, tab_id: &str, url: &str, title: &str) {
        let entry = NavigationEntry {
            url: url.to_string(),
            title: title.to_string(),
            timestamp: chrono::Utc::now(),
            favicon_url: None,
            scroll_position: None,
        };
        
        let history = self.history
            .entry(tab_id.to_string())
            .or_insert_with(|| NavigationHistory::new(self.config.max_history_size));
        
        history.add_entry(entry);
        
        log::debug!("Navegación registrada para pestaña {}: {}", tab_id, url);
    }
    
    /// Navega hacia atrás en el historial
    pub fn go_back(&mut self, tab_id: &str) -> Option<NavigationEntry> {
        if let Some(history) = self.history.get_mut(tab_id) {
            history.go_back().cloned()
        } else {
            None
        }
    }
    
    /// Navega hacia adelante en el historial
    pub fn go_forward(&mut self, tab_id: &str) -> Option<NavigationEntry> {
        if let Some(history) = self.history.get_mut(tab_id) {
            history.go_forward().cloned()
        } else {
            None
        }
    }
    
    /// Obtiene el estado de navegación de una pestaña
    pub fn get_navigation_state(&self, tab_id: &str) -> NavigationState {
        if let Some(history) = self.history.get(tab_id) {
            if let Some(current) = history.current_entry() {
                NavigationState {
                    current_url: current.url.clone(),
                    title: current.title.clone(),
                    can_go_back: history.can_go_back(),
                    can_go_forward: history.can_go_forward(),
                    is_loading: false,
                    load_progress: 1.0,
                    favicon_url: current.favicon_url.clone(),
                    last_updated: chrono::Utc::now(),
                }
            } else {
                NavigationState::default()
            }
        } else {
            NavigationState::default()
        }
    }
    
    /// Obtiene el historial de una pestaña
    pub fn get_history(&self, tab_id: &str) -> Vec<NavigationEntry> {
        if let Some(history) = self.history.get(tab_id) {
            history.get_entries().into_iter().cloned().collect()
        } else {
            Vec::new()
        }
    }
    
    /// Limpia el historial de una pestaña
    pub fn clear_history(&mut self, tab_id: &str) {
        if let Some(history) = self.history.get_mut(tab_id) {
            history.clear();
            log::info!("Historial limpiado para pestaña: {}", tab_id);
        }
    }
    
    /// Elimina el historial de una pestaña
    pub fn remove_tab_history(&mut self, tab_id: &str) {
        self.history.remove(tab_id);
        log::info!("Historial eliminado para pestaña: {}", tab_id);
    }
    
    /// Actualiza el favicon de la entrada actual
    pub fn update_favicon(&mut self, tab_id: &str, favicon_url: &str) {
        if let Some(history) = self.history.get_mut(tab_id) {
            if let Some(current_index) = history.current_index {
                if let Some(entry) = history.entries.get_mut(current_index) {
                    entry.favicon_url = Some(favicon_url.to_string());
                }
            }
        }
    }
    
    /// Actualiza la posición de scroll de la entrada actual
    pub fn update_scroll_position(&mut self, tab_id: &str, x: f64, y: f64) {
        if !self.config.save_scroll_position {
            return;
        }
        
        if let Some(history) = self.history.get_mut(tab_id) {
            if let Some(current_index) = history.current_index {
                if let Some(entry) = history.entries.get_mut(current_index) {
                    entry.scroll_position = Some((x, y));
                }
            }
        }
    }
    
    /// Obtiene estadísticas del historial
    pub fn get_statistics(&self) -> NavigationStatistics {
        let mut stats = NavigationStatistics::default();
        
        for (tab_id, history) in &self.history {
            stats.total_tabs += 1;
            stats.total_entries += history.entries.len();
            
            if let Some(current) = history.current_entry() {
                stats.domains.entry(Self::extract_domain(&current.url))
                    .and_modify(|count| *count += 1)
                    .or_insert(1);
            }
        }
        
        stats
    }
    
    /// Extrae el dominio de una URL
    fn extract_domain(url: &str) -> String {
        if let Ok(parsed_url) = url::Url::parse(url) {
            if let Some(host) = parsed_url.host_str() {
                return host.to_string();
            }
        }
        
        if url.starts_with("file://") {
            return "file://".to_string();
        }
        
        "unknown".to_string()
    }
    
    /// Busca en el historial
    pub fn search_history(&self, query: &str, case_sensitive: bool) -> Vec<(String, NavigationEntry)> {
        let mut results = Vec::new();
        let search_query = if case_sensitive {
            query.to_string()
        } else {
            query.to_lowercase()
        };
        
        for (tab_id, history) in &self.history {
            for entry in history.get_entries() {
                let title = if case_sensitive {
                    entry.title.clone()
                } else {
                    entry.title.to_lowercase()
                };
                
                let url = if case_sensitive {
                    entry.url.clone()
                } else {
                    entry.url.to_lowercase()
                };
                
                if title.contains(&search_query) || url.contains(&search_query) {
                    results.push((tab_id.clone(), entry.clone()));
                }
            }
        }
        
        // Ordenar por timestamp (más reciente primero)
        results.sort_by(|a, b| b.1.timestamp.cmp(&a.1.timestamp));
        
        results
    }
    
    /// Exporta el historial a JSON
    pub fn export_history(&self) -> Result<String, WebViewError> {
        let export_data = serde_json::json!({
            "exported_at": chrono::Utc::now().to_rfc3339(),
            "config": self.config,
            "history": self.history.iter().map(|(tab_id, history)| {
                serde_json::json!({
                    "tab_id": tab_id,
                    "entries": history.get_entries(),
                    "current_index": history.current_index
                })
            }).collect::<Vec<_>>()
        });
        
        Ok(serde_json::to_string_pretty(&export_data)?)
    }
    
    /// Actualiza la configuración
    pub fn update_config(&mut self, new_config: NavigationConfig) {
        self.config = new_config;
        
        // Actualizar tamaño máximo de historiales existentes
        for history in self.history.values_mut() {
            history.max_size = self.config.max_history_size;
            
            // Recortar si es necesario
            while history.entries.len() > history.max_size {
                history.entries.pop_front();
                if let Some(ref mut index) = history.current_index {
                    *index = index.saturating_sub(1);
                }
            }
        }
        
        log::info!("Configuración de navegación actualizada");
    }
}

/// Estadísticas de navegación
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NavigationStatistics {
    pub total_tabs: usize,
    pub total_entries: usize,
    pub domains: HashMap<String, usize>,
    pub generated_at: chrono::DateTime<chrono::Utc>,
}

impl Default for NavigationStatistics {
    fn default() -> Self {
        Self {
            total_tabs: 0,
            total_entries: 0,
            domains: HashMap::new(),
            generated_at: chrono::Utc::now(),
        }
    }
}
