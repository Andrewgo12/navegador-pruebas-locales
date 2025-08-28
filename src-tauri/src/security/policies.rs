// Sistema de Políticas de Seguridad Avanzadas - Navegador de Pruebas Locales

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::time::{SystemTime, UNIX_EPOCH};

/// Nivel de seguridad del sistema
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum SecurityLevel {
    /// Máxima seguridad - Todo bloqueado por defecto
    Maximum,
    /// Alta seguridad - Solo recursos esenciales
    High,
    /// Seguridad media - Desarrollo local
    Medium,
    /// Seguridad baja - Testing y debugging
    Low,
    /// Personalizado - Configuración manual
    Custom,
}

/// Tipos de permisos del sistema
#[derive(Debug, Clone, Serialize, Deserialize, Hash, PartialEq, Eq)]
pub enum PermissionType {
    // Permisos de red
    NetworkAccess,
    LocalhostAccess,
    FileProtocol,
    
    // Permisos de archivos
    FileSystemRead,
    FileSystemWrite,
    FileSystemExecute,
    
    // Permisos de hardware
    Camera,
    Microphone,
    Geolocation,
    Notifications,
    
    // Permisos de navegador
    Clipboard,
    LocalStorage,
    SessionStorage,
    IndexedDB,
    WebSQL,
    
    // Permisos de desarrollo
    DevTools,
    Console,
    Debugger,
    
    // Permisos de sistema
    ProcessSpawn,
    SystemInfo,
    EnvironmentVariables,
    
    // Permisos avanzados
    WebWorkers,
    ServiceWorkers,
    WebAssembly,
    SharedArrayBuffer,
}

/// Estado de un permiso
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum PermissionState {
    /// Permitido siempre
    Granted,
    /// Bloqueado siempre
    Denied,
    /// Preguntar al usuario
    Prompt,
    /// Permitido temporalmente
    TemporaryGrant,
    /// Bloqueado temporalmente
    TemporaryDeny,
}

/// Configuración de un permiso específico
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PermissionConfig {
    pub state: PermissionState,
    pub reason: String,
    pub expires_at: Option<u64>,
    pub granted_by: String,
    pub granted_at: u64,
    pub usage_count: u32,
    pub last_used: Option<u64>,
}

/// Política de seguridad completa
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SecurityPolicy {
    pub id: String,
    pub name: String,
    pub description: String,
    pub level: SecurityLevel,
    pub permissions: HashMap<PermissionType, PermissionConfig>,
    pub created_at: u64,
    pub updated_at: u64,
    pub is_active: bool,
    pub is_default: bool,
}

/// Evento de seguridad para auditoría
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SecurityEvent {
    pub id: String,
    pub event_type: SecurityEventType,
    pub permission: PermissionType,
    pub origin: String,
    pub result: SecurityEventResult,
    pub reason: String,
    pub timestamp: u64,
    pub user_agent: Option<String>,
    pub additional_data: HashMap<String, String>,
}

/// Tipos de eventos de seguridad
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SecurityEventType {
    PermissionRequest,
    PermissionGrant,
    PermissionDeny,
    PolicyViolation,
    SecurityThreat,
    ConfigurationChange,
    SystemAccess,
}

/// Resultado de un evento de seguridad
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SecurityEventResult {
    Allowed,
    Denied,
    Blocked,
    Warning,
    Error,
}

/// Manager de políticas de seguridad
pub struct SecurityPolicyManager {
    policies: HashMap<String, SecurityPolicy>,
    active_policy_id: Option<String>,
    events: Vec<SecurityEvent>,
    max_events: usize,
}

impl SecurityPolicyManager {
    /// Crear nuevo manager de políticas
    pub fn new() -> Self {
        let mut manager = Self {
            policies: HashMap::new(),
            active_policy_id: None,
            events: Vec::new(),
            max_events: 10000,
        };
        
        // Crear políticas predefinidas
        manager.create_default_policies();
        manager
    }
    
