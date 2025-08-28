// Módulo de filtros de red para el Navegador de Pruebas Locales

use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::net::{IpAddr, Ipv4Addr, Ipv6Addr};
use std::sync::Arc;
use tokio::sync::RwLock;
use url::Url;

pub mod filter;
pub mod monitor;
pub mod proxy;

pub use filter::NetworkFilter;
pub use monitor::NetworkMonitor;
pub use proxy::LocalProxy;

/// Configuración del filtro de red
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkConfig {
    /// Bloquear todo acceso a Internet
    pub block_internet: bool,
    
    /// Permitir solo localhost
    pub localhost_only: bool,
    
    /// IPs permitidas explícitamente
    pub allowed_ips: HashSet<String>,
    
    /// Dominios permitidos explícitamente
    pub allowed_domains: HashSet<String>,
    
    /// Puertos permitidos para localhost
    pub allowed_ports: HashSet<u16>,
    
    /// Bloquear puertos específicos
    pub blocked_ports: HashSet<u16>,
    
    /// Habilitar logging de intentos bloqueados
    pub log_blocked_attempts: bool,
    
    /// Habilitar modo estricto (bloquea todo excepto lista blanca)
    pub strict_mode: bool,
    
    /// Timeout para conexiones permitidas (segundos)
    pub connection_timeout: u64,
    
    /// Máximo de conexiones simultáneas
    pub max_connections: u32,
}

impl Default for NetworkConfig {
    fn default() -> Self {
        let mut allowed_ips = HashSet::new();
        allowed_ips.insert("127.0.0.1".to_string());
        allowed_ips.insert("::1".to_string());
        allowed_ips.insert("0.0.0.0".to_string());
        
        let mut allowed_domains = HashSet::new();
        allowed_domains.insert("localhost".to_string());
        
        let mut allowed_ports = HashSet::new();
        // Puertos comunes para desarrollo
        for port in [80, 443, 3000, 3001, 4200, 5000, 8000, 8080, 8888, 9000] {
            allowed_ports.insert(port);
        }
        
        let mut blocked_ports = HashSet::new();
        // Puertos peligrosos
        for port in [21, 22, 23, 25, 53, 110, 143, 993, 995] {
            blocked_ports.insert(port);
        }
        
        Self {
            block_internet: true,
            localhost_only: true,
            allowed_ips,
            allowed_domains,
            allowed_ports,
            blocked_ports,
            log_blocked_attempts: true,
            strict_mode: true,
            connection_timeout: 10,
            max_connections: 50,
        }
    }
}

/// Resultado de validación de red
#[derive(Debug, Clone, PartialEq)]
pub enum NetworkValidationResult {
    /// Permitido
    Allowed,
    /// Bloqueado por política de Internet
    BlockedInternet,
    /// Bloqueado por no ser localhost
    BlockedNotLocalhost,
    /// Bloqueado por IP no permitida
    BlockedIp(String),
    /// Bloqueado por dominio no permitido
    BlockedDomain(String),
    /// Bloqueado por puerto no permitido
    BlockedPort(u16),
    /// Bloqueado por modo estricto
    BlockedStrict,
    /// URL inválida
    InvalidUrl,
}

/// Estadísticas de red
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkStats {
    /// Total de intentos de conexión
    pub total_attempts: u64,
    /// Conexiones permitidas
    pub allowed_connections: u64,
    /// Conexiones bloqueadas
    pub blocked_connections: u64,
    /// Intentos bloqueados por categoría
    pub blocked_by_category: HashMap<String, u64>,
    /// Dominios más bloqueados
    pub top_blocked_domains: Vec<(String, u64)>,
    /// IPs más bloqueadas
    pub top_blocked_ips: Vec<(String, u64)>,
    /// Conexiones activas
    pub active_connections: u32,
    /// Timestamp de última actualización
    pub last_updated: chrono::DateTime<chrono::Utc>,
}

impl Default for NetworkStats {
    fn default() -> Self {
        Self {
            total_attempts: 0,
            allowed_connections: 0,
            blocked_connections: 0,
            blocked_by_category: HashMap::new(),
            top_blocked_domains: Vec::new(),
            top_blocked_ips: Vec::new(),
            active_connections: 0,
            last_updated: chrono::Utc::now(),
        }
    }
}

/// Evento de red
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkEvent {
    /// Timestamp del evento
    pub timestamp: chrono::DateTime<chrono::Utc>,
    /// Tipo de evento
    pub event_type: NetworkEventType,
    /// URL o dirección involucrada
    pub target: String,
    /// Resultado de la validación
    pub result: String,
    /// Información adicional
    pub details: Option<String>,
}

