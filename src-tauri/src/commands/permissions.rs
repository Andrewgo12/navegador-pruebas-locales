// Comandos de permisos del sistema para el Navegador de Pruebas Locales

use crate::security::{SecurityManager, Permission, PermissionsConfig, PermissionResult};
use tauri::State;
use serde_json::Value;

/// Tipo de estado para el SecurityManager
pub type SecurityManagerState<'a> = State<'a, tokio::sync::Mutex<SecurityManager>>;

// =============================================================================
// COMANDOS DE VALIDACIÓN DE PERMISOS
// =============================================================================

/// Valida si un permiso está permitido
#[tauri::command]
pub async fn validate_permission(
    permission: String,
    tab_id: Option<String>,
    security_manager: SecurityManagerState<'_>,
) -> Result<String, String> {
    log::debug!("Validando permiso: {} para pestaña: {:?}", permission, tab_id);
    
    let permission_enum = match parse_permission(&permission) {
        Some(p) => p,
        None => return Err(format!("Permiso no reconocido: {}", permission)),
    };
    
    let manager = security_manager.lock().await;
    let result = manager.validate_permission(permission_enum, tab_id.as_deref()).await;
    
    let result_string = match result {
        PermissionResult::Allowed => "allowed".to_string(),
        PermissionResult::BlockedByConfig => "blocked_by_config".to_string(),
        PermissionResult::BlockedByPolicy(policy) => format!("blocked_by_policy:{}", policy),
        PermissionResult::BlockedByStrictMode => "blocked_by_strict_mode".to_string(),
        PermissionResult::UnknownPermission => "unknown_permission".to_string(),
    };
    
    log::debug!("Resultado de validación: {}", result_string);
    Ok(result_string)
}

/// Verifica si un permiso específico está bloqueado
#[tauri::command]
pub async fn is_permission_blocked(
    permission: String,
    tab_id: Option<String>,
    security_manager: SecurityManagerState<'_>,
) -> Result<bool, String> {
    let permission_enum = match parse_permission(&permission) {
        Some(p) => p,
        None => return Err(format!("Permiso no reconocido: {}", permission)),
    };
    
    let manager = security_manager.lock().await;
    let result = manager.validate_permission(permission_enum, tab_id.as_deref()).await;
    
    Ok(!matches!(result, PermissionResult::Allowed))
}

/// Obtiene una lista de todos los permisos disponibles
#[tauri::command]
pub async fn get_available_permissions() -> Result<Vec<String>, String> {
    let permissions = vec![
        "camera".to_string(),
        "microphone".to_string(),
        "geolocation".to_string(),
        "notifications".to_string(),
        "clipboard".to_string(),
        "persistent_storage".to_string(),
        "file_system_access".to_string(),
        "device_apis".to_string(),
        "webrtc".to_string(),
        "web_workers".to_string(),
        "service_workers".to_string(),
        "sensors".to_string(),
        "payment_apis".to_string(),
        "webauthn".to_string(),
        "fullscreen".to_string(),
        "vibration".to_string(),
        "battery".to_string(),
        "network_information".to_string(),
        "screen_orientation".to_string(),
        "wake_lock".to_string(),
    ];
    
    Ok(permissions)
}

// =============================================================================
// COMANDOS DE GESTIÓN DE PERMISOS POR PESTAÑA
// =============================================================================

/// Bloquea un permiso para una pestaña específica
#[tauri::command]
pub async fn block_permission_for_tab(
    tab_id: String,
    permission: String,
    security_manager: SecurityManagerState<'_>,
) -> Result<(), String> {
    log::info!("Bloqueando permiso '{}' para pestaña: {}", permission, tab_id);
    
    let permission_enum = match parse_permission(&permission) {
        Some(p) => p,
        None => return Err(format!("Permiso no reconocido: {}", permission)),
    };
    
    let manager = security_manager.lock().await;
    manager.block_permission_for_tab(&tab_id, permission_enum).await;
    
    log::info!("Permiso '{}' bloqueado para pestaña: {}", permission, tab_id);
    Ok(())
}