    /// Crear políticas predefinidas
    fn create_default_policies(&mut self) {
        // Política de máxima seguridad
        let maximum_policy = self.create_maximum_security_policy();
        self.policies.insert(maximum_policy.id.clone(), maximum_policy);
        
        // Política de desarrollo
        let dev_policy = self.create_development_policy();
        self.policies.insert(dev_policy.id.clone(), dev_policy.clone());
        
        // Establecer política de desarrollo como activa por defecto
        self.active_policy_id = Some(dev_policy.id);
        
        // Política de testing
        let test_policy = self.create_testing_policy();
        self.policies.insert(test_policy.id.clone(), test_policy);
        
        // Política personalizada básica
        let custom_policy = self.create_custom_policy();
        self.policies.insert(custom_policy.id.clone(), custom_policy);
    }
    
    /// Crear política de máxima seguridad
    fn create_maximum_security_policy(&self) -> SecurityPolicy {
        let mut permissions = HashMap::new();
        let timestamp = self.get_timestamp();
        
        // Bloquear todos los permisos por defecto
        for permission in self.get_all_permission_types() {
            permissions.insert(permission, PermissionConfig {
                state: PermissionState::Denied,
                reason: "Política de máxima seguridad".to_string(),
                expires_at: None,
                granted_by: "system".to_string(),
                granted_at: timestamp,
                usage_count: 0,
                last_used: None,
            });
        }
        
        // Permitir solo lo esencial
        permissions.insert(PermissionType::LocalhostAccess, PermissionConfig {
            state: PermissionState::Granted,
            reason: "Acceso localhost requerido".to_string(),
            expires_at: None,
            granted_by: "system".to_string(),
            granted_at: timestamp,
            usage_count: 0,
            last_used: None,
        });
        
        permissions.insert(PermissionType::FileProtocol, PermissionConfig {
            state: PermissionState::Granted,
            reason: "Protocolo file:// requerido".to_string(),
            expires_at: None,
            granted_by: "system".to_string(),
            granted_at: timestamp,
            usage_count: 0,
            last_used: None,
        });
        
        SecurityPolicy {
            id: "maximum_security".to_string(),
            name: "Máxima Seguridad".to_string(),
            description: "Política de seguridad máxima - Todo bloqueado excepto lo esencial".to_string(),
            level: SecurityLevel::Maximum,
            permissions,
            created_at: timestamp,
            updated_at: timestamp,
            is_active: false,
            is_default: false,
        }
    }
    
    /// Crear política de desarrollo
    fn create_development_policy(&self) -> SecurityPolicy {
        let mut permissions = HashMap::new();
        let timestamp = self.get_timestamp();
        
        // Configurar permisos para desarrollo
        let dev_permissions = vec![
            (PermissionType::LocalhostAccess, PermissionState::Granted),
            (PermissionType::FileProtocol, PermissionState::Granted),
            (PermissionType::FileSystemRead, PermissionState::Granted),
            (PermissionType::DevTools, PermissionState::Granted),
            (PermissionType::Console, PermissionState::Granted),
            (PermissionType::Debugger, PermissionState::Granted),
            (PermissionType::LocalStorage, PermissionState::Granted),
            (PermissionType::SessionStorage, PermissionState::Granted),
            (PermissionType::Clipboard, PermissionState::Granted),
        ];
        
        for (permission, state) in dev_permissions {
            permissions.insert(permission, PermissionConfig {
                state,
                reason: "Desarrollo local".to_string(),
                expires_at: None,
                granted_by: "system".to_string(),
                granted_at: timestamp,
                usage_count: 0,
                last_used: None,
            });
        }
        
        // Bloquear permisos peligrosos
        let blocked_permissions = vec![
            PermissionType::NetworkAccess,
            PermissionType::Camera,
            PermissionType::Microphone,
            PermissionType::Geolocation,
            PermissionType::ProcessSpawn,
        ];
        
        for permission in blocked_permissions {
            permissions.insert(permission, PermissionConfig {
                state: PermissionState::Denied,
                reason: "Bloqueado por seguridad".to_string(),
                expires_at: None,
                granted_by: "system".to_string(),
                granted_at: timestamp,
                usage_count: 0,
                last_used: None,
            });
        }
        
        SecurityPolicy {
            id: "development".to_string(),
            name: "Desarrollo Local".to_string(),
            description: "Política optimizada para desarrollo local seguro".to_string(),
            level: SecurityLevel::Medium,
            permissions,
            created_at: timestamp,
            updated_at: timestamp,
            is_active: true,
            is_default: true,
        }
    }
    
