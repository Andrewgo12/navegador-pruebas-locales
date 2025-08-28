// Sistema de gestión de permisos del sistema

use super::*;
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::sync::Arc;
use tokio::sync::RwLock;

/// Manager de permisos del sistema
pub struct PermissionsManager {
    /// Configuración de permisos
    config: Arc<RwLock<PermissionsConfig>>,
    
    /// Permisos bloqueados por pestaña
    blocked_permissions: Arc<RwLock<HashMap<String, HashSet<Permission>>>>,
    
    /// Intentos de acceso bloqueados
    blocked_attempts: Arc<RwLock<HashMap<Permission, u64>>>,
    
    /// Políticas de permisos
    permission_policies: Arc<RwLock<HashMap<String, PermissionPolicy>>>,
}

/// Configuración de permisos
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PermissionsConfig {
    /// Bloquear acceso a cámara
    pub block_camera: bool,
    
    /// Bloquear acceso a micrófono
    pub block_microphone: bool,
    
    /// Bloquear geolocalización
    pub block_geolocation: bool,
    
    /// Bloquear notificaciones
    pub block_notifications: bool,
    
    /// Bloquear acceso al portapapeles
    pub block_clipboard: bool,
    
    /// Bloquear almacenamiento persistente
    pub block_persistent_storage: bool,
    
    /// Bloquear acceso a archivos del sistema
    pub block_file_system_access: bool,
    
    /// Bloquear APIs de dispositivos
    pub block_device_apis: bool,
    
    /// Bloquear WebRTC
    pub block_webrtc: bool,
    
    /// Bloquear Web Workers
    pub block_web_workers: bool,
    
    /// Bloquear Service Workers
    pub block_service_workers: bool,
    
    /// Bloquear APIs de sensores
    pub block_sensors: bool,
    
    /// Bloquear APIs de pago
    pub block_payment_apis: bool,
    
    /// Bloquear APIs de autenticación web
    pub block_webauthn: bool,
    
    /// Modo estricto (bloquear todo por defecto)
    pub strict_mode: bool,
    
    /// Logging de intentos bloqueados
    pub log_blocked_attempts: bool,
}

impl Default for PermissionsConfig {
    fn default() -> Self {
        Self {
            block_camera: true,
            block_microphone: true,
            block_geolocation: true,
            block_notifications: true,
            block_clipboard: false, // Permitir para funcionalidad básica
            block_persistent_storage: false, // Permitir para aplicaciones locales
            block_file_system_access: false, // Permitir para archivos locales
            block_device_apis: true,
            block_webrtc: true,
            block_web_workers: false, // Permitir para aplicaciones modernas
            block_service_workers: true,
            block_sensors: true,
            block_payment_apis: true,
            block_webauthn: true,
            strict_mode: true,
            log_blocked_attempts: true,
        }
    }
}

/// Tipos de permisos del sistema
#[derive(Debug, Clone, Hash, Eq, PartialEq, Serialize, Deserialize)]
pub enum Permission {
    /// Acceso a cámara
    Camera,
    /// Acceso a micrófono
    Microphone,
    /// Geolocalización
    Geolocation,
    /// Notificaciones
    Notifications,
    /// Portapapeles
    Clipboard,
    /// Almacenamiento persistente
    PersistentStorage,
    /// Acceso al sistema de archivos
    FileSystemAccess,
    /// APIs de dispositivos (USB, Bluetooth, etc.)
    DeviceApis,
    /// WebRTC
    WebRTC,
    /// Web Workers
    WebWorkers,
    /// Service Workers
    ServiceWorkers,
    /// APIs de sensores (acelerómetro, giroscopio, etc.)
    Sensors,
    /// APIs de pago
    PaymentApis,
    /// Autenticación web (WebAuthn)
    WebAuthn,
    /// Pantalla completa
    Fullscreen,
    /// Vibración
    Vibration,
    /// Batería
    Battery,
    /// Conexión de red
    NetworkInformation,
    /// Orientación de pantalla
    ScreenOrientation,
    /// Wake Lock
    WakeLock,
}

/// Política de permisos
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PermissionPolicy {
    /// Nombre de la política
    pub name: String,
    /// Descripción
    pub description: String,
    /// Permisos permitidos
    pub allowed_permissions: HashSet<Permission>,
    /// Permisos bloqueados
    pub blocked_permissions: HashSet<Permission>,
    /// Si está habilitada
    pub enabled: bool,
    /// Prioridad (mayor número = mayor prioridad)
    pub priority: u32,
}

