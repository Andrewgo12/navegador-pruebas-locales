use url::Url;
use regex::Regex;

#[derive(Debug)]
pub enum ValidationError {
    InvalidUrl(String),
    ExternalDomain(String),
    UnsupportedProtocol(String),
    SecurityViolation(String),
}

impl std::fmt::Display for ValidationError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            ValidationError::InvalidUrl(msg) => write!(f, "URL inválida: {}", msg),
            ValidationError::ExternalDomain(domain) => write!(f, "Dominio externo no permitido: {}", domain),
            ValidationError::UnsupportedProtocol(protocol) => write!(f, "Protocolo no soportado: {}", protocol),
            ValidationError::SecurityViolation(msg) => write!(f, "Violación de seguridad: {}", msg),
        }
    }
}

impl std::error::Error for ValidationError {}

/// Valida si una URL es segura para cargar en el navegador
pub fn validate_url(url_str: &str) -> Result<String, ValidationError> {
    // Parsear la URL
    let url = Url::parse(url_str)
        .map_err(|e| ValidationError::InvalidUrl(e.to_string()))?;
    
    // Verificar protocolo permitido
    match url.scheme() {
        "file" => validate_file_url(&url),
        "http" | "https" => validate_http_url(&url),
        _ => Err(ValidationError::UnsupportedProtocol(url.scheme().to_string())),
    }
}

/// Valida URLs de archivo local
fn validate_file_url(url: &Url) -> Result<String, ValidationError> {
    // Verificar que el path no contenga secuencias peligrosas
    let path = url.path();
    
    if path.contains("..") {
        return Err(ValidationError::SecurityViolation(
            "Path traversal no permitido".to_string()
        ));
    }
    
    // Verificar extensiones permitidas
    let allowed_extensions = [".html", ".htm", ".css", ".js", ".json", ".txt", ".md"];
    let has_allowed_extension = allowed_extensions.iter()
        .any(|ext| path.to_lowercase().ends_with(ext));
    
    if !has_allowed_extension && !path.ends_with('/') {
        log::warn!("Extensión de archivo no estándar: {}", path);
    }
    
    Ok(url.to_string())
}

/// Valida URLs HTTP/HTTPS
fn validate_http_url(url: &Url) -> Result<String, ValidationError> {
    let host = url.host_str()
        .ok_or_else(|| ValidationError::InvalidUrl("Host no encontrado".to_string()))?;
    
    // Solo permitir hosts locales
    if !is_local_host(host) {
        return Err(ValidationError::ExternalDomain(host.to_string()));
    }
    
    // Verificar puerto si está especificado
    if let Some(port) = url.port() {
        if !is_allowed_port(port) {
            return Err(ValidationError::SecurityViolation(
                format!("Puerto no permitido: {}", port)
            ));
        }
    }
    
    Ok(url.to_string())
}

/// Verifica si un host es local
fn is_local_host(host: &str) -> bool {
    // Hosts locales explícitos
    if matches!(host, "localhost" | "127.0.0.1" | "::1") {
        return true;
    }
    
    // Rangos de IP locales
    if host.starts_with("127.") {
        return true;
    }
    
    // Redes privadas (opcional, más permisivo)
    if host.starts_with("192.168.") || host.starts_with("10.") {
        return true;
    }
    
    // Rango 172.16.0.0/12
    if host.starts_with("172.") {
        if let Some(second_octet) = host.split('.').nth(1) {
            if let Ok(num) = second_octet.parse::<u8>() {
                return (16..=31).contains(&num);
            }
        }
    }
    
    false
}

/// Verifica si un puerto está permitido
fn is_allowed_port(port: u16) -> bool {
    // Puertos comunes para desarrollo
    let allowed_ports = [
        3000, 3001, 3002, 3003, // Desarrollo web
        8000, 8001, 8080, 8081, 8888, // Servidores de desarrollo
        4200, 4201, // Angular
        5000, 5001, 5173, // Vite, Flask
        9000, 9001, // Otros servidores de desarrollo
        5432, // PostgreSQL
        3306, // MySQL
        27017, // MongoDB
        6379, // Redis
        1433, // SQL Server
        1521, // Oracle
        9042, // Cassandra
    ];
    
    allowed_ports.contains(&port) || (port >= 3000 && port <= 9999)
}

/// Sanitiza una URL para logging seguro
pub fn sanitize_url_for_logging(url: &str) -> String {
    // Remover credenciales si están presentes
    if let Ok(parsed) = Url::parse(url) {
        let mut sanitized = parsed.clone();
        sanitized.set_username("").ok();
        sanitized.set_password(None).ok();
        sanitized.to_string()
    } else {
        // Si no se puede parsear, censurar partes sensibles
        let re = Regex::new(r"://[^:]+:[^@]+@").unwrap();
        re.replace(url, "://***:***@").to_string()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_validate_file_url() {
        assert!(validate_url("file:///home/user/test.html").is_ok());
        assert!(validate_url("file:///C:/Users/test.html").is_ok());
        assert!(validate_url("file:///test/../etc/passwd").is_err());
    }
    
    #[test]
    fn test_validate_local_http() {
        assert!(validate_url("http://localhost:3000").is_ok());
        assert!(validate_url("http://127.0.0.1:8080").is_ok());
        assert!(validate_url("https://192.168.1.100:3000").is_ok());
        assert!(validate_url("http://google.com").is_err());
    }
    
    #[test]
    fn test_is_local_host() {
        assert!(is_local_host("localhost"));
        assert!(is_local_host("127.0.0.1"));
        assert!(is_local_host("127.0.0.2"));
        assert!(is_local_host("192.168.1.1"));
        assert!(is_local_host("172.16.0.1"));
        assert!(!is_local_host("google.com"));
        assert!(!is_local_host("8.8.8.8"));
    }
}
