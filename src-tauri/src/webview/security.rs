// Sistema de seguridad para WebView

use super::*;
use std::collections::HashSet;
use regex::Regex;

/// Manager de seguridad para WebViews
pub struct SecurityManager {
    /// Configuración de seguridad
    config: WebViewSecurityConfig,
    
    /// URLs bloqueadas
    blocked_urls: HashSet<String>,
    
    /// Patrones de URLs bloqueadas (regex)
    blocked_patterns: Vec<Regex>,
    
    /// Dominios permitidos
    allowed_domains: HashSet<String>,
    
    /// Contador de intentos de acceso bloqueados
    blocked_attempts: HashMap<String, u32>,
}

impl SecurityManager {
    pub fn new(config: WebViewSecurityConfig) -> Self {
        Self {
            config,
            blocked_urls: HashSet::new(),
            blocked_patterns: Vec::new(),
            allowed_domains: HashSet::new(),
            blocked_attempts: HashMap::new(),
        }
    }
    
    /// Inicializa el manager de seguridad
    pub fn initialize(&mut self) -> Result<(), WebViewError> {
        // Configurar dominios permitidos por defecto
        if self.config.localhost_only {
            self.allowed_domains.insert("localhost".to_string());
            self.allowed_domains.insert("127.0.0.1".to_string());
            self.allowed_domains.insert("::1".to_string());
            self.allowed_domains.insert("0.0.0.0".to_string());
        }
        
        // Compilar patrones de URLs bloqueadas
        self.compile_blocked_patterns()?;
        
        log::info!("SecurityManager inicializado con configuración: {:?}", self.config);
        Ok(())
    }
    
    /// Valida si una URL es permitida
    pub fn validate_url(&mut self, url: &str) -> Result<(), WebViewError> {
        // Verificar si la URL está explícitamente bloqueada
        if self.blocked_urls.contains(url) {
            self.record_blocked_attempt(url);
            return Err(WebViewError::UrlNotAllowed(format!("URL bloqueada: {}", url)));
        }
        
        // Verificar patrones bloqueados
        for pattern in &self.blocked_patterns {
            if pattern.is_match(url) {
                self.record_blocked_attempt(url);
                return Err(WebViewError::UrlNotAllowed(format!("URL coincide con patrón bloqueado: {}", url)));
            }
        }
        
        // Parsear URL
        let parsed_url = match url::Url::parse(url) {
            Ok(url) => url,
            Err(_) => {
                // Intentar como URL relativa o archivo local
                if url.starts_with('/') || url.starts_with("./") || url.starts_with("../") {
                    return Ok(()); // Permitir rutas relativas
                }
                return Err(WebViewError::InvalidUrl(url.to_string()));
            }
        };
        
        // Validar esquema
        match parsed_url.scheme() {
            "file" => {
                // Permitir archivos locales
                self.validate_file_url(&parsed_url)?;
            }
            "http" | "https" => {
                // Validar acceso a red
                self.validate_network_url(&parsed_url)?;
            }
            "data" => {
                // Permitir URLs de datos para recursos embebidos
                if !self.config.block_mixed_content {
                    return Ok(());
                }
            }
            "blob" => {
                // Permitir URLs blob para contenido generado
                return Ok(());
            }
            _ => {
                return Err(WebViewError::UrlNotAllowed(format!("Esquema no permitido: {}", parsed_url.scheme())));
            }
        }
        
        Ok(())
    }
    
    /// Valida URLs de archivo
    fn validate_file_url(&self, url: &url::Url) -> Result<(), WebViewError> {
        let path = url.to_file_path().map_err(|_| {
            WebViewError::InvalidUrl("URL de archivo inválida".to_string())
        })?;
        
        // Verificar que el archivo existe
        if !path.exists() {
            return Err(WebViewError::NavigationError(format!("Archivo no encontrado: {}", path.display())));
        }
        
        // Verificar extensión de archivo permitida
        if let Some(extension) = path.extension() {
            let ext = extension.to_string_lossy().to_lowercase();
            if !self.is_file_extension_allowed(&ext) {
                return Err(WebViewError::UrlNotAllowed(format!("Extensión de archivo no permitida: .{}", ext)));
            }
        }
        
        Ok(())
    }
    