    /// Crear política de testing
    fn create_testing_policy(&self) -> SecurityPolicy {
        let mut permissions = HashMap::new();
        let timestamp = self.get_timestamp();
        
        // Configurar permisos para testing
        let test_permissions = vec![
            (PermissionType::LocalhostAccess, PermissionState::Granted),
            (PermissionType::FileProtocol, PermissionState::Granted),
            (PermissionType::FileSystemRead, PermissionState::Granted),
            (PermissionType::DevTools, PermissionState::Granted),
            (PermissionType::Console, PermissionState::Granted),
            (PermissionType::LocalStorage, PermissionState::Granted),
            (PermissionType::SessionStorage, PermissionState::Granted),
            (PermissionType::IndexedDB, PermissionState::Granted),
            (PermissionType::WebWorkers, PermissionState::Granted),
        ];
        
        for (permission, state) in test_permissions {
            permissions.insert(permission, PermissionConfig {
                state,
                reason: "Testing y debugging".to_string(),
                expires_at: None,
                granted_by: "system".to_string(),
                granted_at: timestamp,
                usage_count: 0,
                last_used: None,
            });
        }
        
        SecurityPolicy {
            id: "testing".to_string(),
            name: "Testing y Debugging".to_string(),
            description: "Política para testing con herramientas de debugging habilitadas".to_string(),
            level: SecurityLevel::Low,
            permissions,
            created_at: timestamp,
            updated_at: timestamp,
            is_active: false,
            is_default: false,
        }
    }
    
    /// Crear política personalizada
    fn create_custom_policy(&self) -> SecurityPolicy {
        let permissions = HashMap::new();
        let timestamp = self.get_timestamp();
        
        SecurityPolicy {
            id: "custom".to_string(),
            name: "Personalizada".to_string(),
            description: "Política personalizable por el usuario".to_string(),
            level: SecurityLevel::Custom,
            permissions,
            created_at: timestamp,
            updated_at: timestamp,
            is_active: false,
            is_default: false,
        }
    }
    
    /// Obtener todos los tipos de permisos
    fn get_all_permission_types(&self) -> Vec<PermissionType> {
        vec![
            PermissionType::NetworkAccess,
            PermissionType::LocalhostAccess,
            PermissionType::FileProtocol,
            PermissionType::FileSystemRead,
            PermissionType::FileSystemWrite,
            PermissionType::FileSystemExecute,
            PermissionType::Camera,
            PermissionType::Microphone,
            PermissionType::Geolocation,
            PermissionType::Notifications,
            PermissionType::Clipboard,
            PermissionType::LocalStorage,
            PermissionType::SessionStorage,
            PermissionType::IndexedDB,
            PermissionType::WebSQL,
            PermissionType::DevTools,
            PermissionType::Console,
            PermissionType::Debugger,
            PermissionType::ProcessSpawn,
            PermissionType::SystemInfo,
            PermissionType::EnvironmentVariables,
            PermissionType::WebWorkers,
            PermissionType::ServiceWorkers,
            PermissionType::WebAssembly,
            PermissionType::SharedArrayBuffer,
        ]
    }
    
    /// Verificar permiso
    pub fn check_permission(&mut self, permission: PermissionType, origin: &str) -> bool {
        let result = self.check_permission_internal(permission.clone(), origin);
        
        // Registrar evento
        self.log_security_event(SecurityEvent {
            id: self.generate_event_id(),
            event_type: SecurityEventType::PermissionRequest,
            permission,
            origin: origin.to_string(),
            result: if result { SecurityEventResult::Allowed } else { SecurityEventResult::Denied },
            reason: "Verificación de permiso".to_string(),
            timestamp: self.get_timestamp(),
            user_agent: None,
            additional_data: HashMap::new(),
        });
        
        result
    }
    
