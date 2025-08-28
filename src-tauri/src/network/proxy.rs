// Proxy local para interceptar y filtrar tráfico de red

use super::*;
use std::sync::Arc;
use tokio::sync::RwLock;
use tokio::net::{TcpListener, TcpStream};
use tokio::io::{AsyncReadExt, AsyncWriteExt};

/// Proxy local para filtrar tráfico
pub struct LocalProxy {
    /// Configuración del proxy
    config: Arc<RwLock<ProxyConfig>>,
    /// Filtro de red
    filter: Arc<NetworkFilter>,
    /// Monitor de red
    monitor: Arc<NetworkMonitor>,
    /// Estado del proxy
    is_running: Arc<RwLock<bool>>,
    /// Estadísticas del proxy
    stats: Arc<RwLock<ProxyStats>>,
}

/// Configuración del proxy
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProxyConfig {
    /// Puerto del proxy
    pub port: u16,
    /// IP de bind
    pub bind_ip: String,
    /// Habilitar proxy
    pub enabled: bool,
    /// Timeout de conexión (segundos)
    pub connection_timeout: u64,
    /// Buffer size para transferencia
    pub buffer_size: usize,
    /// Habilitar logging de requests
    pub log_requests: bool,
    /// Máximo de conexiones concurrentes
    pub max_concurrent_connections: u32,
}

impl Default for ProxyConfig {
    fn default() -> Self {
        Self {
            port: 8888,
            bind_ip: "127.0.0.1".to_string(),
            enabled: false, // Deshabilitado por defecto
            connection_timeout: 30,
            buffer_size: 8192,
            log_requests: true,
            max_concurrent_connections: 100,
        }
    }
}

/// Estadísticas del proxy
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProxyStats {
    /// Total de conexiones
    pub total_connections: u64,
    /// Conexiones activas
    pub active_connections: u32,
    /// Requests permitidos
    pub allowed_requests: u64,
    /// Requests bloqueados
    pub blocked_requests: u64,
    /// Bytes transferidos
    pub bytes_transferred: u64,
    /// Errores de conexión
    pub connection_errors: u64,
    /// Última actividad
    pub last_activity: Option<chrono::DateTime<chrono::Utc>>,
}

impl Default for ProxyStats {
    fn default() -> Self {
        Self {
            total_connections: 0,
            active_connections: 0,
            allowed_requests: 0,
            blocked_requests: 0,
            bytes_transferred: 0,
            connection_errors: 0,
            last_activity: None,
        }
    }
}

/// Request HTTP parseado
#[derive(Debug, Clone)]
pub struct HttpRequest {
    /// Método HTTP
    pub method: String,
    /// URL completa
    pub url: String,
    /// Host
    pub host: String,
    /// Puerto
    pub port: u16,
    /// Headers
    pub headers: HashMap<String, String>,
    /// Cuerpo del request
    pub body: Vec<u8>,
}

impl LocalProxy {
    pub fn new(
        config: ProxyConfig,
        filter: Arc<NetworkFilter>,
        monitor: Arc<NetworkMonitor>,
    ) -> Self {
        Self {
            config: Arc::new(RwLock::new(config)),
            filter,
            monitor,
            is_running: Arc::new(RwLock::new(false)),
            stats: Arc::new(RwLock::new(ProxyStats::default())),
        }
    }
    