    /// Valida URLs de red
    fn validate_network_url(&mut self, url: &url::Url) -> Result<(), WebViewError> {
        // Verificar si el acceso a Internet está bloqueado
        if self.config.block_internet_access {
            if let Some(host) = url.host_str() {
                if !self.is_localhost(host) {
                    self.record_blocked_attempt(url.as_str());
                    return Err(WebViewError::UrlNotAllowed(format!("Acceso a Internet bloqueado: {}", url)));
                }
            }
        }
        
        // Verificar si solo se permite localhost
        if self.config.localhost_only {
            if let Some(host) = url.host_str() {
                if !self.allowed_domains.contains(host) {
                    self.record_blocked_attempt(url.as_str());
                    return Err(WebViewError::UrlNotAllowed(format!("Solo se permite localhost: {}", url)));
                }
            }
        }
        
        // Verificar puerto si es necesario
        if let Some(port) = url.port() {
            if !self.is_port_allowed(port) {
                return Err(WebViewError::UrlNotAllowed(format!("Puerto no permitido: {}", port)));
            }
        }
        
        Ok(())
    }
    
    /// Verifica si un host es localhost
    fn is_localhost(&self, host: &str) -> bool {
        matches!(host, "localhost" | "127.0.0.1" | "::1" | "0.0.0.0") ||
        host.starts_with("127.") ||
        host.starts_with("192.168.") ||
        host.starts_with("10.") ||
        (host.starts_with("172.") && self.is_private_ip_range(host))
    }
    
    /// Verifica si una IP está en el rango privado 172.16.0.0/12
    fn is_private_ip_range(&self, host: &str) -> bool {
        if let Some(second_octet) = host.split('.').nth(1) {
            if let Ok(octet) = second_octet.parse::<u8>() {
                return (16..=31).contains(&octet);
            }
        }
        false
    }
    
    /// Verifica si una extensión de archivo está permitida
    fn is_file_extension_allowed(&self, extension: &str) -> bool {
        const ALLOWED_EXTENSIONS: &[&str] = &[
            "html", "htm", "xhtml",
            "css", "js", "json",
            "png", "jpg", "jpeg", "gif", "svg", "webp", "ico",
            "woff", "woff2", "ttf", "otf", "eot",
            "txt", "md", "xml",
            "pdf",
            "mp4", "webm", "ogg", "mp3", "wav",
        ];
        
        ALLOWED_EXTENSIONS.contains(&extension)
    }
    
    /// Verifica si un puerto está permitido
    fn is_port_allowed(&self, port: u16) -> bool {
        // Permitir puertos comunes para desarrollo local
        const ALLOWED_PORTS: &[u16] = &[
            80, 443,           // HTTP/HTTPS estándar
            3000, 3001, 3002,  // Desarrollo React/Node
            4200, 4201,        // Angular
            5000, 5001,        // Flask/ASP.NET
            8000, 8001, 8080, 8081, 8888, // Servidores de desarrollo
            9000, 9001,        // Webpack dev server
        ];
        
        ALLOWED_PORTS.contains(&port) || (port >= 3000 && port <= 9999)
    }
    
    /// Registra un intento de acceso bloqueado
    fn record_blocked_attempt(&mut self, url: &str) {
        let domain = self.extract_domain(url);
        *self.blocked_attempts.entry(domain).or_insert(0) += 1;
        
        log::warn!("Intento de acceso bloqueado: {}", url);
    }
    
    /// Extrae el dominio de una URL
    fn extract_domain(&self, url: &str) -> String {
        if let Ok(parsed_url) = url::Url::parse(url) {
            if let Some(host) = parsed_url.host_str() {
                return host.to_string();
            }
        }
        url.to_string()
    }
    