/// Resultado de validación de permisos
#[derive(Debug, Clone, PartialEq)]
pub enum PermissionResult {
    /// Permitido
    Allowed,
    /// Bloqueado por configuración
    BlockedByConfig,
    /// Bloqueado por política
    BlockedByPolicy(String),
    /// Bloqueado por modo estricto
    BlockedByStrictMode,
    /// Permiso no reconocido
    UnknownPermission,
}

impl PermissionsManager {
    pub fn new(config: PermissionsConfig) -> Self {
        Self {
            config: Arc::new(RwLock::new(config)),
            blocked_permissions: Arc::new(RwLock::new(HashMap::new())),
            blocked_attempts: Arc::new(RwLock::new(HashMap::new())),
            permission_policies: Arc::new(RwLock::new(HashMap::new())),
        }
    }
    
    /// Inicializa el manager de permisos
    pub async fn initialize(&self) -> Result<(), SecurityError> {
        log::info!("Inicializando PermissionsManager");
        
        // Crear políticas por defecto
        self.create_default_policies().await?;
        
        log::info!("PermissionsManager inicializado correctamente");
        Ok(())
    }
    
    /// Valida si un permiso está permitido
    pub async fn validate_permission(&self, permission: Permission, tab_id: Option<&str>) -> PermissionResult {
        let config = self.config.read().await;
        
        // Verificar configuración global
        let blocked_by_config = match permission {
            Permission::Camera => config.block_camera,
            Permission::Microphone => config.block_microphone,
            Permission::Geolocation => config.block_geolocation,
            Permission::Notifications => config.block_notifications,
            Permission::Clipboard => config.block_clipboard,
            Permission::PersistentStorage => config.block_persistent_storage,
            Permission::FileSystemAccess => config.block_file_system_access,
            Permission::DeviceApis => config.block_device_apis,
            Permission::WebRTC => config.block_webrtc,
            Permission::WebWorkers => config.block_web_workers,
            Permission::ServiceWorkers => config.block_service_workers,
            Permission::Sensors => config.block_sensors,
            Permission::PaymentApis => config.block_payment_apis,
            Permission::WebAuthn => config.block_webauthn,
            _ => config.strict_mode, // En modo estricto, bloquear permisos no especificados
        };
        
        if blocked_by_config {
            // Registrar intento bloqueado
            if config.log_blocked_attempts {
                self.record_blocked_attempt(permission.clone()).await;
            }
            return PermissionResult::BlockedByConfig;
        }
        
        // Verificar políticas específicas de pestaña
        if let Some(tab_id) = tab_id {
            if let Some(policy_result) = self.check_tab_policies(tab_id, &permission).await {
                return policy_result;
            }
        }
        
        // Verificar modo estricto
        if config.strict_mode {
            // En modo estricto, solo permitir permisos explícitamente permitidos
            let explicitly_allowed = match permission {
                Permission::Clipboard | Permission::PersistentStorage | Permission::FileSystemAccess => {
                    !blocked_by_config
                }
                _ => false,
            };
            
            if !explicitly_allowed {
                if config.log_blocked_attempts {
                    self.record_blocked_attempt(permission).await;
                }
                return PermissionResult::BlockedByStrictMode;
            }
        }
        
        PermissionResult::Allowed
    }
    
    /// Verifica políticas específicas de pestaña
    async fn check_tab_policies(&self, tab_id: &str, permission: &Permission) -> Option<PermissionResult> {
        let blocked_permissions = self.blocked_permissions.read().await;
        
        if let Some(tab_permissions) = blocked_permissions.get(tab_id) {
            if tab_permissions.contains(permission) {
                return Some(PermissionResult::BlockedByPolicy(format!("Pestaña {}", tab_id)));
            }
        }
        
        None
    }
    
    /// Registra un intento de acceso bloqueado
    async fn record_blocked_attempt(&self, permission: Permission) {
        let mut attempts = self.blocked_attempts.write().await;
        *attempts.entry(permission.clone()).or_insert(0) += 1;
        
        log::warn!("Intento de acceso bloqueado: {:?}", permission);
    }
    
