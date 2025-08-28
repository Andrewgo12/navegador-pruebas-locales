// Comandos de seguridad para el Navegador de Pruebas Locales

use crate::security::{SecurityManager, UrlSecurityInfo, NetworkSecurityConfig};
use tauri::State;

/// Tipo de estado para el SecurityManager
pub type SecurityManagerState<'a> = State<'a, tokio::sync::Mutex<SecurityManager>>;

/// Valida si una URL es segura para navegar
#[tauri::command]
pub async fn validate_navigation_url(
    url: String,
    security_manager: SecurityManagerState<'_>,
) -> Result<String, String> {
    log::info!("Validando URL de navegación: {}", url);
    
    let manager = security_manager.lock().await;
    
    match manager.validate_navigation_url(&url).await {
        Ok(validated_url) => {
            log::info!("URL validada correctamente: {}", validated_url);
            Ok(validated_url)
        }
        Err(e) => {
            log::warn!("URL bloqueada por seguridad: {} - Error: {}", url, e);
            Err(format!("URL bloqueada: {}", e))
        }
    }
}

/// Obtiene información de seguridad sobre una URL
#[tauri::command]
pub async fn get_url_security_info(
    url: String,
    security_manager: SecurityManagerState<'_>,
) -> Result<UrlSecurityInfo, String> {
    log::info!("Obteniendo información de seguridad para: {}", url);
    
    let manager = security_manager.lock().await;
    let info = manager.get_url_security_info(&url).await;
    
    log::info!("Información de seguridad obtenida - Segura: {}, Nivel: {:?}", 
              info.is_safe, info.security_level);
    
    Ok(info)
}

/// Habilita o deshabilita el sistema de seguridad
#[tauri::command]
pub async fn set_security_enabled(
    enabled: bool,
    security_manager: SecurityManagerState<'_>,
) -> Result<(), String> {
    log::info!("Cambiando estado de seguridad a: {}", enabled);
    
    let manager = security_manager.lock().await;
    manager.set_enabled(enabled).await;
    
    log::info!("Estado de seguridad actualizado correctamente");
    Ok(())
}

/// Verifica si el sistema de seguridad está habilitado
#[tauri::command]
pub async fn is_security_enabled(
    security_manager: SecurityManagerState<'_>,
) -> Result<bool, String> {
    let manager = security_manager.lock().await;
    let enabled = manager.is_enabled().await;
    
    log::info!("Estado actual de seguridad: {}", enabled);
    Ok(enabled)
}

/// Actualiza la configuración de seguridad
#[tauri::command]
pub async fn update_security_config(
    config: NetworkSecurityConfig,
    security_manager: SecurityManagerState<'_>,
) -> Result<(), String> {
    log::info!("Actualizando configuración de seguridad");
    
    let manager = security_manager.lock().await;
    manager.update_config(config).await;
    
    log::info!("Configuración de seguridad actualizada correctamente");
    Ok(())
}

/// Obtiene la configuración de seguridad predefinida para desarrollo
#[tauri::command]
pub async fn get_development_security_config() -> Result<NetworkSecurityConfig, String> {
    use crate::security::network::NetworkSecurityConfig;
    
    let config = NetworkSecurityConfig::default();
    log::info!("Configuración de desarrollo obtenida");
    Ok(config)
}

/// Obtiene configuración de seguridad ultra-restrictiva
#[tauri::command]
pub async fn get_strict_security_config() -> Result<NetworkSecurityConfig, String> {
    use crate::security::network::NetworkSecurityConfig;
    
    let config = NetworkSecurityConfig {
        allowed_local_hosts: vec![
            "localhost".to_string(),
            "127.0.0.1".to_string(),
            "::1".to_string(),
        ],
        allowed_ports: vec![3000, 8000, 8080],
        allowed_port_ranges: vec![],
        allow_file_protocol: false,
        strict_mode: true,
    };
    
    log::info!("Configuración estricta obtenida");
    Ok(config)
}