/// Tipos de eventos de red
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum NetworkEventType {
    /// Intento de conexión
    ConnectionAttempt,
    /// Conexión permitida
    ConnectionAllowed,
    /// Conexión bloqueada
    ConnectionBlocked,
    /// Conexión cerrada
    ConnectionClosed,
    /// Error de red
    NetworkError,
}

/// Manager principal de red
pub struct NetworkManager {
    /// Configuración actual
    config: Arc<RwLock<NetworkConfig>>,
    /// Estadísticas
    stats: Arc<RwLock<NetworkStats>>,
    /// Filtro de red
    filter: Arc<NetworkFilter>,
    /// Monitor de red
    monitor: Arc<NetworkMonitor>,
    /// Eventos recientes
    recent_events: Arc<RwLock<Vec<NetworkEvent>>>,
    /// Conexiones activas
    active_connections: Arc<RwLock<HashMap<String, chrono::DateTime<chrono::Utc>>>>,
}

impl NetworkManager {
    pub fn new(config: NetworkConfig) -> Self {
        let config_arc = Arc::new(RwLock::new(config.clone()));
        let stats_arc = Arc::new(RwLock::new(NetworkStats::default()));
        let filter = Arc::new(NetworkFilter::new(config.clone()));
        let monitor = Arc::new(NetworkMonitor::new());
        
        Self {
            config: config_arc,
            stats: stats_arc,
            filter,
            monitor,
            recent_events: Arc::new(RwLock::new(Vec::new())),
            active_connections: Arc::new(RwLock::new(HashMap::new())),
        }
    }
    
    /// Inicializa el manager de red
    pub async fn initialize(&self) -> Result<(), NetworkError> {
        log::info!("Inicializando NetworkManager");
        
        // Inicializar filtro
        self.filter.initialize().await?;
        
        // Inicializar monitor
        self.monitor.initialize().await?;
        
        log::info!("NetworkManager inicializado correctamente");
        Ok(())
    }
    
    /// Valida si una URL es permitida
    pub async fn validate_url(&self, url: &str) -> NetworkValidationResult {
        let mut stats = self.stats.write().await;
        stats.total_attempts += 1;
        stats.last_updated = chrono::Utc::now();
        drop(stats);
        
        // Registrar evento
        self.log_event(NetworkEventType::ConnectionAttempt, url, None).await;
        
        // Validar usando el filtro
        let result = self.filter.validate_url(url).await;
        
        // Actualizar estadísticas
        match result {
            NetworkValidationResult::Allowed => {
                let mut stats = self.stats.write().await;
                stats.allowed_connections += 1;
                self.log_event(NetworkEventType::ConnectionAllowed, url, None).await;
            }
            _ => {
                let mut stats = self.stats.write().await;
                stats.blocked_connections += 1;
                
                // Categorizar bloqueo
                let category = match &result {
                    NetworkValidationResult::BlockedInternet => "internet",
                    NetworkValidationResult::BlockedNotLocalhost => "not_localhost",
                    NetworkValidationResult::BlockedIp(_) => "blocked_ip",
                    NetworkValidationResult::BlockedDomain(_) => "blocked_domain",
                    NetworkValidationResult::BlockedPort(_) => "blocked_port",
                    NetworkValidationResult::BlockedStrict => "strict_mode",
                    NetworkValidationResult::InvalidUrl => "invalid_url",
                    _ => "other",
                };
                
                *stats.blocked_by_category.entry(category.to_string()).or_insert(0) += 1;
                
                self.log_event(
                    NetworkEventType::ConnectionBlocked,
                    url,
                    Some(format!("{:?}", result))
                ).await;
            }
        }
        
        result
    }
    
    /// Registra una conexión activa
    pub async fn register_connection(&self, connection_id: &str) {
        let mut connections = self.active_connections.write().await;
        connections.insert(connection_id.to_string(), chrono::Utc::now());
        
        let mut stats = self.stats.write().await;
        stats.active_connections = connections.len() as u32;
    }
    
    /// Cierra una conexión
    pub async fn close_connection(&self, connection_id: &str) {
        let mut connections = self.active_connections.write().await;
        connections.remove(connection_id);
        
        let mut stats = self.stats.write().await;
        stats.active_connections = connections.len() as u32;
        
        self.log_event(NetworkEventType::ConnectionClosed, connection_id, None).await;
    }
    
