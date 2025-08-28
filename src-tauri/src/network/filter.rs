// Filtro de red para bloquear acceso a Internet

use super::*;
use regex::Regex;
use std::sync::Arc;
use tokio::sync::RwLock;
use url::Url;

/// Filtro de red principal
pub struct NetworkFilter {
    /// Configuración del filtro
    config: Arc<RwLock<NetworkConfig>>,
    /// Patrones de URLs bloqueadas
    blocked_patterns: Arc<RwLock<Vec<Regex>>>,
    /// Cache de validaciones recientes
    validation_cache: Arc<RwLock<HashMap<String, (NetworkValidationResult, chrono::DateTime<chrono::Utc>)>>>,
}

impl NetworkFilter {
    pub fn new(config: NetworkConfig) -> Self {
        Self {
            config: Arc::new(RwLock::new(config)),
            blocked_patterns: Arc::new(RwLock::new(Vec::new())),
            validation_cache: Arc::new(RwLock::new(HashMap::new())),
        }
    }
    
    /// Inicializa el filtro
    pub async fn initialize(&self) -> Result<(), NetworkError> {
        self.compile_blocked_patterns().await?;
        log::info!("NetworkFilter inicializado");
        Ok(())
    }
    
    /// Valida si una URL es permitida
    pub async fn validate_url(&self, url: &str) -> NetworkValidationResult {
        // Verificar cache primero
        if let Some(cached_result) = self.get_cached_result(url).await {
            return cached_result;
        }
        
        let result = self.validate_url_internal(url).await;
        
        // Guardar en cache
        self.cache_result(url, result.clone()).await;
        
        result
    }
    
    /// Validación interna de URL
    async fn validate_url_internal(&self, url: &str) -> NetworkValidationResult {
        let config = self.config.read().await;
        
        // Parsear URL
        let parsed_url = match Url::parse(url) {
            Ok(url) => url,
            Err(_) => return NetworkValidationResult::InvalidUrl,
        };
        
        // Verificar esquema
        match parsed_url.scheme() {
            "file" => {
                // Archivos locales siempre permitidos
                return NetworkValidationResult::Allowed;
            }
            "data" | "blob" => {
                // URLs de datos permitidas
                return NetworkValidationResult::Allowed;
            }
            "http" | "https" => {
                // Continuar validación para HTTP/HTTPS
            }
            _ => {
                // Otros esquemas bloqueados
                return NetworkValidationResult::BlockedStrict;
            }
        }
        
        // Obtener host
        let host = match parsed_url.host_str() {
            Some(host) => host,
            None => return NetworkValidationResult::InvalidUrl,
        };
        
        // Verificar patrones bloqueados
        if self.is_blocked_by_pattern(url).await {
            return NetworkValidationResult::BlockedStrict;
        }
        
        // Verificar si bloquea Internet
        if config.block_internet && !NetworkUtils::is_localhost_domain(host) && !NetworkUtils::is_localhost_ip(host) {
            return NetworkValidationResult::BlockedInternet;
        }
        
        // Verificar modo solo localhost
        if config.localhost_only {
            if !NetworkUtils::is_localhost_domain(host) && !NetworkUtils::is_localhost_ip(host) {
                // Verificar si está en la lista de IPs permitidas
                if !config.allowed_ips.contains(host) {
                    return NetworkValidationResult::BlockedNotLocalhost;
                }
            }
        }
        
        // Verificar IP específica
        if !config.allowed_ips.is_empty() && config.strict_mode {
            if !config.allowed_ips.contains(host) && !NetworkUtils::is_localhost_ip(host) {
                return NetworkValidationResult::BlockedIp(host.to_string());
            }
        }
        
        // Verificar dominio específico
        if !config.allowed_domains.is_empty() && config.strict_mode {
            if !config.allowed_domains.contains(host) && !NetworkUtils::is_localhost_domain(host) {
                return NetworkValidationResult::BlockedDomain(host.to_string());
            }
        }
        
        // Verificar puerto
        if let Some(port) = parsed_url.port() {
            // Verificar puertos bloqueados
            if config.blocked_ports.contains(&port) {
                return NetworkValidationResult::BlockedPort(port);
            }
            
            // Verificar puertos permitidos (solo en modo estricto)
            if config.strict_mode && !config.allowed_ports.is_empty() {
                if !config.allowed_ports.contains(&port) {
                    return NetworkValidationResult::BlockedPort(port);
                }
            }
        } else {
            // Puerto por defecto según esquema
            let default_port = match parsed_url.scheme() {
                "http" => 80,
                "https" => 443,
                _ => return NetworkValidationResult::BlockedStrict,
            };
            
            if config.blocked_ports.contains(&default_port) {
                return NetworkValidationResult::BlockedPort(default_port);
            }
        }
        
        NetworkValidationResult::Allowed
    }
    
