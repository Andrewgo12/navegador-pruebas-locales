# Documentación Técnica - Navegador de Pruebas Locales

## 📋 Índice

1. [Arquitectura del Sistema](#arquitectura-del-sistema)
2. [Tecnologías Utilizadas](#tecnologías-utilizadas)
3. [Estructura del Proyecto](#estructura-del-proyecto)
4. [Componentes Principales](#componentes-principales)
5. [Base de Datos](#base-de-datos)
6. [Seguridad](#seguridad)
7. [APIs y Interfaces](#apis-y-interfaces)
8. [Testing](#testing)
9. [Build y Deployment](#build-y-deployment)
10. [Desarrollo](#desarrollo)

## 🏗️ Arquitectura del Sistema

### Arquitectura General

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (Web)                       │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────────┐   │
│  │   Panels    │ │  WebView    │ │   SQL Editor    │   │
│  │  Manager    │ │  Manager    │ │    Component    │   │
│  └─────────────┘ └─────────────┘ └─────────────────┘   │
└─────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┴─────────┐
                    │   TAURI BRIDGE    │
                    │   (IPC Layer)     │
                    └─────────┬─────────┘
                              │
┌─────────────────────────────────────────────────────────┐
│                   BACKEND (Rust)                        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────────┐   │
│  │  Security   │ │  Database   │ │    Profile      │   │
│  │  Manager    │ │  Manager    │ │    Manager      │   │
│  └─────────────┘ └─────────────┘ └─────────────────┘   │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────────┐   │
│  │ Navigation  │ │ Permissions │ │     Logging     │   │
│  │  Manager    │ │  Manager    │ │     System      │   │
│  └─────────────┘ └─────────────┘ └─────────────────┘   │
└─────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┴─────────┐
                    │   SYSTEM LAYER    │
                    │ (OS, FileSystem,  │
                    │   Network, etc.)  │
                    └───────────────────┘
```

### Patrón de Arquitectura

**Patrón**: Layered Architecture + Event-Driven Architecture

**Capas:**
1. **Presentation Layer**: Frontend web (HTML/CSS/JS)
2. **Application Layer**: Lógica de aplicación (Tauri commands)
3. **Domain Layer**: Lógica de negocio (Rust modules)
4. **Infrastructure Layer**: Acceso a datos y servicios externos

**Comunicación:**
- **Frontend ↔ Backend**: Tauri IPC (Inter-Process Communication)
- **Componentes Backend**: Event Bus + Direct calls
- **Persistencia**: SQLite + File System

## 🛠️ Tecnologías Utilizadas

### Backend (Rust)

```toml
[dependencies]
tauri = { version = "1.5", features = ["api-all"] }
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
tokio = { version = "1.0", features = ["full"] }
sqlx = { version = "0.7", features = ["sqlite", "runtime-tokio-rustls"] }
uuid = { version = "1.0", features = ["v4"] }
chrono = { version = "0.4", features = ["serde"] }
anyhow = "1.0"
thiserror = "1.0"
log = "0.4"
env_logger = "0.10"
regex = "1.0"
url = "2.0"
```

### Frontend (Web)

```json
{
  "dependencies": {
    "@tauri-apps/api": "^1.5.0",
    "codemirror": "^6.0.0",
    "chart.js": "^4.0.0"
  },
  "devDependencies": {
    "vite": "^4.0.0",
    "eslint": "^8.0.0",
    "prettier": "^3.0.0"
  }
}
```

### Herramientas de Desarrollo

- **Build System**: Tauri CLI + Vite
- **Testing**: Rust (cargo test) + JavaScript (Jest)
- **Linting**: Clippy (Rust) + ESLint (JavaScript)
- **Formatting**: rustfmt + Prettier
- **CI/CD**: GitHub Actions
- **Documentation**: rustdoc + JSDoc

## 📁 Estructura del Proyecto

```
navegador-pruebas-locales/
├── src-tauri/                 # Backend Rust
│   ├── src/
│   │   ├── main.rs           # Punto de entrada
│   │   ├── lib.rs            # Biblioteca principal
│   │   ├── commands/         # Comandos Tauri
│   │   ├── database/         # Gestión de BD
│   │   ├── security/         # Sistema de seguridad
│   │   ├── profiles/         # Gestión de perfiles
│   │   ├── navigation/       # Gestión de navegación
│   │   └── utils/            # Utilidades
│   ├── tests/                # Tests de integración
│   ├── Cargo.toml           # Dependencias Rust
│   └── tauri.conf.json      # Configuración Tauri
├── src/                      # Frontend Web
│   ├── index.html           # HTML principal
│   ├── main.js              # JavaScript principal
│   ├── styles/              # Estilos CSS
│   ├── components/          # Componentes JS
│   └── assets/              # Recursos estáticos
├── scripts/                 # Scripts de build
│   ├── build-universal.js   # Build multiplataforma
│   ├── build-windows.ps1    # Build Windows
│   ├── build-macos.sh       # Build macOS
│   └── build-linux.sh       # Build Linux
├── docs/                    # Documentación
├── examples/                # Ejemplos de uso
└── tests/                   # Tests E2E
```

## 🔧 Componentes Principales

### SecurityManager

**Responsabilidad**: Validación de URLs y aplicación de políticas de seguridad.

```rust
pub struct SecurityManager {
    validator: NetworkSecurityValidator,
    policy_manager: SecurityPolicyManager,
    permissions_manager: PermissionsManager,
}

impl SecurityManager {
    pub fn validate_url(&self, url: &str) -> Result<(), SecurityError> {
        // Validar protocolo, host y puerto
        self.validator.validate_url(url)?;
        
        // Aplicar políticas de seguridad
        self.policy_manager.check_url_policy(url)?;
        
        Ok(())
    }
    
    pub fn check_permission(&self, permission: PermissionType, origin: &str) -> bool {
        self.permissions_manager.check_permission(permission, origin)
    }
}
```

### DatabaseManager

**Responsabilidad**: Gestión de conexiones SQLite y ejecución de consultas.

```rust
pub struct DatabaseManager {
    connections: HashMap<String, SqlitePool>,
    config: DatabaseConfig,
}

impl DatabaseManager {
    pub async fn create_connection(
        &mut self, 
        name: &str, 
        params: ConnectionParams
    ) -> Result<(), DatabaseError> {
        let pool = SqlitePoolOptions::new()
            .max_connections(params.max_connections)
            .connect(&params.database_url)
            .await?;
            
        self.connections.insert(name.to_string(), pool);
        Ok(())
    }
    
    pub async fn execute_query(
        &self,
        connection_name: &str,
        query: &str,
        params: &[Value]
    ) -> Result<QueryResult, DatabaseError> {
        let pool = self.connections.get(connection_name)
            .ok_or(DatabaseError::ConnectionNotFound)?;
            
        let rows = sqlx::query(query)
            .bind_all(params)
            .fetch_all(pool)
            .await?;
            
        Ok(QueryResult::from_rows(rows))
    }
}
```

### ProfileManager

**Responsabilidad**: Gestión de perfiles de usuario y configuraciones.

```rust
#[derive(Serialize, Deserialize, Clone)]
pub struct Profile {
    pub id: String,
    pub name: String,
    pub description: String,
    pub settings: ProfileSettings,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct ProfileSettings {
    pub security: SecuritySettings,
    pub database: DatabaseSettings,
    pub interface: InterfaceSettings,
}

impl ProfileManager {
    pub fn create_profile(&mut self, profile: Profile) -> Result<(), ProfileError> {
        // Validar perfil
        self.validate_profile(&profile)?;
        
        // Guardar en archivo
        self.save_profile(&profile)?;
        
        // Actualizar índice
        self.profiles.insert(profile.id.clone(), profile);
        
        Ok(())
    }
    
    pub fn get_all_profiles(&self) -> Vec<&Profile> {
        self.profiles.values().collect()
    }
}
```

### NavigationManager

**Responsabilidad**: Gestión de navegación, historial y pestañas.

```rust
pub struct NavigationManager {
    tabs: HashMap<String, Tab>,
    history: VecDeque<HistoryEntry>,
    current_tab: Option<String>,
}

#[derive(Clone)]
pub struct Tab {
    pub id: String,
    pub url: Option<String>,
    pub title: String,
    pub history: VecDeque<String>,
    pub history_index: usize,
}

impl NavigationManager {
    pub async fn navigate_to(&mut self, tab_id: &str, url: &str) -> Result<(), NavigationError> {
        // Validar URL con SecurityManager
        self.security_manager.validate_url(url)?;
        
        // Actualizar pestaña
        if let Some(tab) = self.tabs.get_mut(tab_id) {
            tab.url = Some(url.to_string());
            tab.history.push_back(url.to_string());
            
            // Limitar historial
            if tab.history.len() > MAX_HISTORY_SIZE {
                tab.history.pop_front();
            }
        }
        
        // Registrar en historial global
        self.add_to_history(url);
        
        Ok(())
    }
}
```

## 🗄️ Base de Datos

### Esquema SQLite

```sql
-- Tabla de configuración
CREATE TABLE config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de perfiles
CREATE TABLE profiles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    settings TEXT NOT NULL, -- JSON
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de historial de navegación
CREATE TABLE navigation_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT NOT NULL,
    title TEXT,
    visit_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    tab_id TEXT,
    profile_id TEXT,
    FOREIGN KEY (profile_id) REFERENCES profiles(id)
);

-- Tabla de conexiones de base de datos
CREATE TABLE database_connections (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    connection_string TEXT NOT NULL,
    profile_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (profile_id) REFERENCES profiles(id)
);

-- Tabla de logs de seguridad
CREATE TABLE security_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    url TEXT,
    blocked BOOLEAN DEFAULT FALSE,
    reason TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    profile_id TEXT,
    FOREIGN KEY (profile_id) REFERENCES profiles(id)
);

-- Índices para optimización
CREATE INDEX idx_navigation_history_profile_id ON navigation_history(profile_id);
CREATE INDEX idx_navigation_history_visit_time ON navigation_history(visit_time);
CREATE INDEX idx_security_logs_timestamp ON security_logs(timestamp);
CREATE INDEX idx_security_logs_event_type ON security_logs(event_type);
```

### Pool de Conexiones

```rust
pub struct DatabaseConfig {
    pub max_connections: u32,
    pub min_connections: u32,
    pub acquire_timeout: Duration,
    pub idle_timeout: Option<Duration>,
    pub max_lifetime: Option<Duration>,
}

impl Default for DatabaseConfig {
    fn default() -> Self {
        Self {
            max_connections: 10,
            min_connections: 1,
            acquire_timeout: Duration::from_secs(30),
            idle_timeout: Some(Duration::from_secs(600)),
            max_lifetime: Some(Duration::from_secs(1800)),
        }
    }
}
```

### Migraciones

```rust
pub struct Migration {
    pub version: u32,
    pub description: String,
    pub up_sql: String,
    pub down_sql: String,
}

pub struct MigrationManager {
    migrations: Vec<Migration>,
}

impl MigrationManager {
    pub async fn run_migrations(&self, pool: &SqlitePool) -> Result<(), MigrationError> {
        // Crear tabla de migraciones si no existe
        self.create_migrations_table(pool).await?;
        
        // Obtener versión actual
        let current_version = self.get_current_version(pool).await?;
        
        // Ejecutar migraciones pendientes
        for migration in &self.migrations {
            if migration.version > current_version {
                self.run_migration(pool, migration).await?;
            }
        }
        
        Ok(())
    }
}
```

## 🛡️ Seguridad

### Validación de URLs

```rust
pub struct NetworkSecurityValidator {
    allowed_protocols: HashSet<String>,
    allowed_hosts: HashSet<String>,
    allowed_port_ranges: Vec<PortRange>,
    blocked_patterns: Vec<Regex>,
}

impl NetworkSecurityValidator {
    pub fn validate_url(&self, url_str: &str) -> Result<(), SecurityError> {
        let url = Url::parse(url_str)
            .map_err(|_| SecurityError::InvalidUrl)?;
        
        // Validar protocolo
        if !self.allowed_protocols.contains(url.scheme()) {
            return Err(SecurityError::ProtocolBlocked(url.scheme().to_string()));
        }
        
        // Validar host
        let host = url.host_str().ok_or(SecurityError::NoHost)?;
        if !self.is_host_allowed(host) {
            return Err(SecurityError::HostBlocked(host.to_string()));
        }
        
        // Validar puerto
        let port = url.port().unwrap_or(self.default_port_for_scheme(url.scheme()));
        if !self.is_port_allowed(port) {
            return Err(SecurityError::PortBlocked(port));
        }
        
        // Validar patrones bloqueados
        for pattern in &self.blocked_patterns {
            if pattern.is_match(url_str) {
                return Err(SecurityError::PatternBlocked);
            }
        }
        
        Ok(())
    }
    
    fn is_host_allowed(&self, host: &str) -> bool {
        // Permitir localhost y 127.0.0.1
        if host == "localhost" || host == "127.0.0.1" || host == "0.0.0.0" {
            return true;
        }
        
        // Verificar lista de hosts permitidos
        self.allowed_hosts.contains(host)
    }
    
    fn is_port_allowed(&self, port: u16) -> bool {
        self.allowed_port_ranges.iter().any(|range| {
            port >= range.start && port <= range.end
        })
    }
}
```

### Políticas de Seguridad

```rust
#[derive(Serialize, Deserialize, Clone)]
pub struct SecurityPolicy {
    pub name: String,
    pub description: String,
    pub rules: SecurityRules,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct SecurityRules {
    pub internet_access: bool,
    pub allowed_protocols: Vec<String>,
    pub allowed_hosts: Vec<String>,
    pub allowed_ports: Vec<u16>,
    pub block_external_resources: bool,
    pub disable_javascript_eval: bool,
    pub disable_inline_scripts: bool,
}

pub struct SecurityPolicyManager {
    policies: HashMap<String, SecurityPolicy>,
    active_policy: Option<String>,
}

impl SecurityPolicyManager {
    pub fn set_active_policy(&mut self, policy_name: &str) -> Result<(), SecurityError> {
        if !self.policies.contains_key(policy_name) {
            return Err(SecurityError::PolicyNotFound(policy_name.to_string()));
        }
        
        self.active_policy = Some(policy_name.to_string());
        
        // Aplicar política activa
        self.apply_active_policy()?;
        
        Ok(())
    }
    
    pub fn check_permission(&self, permission: PermissionType, origin: &str) -> bool {
        if let Some(policy_name) = &self.active_policy {
            if let Some(policy) = self.policies.get(policy_name) {
                return self.evaluate_permission(policy, permission, origin);
            }
        }
        
        // Por defecto, denegar
        false
    }
}
```

### Sistema de Permisos

```rust
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum PermissionType {
    Camera,
    Microphone,
    Location,
    Notifications,
    LocalStorage,
    SessionStorage,
    IndexedDB,
    WebSQL,
    FileSystem,
}

pub struct PermissionsManager {
    granted_permissions: HashMap<String, HashSet<PermissionType>>,
    audit_log: Vec<PermissionAuditEntry>,
}

#[derive(Debug, Clone, Serialize)]
pub struct PermissionAuditEntry {
    pub timestamp: DateTime<Utc>,
    pub origin: String,
    pub permission: PermissionType,
    pub action: PermissionAction,
    pub granted: bool,
}

#[derive(Debug, Clone, Serialize)]
pub enum PermissionAction {
    Check,
    Grant,
    Revoke,
}

impl PermissionsManager {
    pub fn check_permission(&mut self, permission: PermissionType, origin: &str) -> bool {
        let granted = self.granted_permissions
            .get(origin)
            .map(|perms| perms.contains(&permission))
            .unwrap_or(false);
        
        // Registrar en audit log
        self.audit_log.push(PermissionAuditEntry {
            timestamp: Utc::now(),
            origin: origin.to_string(),
            permission,
            action: PermissionAction::Check,
            granted,
        });
        
        granted
    }
    
    pub fn grant_permission(&mut self, permission: PermissionType, origin: &str) {
        self.granted_permissions
            .entry(origin.to_string())
            .or_insert_with(HashSet::new)
            .insert(permission);
        
        // Registrar en audit log
        self.audit_log.push(PermissionAuditEntry {
            timestamp: Utc::now(),
            origin: origin.to_string(),
            permission,
            action: PermissionAction::Grant,
            granted: true,
        });
    }
    
    pub fn revoke_permission(&mut self, permission: PermissionType, origin: &str) {
        if let Some(perms) = self.granted_permissions.get_mut(origin) {
            perms.remove(&permission);
        }
        
        // Registrar en audit log
        self.audit_log.push(PermissionAuditEntry {
            timestamp: Utc::now(),
            origin: origin.to_string(),
            permission,
            action: PermissionAction::Revoke,
            granted: false,
        });
    }
    
    pub fn get_audit_log(&self) -> &[PermissionAuditEntry] {
        &self.audit_log
    }
    
    pub fn export_audit_log(&self) -> String {
        serde_json::to_string_pretty(&self.audit_log)
            .unwrap_or_else(|_| "Error serializing audit log".to_string())
    }
}
```

## 🔌 APIs y Interfaces

### Comandos Tauri

```rust
// src-tauri/src/commands/mod.rs

#[tauri::command]
pub async fn navigate_to_url(
    state: tauri::State<'_, AppState>,
    tab_id: String,
    url: String,
) -> Result<(), String> {
    let mut navigation_manager = state.navigation_manager.lock().await;
    navigation_manager.navigate_to(&tab_id, &url)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn execute_sql_query(
    state: tauri::State<'_, AppState>,
    connection_name: String,
    query: String,
    params: Vec<serde_json::Value>,
) -> Result<QueryResult, String> {
    let database_manager = state.database_manager.lock().await;
    database_manager.execute_query(&connection_name, &query, &params)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn create_profile(
    state: tauri::State<'_, AppState>,
    profile: Profile,
) -> Result<(), String> {
    let mut profile_manager = state.profile_manager.lock().await;
    profile_manager.create_profile(profile)
        .map_err(|e| e.to_string())
}
```

### Frontend API

```javascript
// src/api/tauri.js

import { invoke } from '@tauri-apps/api/tauri';

export class TauriAPI {
    // Navegación
    static async navigateToUrl(tabId, url) {
        return await invoke('navigate_to_url', { tabId, url });
    }

    // Base de datos
    static async executeSqlQuery(connectionName, query, params = []) {
        return await invoke('execute_sql_query', {
            connectionName,
            query,
            params
        });
    }

    // Perfiles
    static async createProfile(profile) {
        return await invoke('create_profile', { profile });
    }

    // Seguridad
    static async getSecurityLogs(limit = 100) {
        return await invoke('get_security_logs', { limit });
    }
}
```

## 🧪 Testing

### Tests Unitarios

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_localhost_validation() {
        let validator = NetworkSecurityValidator::new();

        assert!(validator.validate_url("http://localhost:3000").is_ok());
        assert!(validator.validate_url("http://google.com").is_err());
    }

    #[tokio::test]
    async fn test_database_connection() {
        let mut manager = DatabaseManager::new();

        let params = ConnectionParams {
            database_type: "SQLite".to_string(),
            database_path: ":memory:".to_string(),
            max_connections: 5,
        };

        let result = manager.create_connection("test", params).await;
        assert!(result.is_ok());
    }
}
```

### Tests de Rendimiento

```rust
#[tokio::test]
async fn benchmark_url_validation() {
    let validator = NetworkSecurityValidator::new();
    let start = std::time::Instant::now();

    for i in 0..1000 {
        let url = format!("http://localhost:300{}", i % 10);
        validator.validate_url(&url).unwrap();
    }

    let duration = start.elapsed();
    assert!(duration.as_millis() < 100);
}
```

## 🏗️ Build y Deployment

### Configuración de Build

```json
// src-tauri/tauri.conf.json
{
  "build": {
    "beforeDevCommand": "npm run dev",
    "beforeBuildCommand": "npm run build",
    "devPath": "http://localhost:1420",
    "distDir": "../dist"
  },
  "package": {
    "productName": "Navegador de Pruebas Locales",
    "version": "1.0.0"
  },
  "tauri": {
    "allowlist": {
      "all": false,
      "shell": { "open": true },
      "dialog": { "open": true, "save": true },
      "fs": {
        "readFile": true,
        "writeFile": true,
        "readDir": true,
        "createDir": true
      }
    },
    "bundle": {
      "active": true,
      "targets": "all",
      "identifier": "com.navegador-pruebas-locales.app"
    }
  }
}
```

### Scripts de Build

```bash
#!/bin/bash
# scripts/build-all.sh

echo "🚀 Iniciando build multiplataforma..."

# Build para cada plataforma
if [[ "$OSTYPE" == "msys" ]]; then
    ./scripts/build-windows.ps1 --type release --installer
fi

if [[ "$OSTYPE" == "darwin"* ]]; then
    ./scripts/build-macos.sh --type release --dmg
fi

if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    ./scripts/build-linux.sh --type release --appimage --deb
fi

echo "✅ Build completado"
```

## 👨‍💻 Desarrollo

### Configuración del Entorno

```bash
# Instalar dependencias
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
nvm install 18 && nvm use 18
cargo install tauri-cli

# Clonar y configurar
git clone https://github.com/tu-usuario/navegador-pruebas-locales.git
cd navegador-pruebas-locales
npm install
cd src-tauri && cargo build

# Ejecutar en desarrollo
npm run tauri dev
```

### Comandos de Desarrollo

```bash
npm run tauri dev          # Desarrollo
npm run tauri build        # Build producción
npm run test              # Tests frontend
cargo test                # Tests backend
cargo clippy              # Linter Rust
cargo fmt                 # Formatear Rust
```

---

**Versión**: 1.0.0
**Fecha**: 26 de Agosto, 2025
**Aplicación**: Navegador de Pruebas Locales v1.0.0
