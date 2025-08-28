# Soporte Multi-Base de Datos - Navegador de Pruebas Locales

## 🎯 Objetivo
Permitir que el navegador se conecte y opere con múltiples tipos de bases de datos ejecutándose localmente, proporcionando una interfaz unificada para pruebas y desarrollo.

## 🗄️ Bases de Datos Soportadas

### 1. **SQLite** (Integrado por defecto)
- **Puerto**: N/A (archivo local)
- **Casos de uso**: Prototipado rápido, aplicaciones embebidas
- **Configuración**: Solo requiere ruta del archivo
- **Ventajas**: Sin instalación, ultra-ligero, perfecto para demos

### 2. **PostgreSQL** 
- **Puerto por defecto**: 5432
- **Casos de uso**: Aplicaciones web modernas, análisis de datos
- **Configuración**: Host, puerto, base de datos, usuario, contraseña
- **Características**: JSON nativo, extensiones, transacciones ACID

### 3. **MySQL/MariaDB**
- **Puerto por defecto**: 3306
- **Casos de uso**: Aplicaciones web tradicionales, WordPress, e-commerce
- **Configuración**: Host, puerto, base de datos, usuario, contraseña
- **Características**: Replicación, particionamiento, alta disponibilidad

### 4. **SQL Server**
- **Puerto por defecto**: 1433
- **Casos de uso**: Aplicaciones empresariales, integración Microsoft
- **Configuración**: Host, puerto, base de datos, usuario, contraseña, SSL
- **Características**: T-SQL, procedimientos almacenados, integración .NET

### 5. **Oracle Database**
- **Puerto por defecto**: 1521
- **Casos de uso**: Sistemas empresariales críticos, ERP
- **Configuración**: Host, puerto, SID/Service Name, usuario, contraseña
- **Características**: PL/SQL, particionamiento avanzado, RAC

### 6. **MongoDB**
- **Puerto por defecto**: 27017
- **Casos de uso**: Aplicaciones NoSQL, documentos JSON, escalabilidad
- **Configuración**: Host, puerto, base de datos, usuario, contraseña
- **Características**: Documentos BSON, agregaciones, sharding

### 7. **Redis**
- **Puerto por defecto**: 6379
- **Casos de uso**: Cache, sesiones, colas de mensajes
- **Configuración**: Host, puerto, contraseña, base de datos (0-15)
- **Características**: Estructuras de datos en memoria, pub/sub

### 8. **Apache Cassandra**
- **Puerto por defecto**: 9042
- **Casos de uso**: Big Data, alta disponibilidad, escritura intensiva
- **Configuración**: Host, puerto, keyspace, usuario, contraseña
- **Características**: Distribuida, sin punto único de falla

## 🏗️ Arquitectura de Conexiones

### Patrón de Diseño: Factory + Strategy
```rust
// Trait común para todos los drivers
pub trait DatabaseDriver: Send + Sync {
    async fn connect(&self, params: &ConnectionParams) -> Result<Box<dyn DatabaseSession>, DatabaseError>;
    fn get_connection_string(&self, params: &ConnectionParams) -> String;
    fn validate_params(&self, params: &ConnectionParams) -> Result<(), ValidationError>;
    fn get_default_port(&self) -> u16;
    fn supports_transactions(&self) -> bool;
    fn supports_sql(&self) -> bool;
}

// Factory para crear drivers
pub struct DatabaseDriverFactory;

impl DatabaseDriverFactory {
    pub fn create_driver(db_type: DatabaseType) -> Box<dyn DatabaseDriver> {
        match db_type {
            DatabaseType::SQLite => Box::new(SQLiteDriver::new()),
            DatabaseType::PostgreSQL => Box::new(PostgreSQLDriver::new()),
            DatabaseType::MySQL => Box::new(MySQLDriver::new()),
            DatabaseType::SQLServer => Box::new(SQLServerDriver::new()),
            DatabaseType::Oracle => Box::new(OracleDriver::new()),
            DatabaseType::MongoDB => Box::new(MongoDBDriver::new()),
            DatabaseType::Redis => Box::new(RedisDriver::new()),
            DatabaseType::Cassandra => Box::new(CassandraDriver::new()),
        }
    }
}
```

