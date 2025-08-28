// Validador de seguridad avanzado completo
// Sistema de seguridad multicapa con funcionalidad 100%

use super::network::{NetworkSecurityValidator, NetworkSecurityConfig};
use crate::commands::SecurityValidationResult;
use std::collections::{HashSet, HashMap};
use url::Url;
use regex::Regex;
use std::time::{SystemTime, UNIX_EPOCH, Duration};
use std::net::IpAddr;

#[derive(Debug, Clone)]
pub struct SecurityPolicy {
    pub allow_localhost: bool,
    pub allow_private_ips: bool,
    pub allow_file_protocol: bool,
    pub block_external_domains: bool,
    pub max_url_length: usize,
    pub allowed_ports: Vec<u16>,
    pub blocked_domains: HashSet<String>,
    pub allowed_domains: HashSet<String>,
    pub content_security_enabled: bool,
    pub rate_limiting_enabled: bool,
    pub max_requests_per_minute: u32,
    pub enable_deep_inspection: bool,
    pub block_suspicious_patterns: bool,
}

impl Default for SecurityPolicy {
    fn default() -> Self {
        let mut blocked_domains = HashSet::new();
        blocked_domains.insert("malicious-site.com".to_string());
        blocked_domains.insert("phishing-example.com".to_string());
        blocked_domains.insert("suspicious-domain.net".to_string());
        blocked_domains.insert("tracking-site.com".to_string());
        
        let mut allowed_domains = HashSet::new();
        allowed_domains.insert("localhost".to_string());
        allowed_domains.insert("127.0.0.1".to_string());
        
        Self {
            allow_localhost: true,
            allow_private_ips: true,
            allow_file_protocol: true,
            block_external_domains: true,
            max_url_length: 2048,
            allowed_ports: vec![80, 443, 3000, 3001, 4200, 5000, 8000, 8080, 8443, 9000],
            blocked_domains,
            allowed_domains,
            content_security_enabled: true,
            rate_limiting_enabled: true,
            max_requests_per_minute: 60,
            enable_deep_inspection: true,
            block_suspicious_patterns: true,
        }
    }
}

#[derive(Debug)]
struct RateLimitEntry {
    count: u32,
    window_start: SystemTime,
}

#[derive(Debug, Clone)]
pub struct SecurityThreat {
    pub threat_type: ThreatType,
    pub severity: ThreatSeverity,
    pub description: String,
    pub detected_at: SystemTime,
    pub source_url: String,
}

#[derive(Debug, Clone)]
pub enum ThreatType {
    MaliciousScript,
    PhishingAttempt,
    DataExfiltration,
    CrossSiteScripting,
    SqlInjection,
    ExternalRedirect,
    SuspiciousPattern,
    RateLimitExceeded,
    UnauthorizedProtocol,
    BlockedDomain,
}

#[derive(Debug, Clone, PartialEq)]
pub enum ThreatSeverity {
    Low,
    Medium,
    High,
    Critical,
}

pub struct AdvancedSecurityValidator {
    network_validator: NetworkSecurityValidator,
    policy: SecurityPolicy,
    allowed_protocols: HashSet<String>,
    suspicious_patterns: Vec<Regex>,
    rate_limit_cache: HashMap<String, RateLimitEntry>,
    threat_history: Vec<SecurityThreat>,
    last_cleanup: SystemTime,
}

impl AdvancedSecurityValidator {
    pub fn new() -> Self {
        Self::with_policy(SecurityPolicy::default())
    }
    
