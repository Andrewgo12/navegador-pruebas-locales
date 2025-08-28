// Filtros para el sistema de logging
// Determinan qué logs se procesan y cuáles se descartan

use super::*;
use regex::Regex;
use std::collections::{HashSet, VecDeque};

/// Trait para filtros de logs
pub trait LogFilter: Send + Sync {
    fn matches(&self, entry: &LogEntry) -> bool;
    fn name(&self) -> &str;
    fn description(&self) -> &str;
}

/// Filtro por nivel de log
pub struct LevelFilter {
    name: String,
    min_level: LogLevel,
}

impl LevelFilter {
    pub fn new(min_level: LogLevel) -> Self {
        Self {
            name: format!("level_filter_{}", min_level.as_str().to_lowercase()),
            min_level,
        }
    }
}

impl LogFilter for LevelFilter {
    fn matches(&self, entry: &LogEntry) -> bool {
        entry.level >= self.min_level
    }
    
    fn name(&self) -> &str {
        &self.name
    }
    
    fn description(&self) -> &str {
        "Filtra logs por nivel mínimo"
    }
}

/// Filtro por categoría
pub struct CategoryFilter {
    name: String,
    allowed_categories: HashSet<LogCategory>,
}

impl CategoryFilter {
    pub fn new(categories: Vec<LogCategory>) -> Self {
        Self {
            name: "category_filter".to_string(),
            allowed_categories: categories.into_iter().collect(),
        }
    }
}

impl LogFilter for CategoryFilter {
    fn matches(&self, entry: &LogEntry) -> bool {
        self.allowed_categories.contains(&entry.category)
    }
    
    fn name(&self) -> &str {
        &self.name
    }
    
    fn description(&self) -> &str {
        "Filtra logs por categorías permitidas"
    }
}

/// Filtro por módulo
pub struct ModuleFilter {
    name: String,
    allowed_modules: Vec<String>,
}

impl ModuleFilter {
    pub fn new(modules: Vec<String>) -> Self {
        Self {
            name: "module_filter".to_string(),
            allowed_modules: modules,
        }
    }
    
    fn is_module_allowed(&self, module: &str) -> bool {
        if self.allowed_modules.contains(&"*".to_string()) {
            return true;
        }
        
        for allowed in &self.allowed_modules {
            if allowed == module || module.starts_with(&format!("{}::", allowed)) {
                return true;
            }
        }
        
        false
    }
}

impl LogFilter for ModuleFilter {
    fn matches(&self, entry: &LogEntry) -> bool {
        self.is_module_allowed(&entry.module)
    }
    
    fn name(&self) -> &str {
        &self.name
    }
    
    fn description(&self) -> &str {
        "Filtra logs por módulos permitidos"
    }
}

/// Filtro por regex en el mensaje
pub struct RegexFilter {
    name: String,
    regex: Regex,
    include: bool, // true = incluir matches, false = excluir matches
}

impl RegexFilter {
    pub fn new(pattern: &str, include: bool) -> Result<Self, LogError> {
        let regex = Regex::new(pattern)
            .map_err(|e| LogError::InvalidFilter(format!("Regex inválido: {}", e)))?;
        
        Ok(Self {
            name: format!("regex_filter_{}", if include { "include" } else { "exclude" }),
            regex,
            include,
        })
    }
}

impl LogFilter for RegexFilter {
    fn matches(&self, entry: &LogEntry) -> bool {
        let message_matches = self.regex.is_match(&entry.message);
        let details_matches = entry.details.as_ref()
            .map_or(false, |d| self.regex.is_match(d));
        
        let has_match = message_matches || details_matches;
        
        if self.include {
            has_match
        } else {
            !has_match
        }
    }
    
    fn name(&self) -> &str {
        &self.name
    }
    
    fn description(&self) -> &str {
        if self.include {
            "Incluye logs que coinciden con el patrón regex"
        } else {
            "Excluye logs que coinciden con el patrón regex"
        }
    }
}

/// Filtro por rango de tiempo
pub struct TimeRangeFilter {
    name: String,
    start_time: Option<DateTime<Utc>>,
    end_time: Option<DateTime<Utc>>,
}

impl TimeRangeFilter {
    pub fn new(start_time: Option<DateTime<Utc>>, end_time: Option<DateTime<Utc>>) -> Self {
        Self {
            name: "time_range_filter".to_string(),
            start_time,
            end_time,
        }
    }
    
