/**
 * Sistema de Notificaciones - Navegador de Pruebas Locales
 * Sistema de notificaciones como en navegadores modernos
 */

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use chrono::{DateTime, Utc, Duration};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Notification {
    pub id: String,
    pub title: String,
    pub body: String,
    pub icon: Option<String>,
    pub tag: Option<String>,
    pub origin: String, // URL del sitio que creó la notificación
    pub created_at: DateTime<Utc>,
    pub expires_at: Option<DateTime<Utc>>,
    pub is_persistent: bool,
    pub is_silent: bool,
    pub actions: Vec<NotificationAction>,
    pub data: Option<serde_json::Value>,
    pub shown: bool,
    pub clicked: bool,
    pub dismissed: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NotificationAction {
    pub action: String,
    pub title: String,
    pub icon: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NotificationPermission {
    pub origin: String,
    pub permission: PermissionState,
    pub granted_at: Option<DateTime<Utc>>,
    pub expires_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum PermissionState {
    Default,
    Granted,
    Denied,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NotificationStats {
    pub total_notifications: usize,
    pub active_notifications: usize,
    pub notifications_by_origin: HashMap<String, usize>,
    pub permissions_granted: usize,
    pub permissions_denied: usize,
    pub click_rate: f64,
}

/// Manager de notificaciones
pub struct NotificationManager {
    notifications: HashMap<String, Notification>,
    permissions: HashMap<String, NotificationPermission>,
    max_notifications: usize,
    default_expiry_hours: i64,
}

impl NotificationManager {
    pub fn new(max_notifications: usize, default_expiry_hours: i64) -> Self {
        Self {
            notifications: HashMap::new(),
            permissions: HashMap::new(),
            max_notifications,
            default_expiry_hours,
        }
    }

    /// Solicitar permiso para notificaciones
    pub fn request_permission(&mut self, origin: &str) -> Result<PermissionState, String> {
        // Validar que el origen sea local
        if !self.is_local_origin(origin) {
            return Err("Solo se permiten notificaciones desde orígenes locales".to_string());
        }

        // Verificar si ya existe permiso
        if let Some(permission) = self.permissions.get(origin) {
            return Ok(permission.permission.clone());
        }

        // Para orígenes locales, conceder automáticamente
        let permission = NotificationPermission {
            origin: origin.to_string(),
            permission: PermissionState::Granted,
            granted_at: Some(Utc::now()),
            expires_at: None, // Sin expiración para localhost
        };

        self.permissions.insert(origin.to_string(), permission);
        Ok(PermissionState::Granted)
    }

    /// Crear nueva notificación
    pub fn create_notification(
        &mut self,
        origin: &str,
        title: String,
        body: String,
        options: NotificationOptions,
    ) -> Result<String, String> {
        // Verificar permisos
        match self.get_permission(origin) {
            PermissionState::Granted => {},
            PermissionState::Denied => return Err("Permisos de notificación denegados".to_string()),
            PermissionState::Default => return Err("Permisos de notificación no solicitados".to_string()),
        }

        // Verificar límite
        if self.notifications.len() >= self.max_notifications {
            self.cleanup_old_notifications();
        }

        let id = Uuid::new_v4().to_string();
        let now = Utc::now();
        let expires_at = if options.persistent {
            None
        } else {
            Some(now + Duration::hours(self.default_expiry_hours))
        };

        let notification = Notification {
            id: id.clone(),
            title,
            body,
            icon: options.icon,
            tag: options.tag,
            origin: origin.to_string(),
            created_at: now,
            expires_at,
            is_persistent: options.persistent,
            is_silent: options.silent,
            actions: options.actions,
            data: options.data,
            shown: false,
            clicked: false,
            dismissed: false,
        };

        // Si hay una notificación con el mismo tag, reemplazarla
        if let Some(tag) = &notification.tag {
            self.notifications.retain(|_, n| {
                !(n.origin == origin && n.tag.as_ref() == Some(tag))
            });
        }

        self.notifications.insert(id.clone(), notification);
        log::info!("Notificación creada: {} para {}", id, origin);
        Ok(id)
    }

    /// Mostrar notificación
    pub fn show_notification(&mut self, id: &str) -> Result<(), String> {
        if let Some(notification) = self.notifications.get_mut(id) {
            notification.shown = true;
            log::debug!("Notificación mostrada: {}", id);
            Ok(())
        } else {
            Err("Notificación no encontrada".to_string())
        }
    }

    /// Hacer clic en notificación
    pub fn click_notification(&mut self, id: &str, action: Option<String>) -> Result<(), String> {
        if let Some(notification) = self.notifications.get_mut(id) {
            notification.clicked = true;
            
            if let Some(action_id) = action {
                log::info!("Acción de notificación ejecutada: {} -> {}", id, action_id);
            } else {
                log::info!("Notificación clickeada: {}", id);
            }
            
            // Si no es persistente, eliminarla después del click
            if !notification.is_persistent {
                self.notifications.remove(id);
            }
            
            Ok(())
        } else {
            Err("Notificación no encontrada".to_string())
        }
    }

    /// Descartar notificación
    pub fn dismiss_notification(&mut self, id: &str) -> Result<(), String> {
        if let Some(notification) = self.notifications.get_mut(id) {
            notification.dismissed = true;
            
            // Eliminar si no es persistente
            if !notification.is_persistent {
                self.notifications.remove(id);
            }
            
            log::debug!("Notificación descartada: {}", id);
            Ok(())
        } else {
            Err("Notificación no encontrada".to_string())
        }
    }

    /// Obtener notificaciones activas
    pub fn get_active_notifications(&self) -> Vec<&Notification> {
        let now = Utc::now();
        
        self.notifications
            .values()
            .filter(|n| {
                !n.dismissed && 
                (n.expires_at.is_none() || n.expires_at.unwrap() > now)
            })
            .collect()
    }

    /// Obtener notificaciones por origen
    pub fn get_notifications_by_origin(&self, origin: &str) -> Vec<&Notification> {
        self.notifications
            .values()
            .filter(|n| n.origin == origin)
            .collect()
    }

    /// Limpiar notificaciones expiradas
    pub fn cleanup_expired_notifications(&mut self) -> usize {
        let now = Utc::now();
        let initial_count = self.notifications.len();
        
        self.notifications.retain(|_, notification| {
            if let Some(expires_at) = notification.expires_at {
                expires_at > now
            } else {
                true // Persistentes no expiran
            }
        });
        
        initial_count - self.notifications.len()
    }

    /// Limpiar notificaciones antiguas
    pub fn cleanup_old_notifications(&mut self) -> usize {
        let cutoff = Utc::now() - Duration::hours(24);
        let initial_count = self.notifications.len();
        
        self.notifications.retain(|_, notification| {
            notification.is_persistent || notification.created_at > cutoff
        });
        
        initial_count - self.notifications.len()
    }

    /// Obtener estadísticas de notificaciones
    pub fn get_notification_stats(&self) -> NotificationStats {
        let total_notifications = self.notifications.len();
        let active_notifications = self.get_active_notifications().len();
        
        let mut notifications_by_origin = HashMap::new();
        for notification in self.notifications.values() {
            *notifications_by_origin.entry(notification.origin.clone()).or_insert(0) += 1;
        }
        
        let permissions_granted = self.permissions.values()
            .filter(|p| matches!(p.permission, PermissionState::Granted))
            .count();
        
        let permissions_denied = self.permissions.values()
            .filter(|p| matches!(p.permission, PermissionState::Denied))
            .count();
        
        let clicked_notifications = self.notifications.values()
            .filter(|n| n.clicked)
            .count();
        
        let click_rate = if total_notifications > 0 {
            clicked_notifications as f64 / total_notifications as f64
        } else {
            0.0
        };
        
        NotificationStats {
            total_notifications,
            active_notifications,
            notifications_by_origin,
            permissions_granted,
            permissions_denied,
            click_rate,
        }
    }

    /// Denegar permiso para origen
    pub fn deny_permission(&mut self, origin: &str) -> Result<(), String> {
        let permission = NotificationPermission {
            origin: origin.to_string(),
            permission: PermissionState::Denied,
            granted_at: None,
            expires_at: None,
        };
        
        self.permissions.insert(origin.to_string(), permission);
        
        // Eliminar notificaciones existentes de este origen
        self.notifications.retain(|_, n| n.origin != origin);
        
        Ok(())
    }

    /// Revocar permiso para origen
    pub fn revoke_permission(&mut self, origin: &str) -> Result<(), String> {
        self.permissions.remove(origin);
        
        // Eliminar notificaciones existentes de este origen
        self.notifications.retain(|_, n| n.origin != origin);
        
        log::info!("Permiso revocado para: {}", origin);
        Ok(())
    }

    // Métodos privados
    fn get_permission(&self, origin: &str) -> PermissionState {
        if let Some(permission) = self.permissions.get(origin) {
            permission.permission.clone()
        } else {
            PermissionState::Default
        }
    }

    fn is_local_origin(&self, origin: &str) -> bool {
        origin.starts_with("http://localhost") ||
        origin.starts_with("https://localhost") ||
        origin.starts_with("http://127.0.0.1") ||
        origin.starts_with("https://127.0.0.1") ||
        origin.starts_with("file://")
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NotificationOptions {
    pub icon: Option<String>,
    pub tag: Option<String>,
    pub persistent: bool,
    pub silent: bool,
    pub actions: Vec<NotificationAction>,
    pub data: Option<serde_json::Value>,
}

impl Default for NotificationManager {
    fn default() -> Self {
        Self::new(100, 24) // 100 notificaciones máximo, 24 horas de expiración
    }
}
