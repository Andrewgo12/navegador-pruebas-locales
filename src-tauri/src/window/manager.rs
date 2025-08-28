// Manager de ventanas para el Navegador de Pruebas Locales

use super::*;
use tauri::{AppHandle, Manager, Window, WebviewWindow, Emitter};
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::RwLock;

/// Manager principal para la gestión de ventanas
pub struct WindowManager {
    app_handle: AppHandle,
    windows: Arc<RwLock<HashMap<String, WindowState>>>,
    config: Arc<RwLock<WindowConfig>>,
    event_listeners: Arc<RwLock<Vec<Box<dyn Fn(WindowEvent) + Send + Sync>>>>,
}

impl WindowManager {
    pub fn new(app_handle: AppHandle) -> Self {
        Self {
            app_handle,
            windows: Arc::new(RwLock::new(HashMap::new())),
            config: Arc::new(RwLock::new(WindowConfig::default())),
            event_listeners: Arc::new(RwLock::new(Vec::new())),
        }
    }
    
    /// Inicializa el manager de ventanas
    pub async fn initialize(&self) -> Result<(), WindowError> {
        log::info!("Inicializando WindowManager");

        // Registrar la ventana principal si existe
        if let Some(main_window) = self.app_handle.get_webview_window("main") {
            let state = WindowState::new(
                WindowType::Main,
                "main".to_string(),
                WindowType::Main.title().to_string(),
                WindowType::Main.default_url().to_string(),
            );

            let mut windows = self.windows.write().await;
            windows.insert("main".to_string(), state);
        }

        log::info!("WindowManager inicializado correctamente");
        Ok(())
    }
    
    /// Crea una nueva ventana (versión simplificada)
    pub async fn create_window(&self, options: CreateWindowOptions) -> Result<String, WindowError> {
        let label = options.label.clone().unwrap_or_else(|| {
            WindowUtils::generate_label(&options.window_type)
        });

        // Por ahora, solo registramos la intención de crear la ventana
        // La creación real se maneja desde el frontend usando la API de Tauri
        let window_type = options.window_type.clone();
        let state = WindowState::new(
            window_type.clone(),
            label.clone(),
            options.title.unwrap_or_else(|| window_type.title().to_string()),
            options.url.unwrap_or_else(|| window_type.default_url().to_string()),
        );

        let mut windows = self.windows.write().await;
        windows.insert(label.clone(), state);

        // Emitir evento de creación
        self.emit_event(WindowEvent::Created {
            label: label.clone(),
            window_type: window_type.clone(),
        }).await;

        log::info!("Ventana registrada: {} ({})", label, window_type.as_str());
        Ok(label)
    }
    
    /// Cierra una ventana
    pub async fn close_window(&self, label: &str) -> Result<(), WindowError> {
        if let Some(window) = self.app_handle.get_webview_window(label) {
            let window_type = {
                let windows = self.windows.read().await;
                windows.get(label).map(|state| state.window_type.clone())
            };

            let _ = window.close();

            // Remover del registro
            let mut windows = self.windows.write().await;
            windows.remove(label);

            // Emitir evento de cierre
            if let Some(wt) = window_type {
                self.emit_event(WindowEvent::Closed {
                    label: label.to_string(),
                    window_type: wt,
                }).await;
            }

            log::info!("Ventana cerrada: {}", label);
            Ok(())
        } else {
            Err(WindowError::WindowNotFound(label.to_string()))
        }
    }
    
    /// Enfoca una ventana
    pub async fn focus_window(&self, label: &str) -> Result<(), WindowError> {
        if let Some(window) = self.app_handle.get_webview_window(label) {
            let _ = window.set_focus();

            // Actualizar estado
            let mut windows = self.windows.write().await;
            if let Some(state) = windows.get_mut(label) {
                state.is_focused = true;
                state.last_focused_at = Some(chrono::Utc::now());

                // Emitir evento de enfoque
                self.emit_event(WindowEvent::Focused {
                    label: label.to_string(),
                    window_type: state.window_type.clone(),
                }).await;
            }

            log::debug!("Ventana enfocada: {}", label);
            Ok(())
        } else {
            Err(WindowError::WindowNotFound(label.to_string()))
        }
    }
    
