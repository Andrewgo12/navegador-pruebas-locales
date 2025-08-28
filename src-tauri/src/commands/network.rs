// Comandos de red para el Navegador de Pruebas Locales

use crate::network::{NetworkManager, NetworkConfig, NetworkValidationResult, NetworkStats};
use tauri::State;
use serde_json::Value;

/// Tipo de estado para el NetworkManager
pub type NetworkManagerState<'a> = State<'a, tokio::sync::Mutex<NetworkManager>>;

// =============================================================================
// COMANDOS DE VALIDACIÓN DE RED
// =============================================================================

/// Valida si una URL es permitida por el filtro de red
#[tauri::command]
pub async fn validate_network_url(
    url: String,
    network_manager: NetworkManagerState<'_>,
) -> Result<bool, String> {
    log::debug!("Validando URL de red: {}", url);
    
    let manager = network_manager.lock().await;
    
    match manager.validate_url(&url).await {
        NetworkValidationResult::Allowed => {
            log::debug!("URL permitida: {}", url);
            Ok(true)
        }
        result => {
            log::warn!("URL bloqueada: {} - Razón: {:?}", url, result);
            Ok(false)
        }
    }
}

/// Obtiene el resultado detallado de validación de una URL
#[tauri::command]
pub async fn get_url_validation_result(
    url: String,
    network_manager: NetworkManagerState<'_>,
) -> Result<String, String> {
    log::debug!("Obteniendo resultado de validación para: {}", url);
    
    let manager = network_manager.lock().await;
    let result = manager.validate_url(&url).await;
    
    let result_string = match result {
        NetworkValidationResult::Allowed => "allowed".to_string(),
        NetworkValidationResult::BlockedInternet => "blocked_internet".to_string(),
        NetworkValidationResult::BlockedNotLocalhost => "blocked_not_localhost".to_string(),
        NetworkValidationResult::BlockedIp(ip) => format!("blocked_ip:{}", ip),
        NetworkValidationResult::BlockedDomain(domain) => format!("blocked_domain:{}", domain),
        NetworkValidationResult::BlockedPort(port) => format!("blocked_port:{}", port),
        NetworkValidationResult::BlockedStrict => "blocked_strict".to_string(),
        NetworkValidationResult::InvalidUrl => "invalid_url".to_string(),
    };
    
    Ok(result_string)
}

/// Verifica si una IP es localhost
#[tauri::command]
pub async fn is_localhost_ip(ip: String) -> Result<bool, String> {
    Ok(crate::network::NetworkUtils::is_localhost_ip(&ip))
}

/// Verifica si un dominio es localhost
#[tauri::command]
pub async fn is_localhost_domain(domain: String) -> Result<bool, String> {
    Ok(crate::network::NetworkUtils::is_localhost_domain(&domain))
}

/// Extrae el host de una URL
#[tauri::command]
pub async fn extract_host_from_url(url: String) -> Result<Option<String>, String> {
    Ok(crate::network::NetworkUtils::extract_host(&url))
}

/// Extrae el puerto de una URL
#[tauri::command]
pub async fn extract_port_from_url(url: String) -> Result<Option<u16>, String> {
    Ok(crate::network::NetworkUtils::extract_port(&url))
}

// =============================================================================
// COMANDOS DE CONFIGURACIÓN DE RED
// =============================================================================

/// Obtiene la configuración actual de red
#[tauri::command]
pub async fn get_network_config(
    network_manager: NetworkManagerState<'_>,
) -> Result<NetworkConfig, String> {
    log::debug!("Obteniendo configuración de red");
    
    let manager = network_manager.lock().await;
    let config = manager.get_config().await;
    
    Ok(config)
}

/// Actualiza la configuración de red
#[tauri::command]
pub async fn update_network_config(
    config: NetworkConfig,
    network_manager: NetworkManagerState<'_>,
) -> Result<(), String> {
    log::info!("Actualizando configuración de red");
    
    let manager = network_manager.lock().await;
    
    match manager.update_config(config).await {
        Ok(()) => {
            log::info!("Configuración de red actualizada exitosamente");
            Ok(())
        }
        Err(e) => {
            log::error!("Error actualizando configuración de red: {}", e);
            Err(format!("Error actualizando configuración: {}", e))
        }
    }
}

