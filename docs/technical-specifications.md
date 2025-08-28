# Especificaciones Técnicas - Navegador de Pruebas Locales

## 1. Arquitectura General

### Stack Tecnológico Seleccionado
- **Framework**: Tauri v1.x
- **Backend**: Rust 1.70+
- **Frontend**: HTML5/CSS3/JavaScript (Vanilla o framework moderno)
- **Bases de Datos Soportadas**:
  - SQLite 3.x (integrado por defecto)
  - PostgreSQL (local)
  - MySQL/MariaDB (local)
  - SQL Server (local)
  - Oracle Database (local)
  - MongoDB (local)
  - Redis (local)
  - Apache Cassandra (local)
- **WebView**: Sistema nativo (Edge WebView2/WebKit/WebKitGTK)
- **Build System**: Cargo + Tauri CLI

### Estructura de Directorios
```
local-test-browser/
├── src-tauri/           # Backend Rust
│   ├── src/
│   │   ├── main.rs      # Punto de entrada
│   │   ├── commands/    # Comandos Tauri
│   │   ├── database/    # Módulo de BD
│   │   ├── security/    # Módulo de seguridad
│   │   └── utils/       # Utilidades
│   ├── Cargo.toml       # Dependencias Rust
│   └── tauri.conf.json  # Configuración Tauri
├── src/                 # Frontend
│   ├── index.html       # Página principal
│   ├── styles/          # CSS
│   ├── scripts/         # JavaScript
│   └── assets/          # Recursos estáticos
├── docs/                # Documentación
└── tests/               # Pruebas
```

## 2. Configuración de Seguridad

### Tauri Security Config
```json
{
  "security": {
    "csp": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' http://127.0.0.1:* http://localhost:*",
    "dangerousRemoteDomainIpcAccess": [],
    "dangerousUseHttpScheme": false,
    "freezePrototype": true
  },
  "allowlist": {
    "all": false,
    "fs": {
      "all": false,
      "readFile": true,
      "scope": ["$DOCUMENT/*", "$DESKTOP/*", "$DOWNLOAD/*"]
    },
    "window": {
      "all": false,
      "create": true,
      "center": true,
      "close": true,
      "hide": true,
      "show": true,
      "maximize": true,
      "minimize": true,
      "setTitle": true,
      "setSize": true,
      "setPosition": true
    },
    "shell": {
      "all": false,
      "open": "^(file://|http://127\\.0\\.0\\.1|http://localhost)"
    },
    "dialog": {
      "all": false,
      "open": true,
      "message": true
    },
    "http": {
      "all": false,
      "request": false,
      "scope": []
    }
  }
}
```

### Restricciones de Red
- Bloqueo completo de dominios externos
- Solo permitir: `file://`, `http://127.0.0.1:*`, `http://localhost:*`
- Sin acceso a APIs de geolocalización, cámara, micrófono
- Sin almacenamiento de cookies de terceros

## 3. API de Base de Datos Multi-Motor

### Arquitectura de Conexiones
```rust
// src-tauri/src/database/mod.rs

pub enum DatabaseType {
    SQLite,
    PostgreSQL,
    MySQL,
    SQLServer,
    Oracle,
    MongoDB,
    Redis,
    Cassandra,
}

pub struct DatabaseConnection {
    pub id: String,
    pub db_type: DatabaseType,
    pub connection_string: String,
    pub is_active: bool,
    pub last_used: DateTime<Utc>,
}

pub trait DatabaseDriver {
    async fn connect(&self, connection_string: &str) -> Result<Box<dyn DatabaseSession>, DatabaseError>;
    fn supports_sql(&self) -> bool;
    fn get_default_port(&self) -> u16;
}
```

### Comandos Tauri Unificados
```rust
// src-tauri/src/commands/database.rs

#[tauri::command]
pub async fn connect_database(
    db_type: DatabaseType,
    connection_params: ConnectionParams
) -> Result<String, String> {
    // Conectar a cualquier tipo de BD
}

#[tauri::command]
pub async fn execute_query(
    connection_id: String,
    query: String,
    params: Vec<serde_json::Value>
) -> Result<QueryResult, String> {
    // Ejecutar consulta SQL o NoSQL según el tipo
}

#[tauri::command]
pub async fn execute_nosql_operation(
    connection_id: String,
    operation: NoSQLOperation
) -> Result<NoSQLResult, String> {
    // Para MongoDB, Redis, Cassandra
}

#[tauri::command]
pub async fn get_database_info(connection_id: String) -> Result<DatabaseInfo, String> {
    // Información general de la BD
}

#[tauri::command]
pub async fn get_collections_or_tables(connection_id: String) -> Result<Vec<ContainerInfo>, String> {
    // Tablas (SQL) o Colecciones (NoSQL)
}
```