    /// Compila patrones de URLs bloqueadas
    fn compile_blocked_patterns(&mut self) -> Result<(), WebViewError> {
        // Patrones por defecto para bloquear acceso a Internet
        let default_patterns = vec![
            r"^https?://(?!127\.0\.0\.1|localhost).*",  // Bloquear todo excepto localhost
            r"^ftp://.*",                               // Bloquear FTP
            r"^ftps://.*",                              // Bloquear FTPS
            r".*\.exe$",                                // Bloquear ejecutables
            r".*\.msi$",                                // Bloquear instaladores
            r".*\.bat$",                                // Bloquear scripts batch
            r".*\.cmd$",                                // Bloquear scripts cmd
            r".*\.ps1$",                                // Bloquear scripts PowerShell
        ];
        
        for pattern in default_patterns {
            match Regex::new(pattern) {
                Ok(regex) => self.blocked_patterns.push(regex),
                Err(e) => {
                    log::error!("Error compilando patrón regex '{}': {}", pattern, e);
                }
            }
        }
        
        Ok(())
    }
    
    /// Agrega una URL a la lista de bloqueadas
    pub fn block_url(&mut self, url: &str) {
        self.blocked_urls.insert(url.to_string());
        log::info!("URL agregada a lista de bloqueadas: {}", url);
    }
    
    /// Remueve una URL de la lista de bloqueadas
    pub fn unblock_url(&mut self, url: &str) {
        self.blocked_urls.remove(url);
        log::info!("URL removida de lista de bloqueadas: {}", url);
    }
    
    /// Agrega un dominio a la lista de permitidos
    pub fn allow_domain(&mut self, domain: &str) {
        self.allowed_domains.insert(domain.to_string());
        log::info!("Dominio agregado a lista de permitidos: {}", domain);
    }
    
    /// Remueve un dominio de la lista de permitidos
    pub fn disallow_domain(&mut self, domain: &str) {
        self.allowed_domains.remove(domain);
        log::info!("Dominio removido de lista de permitidos: {}", domain);
    }
    
    /// Obtiene estadísticas de seguridad
    pub fn get_security_stats(&self) -> SecurityStatistics {
        SecurityStatistics {
            blocked_urls_count: self.blocked_urls.len(),
            blocked_patterns_count: self.blocked_patterns.len(),
            allowed_domains_count: self.allowed_domains.len(),
            total_blocked_attempts: self.blocked_attempts.values().sum(),
            blocked_attempts_by_domain: self.blocked_attempts.clone(),
            config: self.config.clone(),
        }
    }
    
    /// Limpia las estadísticas de intentos bloqueados
    pub fn clear_blocked_attempts(&mut self) {
        self.blocked_attempts.clear();
        log::info!("Estadísticas de intentos bloqueados limpiadas");
    }
    
    /// Actualiza la configuración de seguridad
    pub fn update_config(&mut self, new_config: WebViewSecurityConfig) -> Result<(), WebViewError> {
        self.config = new_config;
        
        // Reinicializar con nueva configuración
        self.allowed_domains.clear();
        self.blocked_patterns.clear();
        
        self.initialize()?;
        
        log::info!("Configuración de seguridad actualizada");
        Ok(())
    }
    
    /// Genera un reporte de seguridad
    pub fn generate_security_report(&self) -> SecurityReport {
        SecurityReport {
            timestamp: chrono::Utc::now(),
            config: self.config.clone(),
            stats: self.get_security_stats(),
            recent_blocked_attempts: self.blocked_attempts.iter()
                .map(|(domain, count)| (domain.clone(), *count))
                .collect(),
        }
    }
}

/// Estadísticas de seguridad
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SecurityStatistics {
    pub blocked_urls_count: usize,
    pub blocked_patterns_count: usize,
    pub allowed_domains_count: usize,
    pub total_blocked_attempts: u32,
    pub blocked_attempts_by_domain: HashMap<String, u32>,
    pub config: WebViewSecurityConfig,
}

/// Reporte de seguridad
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SecurityReport {
    pub timestamp: chrono::DateTime<chrono::Utc>,
    pub config: WebViewSecurityConfig,
    pub stats: SecurityStatistics,
    pub recent_blocked_attempts: Vec<(String, u32)>,
}
