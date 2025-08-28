// Sistema de Logs y Debugging para el Navegador de Pruebas Locales
// Proporciona logging avanzado, filtros, niveles y herramientas de debugging

pub mod manager;
pub mod appender;
pub mod filter;

use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};
use std::collections::HashMap;

pub use manager::LogManager;
pub use appender::LogAppender;
pub use filter::LogFilter;

/// Niveles de logging disponibles
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
pub enum LogLevel {
    Trace = 0,
    Debug = 1,
    Info = 2,
    Warn = 3,
    Error = 4,
    Fatal = 5,
}

impl LogLevel {
    pub fn as_str(&self) -> &'static str {
        match self {
            LogLevel::Trace => "TRACE",
            LogLevel::Debug => "DEBUG",
            LogLevel::Info => "INFO",
            LogLevel::Warn => "WARN",
            LogLevel::Error => "ERROR",
            LogLevel::Fatal => "FATAL",
        }
    }
    
    pub fn from_str(s: &str) -> Option<Self> {
        match s.to_uppercase().as_str() {
            "TRACE" => Some(LogLevel::Trace),
            "DEBUG" => Some(LogLevel::Debug),
            "INFO" => Some(LogLevel::Info),
            "WARN" => Some(LogLevel::Warn),
            "ERROR" => Some(LogLevel::Error),
            "FATAL" => Some(LogLevel::Fatal),
            _ => None,
        }
    }
    
    pub fn color(&self) -> &'static str {
        match self {
            LogLevel::Trace => "#9E9E9E",
            LogLevel::Debug => "#2196F3",
            LogLevel::Info => "#4CAF50",
            LogLevel::Warn => "#FF9800",
            LogLevel::Error => "#F44336",
            LogLevel::Fatal => "#9C27B0",
        }
    }
    
    pub fn icon(&self) -> &'static str {
        match self {
            LogLevel::Trace => "🔍",
            LogLevel::Debug => "🐛",
            LogLevel::Info => "ℹ️",
            LogLevel::Warn => "⚠️",
            LogLevel::Error => "❌",
            LogLevel::Fatal => "💀",
        }
    }
}

/// Categorías de logs para organización
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum LogCategory {
    System,
    Database,
    Security,
    Network,
    UI,
    Performance,
    User,
    Custom(String),
}

impl LogCategory {
    pub fn as_str(&self) -> &str {
        match self {
            LogCategory::System => "SYSTEM",
            LogCategory::Database => "DATABASE",
            LogCategory::Security => "SECURITY",
            LogCategory::Network => "NETWORK",
            LogCategory::UI => "UI",
            LogCategory::Performance => "PERFORMANCE",
            LogCategory::User => "USER",
            LogCategory::Custom(s) => s,
        }
    }
    
    pub fn from_str(s: &str) -> Self {
        match s.to_uppercase().as_str() {
            "SYSTEM" => LogCategory::System,
            "DATABASE" => LogCategory::Database,
            "SECURITY" => LogCategory::Security,
            "NETWORK" => LogCategory::Network,
            "UI" => LogCategory::UI,
            "PERFORMANCE" => LogCategory::Performance,
            "USER" => LogCategory::User,
            _ => LogCategory::Custom(s.to_string()),
        }
    }
    
    pub fn icon(&self) -> &'static str {
        match self {
            LogCategory::System => "⚙️",
            LogCategory::Database => "🗄️",
            LogCategory::Security => "🔒",
            LogCategory::Network => "🌐",
            LogCategory::UI => "🎨",
            LogCategory::Performance => "⚡",
            LogCategory::User => "👤",
            LogCategory::Custom(_) => "📝",
        }
    }
}

/// Entrada de log individual
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogEntry {
    pub id: String,
    pub timestamp: DateTime<Utc>,
    pub level: LogLevel,
    pub category: LogCategory,
    pub module: String,
    pub message: String,
    pub details: Option<String>,
    pub metadata: HashMap<String, serde_json::Value>,
    pub thread_id: Option<String>,
    pub file: Option<String>,
    pub line: Option<u32>,
    pub function: Option<String>,
}