### Tipos de Datos Unificados
```rust
#[derive(Serialize, Deserialize)]
pub struct ConnectionParams {
    pub host: String,
    pub port: u16,
    pub database: String,
    pub username: Option<String>,
    pub password: Option<String>,
    pub ssl_mode: Option<String>,
    pub additional_params: HashMap<String, String>,
}

#[derive(Serialize, Deserialize)]
pub struct QueryResult {
    pub columns: Vec<String>,
    pub rows: Vec<Vec<serde_json::Value>>,
    pub affected_rows: u64,
    pub execution_time_ms: u64,
    pub query_type: QueryType,
}

#[derive(Serialize, Deserialize)]
pub struct NoSQLResult {
    pub documents: Vec<serde_json::Value>,
    pub count: u64,
    pub execution_time_ms: u64,
    pub operation_type: String,
}

#[derive(Serialize, Deserialize)]
pub struct ContainerInfo {
    pub name: String,
    pub container_type: ContainerType, // Table, Collection, Keyspace
    pub row_count: Option<u64>,
    pub size_bytes: Option<u64>,
    pub schema: Option<ContainerSchema>,
}

#[derive(Serialize, Deserialize)]
pub struct DatabaseInfo {
    pub name: String,
    pub version: String,
    pub db_type: DatabaseType,
    pub size_bytes: Option<u64>,
    pub connection_count: u32,
    pub uptime_seconds: Option<u64>,
}

#[derive(Serialize, Deserialize)]
pub struct ConnectionProfile {
    pub id: String,
    pub name: String,
    pub database_type: DatabaseType,
    pub connection_params: ConnectionParams,
    pub created_at: String,
    pub last_connected: Option<String>,
    pub is_favorite: bool,
}

#[derive(Serialize, Deserialize)]
pub enum QueryType {
    Select,
    Insert,
    Update,
    Delete,
    DDL,
    Other,
}

#[derive(Serialize, Deserialize)]
pub enum ContainerType {
    Table,
    View,
    Collection,
    Keyspace,
    Index,
}
```

## 4. Sistema de Ventanas y Pestañas

### Configuración de Ventanas
```json
{
  "windows": [
    {
      "label": "main",
      "title": "Navegador de Pruebas Locales",
      "width": 1200,
      "height": 800,
      "minWidth": 800,
      "minHeight": 600,
      "center": true,
      "resizable": true,
      "maximizable": true,
      "minimizable": true,
      "closable": true,
      "decorations": true,
      "transparent": false,
      "alwaysOnTop": false,
      "fileDropEnabled": false,
      "url": "index.html"
    }
  ]
}
```

### Gestión de Pestañas (Frontend)
```javascript
class TabManager {
    constructor() {
        this.tabs = new Map();
        this.activeTabId = null;
        this.tabCounter = 0;
    }

    createTab(url = 'about:blank') {
        const tabId = `tab-${++this.tabCounter}`;
        const tab = {
            id: tabId,
            url: url,
            title: 'Nueva pestaña',
            webview: null,
            history: [url],
            historyIndex: 0
        };
        
        this.tabs.set(tabId, tab);
        this.renderTab(tab);
        this.setActiveTab(tabId);
        return tabId;
    }

    closeTab(tabId) {
        if (this.tabs.size <= 1) return; // Mantener al menos una pestaña
        
        this.tabs.delete(tabId);
        this.removeTabElement(tabId);
        
        if (this.activeTabId === tabId) {
            const remainingTabs = Array.from(this.tabs.keys());
            this.setActiveTab(remainingTabs[0]);
        }
    }
}
```

## 5. Sistema de Configuración

### Archivo de Configuración de Usuario
```json
{
  "version": "1.0.0",
  "ui": {
    "theme": "light",
    "showDevTools": false,
    "defaultZoom": 1.0,
    "showBookmarksBar": true
  },
  "security": {
    "allowFileProtocol": true,
    "allowLocalhost": true,
    "blockExternalDomains": true,
    "enableSandbox": true
  },
  "database": {
    "defaultConnectionTimeout": 30,
    "maxQueryResults": 1000,
    "enableQueryLogging": true
  },
  "performance": {
    "maxTabs": 10,
    "enableCache": true,
    "cacheSize": "100MB"
  },
  "profiles": [
    {
      "id": "default-sqlite",
      "name": "Base de datos local",
      "type": "sqlite",
      "path": "./test.db",
      "autoConnect": false
    }
  ]
}
```

### Validación de Configuración
```rust
#[derive(Serialize, Deserialize, Validate)]
pub struct AppConfig {
    #[validate(length(min = 1))]
    pub version: String,
    
    pub ui: UiConfig,
    pub security: SecurityConfig,
    pub database: DatabaseConfig,
    pub performance: PerformanceConfig,
    
    #[validate(length(max = 20))]
    pub profiles: Vec<ConnectionProfile>,
}

impl AppConfig {
    pub fn load() -> Result<Self, ConfigError> {
        // Cargar desde archivo o crear configuración por defecto
    }
    
    pub fn save(&self) -> Result<(), ConfigError> {
        // Guardar configuración con validación
    }
    
    pub fn validate(&self) -> Result<(), ValidationError> {
        // Validar configuración completa
    }
}
```
