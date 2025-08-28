// Módulo de seguridad de red para el Navegador de Pruebas Locales
// Implementa bloqueo estricto de acceso a Internet y validación de URLs locales

use std::net::{IpAddr, Ipv4Addr, Ipv6Addr};
use url::Url;
use regex::Regex;

/// Errores de seguridad de red
#[derive(Debug, thiserror::Error)]
pub enum NetworkSecurityError {
    #[error("URL no válida: {0}")]
    InvalidUrl(String),
    
    #[error("Acceso a Internet bloqueado: {0}")]
    InternetAccessBlocked(String),
    
    #[error("Host no permitido: {0}")]
    HostNotAllowed(String),
    
    #[error("Puerto no permitido: {0}")]
    PortNotAllowed(u16),
    
    #[error("Protocolo no soportado: {0}")]
    UnsupportedProtocol(String),
}

/// Configuración de seguridad de red
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct NetworkSecurityConfig {
    /// Hosts locales permitidos (además de localhost, 127.0.0.1, etc.)
    pub allowed_local_hosts: Vec<String>,
    /// Puertos permitidos para conexiones locales
    pub allowed_ports: Vec<u16>,
    /// Rangos de puertos permitidos (min, max)
    pub allowed_port_ranges: Vec<(u16, u16)>,
    /// Permitir archivos locales (file://)
    pub allow_file_protocol: bool,
    /// Modo estricto (bloquea todo excepto lista blanca)
    pub strict_mode: bool,
}

impl Default for NetworkSecurityConfig {
    fn default() -> Self {
        Self {
            allowed_local_hosts: vec![
                "localhost".to_string(),
                "127.0.0.1".to_string(),
                "::1".to_string(),
                "0.0.0.0".to_string(),
            ],
            allowed_ports: vec![3000, 3001, 8000, 8080, 8081, 5000, 5432, 3306, 27017, 6379],
            allowed_port_ranges: vec![
                (3000, 3010),  // Desarrollo web común
                (8000, 8090),  // Servidores de desarrollo
                (5000, 5010),  // Flask/desarrollo Python
                (9000, 9010),  // Otros servidores de desarrollo
            ],
            allow_file_protocol: true,
            strict_mode: true,
        }
    }
}

/// Validador de seguridad de red
pub struct NetworkSecurityValidator {
    config: NetworkSecurityConfig,
    local_ip_regex: Regex,
    private_ip_regex: Regex,
}

impl NetworkSecurityValidator {
    pub fn new(config: NetworkSecurityConfig) -> Self {
        let local_ip_regex = Regex::new(r"^(127\.|::1|localhost)").unwrap();
        let private_ip_regex = Regex::new(
            r"^(10\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.|169\.254\.)"
        ).unwrap();
        
        Self {
            config,
            local_ip_regex,
            private_ip_regex,
        }
    }
    
    pub fn with_default_config() -> Self {
        Self::new(NetworkSecurityConfig::default())
    }
    
    /// Valida si una URL es segura para acceder
    pub fn validate_url(&self, url_str: &str) -> Result<Url, NetworkSecurityError> {
        // Parsear URL
        let url = Url::parse(url_str).map_err(|e| {
            NetworkSecurityError::InvalidUrl(format!("Error parseando URL: {}", e))
        })?;
        
        // Validar protocolo
        self.validate_protocol(&url)?;
        
        // Si es file://, validar y retornar
        if url.scheme() == "file" {
            if !self.config.allow_file_protocol {
                return Err(NetworkSecurityError::UnsupportedProtocol(
                    "Protocolo file:// no permitido".to_string()
                ));
            }
            return Ok(url);
        }
        
        // Validar host
        self.validate_host(&url)?;
        
        // Validar puerto
        self.validate_port(&url)?;
        
        Ok(url)
    }
    
    /// Valida el protocolo de la URL
    fn validate_protocol(&self, url: &Url) -> Result<(), NetworkSecurityError> {
        match url.scheme() {
            "http" | "https" | "file" => Ok(()),
            scheme => Err(NetworkSecurityError::UnsupportedProtocol(
                format!("Protocolo '{}' no soportado", scheme)
            )),
        }
    }
    
    /// Valida que el host sea local
    fn validate_host(&self, url: &Url) -> Result<(), NetworkSecurityError> {
        let host = url.host_str().ok_or_else(|| {
            NetworkSecurityError::InvalidUrl("URL sin host".to_string())
        })?;
        
        // Verificar si está en la lista de hosts permitidos
        if self.config.allowed_local_hosts.contains(&host.to_lowercase()) {
            return Ok(());
        }
        
        // Verificar si es una IP local usando regex
        if self.local_ip_regex.is_match(host) {
            return Ok(());
        }
        
        // Verificar si es una IP privada
        if self.private_ip_regex.is_match(host) {
            return Ok(());
        }
        
        // Intentar parsear como IP para verificación adicional
        if let Ok(ip) = host.parse::<IpAddr>() {
            if self.is_local_ip(&ip) {
                return Ok(());
            }
        }
        
        // En modo estricto, bloquear todo lo que no esté explícitamente permitido
        if self.config.strict_mode {
            return Err(NetworkSecurityError::InternetAccessBlocked(
                format!("Host '{}' no está en la lista de hosts locales permitidos", host)
            ));
        }
        
        // Verificación adicional: bloquear IPs públicas conocidas
        if self.is_public_ip(host) {
            return Err(NetworkSecurityError::InternetAccessBlocked(
                format!("Acceso a IP pública '{}' bloqueado", host)
            ));
        }
        
        Err(NetworkSecurityError::HostNotAllowed(host.to_string()))
    }
    