    /// Inicia el proxy
    pub async fn start(&self) -> Result<(), NetworkError> {
        let config = self.config.read().await;
        
        if !config.enabled {
            log::info!("LocalProxy deshabilitado");
            return Ok(());
        }
        
        let bind_addr = format!("{}:{}", config.bind_ip, config.port);
        let listener = TcpListener::bind(&bind_addr).await
            .map_err(|e| NetworkError::IoError(e))?;
        
        log::info!("LocalProxy iniciado en {}", bind_addr);
        
        {
            let mut is_running = self.is_running.write().await;
            *is_running = true;
        }
        
        // Clonar referencias para la tarea
        let filter = Arc::clone(&self.filter);
        let monitor = Arc::clone(&self.monitor);
        let stats = Arc::clone(&self.stats);
        let proxy_config = Arc::clone(&self.config);
        let is_running = Arc::clone(&self.is_running);
        
        tokio::spawn(async move {
            loop {
                let running = {
                    let is_running = is_running.read().await;
                    *is_running
                };
                
                if !running {
                    break;
                }
                
                match listener.accept().await {
                    Ok((stream, addr)) => {
                        log::debug!("Nueva conexión desde: {}", addr);
                        
                        // Incrementar estadísticas
                        {
                            let mut stats = stats.write().await;
                            stats.total_connections += 1;
                            stats.active_connections += 1;
                            stats.last_activity = Some(chrono::Utc::now());
                        }
                        
                        // Manejar conexión en tarea separada
                        let filter_clone = Arc::clone(&filter);
                        let monitor_clone = Arc::clone(&monitor);
                        let stats_clone = Arc::clone(&stats);
                        let config_clone = Arc::clone(&proxy_config);
                        
                        tokio::spawn(async move {
                            let stats_for_error = Arc::clone(&stats_clone);
                            let stats_for_decrement = Arc::clone(&stats_clone);

                            if let Err(e) = Self::handle_connection(
                                stream,
                                filter_clone,
                                monitor_clone,
                                stats_clone,
                                config_clone,
                            ).await {
                                log::error!("Error manejando conexión: {}", e);

                                let mut stats = stats_for_error.write().await;
                                stats.connection_errors += 1;
                            }

                            // Decrementar conexiones activas
                            let mut stats = stats_for_decrement.write().await;
                            stats.active_connections = stats.active_connections.saturating_sub(1);
                        });
                    }
                    Err(e) => {
                        log::error!("Error aceptando conexión: {}", e);
                        
                        let mut stats = stats.write().await;
                        stats.connection_errors += 1;
                    }
                }
            }
        });
        
        Ok(())
    }
    
    /// Maneja una conexión individual
    async fn handle_connection(
        mut stream: TcpStream,
        filter: Arc<NetworkFilter>,
        monitor: Arc<NetworkMonitor>,
        stats: Arc<RwLock<ProxyStats>>,
        config: Arc<RwLock<ProxyConfig>>,
    ) -> Result<(), NetworkError> {
        let config = config.read().await;
        
        // Leer request HTTP
        let mut buffer = vec![0; config.buffer_size];
        let bytes_read = stream.read(&mut buffer).await?;
        
        if bytes_read == 0 {
            return Ok(());
        }
        
        // Parsear request HTTP
        let request_data = String::from_utf8_lossy(&buffer[..bytes_read]);
        let request = Self::parse_http_request(&request_data)?;
        
        if config.log_requests {
            log::info!("Proxy request: {} {}", request.method, request.url);
        }
        
        // Validar URL usando el filtro
        let validation_result = filter.validate_url(&request.url).await;
        
        // Registrar evento en el monitor
        let event = NetworkEvent {
            timestamp: chrono::Utc::now(),
            event_type: match validation_result {
                NetworkValidationResult::Allowed => NetworkEventType::ConnectionAllowed,
                _ => NetworkEventType::ConnectionBlocked,
            },
            target: request.url.clone(),
            result: format!("{:?}", validation_result),
            details: Some(format!("Proxy: {} {}", request.method, request.host)),
        };
        
        monitor.log_event(event).await;
        
        // Procesar según resultado de validación
        match validation_result {
            NetworkValidationResult::Allowed => {
                // Permitir conexión
                {
                    let mut stats = stats.write().await;
                    stats.allowed_requests += 1;
                }
                
                Self::forward_request(stream, request, stats).await?;
            }
            _ => {
                // Bloquear conexión
                {
                    let mut stats = stats.write().await;
                    stats.blocked_requests += 1;
                }
                
                Self::send_blocked_response(stream, &validation_result).await?;
            }
        }
        
        Ok(())
    }
    
