// Manager del WebView para el Navegador de Pruebas Locales

use super::*;
use tauri::{AppHandle, Manager, WebviewWindow, WebviewUrl, WebviewWindowBuilder, Emitter};
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::RwLock;

/// Manager principal para WebViews
pub struct WebViewManager {
    app_handle: AppHandle,
    tabs: Arc<RwLock<HashMap<String, TabInfo>>>,
    config: Arc<RwLock<WebViewConfig>>,
    active_tab: Arc<RwLock<Option<String>>>,
    event_listeners: Arc<RwLock<Vec<Box<dyn Fn(WebViewEvent) + Send + Sync>>>>,
    sandbox_manager: Arc<RwLock<SandboxManager>>,
}

impl WebViewManager {
    pub fn new(app_handle: AppHandle) -> Self {
        let sandbox_config = SandboxConfig::default();
        let sandbox_manager = SandboxManager::new(sandbox_config);

        Self {
            app_handle,
            tabs: Arc::new(RwLock::new(HashMap::new())),
            config: Arc::new(RwLock::new(WebViewConfig::default())),
            active_tab: Arc::new(RwLock::new(None)),
            event_listeners: Arc::new(RwLock::new(Vec::new())),
            sandbox_manager: Arc::new(RwLock::new(sandbox_manager)),
        }
    }
    
    /// Inicializa el manager
    pub async fn initialize(&self) -> Result<(), WebViewError> {
        log::info!("Inicializando WebViewManager");

        // Validar configuración
        let config = self.config.read().await;
        WebViewUtils::validate_config(&config)?;
        drop(config);

        // Inicializar sandbox manager
        let sandbox_manager = self.sandbox_manager.read().await;
        sandbox_manager.initialize().await?;
        drop(sandbox_manager);

        log::info!("WebViewManager inicializado correctamente");
        Ok(())
    }
    
    /// Crea una nueva pestaña
    pub async fn create_tab(&self, url: Option<String>) -> Result<String, WebViewError> {
        let tab_id = WebViewUtils::generate_tab_id();
        let label = format!("webview-{}", tab_id);
        
        // Obtener configuración
        let config = self.config.read().await;
        
        // Determinar URL inicial
        let initial_url = if let Some(url) = url {
            WebViewUtils::sanitize_url(&url, &config)?
        } else {
            "about:blank".to_string()
        };
        
        // Crear proceso aislado para la pestaña si está habilitado
        let process_id = if config.security.enable_tab_sandbox {
            let sandbox_manager = self.sandbox_manager.read().await;
            Some(sandbox_manager.create_isolated_process(&tab_id).await?)
        } else {
            None
        };

        // Crear información de la pestaña
        let mut tab_info = TabInfo::new(tab_id.clone(), label.clone());
        tab_info.navigation_state.current_url = initial_url.clone();
        tab_info.config = config.clone();
        tab_info.process_id = process_id;
        
        // Crear WebView usando la API de Tauri
        let webview_url = if initial_url == "about:blank" {
            WebviewUrl::App("blank.html".into())
        } else {
            WebviewUrl::External(initial_url.parse()?)
        };
        
        let webview_builder = WebviewWindowBuilder::new(
            &self.app_handle,
            &label,
            webview_url,
        )
        .title("Nueva pestaña")
        .inner_size(1200.0, 800.0)
        .resizable(true)
        .visible(false); // Inicialmente oculto
        
        let webview = webview_builder.build()?;
        
        // Configurar eventos del WebView
        self.setup_webview_events(&webview, &tab_id).await?;
        
        // Registrar la pestaña
        let mut tabs = self.tabs.write().await;
        tabs.insert(tab_id.clone(), tab_info);
        
        // Si es la primera pestaña, hacerla activa
        let mut active_tab = self.active_tab.write().await;
        if active_tab.is_none() {
            *active_tab = Some(tab_id.clone());
            webview.show()?;
        }
        
        // Emitir evento
        self.emit_event(WebViewEvent::NavigationStarted {
            tab_id: tab_id.clone(),
            url: initial_url,
        }).await;
        
        log::info!("Pestaña creada: {}", tab_id);
        Ok(tab_id)
    }
    
    /// Cierra una pestaña
    pub async fn close_tab(&self, tab_id: &str) -> Result<(), WebViewError> {
        let mut tabs = self.tabs.write().await;
        
        if let Some(tab_info) = tabs.remove(tab_id) {
            // Terminar proceso aislado si existe
            if let Some(process_id) = &tab_info.process_id {
                let sandbox_manager = self.sandbox_manager.read().await;
                let _ = sandbox_manager.terminate_process(process_id).await;
            }

            // Cerrar WebView
            if let Some(webview) = self.app_handle.get_webview_window(&tab_info.label) {
                let _ = webview.close();
            }
            
            // Si era la pestaña activa, cambiar a otra
            let mut active_tab = self.active_tab.write().await;
            if active_tab.as_ref() == Some(&tab_id.to_string()) {
                *active_tab = tabs.keys().next().cloned();
                
                // Mostrar la nueva pestaña activa si existe
                if let Some(new_active_id) = active_tab.as_ref() {
                    if let Some(new_active_tab) = tabs.get(new_active_id) {
                        if let Some(webview) = self.app_handle.get_webview_window(&new_active_tab.label) {
                            let _ = webview.show();
                        }
                    }
                }
            }
            
            log::info!("Pestaña cerrada: {}", tab_id);
            Ok(())
        } else {
            Err(WebViewError::WebViewNotFound(tab_id.to_string()))
        }
    }
    