/// Habilita o deshabilita el bloqueo de Internet
#[tauri::command]
pub async fn toggle_internet_blocking(
    enabled: bool,
    network_manager: NetworkManagerState<'_>,
) -> Result<(), String> {
    log::info!("Cambiando bloqueo de Internet: {}", enabled);
    
    let manager = network_manager.lock().await;
    let mut config = manager.get_config().await;
    config.block_internet = enabled;
    
    match manager.update_config(config).await {
        Ok(()) => {
            log::info!("Bloqueo de Internet {}", if enabled { "habilitado" } else { "deshabilitado" });
            Ok(())
        }
        Err(e) => {
            log::error!("Error cambiando bloqueo de Internet: {}", e);
            Err(format!("Error cambiando configuración: {}", e))
        }
    }
}

/// Habilita o deshabilita el modo solo localhost
#[tauri::command]
pub async fn toggle_localhost_only(
    enabled: bool,
    network_manager: NetworkManagerState<'_>,
) -> Result<(), String> {
    log::info!("Cambiando modo solo localhost: {}", enabled);
    
    let manager = network_manager.lock().await;
    let mut config = manager.get_config().await;
    config.localhost_only = enabled;
    
    match manager.update_config(config).await {
        Ok(()) => {
            log::info!("Modo solo localhost {}", if enabled { "habilitado" } else { "deshabilitado" });
            Ok(())
        }
        Err(e) => {
            log::error!("Error cambiando modo localhost: {}", e);
            Err(format!("Error cambiando configuración: {}", e))
        }
    }
}

/// Agrega una IP a la lista de permitidas
#[tauri::command]
pub async fn add_allowed_ip(
    ip: String,
    network_manager: NetworkManagerState<'_>,
) -> Result<(), String> {
    log::info!("Agregando IP permitida: {}", ip);
    
    let manager = network_manager.lock().await;
    let mut config = manager.get_config().await;
    config.allowed_ips.insert(ip.clone());
    
    match manager.update_config(config).await {
        Ok(()) => {
            log::info!("IP agregada a lista de permitidas: {}", ip);
            Ok(())
        }
        Err(e) => {
            log::error!("Error agregando IP permitida: {}", e);
            Err(format!("Error agregando IP: {}", e))
        }
    }
}

/// Remueve una IP de la lista de permitidas
#[tauri::command]
pub async fn remove_allowed_ip(
    ip: String,
    network_manager: NetworkManagerState<'_>,
) -> Result<(), String> {
    log::info!("Removiendo IP permitida: {}", ip);
    
    let manager = network_manager.lock().await;
    let mut config = manager.get_config().await;
    config.allowed_ips.remove(&ip);
    
    match manager.update_config(config).await {
        Ok(()) => {
            log::info!("IP removida de lista de permitidas: {}", ip);
            Ok(())
        }
        Err(e) => {
            log::error!("Error removiendo IP permitida: {}", e);
            Err(format!("Error removiendo IP: {}", e))
        }
    }
}

/// Agrega un dominio a la lista de permitidos
#[tauri::command]
pub async fn add_allowed_domain(
    domain: String,
    network_manager: NetworkManagerState<'_>,
) -> Result<(), String> {
    log::info!("Agregando dominio permitido: {}", domain);
    
    let manager = network_manager.lock().await;
    let mut config = manager.get_config().await;
    config.allowed_domains.insert(domain.clone());
    
    match manager.update_config(config).await {
        Ok(()) => {
            log::info!("Dominio agregado a lista de permitidos: {}", domain);
            Ok(())
        }
        Err(e) => {
            log::error!("Error agregando dominio permitido: {}", e);
            Err(format!("Error agregando dominio: {}", e))
        }
    }
}

/// Remueve un dominio de la lista de permitidos
#[tauri::command]
pub async fn remove_allowed_domain(
    domain: String,
    network_manager: NetworkManagerState<'_>,
) -> Result<(), String> {
    log::info!("Removiendo dominio permitido: {}", domain);
    
    let manager = network_manager.lock().await;
    let mut config = manager.get_config().await;
    config.allowed_domains.remove(&domain);
    
    match manager.update_config(config).await {
        Ok(()) => {
            log::info!("Dominio removido de lista de permitidos: {}", domain);
            Ok(())
        }
        Err(e) => {
            log::error!("Error removiendo dominio permitido: {}", e);
            Err(format!("Error removiendo dominio: {}", e))
        }
    }
}

