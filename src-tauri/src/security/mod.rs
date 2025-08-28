pub mod validator;
pub mod advanced_validator;
pub mod network;
pub mod permissions;
pub mod policies;

use serde::{Deserialize, Serialize};

pub use validator::*;
pub use advanced_validator::*;
pub use network::{
    NetworkSecurityValidator,
    NetworkSecurityConfig,
    NetworkSecurityError,
    UrlSecurityInfo,
    SecurityLevel,
};
pub use permissions::{
    PermissionsManager,
    PermissionsConfig,
    Permission,
    PermissionPolicy,
    PermissionResult,
    PermissionStats,
    PermissionsReport,
};
pub use policies::{
    SecurityPolicyManager,
    SecurityPolicy,
    PermissionType,
    PermissionState,
    SecurityLevel as PolicySecurityLevel,
    SecurityEvent,
    SecurityEventType,
    SecurityEventResult,
    PermissionConfig,
};

use std::sync::Arc;
use tokio::sync::RwLock;

/// Manager principal de seguridad
pub struct SecurityManager {
    network_validator: Arc<RwLock<NetworkSecurityValidator>>,
    permissions_manager: Arc<RwLock<PermissionsManager>>,
    is_enabled: Arc<RwLock<bool>>,
    blocked_requests_count: Arc<RwLock<u64>>,
    allowed_requests_count: Arc<RwLock<u64>>,
    last_blocked_url: Arc<RwLock<Option<String>>>,
    start_time: std::time::Instant,
}

impl SecurityManager {
    /// Crea un nuevo manager de seguridad con configuración por defecto
    pub fn new() -> Self {
        let validator = NetworkSecurityValidator::with_default_config();
        let permissions_manager = PermissionsManager::new(PermissionsConfig::default());

        Self {
            network_validator: Arc::new(RwLock::new(validator)),
            permissions_manager: Arc::new(RwLock::new(permissions_manager)),
            is_enabled: Arc::new(RwLock::new(true)),
            blocked_requests_count: Arc::new(RwLock::new(0)),
            allowed_requests_count: Arc::new(RwLock::new(0)),
            last_blocked_url: Arc::new(RwLock::new(None)),
            start_time: std::time::Instant::now(),
        }
    }

    /// Crea un manager de seguridad con configuración personalizada
    pub fn with_config(config: NetworkSecurityConfig) -> Self {
        let validator = NetworkSecurityValidator::new(config);
        let permissions_manager = PermissionsManager::new(PermissionsConfig::default());

        Self {
            network_validator: Arc::new(RwLock::new(validator)),
            permissions_manager: Arc::new(RwLock::new(permissions_manager)),
            is_enabled: Arc::new(RwLock::new(true)),
            blocked_requests_count: Arc::new(RwLock::new(0)),
            allowed_requests_count: Arc::new(RwLock::new(0)),
            last_blocked_url: Arc::new(RwLock::new(None)),
            start_time: std::time::Instant::now(),
        }
    }

    /// Valida si una URL es segura para navegar
    pub async fn validate_navigation_url(&self, url: &str) -> Result<String, NetworkSecurityError> {
        if !*self.is_enabled.read().await {
            // Incrementar contador de permitidas
            *self.allowed_requests_count.write().await += 1;
            return Ok(url.to_string());
        }

        let validator = self.network_validator.read().await;
        match validator.validate_url(url) {
            Ok(validated_url) => {
                // Incrementar contador de permitidas
                *self.allowed_requests_count.write().await += 1;
                Ok(validated_url.to_string())
            },
            Err(e) => {
                // Incrementar contador de bloqueadas y registrar URL
                *self.blocked_requests_count.write().await += 1;
                *self.last_blocked_url.write().await = Some(url.to_string());
                Err(e)
            }
        }
    }

    /// Obtiene información de seguridad sobre una URL
    pub async fn get_url_security_info(&self, url: &str) -> UrlSecurityInfo {
        let validator = self.network_validator.read().await;
        validator.get_url_security_info(url)
    }

    /// Habilita o deshabilita la validación de seguridad
    pub async fn set_enabled(&self, enabled: bool) {
        *self.is_enabled.write().await = enabled;
    }

    /// Verifica si la seguridad está habilitada
    pub async fn is_enabled(&self) -> bool {
        *self.is_enabled.read().await
    }

    /// Actualiza la configuración de seguridad
    pub async fn update_config(&self, config: NetworkSecurityConfig) {
        let mut validator = self.network_validator.write().await;
        *validator = NetworkSecurityValidator::new(config);
    }

    /// Inicializa el manager de seguridad
    pub async fn initialize(&self) -> Result<(), SecurityError> {
        log::info!("Inicializando SecurityManager");

        // Inicializar permissions manager
        let permissions_manager = self.permissions_manager.read().await;
        permissions_manager.initialize().await?;
        drop(permissions_manager);

        log::info!("SecurityManager inicializado correctamente");
        Ok(())
    }

    /// Valida si un permiso está permitido
    pub async fn validate_permission(&self, permission: Permission, tab_id: Option<&str>) -> PermissionResult {
        let permissions_manager = self.permissions_manager.read().await;
        permissions_manager.validate_permission(permission, tab_id).await
    }

