use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NativeTab {
    pub id: String,
    pub title: String,
    pub url: String,
    pub favicon: String,
    pub is_active: bool,
    pub is_loading: bool,
    pub can_go_back: bool,
    pub can_go_forward: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NativeBrowserState {
    pub tabs: HashMap<String, NativeTab>,
    pub active_tab_id: Option<String>,
    pub tab_counter: u32,
}

impl Default for NativeBrowserState {
    fn default() -> Self {
        let mut tabs = HashMap::new();

        // Crear pestaña de inicio por defecto
        let home_tab = NativeTab {
            id: "tab-home".to_string(),
            title: "Página de Inicio".to_string(),
            url: "welcome".to_string(),
            favicon: "🏠".to_string(),
            is_active: true,
            is_loading: false,
            can_go_back: false,
            can_go_forward: false,
        };

        tabs.insert("tab-home".to_string(), home_tab);

        Self {
            tabs,
            active_tab_id: Some("tab-home".to_string()),
            tab_counter: 1,
        }
    }
}

pub type NativeBrowserStateManager = Arc<Mutex<NativeBrowserState>>;

/// Crear nueva pestaña nativa
#[tauri::command]
pub async fn create_native_tab(
    app: AppHandle,
    state: tauri::State<'_, NativeBrowserStateManager>,
    url: Option<String>,
) -> Result<NativeTab, String> {
    let mut browser_state = state
        .lock()
        .map_err(|e| format!("Error al acceder al estado: {}", e))?;

    browser_state.tab_counter += 1;
    let tab_id = format!("tab-{}", browser_state.tab_counter);

    let new_tab = NativeTab {
        id: tab_id.clone(),
        title: if url.is_some() {
            "Cargando...".to_string()
        } else {
            "Nueva pestaña".to_string()
        },
        url: url.unwrap_or_else(|| "welcome".to_string()),
        favicon: "🌐".to_string(),
        is_active: false,
        is_loading: false,
        can_go_back: false,
        can_go_forward: false,
    };

    browser_state.tabs.insert(tab_id.clone(), new_tab.clone());

    Ok(new_tab)
}

/// Cerrar pestaña nativa
#[tauri::command]
pub async fn close_native_tab(
    state: tauri::State<'_, NativeBrowserStateManager>,
    tab_id: String,
) -> Result<(), String> {
    let mut browser_state = state
        .lock()
        .map_err(|e| format!("Error al acceder al estado: {}", e))?;

    // No permitir cerrar la última pestaña
    if browser_state.tabs.len() <= 1 {
        return Err("No se puede cerrar la última pestaña".to_string());
    }

    browser_state.tabs.remove(&tab_id);

    // Si era la pestaña activa, activar otra
    if browser_state.active_tab_id.as_ref() == Some(&tab_id) {
        if let Some(first_tab_id) = browser_state.tabs.keys().next() {
            browser_state.active_tab_id = Some(first_tab_id.clone());
        }
    }

    Ok(())
}

/// Cambiar pestaña activa
#[tauri::command]
pub async fn switch_native_tab(
    state: tauri::State<'_, NativeBrowserStateManager>,
    tab_id: String,
) -> Result<NativeTab, String> {
    let mut browser_state = state
        .lock()
        .map_err(|e| format!("Error al acceder al estado: {}", e))?;

    // Desactivar pestaña anterior
    let active_id = browser_state.active_tab_id.clone();
    if let Some(active_id) = active_id {
        if let Some(active_tab) = browser_state.tabs.get_mut(&active_id) {
            active_tab.is_active = false;
        }
    }

    // Activar nueva pestaña
    browser_state.active_tab_id = Some(tab_id.clone());

    if let Some(new_tab) = browser_state.tabs.get_mut(&tab_id) {
        new_tab.is_active = true;
        Ok(new_tab.clone())
    } else {
        Err("Pestaña no encontrada".to_string())
    }
}

/// Obtener todas las pestañas
#[tauri::command]
pub async fn get_native_tabs(
    state: tauri::State<'_, NativeBrowserStateManager>,
) -> Result<Vec<NativeTab>, String> {
    let browser_state = state
        .lock()
        .map_err(|e| format!("Error al acceder al estado: {}", e))?;

    let tabs: Vec<NativeTab> = browser_state.tabs.values().cloned().collect();
    Ok(tabs)
}

/// Actualizar pestaña (título, URL, favicon, etc.)
#[tauri::command]
pub async fn update_native_tab(
    state: tauri::State<'_, NativeBrowserStateManager>,
    tab_id: String,
    title: Option<String>,
    url: Option<String>,
    favicon: Option<String>,
    is_loading: Option<bool>,
    can_go_back: Option<bool>,
    can_go_forward: Option<bool>,
) -> Result<NativeTab, String> {
    let mut browser_state = state
        .lock()
        .map_err(|e| format!("Error al acceder al estado: {}", e))?;

    if let Some(tab) = browser_state.tabs.get_mut(&tab_id) {
        if let Some(new_title) = title {
            tab.title = new_title;
        }
        if let Some(new_url) = url {
            tab.url = new_url;
        }
        if let Some(new_favicon) = favicon {
            tab.favicon = new_favicon;
        }
        if let Some(loading) = is_loading {
            tab.is_loading = loading;
        }
        if let Some(back) = can_go_back {
            tab.can_go_back = back;
        }
        if let Some(forward) = can_go_forward {
            tab.can_go_forward = forward;
        }

        Ok(tab.clone())
    } else {
        Err("Pestaña no encontrada".to_string())
    }
}

/// Validar URL para navegador nativo
#[tauri::command]
pub async fn validate_native_url(url: String) -> Result<String, String> {
    // Patrones de URLs permitidas (solo locales)
    let local_patterns = [
        r"^https?://localhost(:\d+)?(/.*)?$",
        r"^https?://127\.0\.0\.1(:\d+)?(/.*)?$",
        r"^file://.*$",
        r"^http://192\.168\.\d+\.\d+(:\d+)?(/.*)?$",
        r"^http://10\.\d+\.\d+\.\d+(:\d+)?(/.*)?$",
    ];

    let mut normalized_url = url.trim().to_string();

    // Normalizar URL
    if !normalized_url.contains("://") {
        if normalized_url.starts_with("localhost") || normalized_url.starts_with("127.0.0.1") {
            normalized_url = format!("http://{}", normalized_url);
        } else if normalized_url.contains(".html") || normalized_url.contains(".htm") {
            normalized_url = format!("file://{}", normalized_url);
        } else if normalized_url.chars().all(|c| c.is_ascii_digit()) {
            normalized_url = format!("http://localhost:{}", normalized_url);
        } else {
            return Err("URL no válida".to_string());
        }
    }

    // Validar contra patrones
    let is_valid = local_patterns.iter().any(|pattern| {
        regex::Regex::new(pattern)
            .map(|re| re.is_match(&normalized_url))
            .unwrap_or(false)
    });

    if is_valid {
        Ok(normalized_url)
    } else {
        Err("Solo se permiten URLs locales".to_string())
    }
}

/// Obtener configuración del navegador nativo
#[tauri::command]
pub async fn get_native_browser_config() -> Result<serde_json::Value, String> {
    let config = serde_json::json!({
        "theme": "dark",
        "homepage": "welcome",
        "security_level": "strict",
        "zoom_level": 100,
        "enable_devtools": true,
        "enable_extensions": true,
        "max_tabs": 20,
        "auto_save_session": true,
        "block_external_urls": true,
        "enable_notifications": true
    });

    Ok(config)
}

/// Crear ventana de WebView para pestaña
#[tauri::command]
pub async fn create_tab_webview(app: AppHandle, tab_id: String, url: String) -> Result<(), String> {
    let window_label = format!("webview-{}", tab_id);

    // Validar URL primero
    let validated_url = validate_native_url(url).await?;

    // Crear nueva ventana WebView
    let _webview_window = WebviewWindowBuilder::new(
        &app,
        &window_label,
        WebviewUrl::External(
            validated_url
                .parse()
                .map_err(|e| format!("URL inválida: {}", e))?,
        ),
    )
    .title("Navegador de Pruebas Locales")
    .inner_size(1200.0, 800.0)
    .min_inner_size(800.0, 600.0)
    .resizable(true)
    .maximizable(true)
    .minimizable(true)
    .closable(true)
    .center()
    .build()
    .map_err(|e| format!("Error al crear WebView: {}", e))?;

    Ok(())
}

/// Obtener información de la ventana principal
#[tauri::command]
pub async fn get_main_window_info(app: AppHandle) -> Result<serde_json::Value, String> {
    if let Some(window) = app.get_webview_window("main") {
        let size = window
            .inner_size()
            .map_err(|e| format!("Error al obtener tamaño: {}", e))?;
        let position = window
            .outer_position()
            .map_err(|e| format!("Error al obtener posición: {}", e))?;
        let is_maximized = window
            .is_maximized()
            .map_err(|e| format!("Error al verificar maximización: {}", e))?;
        let is_minimized = window
            .is_minimized()
            .map_err(|e| format!("Error al verificar minimización: {}", e))?;
        let is_visible = window
            .is_visible()
            .map_err(|e| format!("Error al verificar visibilidad: {}", e))?;

        let info = serde_json::json!({
            "width": size.width,
            "height": size.height,
            "x": position.x,
            "y": position.y,
            "is_maximized": is_maximized,
            "is_minimized": is_minimized,
            "is_visible": is_visible,
            "title": "Navegador de Pruebas Locales"
        });

        Ok(info)
    } else {
        Err("Ventana principal no encontrada".to_string())
    }
}

/// Configurar ventana principal como navegador nativo
#[tauri::command]
pub async fn setup_native_browser_window(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        // Configurar título
        window
            .set_title("Navegador de Pruebas Locales - Aplicación Independiente")
            .map_err(|e| format!("Error al configurar título: {}", e))?;

        // Configurar tamaño mínimo
        window
            .set_min_size(Some(tauri::Size::Logical(tauri::LogicalSize {
                width: 1200.0,
                height: 800.0,
            })))
            .map_err(|e| format!("Error al configurar tamaño mínimo: {}", e))?;

        // Centrar ventana
        window
            .center()
            .map_err(|e| format!("Error al centrar ventana: {}", e))?;

        // Mostrar ventana
        window
            .show()
            .map_err(|e| format!("Error al mostrar ventana: {}", e))?;

        // Enfocar ventana
        window
            .set_focus()
            .map_err(|e| format!("Error al enfocar ventana: {}", e))?;

        Ok(())
    } else {
        Err("Ventana principal no encontrada".to_string())
    }
}

