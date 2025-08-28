use thiserror::Error;

#[derive(Error, Debug)]
pub enum DatabaseError {
    #[error("Tipo de base de datos no soportado: {0}")]
    UnsupportedDatabase(String),
    
    #[error("Error de conexión: {0}")]
    ConnectionError(String),
    
    #[error("Error de consulta: {0}")]
    QueryError(String),
    
    #[error("Conexión no encontrada: {0}")]
    ConnectionNotFound(String),
    
    #[error("Parámetros de conexión inválidos: {0}")]
    InvalidConnectionParams(String),
    
    #[error("Error de autenticación: {0}")]
    AuthenticationError(String),
    
    #[error("Timeout de conexión")]
    ConnectionTimeout,
    
    #[error("Error interno: {0}")]
    InternalError(String),
    
    #[error("Error de serialización: {0}")]
    SerializationError(#[from] serde_json::Error),
    
    #[error("Error de IO: {0}")]
    IoError(#[from] std::io::Error),

    #[error("Error de conexión fallida: {0}")]
    ConnectionFailed(String),

    #[error("Error ejecutando query: {0}")]
    QueryExecutionFailed(String),

    #[error("Error de transacción: {0}")]
    TransactionError(String),

    #[error("Error de configuración: {0}")]
    ConfigError(String),

    #[error("Error de validación: {0}")]
    ValidationError(String),

    #[error("No conectado a la base de datos")]
    NotConnected,

    #[error("Query falló: {0}")]
    QueryFailed(String),

    #[error("Operación no soportada: {0}")]
    UnsupportedOperation(String),

    #[error("Violación de seguridad: {0}")]
    SecurityViolation(String),
}