    /// Navega a una URL en una pestaña específica
    pub async fn navigate_to(&self, tab_id: &str, url: &str) -> Result<(), WebViewError> {
        let config = self.config.read().await;
        let sanitized_url = WebViewUtils::sanitize_url(url, &config)?;
        drop(config);
        
        let mut tabs = self.tabs.write().await;
        if let Some(tab_info) = tabs.get_mut(tab_id) {
            if let Some(webview) = self.app_handle.get_webview_window(&tab_info.label) {
                // Actualizar estado de navegación
                tab_info.navigation_state.current_url = sanitized_url.clone();
                tab_info.navigation_state.is_loading = true;
                tab_info.navigation_state.load_progress = 0.0;
                tab_info.last_accessed = chrono::Utc::now();
                
                // Emitir evento de inicio de navegación
                self.emit_event(WebViewEvent::NavigationStarted {
                    tab_id: tab_id.to_string(),
                    url: sanitized_url.clone(),
                }).await;
                
                // Navegar usando eval de JavaScript
                let js_code = format!("window.location.href = '{}';", sanitized_url);
                let _ = webview.eval(&js_code);
                
                log::info!("Navegando en pestaña {} a: {}", tab_id, sanitized_url);
                Ok(())
            } else {
                Err(WebViewError::WebViewNotFound(tab_id.to_string()))
            }
        } else {
            Err(WebViewError::WebViewNotFound(tab_id.to_string()))
        }
    }
    
    /// Recarga una pestaña
    pub async fn reload_tab(&self, tab_id: &str) -> Result<(), WebViewError> {
        let tabs = self.tabs.read().await;
        if let Some(tab_info) = tabs.get(tab_id) {
            if let Some(webview) = self.app_handle.get_webview_window(&tab_info.label) {
                let _ = webview.eval("window.location.reload();");
                log::info!("Recargando pestaña: {}", tab_id);
                Ok(())
            } else {
                Err(WebViewError::WebViewNotFound(tab_id.to_string()))
            }
        } else {
            Err(WebViewError::WebViewNotFound(tab_id.to_string()))
        }
    }
    
    /// Va hacia atrás en el historial
    pub async fn go_back(&self, tab_id: &str) -> Result<(), WebViewError> {
        let tabs = self.tabs.read().await;
        if let Some(tab_info) = tabs.get(tab_id) {
            if let Some(webview) = self.app_handle.get_webview_window(&tab_info.label) {
                let _ = webview.eval("window.history.back();");
                log::info!("Navegando hacia atrás en pestaña: {}", tab_id);
                Ok(())
            } else {
                Err(WebViewError::WebViewNotFound(tab_id.to_string()))
            }
        } else {
            Err(WebViewError::WebViewNotFound(tab_id.to_string()))
        }
    }
    
    /// Va hacia adelante en el historial
    pub async fn go_forward(&self, tab_id: &str) -> Result<(), WebViewError> {
        let tabs = self.tabs.read().await;
        if let Some(tab_info) = tabs.get(tab_id) {
            if let Some(webview) = self.app_handle.get_webview_window(&tab_info.label) {
                let _ = webview.eval("window.history.forward();");
                log::info!("Navegando hacia adelante en pestaña: {}", tab_id);
                Ok(())
            } else {
                Err(WebViewError::WebViewNotFound(tab_id.to_string()))
            }
        } else {
            Err(WebViewError::WebViewNotFound(tab_id.to_string()))
        }
    }
    
    /// Cambia la pestaña activa
    pub async fn set_active_tab(&self, tab_id: &str) -> Result<(), WebViewError> {
        let tabs = self.tabs.read().await;
        if let Some(tab_info) = tabs.get(tab_id) {
            // Ocultar pestaña activa actual
            let mut active_tab = self.active_tab.write().await;
            if let Some(current_active) = active_tab.as_ref() {
                if let Some(current_tab) = tabs.get(current_active) {
                    if let Some(webview) = self.app_handle.get_webview_window(&current_tab.label) {
                        let _ = webview.hide();
                    }
                }
            }
            
            // Mostrar nueva pestaña activa
            if let Some(webview) = self.app_handle.get_webview_window(&tab_info.label) {
                let _ = webview.show();
                let _ = webview.set_focus();
            }
            
            *active_tab = Some(tab_id.to_string());
            
            log::info!("Pestaña activa cambiada a: {}", tab_id);
            Ok(())
        } else {
            Err(WebViewError::WebViewNotFound(tab_id.to_string()))
        }
    }
    