    /// Valida que el puerto sea permitido
    fn validate_port(&self, url: &Url) -> Result<(), NetworkSecurityError> {
        let port = url.port().unwrap_or_else(|| {
            match url.scheme() {
                "http" => 80,
                "https" => 443,
                _ => 80,
            }
        });
        
        // Verificar puertos específicos permitidos
        if self.config.allowed_ports.contains(&port) {
            return Ok(());
        }
        
        // Verificar rangos de puertos permitidos
        for (min, max) in &self.config.allowed_port_ranges {
            if port >= *min && port <= *max {
                return Ok(());
            }
        }
        
        Err(NetworkSecurityError::PortNotAllowed(port))
    }
    
    /// Verifica si una IP es local/privada
    fn is_local_ip(&self, ip: &IpAddr) -> bool {
        match ip {
            IpAddr::V4(ipv4) => {
                ipv4.is_loopback() || 
                ipv4.is_private() || 
                ipv4.is_link_local() ||
                *ipv4 == Ipv4Addr::new(0, 0, 0, 0)
            }
            IpAddr::V6(ipv6) => {
                ipv6.is_loopback() || 
                ipv6.is_unspecified() ||
                // IPv6 link-local (fe80::/10)
                (ipv6.segments()[0] & 0xffc0) == 0xfe80
            }
        }
    }
    
    /// Verifica si un host es una IP pública conocida (DNS públicos, etc.)
    fn is_public_ip(&self, host: &str) -> bool {
        let public_ips = [
            "8.8.8.8", "8.8.4.4",           // Google DNS
            "1.1.1.1", "1.0.0.1",           // Cloudflare DNS
            "208.67.222.222", "208.67.220.220", // OpenDNS
            "9.9.9.9", "149.112.112.112",   // Quad9 DNS
        ];
        
        public_ips.contains(&host)
    }
    
    /// Obtiene información de seguridad sobre una URL
    pub fn get_url_security_info(&self, url_str: &str) -> UrlSecurityInfo {
        match self.validate_url(url_str) {
            Ok(url) => UrlSecurityInfo {
                url: url_str.to_string(),
                is_safe: true,
                protocol: url.scheme().to_string(),
                host: url.host_str().unwrap_or("").to_string(),
                port: url.port(),
                is_local: true,
                security_level: SecurityLevel::Safe,
                warnings: vec![],
                error: None,
            },
            Err(e) => UrlSecurityInfo {
                url: url_str.to_string(),
                is_safe: false,
                protocol: "".to_string(),
                host: "".to_string(),
                port: None,
                is_local: false,
                security_level: SecurityLevel::Blocked,
                warnings: vec![],
                error: Some(e.to_string()),
            },
        }
    }

    /// Verifica si una URL es localhost
    pub fn is_localhost_url(&self, url: &str) -> bool {
        if let Ok(parsed) = url::Url::parse(url) {
            if let Some(host) = parsed.host_str() {
                return self.is_localhost(host);
            }
        }
        false
    }

    /// Verifica si una URL es una IP privada
    pub fn is_private_ip_url(&self, url: &str) -> bool {
        if let Ok(parsed) = url::Url::parse(url) {
            if let Some(host) = parsed.host_str() {
                return self.is_private_ip_host(host);
            }
        }
        false
    }

    /// Verifica si un host es localhost
    pub fn is_localhost(&self, host: &str) -> bool {
        host == "localhost" ||
        host == "127.0.0.1" ||
        host == "::1" ||
        host.starts_with("127.") ||
        host == "0.0.0.0"
    }

    /// Verifica si un host es una IP privada
    pub fn is_private_ip_host(&self, host: &str) -> bool {
        if let Ok(ip) = host.parse::<IpAddr>() {
            self.is_local_ip(&ip)
        } else {
            false
        }
    }
}

/// Información de seguridad de una URL
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct UrlSecurityInfo {
    pub url: String,
    pub is_safe: bool,
    pub protocol: String,
    pub host: String,
    pub port: Option<u16>,
    pub is_local: bool,
    pub security_level: SecurityLevel,
    pub warnings: Vec<String>,
    pub error: Option<String>,
}

/// Niveles de seguridad
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub enum SecurityLevel {
    Safe,       // URL completamente segura
    Warning,    // URL con advertencias pero permitida
    Blocked,    // URL bloqueada por seguridad
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_local_urls_allowed() {
        let validator = NetworkSecurityValidator::with_default_config();
        
        let local_urls = [
            "http://localhost:3000",
            "http://127.0.0.1:8080",
            "https://localhost:5000",
            "file:///C:/Users/test/file.html",
        ];
        
        for url in &local_urls {
            assert!(validator.validate_url(url).is_ok(), "URL should be allowed: {}", url);
        }
    }
    
    #[test]
    fn test_internet_urls_blocked() {
        let validator = NetworkSecurityValidator::with_default_config();
        
        let internet_urls = [
            "http://google.com",
            "https://github.com",
            "http://8.8.8.8",
            "https://api.example.com",
        ];
        
        for url in &internet_urls {
            assert!(validator.validate_url(url).is_err(), "URL should be blocked: {}", url);
        }
    }
}