/// Permite un permiso para una pestaña específica
#[tauri::command]
pub async fn allow_permission_for_tab(
    tab_id: String,
    permission: String,
    security_manager: SecurityManagerState<'_>,
) -> Result<(), String> {
    log::info!("Permitiendo permiso '{}' para pestaña: {}", permission, tab_id);
    
    let permission_enum = match parse_permission(&permission) {
        Some(p) => p,
        None => return Err(format!("Permiso no reconocido: {}", permission)),
    };
    
    let manager = security_manager.lock().await;
    manager.allow_permission_for_tab(&tab_id, permission_enum).await;
    
    log::info!("Permiso '{}' permitido para pestaña: {}", permission, tab_id);
    Ok(())
}

/// Limpia todos los permisos de una pestaña
#[tauri::command]
pub async fn clear_tab_permissions(
    tab_id: String,
    security_manager: SecurityManagerState<'_>,
) -> Result<(), String> {
    log::info!("Limpiando permisos para pestaña: {}", tab_id);
    
    let manager = security_manager.lock().await;
    manager.clear_tab_permissions(&tab_id).await;
    
    log::info!("Permisos limpiados para pestaña: {}", tab_id);
    Ok(())
}

// =============================================================================
// COMANDOS DE CONFIGURACIÓN DE PERMISOS
// =============================================================================

/// Obtiene la configuración actual de permisos
#[tauri::command]
pub async fn get_permissions_config(
    security_manager: SecurityManagerState<'_>,
) -> Result<PermissionsConfig, String> {
    log::debug!("Obteniendo configuración de permisos");
    
    let manager = security_manager.lock().await;
    let config = manager.get_permissions_config().await;
    
    Ok(config)
}

/// Actualiza la configuración de permisos
#[tauri::command]
pub async fn update_permissions_config(
    config: PermissionsConfig,
    security_manager: SecurityManagerState<'_>,
) -> Result<(), String> {
    log::info!("Actualizando configuración de permisos");
    
    let manager = security_manager.lock().await;
    manager.update_permissions_config(config).await;
    
    log::info!("Configuración de permisos actualizada exitosamente");
    Ok(())
}

/// Habilita o deshabilita un permiso específico globalmente
#[tauri::command]
pub async fn toggle_permission_globally(
    permission: String,
    enabled: bool,
    security_manager: SecurityManagerState<'_>,
) -> Result<(), String> {
    log::info!("Cambiando permiso '{}' globalmente: {}", permission, enabled);
    
    let manager = security_manager.lock().await;
    let mut config = manager.get_permissions_config().await;
    
    // Actualizar configuración según el permiso
    match permission.as_str() {
        "camera" => config.block_camera = !enabled,
        "microphone" => config.block_microphone = !enabled,
        "geolocation" => config.block_geolocation = !enabled,
        "notifications" => config.block_notifications = !enabled,
        "clipboard" => config.block_clipboard = !enabled,
        "persistent_storage" => config.block_persistent_storage = !enabled,
        "file_system_access" => config.block_file_system_access = !enabled,
        "device_apis" => config.block_device_apis = !enabled,
        "webrtc" => config.block_webrtc = !enabled,
        "web_workers" => config.block_web_workers = !enabled,
        "service_workers" => config.block_service_workers = !enabled,
        "sensors" => config.block_sensors = !enabled,
        "payment_apis" => config.block_payment_apis = !enabled,
        "webauthn" => config.block_webauthn = !enabled,
        _ => return Err(format!("Permiso no reconocido: {}", permission)),
    }
    
    manager.update_permissions_config(config).await;
    
    log::info!("Permiso '{}' {} globalmente", permission, if enabled { "habilitado" } else { "deshabilitado" });
    Ok(())
}

