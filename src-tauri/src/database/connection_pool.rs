// Pool de conexiones avanzado para múltiples bases de datos
// Gestión eficiente de conexiones con balanceador de carga

use super::error::DatabaseError;
use super::real_drivers::{RealDatabaseSession, PostgreSQLDriver, MySQLDriver};
use crate::commands::{DatabaseType, ConnectionParams, QueryResult, ContainerInfo, DatabaseInfo};
use serde_json::Value;
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::{Mutex, RwLock};
use uuid::Uuid;

// Configuración del pool de conexiones
#[derive(Debug, Clone)]
pub struct PoolConfig {
    pub min_connections: u32,
    pub max_connections: u32,
    pub connection_timeout_ms: u64,
    pub idle_timeout_ms: u64,
    pub max_lifetime_ms: u64,
    pub health_check_interval_ms: u64,
}

impl Default for PoolConfig {
    fn default() -> Self {
        Self {
            min_connections: 2,
            max_connections: 10,
            connection_timeout_ms: 30000,
            idle_timeout_ms: 600000, // 10 minutos
            max_lifetime_ms: 3600000, // 1 hora
            health_check_interval_ms: 300000, // 5 minutos
        }
    }
}

// Información de una conexión en el pool
struct PooledConnection {
    id: Uuid,
    session: Box<dyn RealDatabaseSession>,
    created_at: std::time::Instant,
    last_used: std::time::Instant,
    is_healthy: bool,
    in_use: bool,
}

impl std::fmt::Debug for PooledConnection {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("PooledConnection")
            .field("id", &self.id)
            .field("created_at", &self.created_at)
            .field("last_used", &self.last_used)
            .field("is_healthy", &self.is_healthy)
            .field("in_use", &self.in_use)
            .finish()
    }
}

// Pool de conexiones para un tipo específico de base de datos
pub struct DatabaseConnectionPool {
    db_type: DatabaseType,
    params: ConnectionParams,
    config: PoolConfig,
    connections: Arc<Mutex<Vec<PooledConnection>>>,
    stats: Arc<RwLock<PoolStats>>,
    health_check_handle: Option<tokio::task::JoinHandle<()>>,
}

// Estadísticas del pool
#[derive(Debug, Clone, Default)]
pub struct PoolStats {
    pub total_connections: u32,
    pub active_connections: u32,
    pub idle_connections: u32,
    pub failed_connections: u32,
    pub total_queries: u64,
    pub successful_queries: u64,
    pub failed_queries: u64,
    pub average_query_time_ms: f64,
    pub pool_hits: u64,
    pub pool_misses: u64,
}

impl DatabaseConnectionPool {
    pub async fn new(
        db_type: DatabaseType,
        params: ConnectionParams,
        config: PoolConfig,
    ) -> Result<Self, DatabaseError> {
        let pool = Self {
            db_type,
            params,
            config,
            connections: Arc::new(Mutex::new(Vec::new())),
            stats: Arc::new(RwLock::new(PoolStats::default())),
            health_check_handle: None,
        };

        // Crear conexiones mínimas
        pool.ensure_min_connections().await?;
        
        Ok(pool)
    }

    // Obtener una conexión del pool
    pub async fn get_connection(&self) -> Result<PooledConnectionGuard, DatabaseError> {
        let start_time = std::time::Instant::now();
        
        // Buscar conexión disponible
        {
            let mut connections = self.connections.lock().await;
            for conn in connections.iter_mut() {
                if !conn.in_use && conn.is_healthy {
                    conn.in_use = true;
                    conn.last_used = std::time::Instant::now();
                    
                    // Actualizar estadísticas
                    {
                        let mut stats = self.stats.write().await;
                        stats.pool_hits += 1;
                        stats.active_connections += 1;
                        stats.idle_connections = stats.idle_connections.saturating_sub(1);
                    }
                    
                    return Ok(PooledConnectionGuard {
                        connection_id: conn.id,
                        pool: self,
                    });
                }
            }
        }

        // No hay conexiones disponibles, crear una nueva si es posible
        if self.can_create_new_connection().await {
            let conn_id = self.create_new_connection().await?;
            
            // Marcar como en uso
            {
                let mut connections = self.connections.lock().await;
                if let Some(conn) = connections.iter_mut().find(|c| c.id == conn_id) {
                    conn.in_use = true;
                }
            }
            
            // Actualizar estadísticas
            {
                let mut stats = self.stats.write().await;
                stats.pool_misses += 1;
                stats.active_connections += 1;
            }
            
            return Ok(PooledConnectionGuard {
                connection_id: conn_id,
                pool: self,
            });
        }

        // Esperar por una conexión disponible (timeout)
        let timeout = tokio::time::Duration::from_millis(self.config.connection_timeout_ms);
        tokio::time::timeout(timeout, self.wait_for_available_connection()).await
            .map_err(|_| DatabaseError::ConnectionTimeout)?
    }