### Gestión de Conexiones
```rust
pub struct ConnectionManager {
    connections: HashMap<String, DatabaseConnection>,
    drivers: HashMap<DatabaseType, Box<dyn DatabaseDriver>>,
    max_connections: usize,
}

impl ConnectionManager {
    pub async fn create_connection(
        &mut self,
        profile: &ConnectionProfile
    ) -> Result<String, DatabaseError> {
        // Validar parámetros
        let driver = self.drivers.get(&profile.database_type)
            .ok_or(DatabaseError::UnsupportedDatabase)?;
        
        driver.validate_params(&profile.connection_params)?;
        
        // Crear conexión
        let session = driver.connect(&profile.connection_params).await?;
        
        let connection_id = Uuid::new_v4().to_string();
        let connection = DatabaseConnection {
            id: connection_id.clone(),
            profile: profile.clone(),
            session,
            created_at: Utc::now(),
            last_used: Utc::now(),
            is_active: true,
        };
        
        self.connections.insert(connection_id.clone(), connection);
        Ok(connection_id)
    }
}
```

## 🔧 Configuración por Base de Datos

### Perfiles de Conexión Predefinidos
```json
{
  "predefined_profiles": [
    {
      "name": "SQLite Local",
      "database_type": "SQLite",
      "connection_params": {
        "host": "",
        "port": 0,
        "database": "./test.db",
        "username": null,
        "password": null
      }
    },
    {
      "name": "PostgreSQL Local",
      "database_type": "PostgreSQL",
      "connection_params": {
        "host": "localhost",
        "port": 5432,
        "database": "testdb",
        "username": "postgres",
        "password": "password"
      }
    },
    {
      "name": "MySQL Local",
      "database_type": "MySQL",
      "connection_params": {
        "host": "localhost",
        "port": 3306,
        "database": "testdb",
        "username": "root",
        "password": "password"
      }
    },
    {
      "name": "MongoDB Local",
      "database_type": "MongoDB",
      "connection_params": {
        "host": "localhost",
        "port": 27017,
        "database": "testdb",
        "username": null,
        "password": null
      }
    },
    {
      "name": "Redis Local",
      "database_type": "Redis",
      "connection_params": {
        "host": "localhost",
        "port": 6379,
        "database": "0",
        "username": null,
        "password": null
      }
    }
  ]
}
```

## 🚀 Implementación por Fases

### Fase 1: Bases SQL Básicas (Semana 1-2)
1. **SQLite** - Ya integrado
2. **PostgreSQL** - Driver `tokio-postgres`
3. **MySQL** - Driver `mysql_async`

### Fase 2: Bases SQL Empresariales (Semana 3)
4. **SQL Server** - Driver `tiberius`
5. **Oracle** - Driver `oracle` (requiere Oracle Instant Client)

### Fase 3: Bases NoSQL (Semana 4)
6. **MongoDB** - Driver `mongodb`
7. **Redis** - Driver `redis`
8. **Cassandra** - Driver `cassandra-cpp` o `scylla`

## 📦 Dependencias Rust Requeridas

```toml
[dependencies]
# Bases SQL
rusqlite = { version = "0.29", features = ["bundled"] }
tokio-postgres = { version = "0.7", features = ["with-chrono-0_4", "with-uuid-1"] }
mysql_async = "0.32"
tiberius = { version = "0.12", default-features = false, features = ["tds73", "chrono"] }
oracle = "0.5"

# Bases NoSQL
mongodb = "2.6"
redis = { version = "0.23", features = ["tokio-comp"] }
cassandra-cpp = "3.0"

# Utilidades
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
uuid = { version = "1.0", features = ["v4"] }
chrono = { version = "0.4", features = ["serde"] }
tokio = { version = "1.0", features = ["full"] }
```

## 🎨 Interfaz de Usuario

### Panel de Conexiones
- Lista de perfiles guardados
- Botón "Nueva Conexión" con selector de tipo de BD
- Estado de conexiones activas (verde/rojo)
- Botón de prueba de conexión
- Importar/Exportar perfiles

### Editor de Consultas Contextual
- **SQL**: Editor con syntax highlighting para SQL
- **MongoDB**: Editor JSON para queries de agregación
- **Redis**: Comandos Redis con autocompletado
- **Cassandra**: CQL (Cassandra Query Language)

### Visualización de Resultados
- **Tabular**: Para resultados SQL tradicionales
- **JSON Tree**: Para documentos MongoDB
- **Key-Value**: Para Redis
- **Gráficos**: Para análisis de datos

## 🔒 Consideraciones de Seguridad

### Conexiones Locales Únicamente
- Validación estricta: solo `localhost`, `127.0.0.1`, `::1`
- Bloqueo de conexiones remotas por seguridad
- Encriptación de credenciales almacenadas
- Timeout automático de conexiones inactivas

### Validación de Consultas
- Sanitización de inputs
- Prevención de SQL injection
- Límites de tiempo de ejecución
- Límites de resultados devueltos

¿Te parece bien esta especificación ampliada? ¿Quieres que ajuste algún aspecto o agregue más detalles sobre alguna base de datos específica?