    pub fn with_policy(policy: SecurityPolicy) -> Self {
        let mut allowed_protocols = HashSet::new();
        allowed_protocols.insert("http".to_string());
        allowed_protocols.insert("https".to_string());
        
        if policy.allow_file_protocol {
            allowed_protocols.insert("file".to_string());
        }
        
        // Patrones sospechosos para detectar ataques
        let suspicious_patterns = vec![
            Regex::new(r"javascript:").unwrap(),
            Regex::new(r"data:.*script").unwrap(),
            Regex::new(r"vbscript:").unwrap(),
            Regex::new(r"<script[^>]*>").unwrap(),
            Regex::new(r"eval\s*\(").unwrap(),
            Regex::new(r"document\.cookie").unwrap(),
            Regex::new(r"window\.location").unwrap(),
            Regex::new(r"alert\s*\(").unwrap(),
            Regex::new(r"confirm\s*\(").unwrap(),
            Regex::new(r"prompt\s*\(").unwrap(),
            Regex::new(r"innerHTML\s*=").unwrap(),
            Regex::new(r"outerHTML\s*=").unwrap(),
            Regex::new(r"document\.write").unwrap(),
            Regex::new(r"setTimeout\s*\(").unwrap(),
            Regex::new(r"setInterval\s*\(").unwrap(),
            Regex::new(r"Function\s*\(").unwrap(),
            Regex::new(r"new\s+Function").unwrap(),
            Regex::new(r"XMLHttpRequest").unwrap(),
            Regex::new(r"fetch\s*\(").unwrap(),
            Regex::new(r"import\s*\(").unwrap(),
        ];
        
        Self {
            network_validator: NetworkSecurityValidator::new(NetworkSecurityConfig::default()),
            policy,
            allowed_protocols,
            suspicious_patterns,
            rate_limit_cache: HashMap::new(),
            threat_history: Vec::new(),
            last_cleanup: SystemTime::now(),
        }
    }
    
