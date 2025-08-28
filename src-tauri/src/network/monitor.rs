// Monitor de red para detectar y registrar actividad de red

use super::*;
use std::sync::Arc;
use tokio::sync::{RwLock, mpsc};
use tokio::time::{interval, Duration};

/// Monitor de actividad de red
pub struct NetworkMonitor {
    /// Canal para eventos de red
    event_sender: Arc<RwLock<Option<mpsc::UnboundedSender<NetworkEvent>>>>,
    /// Estadísticas en tiempo real
    real_time_stats: Arc<RwLock<RealTimeStats>>,
    /// Configuración del monitor
    config: Arc<RwLock<MonitorConfig>>,
    /// Estado del monitor
    is_running: Arc<RwLock<bool>>,
}

/// Configuración del monitor
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MonitorConfig {
    /// Habilitar monitoreo
    pub enabled: bool,
    /// Intervalo de actualización de estadísticas (segundos)
    pub stats_interval: u64,
    /// Máximo de eventos en memoria
    pub max_events: usize,
    /// Habilitar alertas
    pub enable_alerts: bool,
    /// Umbral de conexiones sospechosas por minuto
    pub suspicious_threshold: u32,
    /// Habilitar logging detallado
    pub detailed_logging: bool,
}

impl Default for MonitorConfig {
    fn default() -> Self {
        Self {
            enabled: true,
            stats_interval: 5,
            max_events: 10000,
            enable_alerts: true,
            suspicious_threshold: 100,
            detailed_logging: false,
        }
    }
}

/// Estadísticas en tiempo real
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RealTimeStats {
    /// Conexiones por minuto
    pub connections_per_minute: u32,
    /// Intentos bloqueados por minuto
    pub blocked_per_minute: u32,
    /// Dominios únicos accedidos
    pub unique_domains: HashSet<String>,
    /// IPs únicas accedidas
    pub unique_ips: HashSet<String>,
    /// Última actividad
    pub last_activity: Option<chrono::DateTime<chrono::Utc>>,
    /// Alertas activas
    pub active_alerts: Vec<NetworkAlert>,
}

impl Default for RealTimeStats {
    fn default() -> Self {
        Self {
            connections_per_minute: 0,
            blocked_per_minute: 0,
            unique_domains: HashSet::new(),
            unique_ips: HashSet::new(),
            last_activity: None,
            active_alerts: Vec::new(),
        }
    }
}

/// Alerta de red
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkAlert {
    /// ID único de la alerta
    pub id: String,
    /// Tipo de alerta
    pub alert_type: AlertType,
    /// Mensaje de la alerta
    pub message: String,
    /// Severidad
    pub severity: AlertSeverity,
    /// Timestamp
    pub timestamp: chrono::DateTime<chrono::Utc>,
    /// Datos adicionales
    pub data: Option<serde_json::Value>,
}

/// Tipos de alerta
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum AlertType {
    /// Actividad sospechosa
    SuspiciousActivity,
    /// Intento de bypass
    BypassAttempt,
    /// Múltiples intentos bloqueados
    MultipleBlocked,
    /// Conexión no autorizada
    UnauthorizedConnection,
    /// Patrón anómalo
    AnomalousPattern,
}

/// Severidad de alerta
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum AlertSeverity {
    Low,
    Medium,
    High,
    Critical,
}

impl NetworkMonitor {
    pub fn new() -> Self {
        Self {
            event_sender: Arc::new(RwLock::new(None)),
            real_time_stats: Arc::new(RwLock::new(RealTimeStats::default())),
            config: Arc::new(RwLock::new(MonitorConfig::default())),
            is_running: Arc::new(RwLock::new(false)),
        }
    }
    