    /// Obtiene información de una pestaña
    pub async fn get_tab_info(&self, tab_id: &str) -> Option<TabInfo> {
        let tabs = self.tabs.read().await;
        tabs.get(tab_id).cloned()
    }
    
    /// Obtiene todas las pestañas
    pub async fn get_all_tabs(&self) -> HashMap<String, TabInfo> {
        let tabs = self.tabs.read().await;
        tabs.clone()
    }
    
    /// Obtiene la pestaña activa
    pub async fn get_active_tab(&self) -> Option<String> {
        let active_tab = self.active_tab.read().await;
        active_tab.clone()
    }
    
    /// Actualiza la configuración
    pub async fn update_config(&self, new_config: WebViewConfig) -> Result<(), WebViewError> {
        WebViewUtils::validate_config(&new_config)?;
        
        let mut config = self.config.write().await;
        *config = new_config;
        
        log::info!("Configuración de WebView actualizada");
        Ok(())
    }
    
    /// Obtiene la configuración actual
    pub async fn get_config(&self) -> WebViewConfig {
        let config = self.config.read().await;
        config.clone()
    }
    
    /// Configura eventos del WebView
    async fn setup_webview_events(&self, _webview: &WebviewWindow, _tab_id: &str) -> Result<(), WebViewError> {
        // Por ahora, configuración básica de eventos
        // Se puede expandir más tarde con eventos específicos
        Ok(())
    }
    
    /// Emite un evento
    async fn emit_event(&self, event: WebViewEvent) {
        let listeners = self.event_listeners.read().await;
        for listener in listeners.iter() {
            listener(event.clone());
        }
        
        // También emitir a través del sistema de eventos de Tauri
        let _ = self.app_handle.emit("webview-event", &event);
    }
    
    /// Agrega un listener de eventos
    pub async fn add_event_listener<F>(&self, listener: F)
    where
        F: Fn(WebViewEvent) + Send + Sync + 'static,
    {
        let mut listeners = self.event_listeners.write().await;
        listeners.push(Box::new(listener));
    }
    
    /// Ejecuta JavaScript en una pestaña
    pub async fn execute_javascript(&self, tab_id: &str, script: &str) -> Result<(), WebViewError> {
        let tabs = self.tabs.read().await;
        if let Some(tab_info) = tabs.get(tab_id) {
            if let Some(webview) = self.app_handle.get_webview_window(&tab_info.label) {
                let _ = webview.eval(script);
                log::debug!("JavaScript ejecutado en pestaña {}: {}", tab_id, script);
                Ok(())
            } else {
                Err(WebViewError::WebViewNotFound(tab_id.to_string()))
            }
        } else {
            Err(WebViewError::WebViewNotFound(tab_id.to_string()))
        }
    }
    
    /// Establece el zoom de una pestaña
    pub async fn set_zoom(&self, tab_id: &str, zoom_factor: f64) -> Result<(), WebViewError> {
        if zoom_factor <= 0.0 || zoom_factor > 5.0 {
            return Err(WebViewError::InvalidConfiguration(
                "El zoom debe estar entre 0.1 y 5.0".to_string()
            ));
        }
        
        let script = format!("document.body.style.zoom = '{}';", zoom_factor);
        self.execute_javascript(tab_id, &script).await
    }

    /// Obtiene estadísticas del sandbox
    pub async fn get_sandbox_stats(&self) -> Result<crate::webview::sandbox::SandboxStats, WebViewError> {
        let sandbox_manager = self.sandbox_manager.read().await;
        Ok(sandbox_manager.get_stats().await)
    }

    /// Obtiene información de un proceso aislado
    pub async fn get_process_info(&self, process_id: &str) -> Option<IsolatedProcess> {
        let sandbox_manager = self.sandbox_manager.read().await;
        sandbox_manager.get_process_info(process_id).await
    }

    /// Obtiene todos los procesos activos
    pub async fn get_active_processes(&self) -> Vec<IsolatedProcess> {
        let sandbox_manager = self.sandbox_manager.read().await;
        sandbox_manager.get_active_processes().await
    }

    /// Limpia procesos inactivos
    pub async fn cleanup_inactive_processes(&self) -> u32 {
        let sandbox_manager = self.sandbox_manager.read().await;
        sandbox_manager.cleanup_inactive_processes().await
    }

    /// Actualiza la configuración del sandbox
    pub async fn update_sandbox_config(&self, config: SandboxConfig) -> Result<(), WebViewError> {
        let sandbox_manager = self.sandbox_manager.read().await;
        sandbox_manager.update_config(config).await;
        log::info!("Configuración del sandbox actualizada");
        Ok(())
    }
}