    /// Crea políticas de permisos por defecto
    async fn create_default_policies(&self) -> Result<(), SecurityError> {
        let mut policies = self.permission_policies.write().await;
        
        // Política restrictiva por defecto
        let mut blocked_permissions = HashSet::new();
        blocked_permissions.insert(Permission::Camera);
        blocked_permissions.insert(Permission::Microphone);
        blocked_permissions.insert(Permission::Geolocation);
        blocked_permissions.insert(Permission::Notifications);
        blocked_permissions.insert(Permission::DeviceApis);
        blocked_permissions.insert(Permission::WebRTC);
        blocked_permissions.insert(Permission::ServiceWorkers);
        blocked_permissions.insert(Permission::Sensors);
        blocked_permissions.insert(Permission::PaymentApis);
        blocked_permissions.insert(Permission::WebAuthn);
        
        let mut allowed_permissions = HashSet::new();
        allowed_permissions.insert(Permission::Clipboard);
        allowed_permissions.insert(Permission::PersistentStorage);
        allowed_permissions.insert(Permission::FileSystemAccess);
        allowed_permissions.insert(Permission::WebWorkers);
        
        let default_policy = PermissionPolicy {
            name: "default_restrictive".to_string(),
            description: "Política restrictiva por defecto para máxima seguridad".to_string(),
            allowed_permissions,
            blocked_permissions,
            enabled: true,
            priority: 100,
        };
        
        policies.insert("default_restrictive".to_string(), default_policy);
        
        // Política para desarrollo local
        let mut dev_allowed = HashSet::new();
        dev_allowed.insert(Permission::Clipboard);
        dev_allowed.insert(Permission::PersistentStorage);
        dev_allowed.insert(Permission::FileSystemAccess);
        dev_allowed.insert(Permission::WebWorkers);
        dev_allowed.insert(Permission::Fullscreen);
        
        let mut dev_blocked = HashSet::new();
        dev_blocked.insert(Permission::Camera);
        dev_blocked.insert(Permission::Microphone);
        dev_blocked.insert(Permission::Geolocation);
        dev_blocked.insert(Permission::DeviceApis);
        dev_blocked.insert(Permission::WebRTC);
        dev_blocked.insert(Permission::PaymentApis);
        
        let dev_policy = PermissionPolicy {
            name: "local_development".to_string(),
            description: "Política para desarrollo local con permisos básicos".to_string(),
            allowed_permissions: dev_allowed,
            blocked_permissions: dev_blocked,
            enabled: false, // Deshabilitada por defecto
            priority: 50,
        };
        
        policies.insert("local_development".to_string(), dev_policy);
        
        log::info!("Políticas de permisos por defecto creadas");
        Ok(())
    }
    
    /// Bloquea un permiso específico para una pestaña
    pub async fn block_permission_for_tab(&self, tab_id: &str, permission: Permission) {
        let mut blocked_permissions = self.blocked_permissions.write().await;
        blocked_permissions
            .entry(tab_id.to_string())
            .or_insert_with(HashSet::new)
            .insert(permission.clone());
        
        log::info!("Permiso {:?} bloqueado para pestaña: {}", permission, tab_id);
    }
    
    /// Permite un permiso específico para una pestaña
    pub async fn allow_permission_for_tab(&self, tab_id: &str, permission: Permission) {
        let mut blocked_permissions = self.blocked_permissions.write().await;
        if let Some(tab_permissions) = blocked_permissions.get_mut(tab_id) {
            tab_permissions.remove(&permission);
            
            // Limpiar entrada si no hay permisos bloqueados
            if tab_permissions.is_empty() {
                blocked_permissions.remove(tab_id);
            }
        }
        
        log::info!("Permiso {:?} permitido para pestaña: {}", permission, tab_id);
    }
    
    /// Limpia permisos de una pestaña
    pub async fn clear_tab_permissions(&self, tab_id: &str) {
        let mut blocked_permissions = self.blocked_permissions.write().await;
        blocked_permissions.remove(tab_id);
        
        log::info!("Permisos limpiados para pestaña: {}", tab_id);
    }
    
    /// Obtiene estadísticas de permisos
    pub async fn get_permission_stats(&self) -> PermissionStats {
        let blocked_attempts = self.blocked_attempts.read().await;
        let blocked_permissions = self.blocked_permissions.read().await;
        let policies = self.permission_policies.read().await;
        
        PermissionStats {
            total_blocked_attempts: blocked_attempts.values().sum(),
            blocked_attempts_by_permission: blocked_attempts.clone(),
            active_tab_restrictions: blocked_permissions.len(),
            active_policies: policies.values().filter(|p| p.enabled).count(),
            total_policies: policies.len(),
            last_updated: chrono::Utc::now(),
        }
    }
    