/// Abrir archivo local en el navegador nativo
#[tauri::command]
pub async fn open_local_file_native(
    _app: AppHandle,
    state: tauri::State<'_, NativeBrowserStateManager>,
) -> Result<String, String> {
    // Simular selección de archivo para desarrollo
    // En una implementación real, se usaría el plugin de dialog
    let file_url = "file:///C:/example.html".to_string();

    // Crear nueva pestaña con el archivo
    let new_tab = create_native_tab(_app, state, Some(file_url.clone())).await?;

    Ok(file_url)
}

/// Obtener estadísticas del navegador nativo
#[tauri::command]
pub async fn get_native_browser_stats(
    state: tauri::State<'_, NativeBrowserStateManager>,
) -> Result<serde_json::Value, String> {
    let browser_state = state
        .lock()
        .map_err(|e| format!("Error al acceder al estado: {}", e))?;

    let stats = serde_json::json!({
        "total_tabs": browser_state.tabs.len(),
        "active_tab_id": browser_state.active_tab_id,
        "tab_counter": browser_state.tab_counter,
        "tabs_loading": browser_state.tabs.values().filter(|t| t.is_loading).count(),
        "memory_usage": "N/A", // Se puede implementar con métricas del sistema
        "uptime": "N/A" // Se puede implementar con timestamp de inicio
    });

    Ok(stats)
}