// =============================================================================
// COMANDOS DE ESTADÍSTICAS Y MONITOREO
// =============================================================================

/// Obtiene las estadísticas de red
#[tauri::command]
pub async fn get_network_stats(
    network_manager: NetworkManagerState<'_>,
) -> Result<NetworkStats, String> {
    log::debug!("Obteniendo estadísticas de red");
    
    let manager = network_manager.lock().await;
    let stats = manager.get_stats().await;
    
    Ok(stats)
}

/// Obtiene eventos recientes de red
#[tauri::command]
pub async fn get_recent_network_events(
    limit: Option<usize>,
    network_manager: NetworkManagerState<'_>,
) -> Result<Value, String> {
    log::debug!("Obteniendo eventos recientes de red");
    
    let manager = network_manager.lock().await;
    let events = manager.get_recent_events(limit.unwrap_or(100)).await;
    
    match serde_json::to_value(events) {
        Ok(value) => Ok(value),
        Err(e) => Err(format!("Error serializando eventos: {}", e)),
    }
}

/// Limpia las estadísticas de red
#[tauri::command]
pub async fn clear_network_stats(
    network_manager: NetworkManagerState<'_>,
) -> Result<(), String> {
    log::info!("Limpiando estadísticas de red");
    
    let manager = network_manager.lock().await;
    manager.clear_stats().await;
    
    log::info!("Estadísticas de red limpiadas");
    Ok(())
}

/// Registra una conexión activa
#[tauri::command]
pub async fn register_network_connection(
    connection_id: String,
    network_manager: NetworkManagerState<'_>,
) -> Result<(), String> {
    log::debug!("Registrando conexión de red: {}", connection_id);
    
    let manager = network_manager.lock().await;
    manager.register_connection(&connection_id).await;
    
    Ok(())
}

/// Cierra una conexión de red
#[tauri::command]
pub async fn close_network_connection(
    connection_id: String,
    network_manager: NetworkManagerState<'_>,
) -> Result<(), String> {
    log::debug!("Cerrando conexión de red: {}", connection_id);
    
    let manager = network_manager.lock().await;
    manager.close_connection(&connection_id).await;
    
    Ok(())
}

// =============================================================================
// COMANDOS DE UTILIDAD
// =============================================================================

/// Verifica si un puerto está en el rango de desarrollo
#[tauri::command]
pub async fn is_development_port(port: u16) -> Result<bool, String> {
    Ok(crate::network::NetworkUtils::is_development_port(port))
}

/// Genera un reporte de seguridad de red
#[tauri::command]
pub async fn generate_network_security_report(
    network_manager: NetworkManagerState<'_>,
) -> Result<Value, String> {
    log::info!("Generando reporte de seguridad de red");
    
    let manager = network_manager.lock().await;
    let stats = manager.get_stats().await;
    let config = manager.get_config().await;
    let recent_events = manager.get_recent_events(50).await;
    
    let report = serde_json::json!({
        "timestamp": chrono::Utc::now().to_rfc3339(),
        "config": config,
        "stats": stats,
        "recent_events": recent_events,
        "security_status": {
            "internet_blocked": config.block_internet,
            "localhost_only": config.localhost_only,
            "strict_mode": config.strict_mode,
            "allowed_ips_count": config.allowed_ips.len(),
            "allowed_domains_count": config.allowed_domains.len(),
            "blocked_ports_count": config.blocked_ports.len()
        }
    });
    
    Ok(report)
}

/// Prueba la conectividad a una URL específica
#[tauri::command]
pub async fn test_network_connectivity(
    url: String,
    network_manager: NetworkManagerState<'_>,
) -> Result<Value, String> {
    log::info!("Probando conectividad a: {}", url);
    
    let manager = network_manager.lock().await;
    let validation_result = manager.validate_url(&url).await;
    
    let result = serde_json::json!({
        "url": url,
        "allowed": matches!(validation_result, NetworkValidationResult::Allowed),
        "result": format!("{:?}", validation_result),
        "timestamp": chrono::Utc::now().to_rfc3339(),
        "host": crate::network::NetworkUtils::extract_host(&url),
        "port": crate::network::NetworkUtils::extract_port(&url)
    });
    
    Ok(result)
}