    /// Verifica si una URL coincide con patrones bloqueados
    async fn is_blocked_by_pattern(&self, url: &str) -> bool {
        let patterns = self.blocked_patterns.read().await;
        
        for pattern in patterns.iter() {
            if pattern.is_match(url) {
                return true;
            }
        }
        
        false
    }
    
    /// Compila patrones de URLs bloqueadas
    async fn compile_blocked_patterns(&self) -> Result<(), NetworkError> {
        let mut patterns = self.blocked_patterns.write().await;
        patterns.clear();
        
        // Patrones por defecto para bloquear acceso a Internet
        let default_patterns = vec![
            // Bloquear todos los dominios externos excepto localhost
            r"^https?://(?!127\.0\.0\.1|localhost|0\.0\.0\.0).*",
            // Bloquear FTP
            r"^ftps?://.*",
            // Bloquear protocolos peligrosos
            r"^(telnet|ssh|smtp|pop3|imap)://.*",
            // Bloquear archivos ejecutables
            r".*\.(exe|msi|bat|cmd|ps1|sh|scr|com|pif)$",
            // Bloquear URLs con caracteres sospechosos
            r#".*[<>"'`].*"#,
            // Bloquear intentos de bypass
            r".*(bypass|proxy|tunnel|vpn).*",
        ];
        
        for pattern_str in default_patterns {
            match Regex::new(pattern_str) {
                Ok(regex) => patterns.push(regex),
                Err(e) => {
                    log::error!("Error compilando patrón regex '{}': {}", pattern_str, e);
                }
            }
        }
        
        log::info!("Compilados {} patrones de filtro", patterns.len());
        Ok(())
    }
    
    /// Obtiene resultado del cache
    async fn get_cached_result(&self, url: &str) -> Option<NetworkValidationResult> {
        let cache = self.validation_cache.read().await;
        
        if let Some((result, timestamp)) = cache.get(url) {
            // Cache válido por 5 minutos
            if chrono::Utc::now().signed_duration_since(*timestamp).num_minutes() < 5 {
                return Some(result.clone());
            }
        }
        
        None
    }
    
    /// Guarda resultado en cache
    async fn cache_result(&self, url: &str, result: NetworkValidationResult) {
        let mut cache = self.validation_cache.write().await;
        
        // Limpiar cache si es muy grande
        if cache.len() > 1000 {
            // Remover entradas más antiguas
            let cutoff = chrono::Utc::now() - chrono::Duration::minutes(10);
            cache.retain(|_, (_, timestamp)| *timestamp > cutoff);
        }
        
        cache.insert(url.to_string(), (result, chrono::Utc::now()));
    }
    
    /// Actualiza la configuración del filtro
    pub async fn update_config(&self, new_config: NetworkConfig) -> Result<(), NetworkError> {
        let mut config = self.config.write().await;
        *config = new_config;
        drop(config);
        
        // Limpiar cache al cambiar configuración
        let mut cache = self.validation_cache.write().await;
        cache.clear();
        
        // Recompilar patrones
        self.compile_blocked_patterns().await?;
        
        log::info!("Configuración del filtro actualizada");
        Ok(())
    }
    
    /// Agrega un patrón personalizado
    pub async fn add_custom_pattern(&self, pattern: &str) -> Result<(), NetworkError> {
        let regex = Regex::new(pattern)
            .map_err(|e| NetworkError::FilterError(format!("Patrón regex inválido: {}", e)))?;
        
        let mut patterns = self.blocked_patterns.write().await;
        patterns.push(regex);
        
        // Limpiar cache
        let mut cache = self.validation_cache.write().await;
        cache.clear();
        
        log::info!("Patrón personalizado agregado: {}", pattern);
        Ok(())
    }
    
    /// Obtiene estadísticas del filtro
    pub async fn get_filter_stats(&self) -> FilterStats {
        let cache = self.validation_cache.read().await;
        let patterns = self.blocked_patterns.read().await;
        
        let mut allowed_count = 0;
        let mut blocked_count = 0;
        
        for (result, _) in cache.values() {
            match result {
                NetworkValidationResult::Allowed => allowed_count += 1,
                _ => blocked_count += 1,
            }
        }
        
        FilterStats {
            total_patterns: patterns.len(),
            cache_size: cache.len(),
            cache_hits_allowed: allowed_count,
            cache_hits_blocked: blocked_count,
            last_updated: chrono::Utc::now(),
        }
    }
    