impl LogEntry {
    pub fn new(
        level: LogLevel,
        category: LogCategory,
        module: String,
        message: String,
    ) -> Self {
        Self {
            id: uuid::Uuid::new_v4().to_string(),
            timestamp: Utc::now(),
            level,
            category,
            module,
            message,
            details: None,
            metadata: HashMap::new(),
            thread_id: None,
            file: None,
            line: None,
            function: None,
        }
    }
    
    pub fn with_details(mut self, details: String) -> Self {
        self.details = Some(details);
        self
    }
    
    pub fn with_metadata(mut self, key: String, value: serde_json::Value) -> Self {
        self.metadata.insert(key, value);
        self
    }
    
    pub fn with_location(mut self, file: String, line: u32, function: String) -> Self {
        self.file = Some(file);
        self.line = Some(line);
        self.function = Some(function);
        self
    }
    
    pub fn with_thread(mut self, thread_id: String) -> Self {
        self.thread_id = Some(thread_id);
        self
    }
    
    pub fn formatted_timestamp(&self) -> String {
        self.timestamp.format("%Y-%m-%d %H:%M:%S%.3f UTC").to_string()
    }
    
    pub fn formatted_location(&self) -> Option<String> {
        match (&self.file, &self.line, &self.function) {
            (Some(file), Some(line), Some(function)) => {
                Some(format!("{}:{}:{}", file, line, function))
            }
            (Some(file), Some(line), None) => {
                Some(format!("{}:{}", file, line))
            }
            _ => None,
        }
    }
}

/// Configuración del sistema de logging
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogConfig {
    pub enabled: bool,
    pub min_level: LogLevel,
    pub max_entries: usize,
    pub auto_cleanup: bool,
    pub cleanup_interval_hours: u32,
    pub file_logging: bool,
    pub file_path: Option<String>,
    pub file_max_size_mb: u32,
    pub file_rotation: bool,
    pub console_logging: bool,
    pub buffer_size: usize,
    pub flush_interval_ms: u64,
    pub categories_enabled: Vec<LogCategory>,
    pub modules_enabled: Vec<String>,
    pub performance_logging: bool,
    pub debug_mode: bool,
}

impl Default for LogConfig {
    fn default() -> Self {
        Self {
            enabled: true,
            min_level: LogLevel::Info,
            max_entries: 10000,
            auto_cleanup: true,
            cleanup_interval_hours: 24,
            file_logging: true,
            file_path: Some("logs/app.log".to_string()),
            file_max_size_mb: 100,
            file_rotation: true,
            console_logging: true,
            buffer_size: 1000,
            flush_interval_ms: 5000,
            categories_enabled: vec![
                LogCategory::System,
                LogCategory::Database,
                LogCategory::Security,
                LogCategory::Network,
                LogCategory::UI,
                LogCategory::Performance,
                LogCategory::User,
            ],
            modules_enabled: vec!["*".to_string()],
            performance_logging: true,
            debug_mode: false,
        }
    }
}

/// Estadísticas de logging
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LogStats {
    pub total_entries: usize,
    pub entries_by_level: HashMap<LogLevel, usize>,
    pub entries_by_category: HashMap<LogCategory, usize>,
    pub entries_by_module: HashMap<String, usize>,
    pub oldest_entry: Option<DateTime<Utc>>,
    pub newest_entry: Option<DateTime<Utc>>,
    pub average_entries_per_hour: f64,
    pub peak_entries_per_minute: usize,
    pub memory_usage_bytes: usize,
    pub file_size_bytes: Option<u64>,
}