    /// Parsea un request HTTP
    fn parse_http_request(request_data: &str) -> Result<HttpRequest, NetworkError> {
        let lines: Vec<&str> = request_data.lines().collect();
        
        if lines.is_empty() {
            return Err(NetworkError::FilterError("Request HTTP vacío".to_string()));
        }
        
        // Parsear línea de request
        let request_line_parts: Vec<&str> = lines[0].split_whitespace().collect();
        if request_line_parts.len() < 3 {
            return Err(NetworkError::FilterError("Línea de request inválida".to_string()));
        }
        
        let method = request_line_parts[0].to_string();
        let path = request_line_parts[1].to_string();
        
        // Parsear headers
        let mut headers = HashMap::new();
        let mut host = String::new();
        
        for line in &lines[1..] {
            if line.is_empty() {
                break;
            }
            
            if let Some(colon_pos) = line.find(':') {
                let key = line[..colon_pos].trim().to_lowercase();
                let value = line[colon_pos + 1..].trim().to_string();
                
                if key == "host" {
                    host = value.clone();
                }
                
                headers.insert(key, value);
            }
        }
        
        // Construir URL completa
        let url = if path.starts_with("http") {
            path
        } else {
            format!("http://{}{}", host, path)
        };
        
        // Extraer puerto
        let port = if host.contains(':') {
            host.split(':').nth(1)
                .and_then(|p| p.parse().ok())
                .unwrap_or(80)
        } else {
            80
        };
        
        Ok(HttpRequest {
            method,
            url,
            host: host.split(':').next().unwrap_or(&host).to_string(),
            port,
            headers,
            body: Vec::new(), // TODO: Parsear body si es necesario
        })
    }
    
    /// Reenvía un request permitido
    async fn forward_request(
        mut client_stream: TcpStream,
        request: HttpRequest,
        stats: Arc<RwLock<ProxyStats>>,
    ) -> Result<(), NetworkError> {
        // Conectar al servidor destino
        let server_addr = format!("{}:{}", request.host, request.port);
        let mut server_stream = TcpStream::connect(&server_addr).await?;

        // Reconstruir request HTTP
        let mut request_data = format!("{} {} HTTP/1.1\r\n", request.method, request.url);
        for (key, value) in &request.headers {
            request_data.push_str(&format!("{}: {}\r\n", key, value));
        }
        request_data.push_str("\r\n");

        // Enviar request al servidor
        server_stream.write_all(request_data.as_bytes()).await?;

        // Usar tokio::io::copy_bidirectional para transferir datos
        let (client_bytes, server_bytes) = tokio::io::copy_bidirectional(
            &mut client_stream,
            &mut server_stream,
        ).await?;

        // Actualizar estadísticas
        {
            let mut stats = stats.write().await;
            stats.bytes_transferred += client_bytes + server_bytes;
        }

        Ok(())
    }
    
    /// Envía respuesta de bloqueo
    async fn send_blocked_response(
        mut stream: TcpStream,
        validation_result: &NetworkValidationResult,
    ) -> Result<(), NetworkError> {
        let reason = match validation_result {
            NetworkValidationResult::BlockedInternet => "Acceso a Internet bloqueado",
            NetworkValidationResult::BlockedNotLocalhost => "Solo se permite acceso a localhost",
            NetworkValidationResult::BlockedIp(ip) => &format!("IP bloqueada: {}", ip),
            NetworkValidationResult::BlockedDomain(domain) => &format!("Dominio bloqueado: {}", domain),
            NetworkValidationResult::BlockedPort(port) => &format!("Puerto bloqueado: {}", port),
            NetworkValidationResult::BlockedStrict => "Bloqueado por modo estricto",
            NetworkValidationResult::InvalidUrl => "URL inválida",
            _ => "Acceso denegado",
        };
        
        let response = format!(
            "HTTP/1.1 403 Forbidden\r\n\
             Content-Type: text/html; charset=utf-8\r\n\
             Content-Length: {}\r\n\
             Connection: close\r\n\
             \r\n\
             <html><body><h1>Acceso Bloqueado</h1><p>{}</p></body></html>",
            reason.len() + 60,
            reason
        );
        
        stream.write_all(response.as_bytes()).await?;
        stream.flush().await?;
        
        Ok(())
    }
    
    /// Detiene el proxy
    pub async fn stop(&self) {
        let mut is_running = self.is_running.write().await;
        *is_running = false;
        log::info!("LocalProxy detenido");
    }
    
    /// Obtiene estadísticas del proxy
    pub async fn get_stats(&self) -> ProxyStats {
        let stats = self.stats.read().await;
        stats.clone()
    }
    
    /// Limpia estadísticas del proxy
    pub async fn clear_stats(&self) {
        let mut stats = self.stats.write().await;
        *stats = ProxyStats::default();
        log::info!("Estadísticas del proxy limpiadas");
    }
    
    /// Actualiza configuración del proxy
    pub async fn update_config(&self, new_config: ProxyConfig) {
        let mut config = self.config.write().await;
        *config = new_config;
        log::info!("Configuración del proxy actualizada");
    }
}