    /// Limpia el cache del filtro
    pub async fn clear_cache(&self) {
        let mut cache = self.validation_cache.write().await;
        cache.clear();
        log::info!("Cache del filtro limpiado");
    }
    
    /// Verifica si una URL específica sería permitida (sin cache)
    pub async fn test_url(&self, url: &str) -> NetworkValidationResult {
        self.validate_url_internal(url).await
    }
}

/// Estadísticas del filtro
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FilterStats {
    /// Número total de patrones
    pub total_patterns: usize,
    /// Tamaño del cache
    pub cache_size: usize,
    /// Hits de cache permitidos
    pub cache_hits_allowed: usize,
    /// Hits de cache bloqueados
    pub cache_hits_blocked: usize,
    /// Última actualización
    pub last_updated: chrono::DateTime<chrono::Utc>,
}

/// Reglas de filtro personalizadas
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FilterRule {
    /// Nombre de la regla
    pub name: String,
    /// Patrón regex
    pub pattern: String,
    /// Descripción
    pub description: String,
    /// Si está habilitada
    pub enabled: bool,
    /// Prioridad (mayor número = mayor prioridad)
    pub priority: u32,
    /// Fecha de creación
    pub created_at: chrono::DateTime<chrono::Utc>,
}

impl FilterRule {
    pub fn new(name: String, pattern: String, description: String) -> Self {
        Self {
            name,
            pattern,
            description,
            enabled: true,
            priority: 0,
            created_at: chrono::Utc::now(),
        }
    }
}

/// Manager de reglas de filtro
pub struct FilterRuleManager {
    /// Reglas personalizadas
    rules: Arc<RwLock<Vec<FilterRule>>>,
    /// Patrones compilados
    compiled_patterns: Arc<RwLock<Vec<(Regex, FilterRule)>>>,
}

impl FilterRuleManager {
    pub fn new() -> Self {
        Self {
            rules: Arc::new(RwLock::new(Vec::new())),
            compiled_patterns: Arc::new(RwLock::new(Vec::new())),
        }
    }
    
    /// Agrega una nueva regla
    pub async fn add_rule(&self, rule: FilterRule) -> Result<(), NetworkError> {
        // Validar patrón
        let _regex = Regex::new(&rule.pattern)
            .map_err(|e| NetworkError::FilterError(format!("Patrón inválido: {}", e)))?;
        
        let mut rules = self.rules.write().await;
        rules.push(rule);
        
        // Recompilar patrones
        self.recompile_patterns().await?;
        
        Ok(())
    }
    
    /// Recompila todos los patrones
    async fn recompile_patterns(&self) -> Result<(), NetworkError> {
        let rules = self.rules.read().await;
        let mut compiled = self.compiled_patterns.write().await;
        
        compiled.clear();
        
        for rule in rules.iter() {
            if rule.enabled {
                match Regex::new(&rule.pattern) {
                    Ok(regex) => compiled.push((regex, rule.clone())),
                    Err(e) => {
                        log::error!("Error compilando regla '{}': {}", rule.name, e);
                    }
                }
            }
        }
        
        // Ordenar por prioridad
        compiled.sort_by(|a, b| b.1.priority.cmp(&a.1.priority));
        
        Ok(())
    }
    
    /// Verifica si una URL coincide con alguna regla
    pub async fn matches_rule(&self, url: &str) -> Option<FilterRule> {
        let patterns = self.compiled_patterns.read().await;
        
        for (regex, rule) in patterns.iter() {
            if regex.is_match(url) {
                return Some(rule.clone());
            }
        }
        
        None
    }
    
    /// Obtiene todas las reglas
    pub async fn get_rules(&self) -> Vec<FilterRule> {
        let rules = self.rules.read().await;
        rules.clone()
    }
    
    /// Habilita/deshabilita una regla
    pub async fn toggle_rule(&self, rule_name: &str, enabled: bool) -> Result<(), NetworkError> {
        let mut rules = self.rules.write().await;
        
        if let Some(rule) = rules.iter_mut().find(|r| r.name == rule_name) {
            rule.enabled = enabled;
            drop(rules);
            self.recompile_patterns().await?;
            Ok(())
        } else {
            Err(NetworkError::FilterError(format!("Regla no encontrada: {}", rule_name)))
        }
    }
    
    /// Elimina una regla
    pub async fn remove_rule(&self, rule_name: &str) -> Result<(), NetworkError> {
        let mut rules = self.rules.write().await;
        
        if let Some(pos) = rules.iter().position(|r| r.name == rule_name) {
            rules.remove(pos);
            drop(rules);
            self.recompile_patterns().await?;
            Ok(())
        } else {
            Err(NetworkError::FilterError(format!("Regla no encontrada: {}", rule_name)))
        }
    }
}