    pub fn last_hours(hours: u32) -> Self {
        let end_time = Utc::now();
        let start_time = end_time - chrono::Duration::hours(hours as i64);
        
        Self::new(Some(start_time), Some(end_time))
    }
    
    pub fn last_minutes(minutes: u32) -> Self {
        let end_time = Utc::now();
        let start_time = end_time - chrono::Duration::minutes(minutes as i64);
        
        Self::new(Some(start_time), Some(end_time))
    }
    
    pub fn today() -> Self {
        let now = Utc::now();
        let start_time = now.date_naive().and_hms_opt(0, 0, 0).unwrap().and_utc();
        
        Self::new(Some(start_time), Some(now))
    }
}

impl LogFilter for TimeRangeFilter {
    fn matches(&self, entry: &LogEntry) -> bool {
        if let Some(start) = self.start_time {
            if entry.timestamp < start {
                return false;
            }
        }
        
        if let Some(end) = self.end_time {
            if entry.timestamp > end {
                return false;
            }
        }
        
        true
    }
    
    fn name(&self) -> &str {
        &self.name
    }
    
    fn description(&self) -> &str {
        "Filtra logs por rango de tiempo"
    }
}

/// Filtro por thread ID
pub struct ThreadFilter {
    name: String,
    allowed_threads: HashSet<String>,
}

impl ThreadFilter {
    pub fn new(threads: Vec<String>) -> Self {
        Self {
            name: "thread_filter".to_string(),
            allowed_threads: threads.into_iter().collect(),
        }
    }
}

impl LogFilter for ThreadFilter {
    fn matches(&self, entry: &LogEntry) -> bool {
        if let Some(ref thread_id) = entry.thread_id {
            self.allowed_threads.contains(thread_id)
        } else {
            // Si no hay thread_id, asumir thread principal
            self.allowed_threads.contains("main")
        }
    }
    
    fn name(&self) -> &str {
        &self.name
    }
    
    fn description(&self) -> &str {
        "Filtra logs por thread ID"
    }
}

/// Filtro compuesto que combina múltiples filtros
pub struct CompositeFilter {
    name: String,
    filters: Vec<Box<dyn LogFilter + Send + Sync>>,
    operator: FilterOperator,
}

#[derive(Debug, Clone, Copy)]
pub enum FilterOperator {
    And, // Todos los filtros deben coincidir
    Or,  // Al menos un filtro debe coincidir
}

impl CompositeFilter {
    pub fn new(
        name: String,
        filters: Vec<Box<dyn LogFilter + Send + Sync>>,
        operator: FilterOperator,
    ) -> Self {
        Self {
            name,
            filters,
            operator,
        }
    }
    
    pub fn and(filters: Vec<Box<dyn LogFilter + Send + Sync>>) -> Self {
        Self::new("composite_and".to_string(), filters, FilterOperator::And)
    }
    
    pub fn or(filters: Vec<Box<dyn LogFilter + Send + Sync>>) -> Self {
        Self::new("composite_or".to_string(), filters, FilterOperator::Or)
    }
}

impl LogFilter for CompositeFilter {
    fn matches(&self, entry: &LogEntry) -> bool {
        match self.operator {
            FilterOperator::And => {
                self.filters.iter().all(|filter| filter.matches(entry))
            }
            FilterOperator::Or => {
                self.filters.iter().any(|filter| filter.matches(entry))
            }
        }
    }
    
    fn name(&self) -> &str {
        &self.name
    }
    
    fn description(&self) -> &str {
        match self.operator {
            FilterOperator::And => "Filtro compuesto con operador AND",
            FilterOperator::Or => "Filtro compuesto con operador OR",
        }
    }
}

/// Filtro por metadata
pub struct MetadataFilter {
    name: String,
    key: String,
    value: Option<serde_json::Value>,
    exists_only: bool,
}

impl MetadataFilter {
    pub fn new(key: String, value: Option<serde_json::Value>) -> Self {
        let exists_only = value.is_none();
        
        Self {
            name: format!("metadata_filter_{}", key),
            key,
            value,
            exists_only,
        }
    }
    
    pub fn exists(key: String) -> Self {
        Self::new(key, None)
    }
    
    pub fn equals(key: String, value: serde_json::Value) -> Self {
        Self::new(key, Some(value))
    }
}