/// Habilita o deshabilita el modo estricto
#[tauri::command]
pub async fn toggle_strict_mode(
    enabled: bool,
    security_manager: SecurityManagerState<'_>,
) -> Result<(), String> {
    log::info!("Cambiando modo estricto: {}", enabled);
    
    let manager = security_manager.lock().await;
    let mut config = manager.get_permissions_config().await;
    config.strict_mode = enabled;
    
    manager.update_permissions_config(config).await;
    
    log::info!("Modo estricto {}", if enabled { "habilitado" } else { "deshabilitado" });
    Ok(())
}

// =============================================================================
// COMANDOS DE ESTADÍSTICAS Y REPORTES
// =============================================================================

/// Obtiene estadísticas de permisos
#[tauri::command]
pub async fn get_permission_stats(
    security_manager: SecurityManagerState<'_>,
) -> Result<Value, String> {
    log::debug!("Obteniendo estadísticas de permisos");
    
    let manager = security_manager.lock().await;
    let stats = manager.get_permission_stats().await;
    
    match serde_json::to_value(stats) {
        Ok(value) => Ok(value),
        Err(e) => Err(format!("Error serializando estadísticas: {}", e)),
    }
}

/// Genera un reporte completo de seguridad
#[tauri::command]
pub async fn generate_security_report(
    security_manager: SecurityManagerState<'_>,
) -> Result<Value, String> {
    log::info!("Generando reporte de seguridad");
    
    let manager = security_manager.lock().await;
    let report = manager.generate_security_report().await;
    
    match serde_json::to_value(report) {
        Ok(value) => Ok(value),
        Err(e) => Err(format!("Error serializando reporte: {}", e)),
    }
}

/// Obtiene el nivel de seguridad actual
#[tauri::command]
pub async fn get_security_level(
    security_manager: SecurityManagerState<'_>,
) -> Result<String, String> {
    log::debug!("Obteniendo nivel de seguridad");
    
    let manager = security_manager.lock().await;
    let report = manager.generate_security_report().await;
    
    let level = match report.permissions_report.security_level {
        crate::security::permissions::SecurityLevel::Minimal => "minimal",
        crate::security::permissions::SecurityLevel::Low => "low",
        crate::security::permissions::SecurityLevel::Medium => "medium",
        crate::security::permissions::SecurityLevel::High => "high",
        crate::security::permissions::SecurityLevel::Maximum => "maximum",
    };
    
    Ok(level.to_string())
}

// =============================================================================
// FUNCIONES DE UTILIDAD
// =============================================================================

/// Convierte string a enum Permission
fn parse_permission(permission: &str) -> Option<Permission> {
    match permission.to_lowercase().as_str() {
        "camera" => Some(Permission::Camera),
        "microphone" => Some(Permission::Microphone),
        "geolocation" => Some(Permission::Geolocation),
        "notifications" => Some(Permission::Notifications),
        "clipboard" => Some(Permission::Clipboard),
        "persistent_storage" => Some(Permission::PersistentStorage),
        "file_system_access" => Some(Permission::FileSystemAccess),
        "device_apis" => Some(Permission::DeviceApis),
        "webrtc" => Some(Permission::WebRTC),
        "web_workers" => Some(Permission::WebWorkers),
        "service_workers" => Some(Permission::ServiceWorkers),
        "sensors" => Some(Permission::Sensors),
        "payment_apis" => Some(Permission::PaymentApis),
        "webauthn" => Some(Permission::WebAuthn),
        "fullscreen" => Some(Permission::Fullscreen),
        "vibration" => Some(Permission::Vibration),
        "battery" => Some(Permission::Battery),
        "network_information" => Some(Permission::NetworkInformation),
        "screen_orientation" => Some(Permission::ScreenOrientation),
        "wake_lock" => Some(Permission::WakeLock),
        _ => None,
    }
}