impl Default for LogStats {
    fn default() -> Self {
        Self {
            total_entries: 0,
            entries_by_level: HashMap::new(),
            entries_by_category: HashMap::new(),
            entries_by_module: HashMap::new(),
            oldest_entry: None,
            newest_entry: None,
            average_entries_per_hour: 0.0,
            peak_entries_per_minute: 0,
            memory_usage_bytes: 0,
            file_size_bytes: None,
        }
    }
}

/// Errores del sistema de logging
#[derive(Debug, thiserror::Error)]
pub enum LogError {
    #[error("Error de IO: {0}")]
    IoError(#[from] std::io::Error),
    
    #[error("Error de serialización: {0}")]
    SerializationError(#[from] serde_json::Error),
    
    #[error("Error de configuración: {0}")]
    ConfigError(String),
    
    #[error("Buffer lleno: {0}")]
    BufferFull(String),
    
    #[error("Nivel de log inválido: {0}")]
    InvalidLevel(String),
    
    #[error("Categoría inválida: {0}")]
    InvalidCategory(String),
    
    #[error("Filtro inválido: {0}")]
    InvalidFilter(String),
    
    #[error("Archivo de log no encontrado: {0}")]
    LogFileNotFound(String),
    
    #[error("Permisos insuficientes: {0}")]
    PermissionDenied(String),
}

/// Macros para logging conveniente
#[macro_export]
macro_rules! log_trace {
    ($category:expr, $module:expr, $($arg:tt)*) => {
        $crate::logging::log_entry(
            $crate::logging::LogLevel::Trace,
            $category,
            $module.to_string(),
            format!($($arg)*),
            file!(),
            line!(),
            module_path!(),
        )
    };
}

#[macro_export]
macro_rules! log_debug {
    ($category:expr, $module:expr, $($arg:tt)*) => {
        $crate::logging::log_entry(
            $crate::logging::LogLevel::Debug,
            $category,
            $module.to_string(),
            format!($($arg)*),
            file!(),
            line!(),
            module_path!(),
        )
    };
}

#[macro_export]
macro_rules! log_info {
    ($category:expr, $module:expr, $($arg:tt)*) => {
        $crate::logging::log_entry(
            $crate::logging::LogLevel::Info,
            $category,
            $module.to_string(),
            format!($($arg)*),
            file!(),
            line!(),
            module_path!(),
        )
    };
}

#[macro_export]
macro_rules! log_warn {
    ($category:expr, $module:expr, $($arg:tt)*) => {
        $crate::logging::log_entry(
            $crate::logging::LogLevel::Warn,
            $category,
            $module.to_string(),
            format!($($arg)*),
            file!(),
            line!(),
            module_path!(),
        )
    };
}

#[macro_export]
macro_rules! log_error {
    ($category:expr, $module:expr, $($arg:tt)*) => {
        $crate::logging::log_entry(
            $crate::logging::LogLevel::Error,
            $category,
            $module.to_string(),
            format!($($arg)*),
            file!(),
            line!(),
            module_path!(),
        )
    };
}

#[macro_export]
macro_rules! log_fatal {
    ($category:expr, $module:expr, $($arg:tt)*) => {
        $crate::logging::log_entry(
            $crate::logging::LogLevel::Fatal,
            $category,
            $module.to_string(),
            format!($($arg)*),
            file!(),
            line!(),
            module_path!(),
        )
    };
}

/// Función auxiliar para crear entradas de log desde macros
pub async fn log_entry(
    level: LogLevel,
    category: LogCategory,
    module: String,
    message: String,
    file: &str,
    line: u32,
    function: &str,
) {
    if let Some(manager) = get_log_manager() {
        let entry = LogEntry::new(level, category, module, message)
            .with_location(file.to_string(), line, function.to_string());

        if let Err(e) = manager.log(entry).await {
            eprintln!("Error logging entry: {}", e);
        }
    }
}

/// Obtiene la instancia global del LogManager
pub fn get_log_manager() -> Option<&'static LogManager> {
    // Esta función será implementada cuando se inicialice el manager global
    None
}