    /// Verificación interna de permiso
    fn check_permission_internal(&mut self, permission: PermissionType, _origin: &str) -> bool {
        // Obtener timestamp una vez fuera del borrowing
        let current_timestamp = self.get_timestamp();

        if let Some(policy_id) = &self.active_policy_id.clone() {
            if let Some(policy) = self.policies.get_mut(policy_id) {
                if let Some(config) = policy.permissions.get_mut(&permission) {
                    // Actualizar estadísticas de uso
                    config.usage_count += 1;
                    config.last_used = Some(current_timestamp);

                    // Verificar expiración
                    if let Some(expires_at) = config.expires_at {
                        if current_timestamp > expires_at {
                            config.state = PermissionState::Denied;
                            config.reason = "Permiso expirado".to_string();
                        }
                    }

                    match config.state {
                        PermissionState::Granted | PermissionState::TemporaryGrant => true,
                        _ => false,
                    }
                } else {
                    // Permiso no configurado - denegar por defecto
                    false
                }
            } else {
                false
            }
        } else {
            false
        }
    }
    
    /// Obtener política activa
    pub fn get_active_policy(&self) -> Option<&SecurityPolicy> {
        if let Some(policy_id) = &self.active_policy_id {
            self.policies.get(policy_id)
        } else {
            None
        }
    }
    
    /// Establecer política activa
    pub fn set_active_policy(&mut self, policy_id: &str) -> Result<(), String> {
        if self.policies.contains_key(policy_id) {
            self.active_policy_id = Some(policy_id.to_string());
            
            // Registrar cambio
            self.log_security_event(SecurityEvent {
                id: self.generate_event_id(),
                event_type: SecurityEventType::ConfigurationChange,
                permission: PermissionType::SystemInfo, // Placeholder
                origin: "system".to_string(),
                result: SecurityEventResult::Allowed,
                reason: format!("Política cambiada a: {}", policy_id),
                timestamp: self.get_timestamp(),
                user_agent: None,
                additional_data: HashMap::new(),
            });
            
            Ok(())
        } else {
            Err(format!("Política '{}' no encontrada", policy_id))
        }
    }
    
    /// Obtener todas las políticas
    pub fn get_all_policies(&self) -> Vec<&SecurityPolicy> {
        self.policies.values().collect()
    }
    
    /// Obtener eventos de seguridad
    pub fn get_security_events(&self, limit: Option<usize>) -> Vec<&SecurityEvent> {
        let limit = limit.unwrap_or(100);
        self.events.iter().rev().take(limit).collect()
    }
    
    /// Registrar evento de seguridad
    fn log_security_event(&mut self, event: SecurityEvent) {
        self.events.push(event);
        
        // Mantener límite de eventos
        if self.events.len() > self.max_events {
            self.events.remove(0);
        }
    }
    
    /// Generar ID de evento
    fn generate_event_id(&self) -> String {
        format!("evt_{}", self.get_timestamp())
    }
    
    /// Obtener timestamp actual
    fn get_timestamp(&self) -> u64 {
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_secs()
    }
    
    /// Obtener estadísticas de seguridad
    pub fn get_security_statistics(&self) -> HashMap<String, u32> {
        let mut stats = HashMap::new();
        
        // Contar eventos por tipo
        for event in &self.events {
            let key = format!("{:?}", event.event_type);
            *stats.entry(key).or_insert(0) += 1;
        }
        
        // Contar permisos por estado
        if let Some(policy) = self.get_active_policy() {
            for (_, config) in &policy.permissions {
                let key = format!("permission_{:?}", config.state);
                *stats.entry(key).or_insert(0) += 1;
            }
        }
        
        stats
    }
}

impl Default for SecurityPolicyManager {
    fn default() -> Self {
        Self::new()
    }
}