/// Configurar zoom para la ventana principal
#[tauri::command]
pub async fn set_native_zoom(app: AppHandle, zoom_level: f64) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        // En Tauri, el zoom se maneja a través de CSS o JavaScript
        // Emitir evento para que el frontend maneje el zoom
        window
            .emit("zoom-changed", zoom_level)
            .map_err(|e| format!("Error al cambiar zoom: {}", e))?;

        Ok(())
    } else {
        Err("Ventana principal no encontrada".to_string())
    }
}

/// Obtener información del sistema para el navegador nativo
#[tauri::command]
pub async fn get_native_system_info() -> Result<serde_json::Value, String> {
    let info = serde_json::json!({
        "platform": std::env::consts::OS,
        "arch": std::env::consts::ARCH,
        "version": env!("CARGO_PKG_VERSION"),
        "name": env!("CARGO_PKG_NAME"),
        "description": "Navegador de escritorio independiente para desarrollo local"
    });

    Ok(info)
}

/// Configurar la aplicación como navegador por defecto (solo información)
#[tauri::command]
pub async fn get_default_browser_info() -> Result<serde_json::Value, String> {
    let info = serde_json::json!({
        "can_be_default": false,
        "is_default": false,
        "message": "Este navegador está especializado en desarrollo local y no está diseñado para ser el navegador por defecto del sistema.",
        "supported_protocols": ["http://localhost", "http://127.0.0.1", "file://"],
        "blocked_protocols": ["https://", "http://external-sites"]
    });

    Ok(info)
}

/// Exportar configuración del navegador
#[tauri::command]
pub async fn export_native_browser_config(
    state: tauri::State<'_, NativeBrowserStateManager>,
) -> Result<serde_json::Value, String> {
    let browser_state = state
        .lock()
        .map_err(|e| format!("Error al acceder al estado: {}", e))?;

    let config = serde_json::json!({
        "version": "1.0.0",
        "export_date": chrono::Utc::now().to_rfc3339(),
        "tabs": browser_state.tabs.values().collect::<Vec<_>>(),
        "active_tab_id": browser_state.active_tab_id,
        "settings": {
            "theme": "dark",
            "security_level": "strict",
            "auto_save_session": true
        }
    });

    Ok(config)
}

/// Importar configuración del navegador
#[tauri::command]
pub async fn import_native_browser_config(
    state: tauri::State<'_, NativeBrowserStateManager>,
    config: serde_json::Value,
) -> Result<(), String> {
    let mut browser_state = state
        .lock()
        .map_err(|e| format!("Error al acceder al estado: {}", e))?;

    // Validar configuración
    if let Some(tabs_array) = config.get("tabs").and_then(|v| v.as_array()) {
        browser_state.tabs.clear();

        for tab_value in tabs_array {
            if let Ok(tab) = serde_json::from_value::<NativeTab>(tab_value.clone()) {
                browser_state.tabs.insert(tab.id.clone(), tab);
            }
        }

        if let Some(active_id) = config.get("active_tab_id").and_then(|v| v.as_str()) {
            browser_state.active_tab_id = Some(active_id.to_string());
        }
    }

    Ok(())
}