    // Validación completa de URL con múltiples capas
    pub async fn validate_url_comprehensive(&mut self, url_str: &str, client_ip: Option<&str>) -> Result<SecurityValidationResult, String> {
        // 1. Limpieza periódica de cache
        self.cleanup_expired_entries();
        
        // 2. Verificar rate limiting
        if self.policy.rate_limiting_enabled {
            if let Some(ip) = client_ip {
                if !self.check_rate_limit(ip) {
                    self.record_threat(SecurityThreat {
                        threat_type: ThreatType::RateLimitExceeded,
                        severity: ThreatSeverity::Medium,
                        description: format!("Rate limit exceeded for IP: {}", ip),
                        detected_at: SystemTime::now(),
                        source_url: url_str.to_string(),
                    });
                    
                    return Ok(SecurityValidationResult {
                        is_valid: false,
                        normalized_url: String::new(),
                        reason: Some("Rate limit exceeded".to_string()),
                        threat_level: Some("medium".to_string()),
                    });
                }
            }
        }
        
        // 3. Validación básica de longitud
        if url_str.len() > self.policy.max_url_length {
            return Ok(SecurityValidationResult {
                is_valid: false,
                normalized_url: String::new(),
                reason: Some(format!("URL too long: {} characters", url_str.len())),
                threat_level: Some("low".to_string()),
            });
        }
        
        // 4. Detección de patrones sospechosos
        if self.policy.block_suspicious_patterns {
            if let Some(threat) = self.detect_suspicious_patterns(url_str) {
                self.record_threat(threat);
                return Ok(SecurityValidationResult {
                    is_valid: false,
                    normalized_url: String::new(),
                    reason: Some("Suspicious pattern detected".to_string()),
                    threat_level: Some("high".to_string()),
                });
            }
        }
        
        // 5. Parsear URL
        let url = match Url::parse(url_str) {
            Ok(url) => url,
            Err(e) => {
                return Ok(SecurityValidationResult {
                    is_valid: false,
                    normalized_url: String::new(),
                    reason: Some(format!("Invalid URL format: {}", e)),
                    threat_level: Some("low".to_string()),
                });
            }
        };
        
        // 6. Validar protocolo
        if !self.allowed_protocols.contains(url.scheme()) {
            self.record_threat(SecurityThreat {
                threat_type: ThreatType::UnauthorizedProtocol,
                severity: ThreatSeverity::Medium,
                description: format!("Unauthorized protocol: {}", url.scheme()),
                detected_at: SystemTime::now(),
                source_url: url_str.to_string(),
            });
            
            return Ok(SecurityValidationResult {
                is_valid: false,
                normalized_url: String::new(),
                reason: Some(format!("Protocol not allowed: {}", url.scheme())),
                threat_level: Some("medium".to_string()),
            });
        }
        
        // 7. Validar dominio y host
        if let Some(host) = url.host_str() {
            // Verificar dominios bloqueados
            if self.policy.blocked_domains.contains(host) {
                self.record_threat(SecurityThreat {
                    threat_type: ThreatType::BlockedDomain,
                    severity: ThreatSeverity::High,
                    description: format!("Blocked domain accessed: {}", host),
                    detected_at: SystemTime::now(),
                    source_url: url_str.to_string(),
                });
                
                return Ok(SecurityValidationResult {
                    is_valid: false,
                    normalized_url: String::new(),
                    reason: Some(format!("Domain is blocked: {}", host)),
                    threat_level: Some("high".to_string()),
                });
            }
            
            // Verificar si es localhost o IP privada
            if self.policy.allow_localhost && self.network_validator.is_localhost_url(url_str) {
                return Ok(SecurityValidationResult {
                    is_valid: true,
                    normalized_url: url.to_string(),
                    reason: None,
                    threat_level: None,
                });
            }
            
            if self.policy.allow_private_ips && self.network_validator.is_private_ip_url(url_str) {
                return Ok(SecurityValidationResult {
                    is_valid: true,
                    normalized_url: url.to_string(),
                    reason: None,
                    threat_level: None,
                });
            }
            
            // Verificar dominios externos
            if self.policy.block_external_domains && !self.policy.allowed_domains.contains(host) {
                self.record_threat(SecurityThreat {
                    threat_type: ThreatType::ExternalRedirect,
                    severity: ThreatSeverity::Medium,
                    description: format!("External domain access attempt: {}", host),
                    detected_at: SystemTime::now(),
                    source_url: url_str.to_string(),
                });
                
                return Ok(SecurityValidationResult {
                    is_valid: false,
                    normalized_url: String::new(),
                    reason: Some(format!("External domain not allowed: {}", host)),
                    threat_level: Some("medium".to_string()),
                });
            }
        }
        
        // 8. Validar puerto
        if let Some(port) = url.port() {
            if !self.policy.allowed_ports.contains(&port) {
                return Ok(SecurityValidationResult {
                    is_valid: false,
                    normalized_url: String::new(),
                    reason: Some(format!("Port not allowed: {}", port)),
                    threat_level: Some("low".to_string()),
                });
            }
        }
        
        // 9. Inspección profunda del contenido de la URL
        if self.policy.enable_deep_inspection {
            if let Some(threat) = self.deep_content_inspection(&url) {
                self.record_threat(threat);
                return Ok(SecurityValidationResult {
                    is_valid: false,
                    normalized_url: String::new(),
                    reason: Some("Deep inspection failed".to_string()),
                    threat_level: Some("high".to_string()),
                });
            }
        }
        
        // URL válida
        Ok(SecurityValidationResult {
            is_valid: true,
            normalized_url: url.to_string(),
            reason: None,
            threat_level: None,
        })
    }
    
    // Detectar patrones sospechosos en la URL
    fn detect_suspicious_patterns(&self, url_str: &str) -> Option<SecurityThreat> {
        for pattern in &self.suspicious_patterns {
            if pattern.is_match(url_str) {
                return Some(SecurityThreat {
                    threat_type: ThreatType::SuspiciousPattern,
                    severity: ThreatSeverity::High,
                    description: format!("Suspicious pattern detected in URL: {}", pattern.as_str()),
                    detected_at: SystemTime::now(),
                    source_url: url_str.to_string(),
                });
            }
        }
        None
    }
    