    /// Bloquea un permiso para una pestaña específica
    pub async fn block_permission_for_tab(&self, tab_id: &str, permission: Permission) {
        let permissions_manager = self.permissions_manager.read().await;
        permissions_manager.block_permission_for_tab(tab_id, permission).await;
    }

    /// Permite un permiso para una pestaña específica
    pub async fn allow_permission_for_tab(&self, tab_id: &str, permission: Permission) {
        let permissions_manager = self.permissions_manager.read().await;
        permissions_manager.allow_permission_for_tab(tab_id, permission).await;
    }

    /// Limpia permisos de una pestaña
    pub async fn clear_tab_permissions(&self, tab_id: &str) {
        let permissions_manager = self.permissions_manager.read().await;
        permissions_manager.clear_tab_permissions(tab_id).await;
    }

    /// Obtiene estadísticas de permisos
    pub async fn get_permission_stats(&self) -> PermissionStats {
        let permissions_manager = self.permissions_manager.read().await;
        permissions_manager.get_permission_stats().await
    }

    /// Obtiene la configuración de permisos
    pub async fn get_permissions_config(&self) -> PermissionsConfig {
        let permissions_manager = self.permissions_manager.read().await;
        permissions_manager.get_config().await
    }

    /// Actualiza la configuración de permisos
    pub async fn update_permissions_config(&self, config: PermissionsConfig) {
        let permissions_manager = self.permissions_manager.read().await;
        permissions_manager.update_config(config).await;
    }

    /// Genera un reporte completo de seguridad
    pub async fn generate_security_report(&self) -> SecurityReport {
        let permissions_manager = self.permissions_manager.read().await;
        let permissions_report = permissions_manager.generate_permissions_report().await;

        SecurityReport {
            timestamp: chrono::Utc::now(),
            network_security_enabled: *self.is_enabled.read().await,
            permissions_report,
        }
    }

    /// Obtiene el número de requests bloqueadas
    pub async fn get_blocked_requests_count(&self) -> u64 {
        *self.blocked_requests_count.read().await
    }

    /// Obtiene el número de requests permitidas
    pub async fn get_allowed_requests_count(&self) -> u64 {
        *self.allowed_requests_count.read().await
    }

    /// Obtiene la última URL bloqueada
    pub async fn get_last_blocked_url(&self) -> Option<String> {
        self.last_blocked_url.read().await.clone()
    }

    /// Obtiene el nivel de seguridad actual
    pub async fn get_current_security_level(&self) -> String {
        if *self.is_enabled.read().await {
            "strict".to_string()
        } else {
            "disabled".to_string()
        }
    }

    /// Obtiene el tiempo de funcionamiento en segundos
    pub async fn get_uptime_seconds(&self) -> u64 {
        self.start_time.elapsed().as_secs()
    }

    /// Resetea las estadísticas de seguridad
    pub async fn reset_stats(&self) {
        *self.blocked_requests_count.write().await = 0;
        *self.allowed_requests_count.write().await = 0;
        *self.last_blocked_url.write().await = None;
    }
}

impl Default for SecurityManager {
    fn default() -> Self {
        Self::new()
    }
}

/// Utilidades de seguridad
pub struct SecurityUtils;

impl SecurityUtils {
    /// Sanitiza una URL para logging seguro
    pub fn sanitize_url_for_logging(url: &str) -> String {
        if let Ok(parsed) = url::Url::parse(url) {
            format!("{}://{}:{}",
                parsed.scheme(),
                parsed.host_str().unwrap_or("unknown"),
                parsed.port().unwrap_or(80)
            )
        } else {
            "[URL inválida]".to_string()
        }
    }

    /// Verifica si una URL parece ser maliciosa
    pub fn is_suspicious_url(url: &str) -> bool {
        let suspicious_patterns = [
            "javascript:",
            "data:",
            "vbscript:",
            "about:blank",
        ];

        let url_lower = url.to_lowercase();
        suspicious_patterns.iter().any(|pattern| url_lower.starts_with(pattern))
    }

    /// Genera un hash de URL para tracking sin exponer la URL completa
    pub fn hash_url(url: &str) -> String {
        use std::collections::hash_map::DefaultHasher;
        use std::hash::{Hash, Hasher};

        let mut hasher = DefaultHasher::new();
        url.hash(&mut hasher);
        format!("{:x}", hasher.finish())
    }
}

/// Reporte completo de seguridad
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SecurityReport {
    /// Timestamp del reporte
    pub timestamp: chrono::DateTime<chrono::Utc>,
    /// Si la seguridad de red está habilitada
    pub network_security_enabled: bool,
    /// Reporte de permisos
    pub permissions_report: PermissionsReport,
}

/// Errores del sistema de seguridad
#[derive(Debug, thiserror::Error)]
pub enum SecurityError {
    #[error("Error de red: {0}")]
    NetworkError(String),

    #[error("Error de política: {0}")]
    PolicyError(String),

    #[error("Error de permisos: {0}")]
    PermissionError(String),

    #[error("Error de configuración: {0}")]
    ConfigError(String),

    #[error("Error de validación: {0}")]
    ValidationError(String),
}