impl LogFilter for MetadataFilter {
    fn matches(&self, entry: &LogEntry) -> bool {
        if let Some(metadata_value) = entry.metadata.get(&self.key) {
            if self.exists_only {
                true
            } else if let Some(ref expected_value) = self.value {
                metadata_value == expected_value
            } else {
                false
            }
        } else {
            false
        }
    }
    
    fn name(&self) -> &str {
        &self.name
    }
    
    fn description(&self) -> &str {
        if self.exists_only {
            "Filtra logs que tienen una clave específica en metadata"
        } else {
            "Filtra logs que tienen un valor específico en metadata"
        }
    }
}

/// Filtro de frecuencia (rate limiting)
pub struct RateFilter {
    name: String,
    max_entries_per_second: u32,
    window_size_seconds: u32,
    timestamps: std::sync::Mutex<VecDeque<DateTime<Utc>>>,
}

impl RateFilter {
    pub fn new(max_entries_per_second: u32, window_size_seconds: u32) -> Self {
        Self {
            name: format!("rate_filter_{}_{}", max_entries_per_second, window_size_seconds),
            max_entries_per_second,
            window_size_seconds,
            timestamps: std::sync::Mutex::new(VecDeque::new()),
        }
    }
}

impl LogFilter for RateFilter {
    fn matches(&self, entry: &LogEntry) -> bool {
        let mut timestamps = self.timestamps.lock().unwrap();
        let now = entry.timestamp;
        let window_start = now - chrono::Duration::seconds(self.window_size_seconds as i64);
        
        // Remover timestamps fuera de la ventana
        while let Some(&front_time) = timestamps.front() {
            if front_time < window_start {
                timestamps.pop_front();
            } else {
                break;
            }
        }
        
        // Verificar si podemos agregar esta entrada
        if timestamps.len() < (self.max_entries_per_second * self.window_size_seconds) as usize {
            timestamps.push_back(now);
            true
        } else {
            false
        }
    }
    
    fn name(&self) -> &str {
        &self.name
    }
    
    fn description(&self) -> &str {
        "Filtra logs por frecuencia (rate limiting)"
    }
}

/// Builder para crear filtros complejos fácilmente
pub struct FilterBuilder {
    filters: Vec<Box<dyn LogFilter + Send + Sync>>,
}

impl FilterBuilder {
    pub fn new() -> Self {
        Self {
            filters: Vec::new(),
        }
    }
    
    pub fn level(mut self, min_level: LogLevel) -> Self {
        self.filters.push(Box::new(LevelFilter::new(min_level)));
        self
    }
    
    pub fn categories(mut self, categories: Vec<LogCategory>) -> Self {
        self.filters.push(Box::new(CategoryFilter::new(categories)));
        self
    }
    
    pub fn modules(mut self, modules: Vec<String>) -> Self {
        self.filters.push(Box::new(ModuleFilter::new(modules)));
        self
    }
    
    pub fn regex(mut self, pattern: &str, include: bool) -> Result<Self, LogError> {
        self.filters.push(Box::new(RegexFilter::new(pattern, include)?));
        Ok(self)
    }
    
    pub fn time_range(mut self, start: Option<DateTime<Utc>>, end: Option<DateTime<Utc>>) -> Self {
        self.filters.push(Box::new(TimeRangeFilter::new(start, end)));
        self
    }
    
    pub fn last_hours(mut self, hours: u32) -> Self {
        self.filters.push(Box::new(TimeRangeFilter::last_hours(hours)));
        self
    }
    
    pub fn threads(mut self, threads: Vec<String>) -> Self {
        self.filters.push(Box::new(ThreadFilter::new(threads)));
        self
    }
    
    pub fn metadata_exists(mut self, key: String) -> Self {
        self.filters.push(Box::new(MetadataFilter::exists(key)));
        self
    }
    
    pub fn metadata_equals(mut self, key: String, value: serde_json::Value) -> Self {
        self.filters.push(Box::new(MetadataFilter::equals(key, value)));
        self
    }
    
    pub fn rate_limit(mut self, max_per_second: u32, window_seconds: u32) -> Self {
        self.filters.push(Box::new(RateFilter::new(max_per_second, window_seconds)));
        self
    }
    
    pub fn build_and(self) -> CompositeFilter {
        CompositeFilter::and(self.filters)
    }
    
    pub fn build_or(self) -> CompositeFilter {
        CompositeFilter::or(self.filters)
    }
}

impl Default for FilterBuilder {
    fn default() -> Self {
        Self::new()
    }
}