    /// Inicializa el monitor
    pub async fn initialize(&self) -> Result<(), NetworkError> {
        let config = self.config.read().await;
        
        if !config.enabled {
            log::info!("NetworkMonitor deshabilitado");
            return Ok(());
        }
        
        // Crear canal de eventos
        let (sender, mut receiver) = mpsc::unbounded_channel();
        
        {
            let mut event_sender = self.event_sender.write().await;
            *event_sender = Some(sender);
        }
        
        // Iniciar tarea de procesamiento de eventos
        let real_time_stats = Arc::clone(&self.real_time_stats);
        let monitor_config = Arc::clone(&self.config);
        let _is_running = Arc::clone(&self.is_running);
        
        tokio::spawn(async move {
            while let Some(event) = receiver.recv().await {
                Self::process_event(event, &real_time_stats, &monitor_config).await;
            }
        });
        
        // Iniciar tarea de estadísticas periódicas
        let stats_interval = config.stats_interval;
        let real_time_stats_clone = Arc::clone(&self.real_time_stats);
        let is_running_clone = Arc::clone(&self.is_running);
        
        tokio::spawn(async move {
            let mut interval = interval(Duration::from_secs(stats_interval));
            
            loop {
                interval.tick().await;
                
                let running = {
                    let is_running = is_running_clone.read().await;
                    *is_running
                };
                
                if !running {
                    break;
                }
                
                Self::update_periodic_stats(&real_time_stats_clone).await;
            }
        });
        
        {
            let mut is_running = self.is_running.write().await;
            *is_running = true;
        }
        
        log::info!("NetworkMonitor inicializado");
        Ok(())
    }
    
    /// Registra un evento de red
    pub async fn log_event(&self, event: NetworkEvent) {
        if let Some(sender) = self.event_sender.read().await.as_ref() {
            if let Err(e) = sender.send(event) {
                log::error!("Error enviando evento al monitor: {}", e);
            }
        }
    }
    
    /// Procesa un evento de red
    async fn process_event(
        event: NetworkEvent,
        stats: &Arc<RwLock<RealTimeStats>>,
        config: &Arc<RwLock<MonitorConfig>>,
    ) {
        let mut stats = stats.write().await;
        let config = config.read().await;
        
        // Actualizar última actividad
        stats.last_activity = Some(event.timestamp);
        
        // Extraer información del evento
        if let Some(host) = NetworkUtils::extract_host(&event.target) {
            if NetworkUtils::is_localhost_ip(&host) || NetworkUtils::is_localhost_domain(&host) {
                // Es localhost, agregar a estadísticas
                stats.unique_domains.insert(host.clone());
            } else {
                // No es localhost, podría ser sospechoso
                stats.unique_ips.insert(host);
            }
        }
        
        // Procesar según tipo de evento
        match event.event_type {
            NetworkEventType::ConnectionAttempt => {
                stats.connections_per_minute += 1;
            }
            NetworkEventType::ConnectionBlocked => {
                stats.blocked_per_minute += 1;
                
                // Verificar si necesita generar alerta
                if config.enable_alerts && stats.blocked_per_minute > config.suspicious_threshold {
                    let alert = NetworkAlert {
                        id: uuid::Uuid::new_v4().to_string(),
                        alert_type: AlertType::MultipleBlocked,
                        message: format!(
                            "Múltiples intentos bloqueados detectados: {} en el último minuto",
                            stats.blocked_per_minute
                        ),
                        severity: AlertSeverity::Medium,
                        timestamp: chrono::Utc::now(),
                        data: Some(serde_json::json!({
                            "blocked_count": stats.blocked_per_minute,
                            "target": event.target
                        })),
                    };
                    
                    stats.active_alerts.push(alert);
                }
            }
            _ => {}
        }
        
        // Logging detallado si está habilitado
        if config.detailed_logging {
            log::debug!("Evento de red procesado: {:?}", event);
        }
    }
    
    /// Actualiza estadísticas periódicas
    async fn update_periodic_stats(stats: &Arc<RwLock<RealTimeStats>>) {
        let mut stats = stats.write().await;
        
        // Resetear contadores por minuto
        stats.connections_per_minute = 0;
        stats.blocked_per_minute = 0;
        
        // Limpiar alertas antiguas (más de 1 hora)
        let cutoff = chrono::Utc::now() - chrono::Duration::hours(1);
        stats.active_alerts.retain(|alert| alert.timestamp > cutoff);
        
        // Limpiar dominios/IPs únicos si hay demasiados
        if stats.unique_domains.len() > 1000 {
            stats.unique_domains.clear();
        }
        if stats.unique_ips.len() > 1000 {
            stats.unique_ips.clear();
        }
    }
    