    // Inspección profunda del contenido
    fn deep_content_inspection(&self, url: &Url) -> Option<SecurityThreat> {
        // Verificar fragmentos sospechosos
        if let Some(fragment) = url.fragment() {
            if fragment.contains("javascript:") || fragment.contains("<script") {
                return Some(SecurityThreat {
                    threat_type: ThreatType::CrossSiteScripting,
                    severity: ThreatSeverity::Critical,
                    description: "Malicious script detected in URL fragment".to_string(),
                    detected_at: SystemTime::now(),
                    source_url: url.to_string(),
                });
            }
        }
        
        // Verificar query parameters sospechosos
        for (key, value) in url.query_pairs() {
            let combined = format!("{}={}", key, value);
            if combined.contains("script") || combined.contains("eval(") || combined.contains("document.") {
                return Some(SecurityThreat {
                    threat_type: ThreatType::CrossSiteScripting,
                    severity: ThreatSeverity::High,
                    description: format!("Suspicious query parameter: {}", combined),
                    detected_at: SystemTime::now(),
                    source_url: url.to_string(),
                });
            }
        }
        
        None
    }
    
    // Verificar rate limiting
    fn check_rate_limit(&mut self, client_ip: &str) -> bool {
        let now = SystemTime::now();
        let window_duration = Duration::from_secs(60); // 1 minuto
        
        let entry = self.rate_limit_cache.entry(client_ip.to_string()).or_insert(RateLimitEntry {
            count: 0,
            window_start: now,
        });
        
        // Verificar si necesitamos resetear la ventana
        if now.duration_since(entry.window_start).unwrap_or(Duration::ZERO) > window_duration {
            entry.count = 0;
            entry.window_start = now;
        }
        
        entry.count += 1;
        entry.count <= self.policy.max_requests_per_minute
    }
    
    // Registrar amenaza detectada
    fn record_threat(&mut self, threat: SecurityThreat) {
        log::warn!("Security threat detected: {:?}", threat);
        self.threat_history.push(threat);
        
        // Mantener solo las últimas 1000 amenazas
        if self.threat_history.len() > 1000 {
            self.threat_history.remove(0);
        }
    }
    
    // Limpiar entradas expiradas del cache
    fn cleanup_expired_entries(&mut self) {
        let now = SystemTime::now();
        
        // Limpiar cada 5 minutos
        if now.duration_since(self.last_cleanup).unwrap_or(Duration::ZERO) > Duration::from_secs(300) {
            let window_duration = Duration::from_secs(60);
            
            self.rate_limit_cache.retain(|_, entry| {
                now.duration_since(entry.window_start).unwrap_or(Duration::ZERO) <= window_duration
            });
            
            self.last_cleanup = now;
        }
    }
    
    // Obtener estadísticas de seguridad
    pub fn get_security_stats(&self) -> SecurityStats {
        let mut threat_counts = HashMap::new();
        let mut severity_counts = HashMap::new();
        
        for threat in &self.threat_history {
            *threat_counts.entry(format!("{:?}", threat.threat_type)).or_insert(0) += 1;
            *severity_counts.entry(format!("{:?}", threat.severity)).or_insert(0) += 1;
        }
        
        SecurityStats {
            total_threats: self.threat_history.len(),
            threat_types: threat_counts,
            severity_distribution: severity_counts,
            active_rate_limits: self.rate_limit_cache.len(),
            policy_active: true,
        }
    }
    
    // Obtener amenazas recientes
    pub fn get_recent_threats(&self, limit: usize) -> Vec<&SecurityThreat> {
        self.threat_history.iter().rev().take(limit).collect()
    }
    
    // Actualizar política de seguridad
    pub fn update_policy(&mut self, new_policy: SecurityPolicy) {
        self.policy = new_policy;
        
        // Actualizar protocolos permitidos
        self.allowed_protocols.clear();
        self.allowed_protocols.insert("http".to_string());
        self.allowed_protocols.insert("https".to_string());
        
        if self.policy.allow_file_protocol {
            self.allowed_protocols.insert("file".to_string());
        }
        
        log::info!("Security policy updated");
    }
    
    pub fn get_policy(&self) -> &SecurityPolicy {
        &self.policy
    }
}

#[derive(Debug)]
pub struct SecurityStats {
    pub total_threats: usize,
    pub threat_types: HashMap<String, u32>,
    pub severity_distribution: HashMap<String, u32>,
    pub active_rate_limits: usize,
    pub policy_active: bool,
}

impl Default for AdvancedSecurityValidator {
    fn default() -> Self {
        Self::new()
    }
}