    /// Obtiene la configuración actual
    pub async fn get_config(&self) -> PermissionsConfig {
        let config = self.config.read().await;
        config.clone()
    }
    
    /// Actualiza la configuración
    pub async fn update_config(&self, new_config: PermissionsConfig) {
        let mut config = self.config.write().await;
        *config = new_config;
        
        log::info!("Configuración de permisos actualizada");
    }
    
    /// Obtiene todas las políticas
    pub async fn get_policies(&self) -> HashMap<String, PermissionPolicy> {
        let policies = self.permission_policies.read().await;
        policies.clone()
    }
    
    /// Agrega una nueva política
    pub async fn add_policy(&self, policy: PermissionPolicy) -> Result<(), SecurityError> {
        let mut policies = self.permission_policies.write().await;
        
        if policies.contains_key(&policy.name) {
            return Err(SecurityError::PolicyError(
                format!("La política '{}' ya existe", policy.name)
            ));
        }
        
        policies.insert(policy.name.clone(), policy.clone());
        
        log::info!("Política agregada: {}", policy.name);
        Ok(())
    }
    
    /// Habilita/deshabilita una política
    pub async fn toggle_policy(&self, policy_name: &str, enabled: bool) -> Result<(), SecurityError> {
        let mut policies = self.permission_policies.write().await;
        
        if let Some(policy) = policies.get_mut(policy_name) {
            policy.enabled = enabled;
            log::info!("Política '{}' {}", policy_name, if enabled { "habilitada" } else { "deshabilitada" });
            Ok(())
        } else {
            Err(SecurityError::PolicyError(
                format!("Política no encontrada: {}", policy_name)
            ))
        }
    }
    
    /// Genera un reporte de permisos
    pub async fn generate_permissions_report(&self) -> PermissionsReport {
        let config = self.config.read().await;
        let stats = self.get_permission_stats().await;
        let policies = self.get_policies().await;
        
        PermissionsReport {
            timestamp: chrono::Utc::now(),
            config: config.clone(),
            stats,
            active_policies: policies.values()
                .filter(|p| p.enabled)
                .cloned()
                .collect(),
            security_level: self.calculate_security_level(&config).await,
        }
    }
    
    /// Calcula el nivel de seguridad basado en la configuración
    async fn calculate_security_level(&self, config: &PermissionsConfig) -> SecurityLevel {
        let mut score = 0;
        
        // Puntuar cada permiso bloqueado
        if config.block_camera { score += 15; }
        if config.block_microphone { score += 15; }
        if config.block_geolocation { score += 10; }
        if config.block_notifications { score += 5; }
        if config.block_device_apis { score += 20; }
        if config.block_webrtc { score += 15; }
        if config.block_service_workers { score += 10; }
        if config.block_sensors { score += 10; }
        if config.strict_mode { score += 20; }
        
        match score {
            90..=100 => SecurityLevel::Maximum,
            70..=89 => SecurityLevel::High,
            50..=69 => SecurityLevel::Medium,
            30..=49 => SecurityLevel::Low,
            _ => SecurityLevel::Minimal,
        }
    }
}

/// Estadísticas de permisos
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PermissionStats {
    /// Total de intentos bloqueados
    pub total_blocked_attempts: u64,
    /// Intentos bloqueados por tipo de permiso
    pub blocked_attempts_by_permission: HashMap<Permission, u64>,
    /// Pestañas con restricciones activas
    pub active_tab_restrictions: usize,
    /// Políticas activas
    pub active_policies: usize,
    /// Total de políticas
    pub total_policies: usize,
    /// Última actualización
    pub last_updated: chrono::DateTime<chrono::Utc>,
}

/// Reporte de permisos
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PermissionsReport {
    /// Timestamp del reporte
    pub timestamp: chrono::DateTime<chrono::Utc>,
    /// Configuración actual
    pub config: PermissionsConfig,
    /// Estadísticas
    pub stats: PermissionStats,
    /// Políticas activas
    pub active_policies: Vec<PermissionPolicy>,
    /// Nivel de seguridad calculado
    pub security_level: SecurityLevel,
}

/// Nivel de seguridad
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SecurityLevel {
    Minimal,
    Low,
    Medium,
    High,
    Maximum,
}