    /// Obtiene estadísticas en tiempo real
    pub async fn get_real_time_stats(&self) -> RealTimeStats {
        let stats = self.real_time_stats.read().await;
        stats.clone()
    }
    
    /// Obtiene alertas activas
    pub async fn get_active_alerts(&self) -> Vec<NetworkAlert> {
        let stats = self.real_time_stats.read().await;
        stats.active_alerts.clone()
    }
    
    /// Marca una alerta como resuelta
    pub async fn resolve_alert(&self, alert_id: &str) {
        let mut stats = self.real_time_stats.write().await;
        stats.active_alerts.retain(|alert| alert.id != alert_id);
    }
    
    /// Genera reporte de actividad
    pub async fn generate_activity_report(&self, hours: u32) -> ActivityReport {
        let stats = self.real_time_stats.read().await;
        
        ActivityReport {
            period_hours: hours,
            total_domains: stats.unique_domains.len(),
            total_ips: stats.unique_ips.len(),
            current_alerts: stats.active_alerts.len(),
            last_activity: stats.last_activity,
            generated_at: chrono::Utc::now(),
            domains: stats.unique_domains.iter().cloned().collect(),
            recent_alerts: stats.active_alerts.clone(),
        }
    }
    
    /// Actualiza configuración del monitor
    pub async fn update_config(&self, new_config: MonitorConfig) {
        let mut config = self.config.write().await;
        *config = new_config;
        log::info!("Configuración del monitor actualizada");
    }
    
    /// Detiene el monitor
    pub async fn stop(&self) {
        let mut is_running = self.is_running.write().await;
        *is_running = false;
        log::info!("NetworkMonitor detenido");
    }
    
    /// Limpia estadísticas
    pub async fn clear_stats(&self) {
        let mut stats = self.real_time_stats.write().await;
        *stats = RealTimeStats::default();
        log::info!("Estadísticas del monitor limpiadas");
    }
    
    /// Detecta patrones anómalos
    pub async fn detect_anomalies(&self) -> Vec<NetworkAlert> {
        let stats = self.real_time_stats.read().await;
        let mut alerts = Vec::new();
        
        // Detectar actividad sospechosa
        if stats.blocked_per_minute > 50 {
            alerts.push(NetworkAlert {
                id: uuid::Uuid::new_v4().to_string(),
                alert_type: AlertType::SuspiciousActivity,
                message: "Actividad de red sospechosa detectada".to_string(),
                severity: AlertSeverity::High,
                timestamp: chrono::Utc::now(),
                data: Some(serde_json::json!({
                    "blocked_per_minute": stats.blocked_per_minute
                })),
            });
        }
        
        // Detectar intentos de bypass
        for domain in &stats.unique_domains {
            if domain.contains("proxy") || domain.contains("vpn") || domain.contains("tunnel") {
                alerts.push(NetworkAlert {
                    id: uuid::Uuid::new_v4().to_string(),
                    alert_type: AlertType::BypassAttempt,
                    message: format!("Posible intento de bypass detectado: {}", domain),
                    severity: AlertSeverity::Critical,
                    timestamp: chrono::Utc::now(),
                    data: Some(serde_json::json!({
                        "domain": domain
                    })),
                });
            }
        }
        
        alerts
    }
}

/// Reporte de actividad
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ActivityReport {
    /// Período del reporte en horas
    pub period_hours: u32,
    /// Total de dominios únicos
    pub total_domains: usize,
    /// Total de IPs únicas
    pub total_ips: usize,
    /// Alertas actuales
    pub current_alerts: usize,
    /// Última actividad
    pub last_activity: Option<chrono::DateTime<chrono::Utc>>,
    /// Fecha de generación
    pub generated_at: chrono::DateTime<chrono::Utc>,
    /// Lista de dominios
    pub domains: Vec<String>,
    /// Alertas recientes
    pub recent_alerts: Vec<NetworkAlert>,
}