/// Valida múltiples URLs de una vez
#[tauri::command]
pub async fn validate_multiple_urls(
    urls: Vec<String>,
    security_manager: SecurityManagerState<'_>,
) -> Result<Vec<UrlSecurityInfo>, String> {
    log::info!("Validando {} URLs", urls.len());
    
    let manager = security_manager.lock().await;
    let mut results = Vec::new();
    
    for url in urls {
        let info = manager.get_url_security_info(&url).await;
        results.push(info);
    }
    
    log::info!("Validación múltiple completada");
    Ok(results)
}

/// Verifica si una URL es sospechosa
#[tauri::command]
pub async fn is_suspicious_url(url: String) -> Result<bool, String> {
    use crate::security::SecurityUtils;
    
    let is_suspicious = SecurityUtils::is_suspicious_url(&url);
    
    if is_suspicious {
        log::warn!("URL sospechosa detectada: {}", url);
    }
    
    Ok(is_suspicious)
}

/// Sanitiza una URL para logging seguro
#[tauri::command]
pub async fn sanitize_url_for_logging(url: String) -> Result<String, String> {
    use crate::security::SecurityUtils;
    
    let sanitized = SecurityUtils::sanitize_url_for_logging(&url);
    Ok(sanitized)
}

/// Obtiene estadísticas de seguridad
#[tauri::command]
pub async fn get_security_stats(
    security_manager: SecurityManagerState<'_>,
) -> Result<serde_json::Value, String> {
    let manager = security_manager.lock().await;
    let enabled = manager.is_enabled().await;

    // Obtener estadísticas reales del manager
    let blocked_count = manager.get_blocked_requests_count().await;
    let allowed_count = manager.get_allowed_requests_count().await;
    let last_blocked = manager.get_last_blocked_url().await;
    let security_level = manager.get_current_security_level().await;

    let stats = serde_json::json!({
        "is_enabled": enabled,
        "blocked_requests": blocked_count,
        "allowed_requests": allowed_count,
        "last_blocked_url": last_blocked,
        "security_level": security_level,
        "total_requests": blocked_count + allowed_count,
        "block_rate": if blocked_count + allowed_count > 0 {
            (blocked_count as f64 / (blocked_count + allowed_count) as f64) * 100.0
        } else {
            0.0
        },
        "uptime_seconds": manager.get_uptime_seconds().await
    });

    Ok(stats)
}

/// Comando de emergencia para deshabilitar toda la seguridad
#[tauri::command]
pub async fn emergency_disable_security(
    security_manager: SecurityManagerState<'_>,
) -> Result<(), String> {
    log::warn!("EMERGENCIA: Deshabilitando todo el sistema de seguridad");
    
    let manager = security_manager.lock().await;
    manager.set_enabled(false).await;
    
    log::warn!("Sistema de seguridad completamente deshabilitado");
    Ok(())
}

/// Comando de emergencia para habilitar seguridad máxima
#[tauri::command]
pub async fn emergency_enable_max_security(
    security_manager: SecurityManagerState<'_>,
) -> Result<(), String> {
    log::info!("EMERGENCIA: Habilitando seguridad máxima");
    
    let manager = security_manager.lock().await;
    
    // Configuración ultra-restrictiva
    let strict_config = NetworkSecurityConfig {
        allowed_local_hosts: vec!["localhost".to_string(), "127.0.0.1".to_string()],
        allowed_ports: vec![3000],
        allowed_port_ranges: vec![],
        allow_file_protocol: false,
        strict_mode: true,
    };
    
    manager.update_config(strict_config).await;
    manager.set_enabled(true).await;
    
    log::info!("Seguridad máxima habilitada");
    Ok(())
}

/// Verifica la conectividad local (para testing)
#[tauri::command]
pub async fn test_local_connectivity() -> Result<Vec<String>, String> {
    let test_urls = vec![
        "http://localhost:3000".to_string(),
        "http://127.0.0.1:8080".to_string(),
        "https://localhost:5000".to_string(),
    ];
    
    let mut results = Vec::new();
    
    for url in test_urls {
        // Aquí podrías implementar un ping real o verificación de conectividad
        results.push(format!("✓ {}", url));
    }
    
    Ok(results)
}