    /// Minimiza una ventana
    pub async fn minimize_window(&self, label: &str) -> Result<(), WindowError> {
        if let Some(window) = self.app_handle.get_webview_window(label) {
            let _ = window.minimize();

            // Actualizar estado
            let mut windows = self.windows.write().await;
            if let Some(state) = windows.get_mut(label) {
                state.is_minimized = true;
                state.is_maximized = false;
            }

            self.emit_event(WindowEvent::Minimized {
                label: label.to_string(),
            }).await;

            log::debug!("Ventana minimizada: {}", label);
            Ok(())
        } else {
            Err(WindowError::WindowNotFound(label.to_string()))
        }
    }

    /// Maximiza una ventana
    pub async fn maximize_window(&self, label: &str) -> Result<(), WindowError> {
        if let Some(window) = self.app_handle.get_webview_window(label) {
            let _ = window.maximize();

            // Actualizar estado
            let mut windows = self.windows.write().await;
            if let Some(state) = windows.get_mut(label) {
                state.is_maximized = true;
                state.is_minimized = false;
            }

            self.emit_event(WindowEvent::Maximized {
                label: label.to_string(),
            }).await;

            log::debug!("Ventana maximizada: {}", label);
            Ok(())
        } else {
            Err(WindowError::WindowNotFound(label.to_string()))
        }
    }

    /// Restaura una ventana
    pub async fn restore_window(&self, label: &str) -> Result<(), WindowError> {
        if let Some(window) = self.app_handle.get_webview_window(label) {
            let _ = window.unminimize();

            // Actualizar estado
            let mut windows = self.windows.write().await;
            if let Some(state) = windows.get_mut(label) {
                state.is_minimized = false;
                state.is_maximized = false;
            }

            self.emit_event(WindowEvent::Restored {
                label: label.to_string(),
            }).await;

            log::debug!("Ventana restaurada: {}", label);
            Ok(())
        } else {
            Err(WindowError::WindowNotFound(label.to_string()))
        }
    }
    
    /// Obtiene el estado de una ventana
    pub async fn get_window_state(&self, label: &str) -> Option<WindowState> {
        let windows = self.windows.read().await;
        windows.get(label).cloned()
    }
    
    /// Obtiene todas las ventanas
    pub async fn get_all_windows(&self) -> HashMap<String, WindowState> {
        let windows = self.windows.read().await;
        windows.clone()
    }
    
    /// Obtiene ventanas por tipo
    pub async fn get_windows_by_type(&self, window_type: WindowType) -> Vec<WindowState> {
        let windows = self.windows.read().await;
        windows
            .values()
            .filter(|state| state.window_type == window_type)
            .cloned()
            .collect()
    }
    
    /// Actualiza el estado de una ventana desde la ventana real
    pub async fn update_window_state(&self, label: &str) -> Result<(), WindowError> {
        if let Some(_window) = self.app_handle.get_webview_window(label) {
            // Por ahora, solo confirmamos que la ventana existe
            // La actualización real del estado se puede implementar más tarde
            log::debug!("Estado de ventana actualizado: {}", label);
            Ok(())
        } else {
            Err(WindowError::WindowNotFound(label.to_string()))
        }
    }
    
    /// Configura eventos para una ventana (versión simplificada)
    async fn setup_window_events(&self, _window: &WebviewWindow, _window_type: &WindowType) -> Result<(), WindowError> {
        // Por ahora, no configuramos eventos específicos
        // Esto se puede implementar más tarde si es necesario
        Ok(())
    }

    /// Emite un evento de ventana
    async fn emit_event(&self, event: WindowEvent) {
        let listeners = self.event_listeners.read().await;
        for listener in listeners.iter() {
            listener(event.clone());
        }

        // También emitir a través del sistema de eventos de Tauri
        let _ = self.app_handle.emit("window-event", &event);
    }
    
    /// Agrega un listener de eventos
    pub async fn add_event_listener<F>(&self, listener: F)
    where
        F: Fn(WindowEvent) + Send + Sync + 'static,
    {
        let mut listeners = self.event_listeners.write().await;
        listeners.push(Box::new(listener));
    }
    
    /// Obtiene la configuración actual
    pub async fn get_config(&self) -> WindowConfig {
        let config = self.config.read().await;
        config.clone()
    }
    
    /// Actualiza la configuración
    pub async fn update_config(&self, new_config: WindowConfig) -> Result<(), WindowError> {
        let mut config = self.config.write().await;
        *config = new_config;
        
        log::info!("Configuración de ventanas actualizada");
        Ok(())
    }
}