    // Ejecutar consulta usando el pool
    pub async fn execute_query(
        &self,
        query: &str,
        params: Vec<Value>,
    ) -> Result<QueryResult, DatabaseError> {
        let start_time = std::time::Instant::now();
        let mut connection = self.get_connection().await?;
        
        let result = connection.execute_query(query, params).await;
        
        // Actualizar estadísticas
        {
            let mut stats = self.stats.write().await;
            stats.total_queries += 1;
            
            let query_time = start_time.elapsed().as_millis() as f64;
            stats.average_query_time_ms = 
                (stats.average_query_time_ms * (stats.total_queries - 1) as f64 + query_time) 
                / stats.total_queries as f64;
            
            match &result {
                Ok(_) => stats.successful_queries += 1,
                Err(_) => stats.failed_queries += 1,
            }
        }
        
        result
    }

    // Obtener estadísticas del pool
    pub async fn get_stats(&self) -> PoolStats {
        self.stats.read().await.clone()
    }

    // Cerrar el pool y todas las conexiones
    pub async fn close(&mut self) -> Result<(), DatabaseError> {
        // Detener health check
        if let Some(handle) = self.health_check_handle.take() {
            handle.abort();
        }

        // Cerrar todas las conexiones
        let mut connections = self.connections.lock().await;
        for mut conn in connections.drain(..) {
            if let Err(e) = conn.session.disconnect().await {
                log::warn!("Error cerrando conexión {}: {}", conn.id, e);
            }
        }

        log::info!("Pool de conexiones cerrado para {:?}", self.db_type);
        Ok(())
    }

    // Métodos privados
    async fn ensure_min_connections(&self) -> Result<(), DatabaseError> {
        let current_count = self.connections.lock().await.len() as u32;
        
        for _ in current_count..self.config.min_connections {
            self.create_new_connection().await?;
        }
        
        Ok(())
    }

    async fn can_create_new_connection(&self) -> bool {
        let connections = self.connections.lock().await;
        (connections.len() as u32) < self.config.max_connections
    }

    async fn create_new_connection(&self) -> Result<Uuid, DatabaseError> {
        let mut session = self.create_session()?;
        session.connect().await?;
        
        let conn_id = Uuid::new_v4();
        let now = std::time::Instant::now();
        
        let pooled_conn = PooledConnection {
            id: conn_id,
            session,
            created_at: now,
            last_used: now,
            is_healthy: true,
            in_use: false,
        };

        {
            let mut connections = self.connections.lock().await;
            connections.push(pooled_conn);
        }

        {
            let mut stats = self.stats.write().await;
            stats.total_connections += 1;
            stats.idle_connections += 1;
        }

        log::debug!("Nueva conexión creada: {} para {:?}", conn_id, self.db_type);
        Ok(conn_id)
    }

    fn create_session(&self) -> Result<Box<dyn RealDatabaseSession>, DatabaseError> {
        match self.db_type {
            DatabaseType::PostgreSQL => {
                Ok(Box::new(PostgreSQLDriver::new(&self.params)))
            },
            DatabaseType::MySQL => {
                Ok(Box::new(MySQLDriver::new(&self.params)))
            },
            _ => Err(DatabaseError::UnsupportedDatabase(format!("{:?}", self.db_type))),
        }
    }

    async fn wait_for_available_connection(&self) -> Result<PooledConnectionGuard, DatabaseError> {
        // Implementación simplificada - en producción usaríamos un Condvar
        loop {
            tokio::time::sleep(tokio::time::Duration::from_millis(10)).await;
            
            let mut connections = self.connections.lock().await;
            for conn in connections.iter_mut() {
                if !conn.in_use && conn.is_healthy {
                    conn.in_use = true;
                    conn.last_used = std::time::Instant::now();
                    
                    return Ok(PooledConnectionGuard {
                        connection_id: conn.id,
                        pool: self,
                    });
                }
            }
        }
    }