    /// Obtiene las estadísticas actuales
    pub async fn get_stats(&self) -> NetworkStats {
        let stats = self.stats.read().await;
        stats.clone()
    }
    
    /// Obtiene la configuración actual
    pub async fn get_config(&self) -> NetworkConfig {
        let config = self.config.read().await;
        config.clone()
    }
    
    /// Actualiza la configuración
    pub async fn update_config(&self, new_config: NetworkConfig) -> Result<(), NetworkError> {
        // Validar configuración
        self.validate_config(&new_config)?;
        
        // Actualizar configuración
        let mut config = self.config.write().await;
        *config = new_config.clone();
        drop(config);
        
        // Actualizar filtro
        self.filter.update_config(new_config).await?;
        
        log::info!("Configuración de red actualizada");
        Ok(())
    }
    
    /// Obtiene eventos recientes
    pub async fn get_recent_events(&self, limit: usize) -> Vec<NetworkEvent> {
        let events = self.recent_events.read().await;
        events.iter().rev().take(limit).cloned().collect()
    }
    
    /// Limpia las estadísticas
    pub async fn clear_stats(&self) {
        let mut stats = self.stats.write().await;
        *stats = NetworkStats::default();
        
        let mut events = self.recent_events.write().await;
        events.clear();
        
        log::info!("Estadísticas de red limpiadas");
    }
    
    /// Registra un evento
    async fn log_event(&self, event_type: NetworkEventType, target: &str, details: Option<String>) {
        let event = NetworkEvent {
            timestamp: chrono::Utc::now(),
            event_type,
            target: target.to_string(),
            result: "".to_string(),
            details,
        };
        
        let mut events = self.recent_events.write().await;
        events.push(event);
        
        // Mantener solo los últimos 1000 eventos
        if events.len() > 1000 {
            events.remove(0);
        }
    }
    
    /// Valida la configuración
    fn validate_config(&self, config: &NetworkConfig) -> Result<(), NetworkError> {
        if config.connection_timeout == 0 {
            return Err(NetworkError::InvalidConfiguration(
                "El timeout de conexión debe ser mayor a 0".to_string()
            ));
        }
        
        if config.max_connections == 0 {
            return Err(NetworkError::InvalidConfiguration(
                "El máximo de conexiones debe ser mayor a 0".to_string()
            ));
        }
        
        Ok(())
    }
}

/// Errores de red
#[derive(Debug, thiserror::Error)]
pub enum NetworkError {
    #[error("Configuración inválida: {0}")]
    InvalidConfiguration(String),
    
    #[error("Error de filtro: {0}")]
    FilterError(String),
    
    #[error("Error de monitor: {0}")]
    MonitorError(String),
    
    #[error("Error de E/O: {0}")]
    IoError(#[from] std::io::Error),
    
    #[error("Error de URL: {0}")]
    UrlError(#[from] url::ParseError),
    
    #[error("Error de serialización: {0}")]
    SerializationError(#[from] serde_json::Error),
}

/// Utilidades de red
pub struct NetworkUtils;

impl NetworkUtils {
    /// Verifica si una IP es localhost
    pub fn is_localhost_ip(ip: &str) -> bool {
        match ip.parse::<IpAddr>() {
            Ok(IpAddr::V4(ipv4)) => {
                ipv4.is_loopback() || ipv4 == Ipv4Addr::new(0, 0, 0, 0)
            }
            Ok(IpAddr::V6(ipv6)) => {
                ipv6.is_loopback()
            }
            Err(_) => false,
        }
    }
    
    /// Verifica si un dominio es localhost
    pub fn is_localhost_domain(domain: &str) -> bool {
        matches!(domain.to_lowercase().as_str(), 
            "localhost" | "local" | "127.0.0.1" | "::1" | "0.0.0.0"
        )
    }
    
    /// Extrae el host de una URL
    pub fn extract_host(url: &str) -> Option<String> {
        if let Ok(parsed_url) = Url::parse(url) {
            parsed_url.host_str().map(|s| s.to_string())
        } else {
            None
        }
    }
    
    /// Extrae el puerto de una URL
    pub fn extract_port(url: &str) -> Option<u16> {
        if let Ok(parsed_url) = Url::parse(url) {
            parsed_url.port()
        } else {
            None
        }
    }
    
    /// Verifica si un puerto está en el rango de desarrollo
    pub fn is_development_port(port: u16) -> bool {
        matches!(port, 3000..=9999)
    }
}