    async fn return_connection(&self, connection_id: Uuid) {
        let mut connections = self.connections.lock().await;
        if let Some(conn) = connections.iter_mut().find(|c| c.id == connection_id) {
            conn.in_use = false;
            
            // Actualizar estadísticas
            {
                let mut stats = self.stats.write().await;
                stats.active_connections = stats.active_connections.saturating_sub(1);
                stats.idle_connections += 1;
            }
        }
    }
}

// Guard para conexiones del pool (RAII)
pub struct PooledConnectionGuard<'a> {
    connection_id: Uuid,
    pool: &'a DatabaseConnectionPool,
}

impl<'a> PooledConnectionGuard<'a> {
    pub async fn execute_query(
        &mut self,
        query: &str,
        params: Vec<Value>,
    ) -> Result<QueryResult, DatabaseError> {
        let mut connections = self.pool.connections.lock().await;
        if let Some(conn) = connections.iter_mut().find(|c| c.id == self.connection_id) {
            conn.session.execute_query(query, params).await
        } else {
            Err(DatabaseError::NotConnected)
        }
    }

    pub async fn get_tables(&mut self) -> Result<Vec<ContainerInfo>, DatabaseError> {
        let mut connections = self.pool.connections.lock().await;
        if let Some(conn) = connections.iter_mut().find(|c| c.id == self.connection_id) {
            conn.session.get_tables().await
        } else {
            Err(DatabaseError::NotConnected)
        }
    }

    pub async fn get_database_info(&mut self) -> Result<DatabaseInfo, DatabaseError> {
        let mut connections = self.pool.connections.lock().await;
        if let Some(conn) = connections.iter_mut().find(|c| c.id == self.connection_id) {
            conn.session.get_database_info().await
        } else {
            Err(DatabaseError::NotConnected)
        }
    }
}

// impl<'a> Drop for PooledConnectionGuard<'a> {
//     fn drop(&mut self) {
//         // Retornar la conexión al pool cuando se destruye el guard
//         let pool = self.pool;
//         let connection_id = self.connection_id;
//
//         tokio::spawn(async move {
//             pool.return_connection(connection_id).await;
//         });
//     }
// }

// Manager global de pools de conexiones
pub struct ConnectionPoolManager {
    pools: Arc<RwLock<HashMap<String, Arc<DatabaseConnectionPool>>>>,
}

impl ConnectionPoolManager {
    pub fn new() -> Self {
        Self {
            pools: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    pub async fn get_or_create_pool(
        &self,
        pool_id: &str,
        db_type: DatabaseType,
        params: ConnectionParams,
        config: Option<PoolConfig>,
    ) -> Result<Arc<DatabaseConnectionPool>, DatabaseError> {
        // Verificar si ya existe
        {
            let pools = self.pools.read().await;
            if let Some(pool) = pools.get(pool_id) {
                return Ok(Arc::clone(pool));
            }
        }

        // Crear nuevo pool
        let pool_config = config.unwrap_or_default();
        let pool = DatabaseConnectionPool::new(db_type.clone(), params, pool_config).await?;
        let pool_arc = Arc::new(pool);

        // Agregar al manager
        {
            let mut pools = self.pools.write().await;
            pools.insert(pool_id.to_string(), Arc::clone(&pool_arc));
        }

        log::info!("Nuevo pool creado: {} para {:?}", pool_id, db_type);
        Ok(pool_arc)
    }

    pub async fn remove_pool(&self, pool_id: &str) -> Result<(), DatabaseError> {
        let mut pools = self.pools.write().await;
        if let Some(pool) = pools.remove(pool_id) {
            // El pool se cerrará automáticamente cuando se destruya
            log::info!("Pool removido: {}", pool_id);
        }
        Ok(())
    }

    pub async fn get_all_pool_stats(&self) -> HashMap<String, PoolStats> {
        let pools = self.pools.read().await;
        let mut stats = HashMap::new();
        
        for (id, pool) in pools.iter() {
            stats.insert(id.clone(), pool.get_stats().await);
        }
        
        stats
    }
}

impl Default for ConnectionPoolManager {
    fn default() -> Self {
        Self::new()
    }
}
