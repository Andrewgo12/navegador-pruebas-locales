# 📚 Ejemplos de Uso - Navegador de Pruebas Locales

Esta carpeta contiene ejemplos prácticos de cómo usar el Navegador de Pruebas Locales en diferentes escenarios.

## 📋 Índice de Ejemplos

### 🚀 Casos de Uso Básicos
- [Desarrollo Web Local](#desarrollo-web-local)
- [Testing de APIs](#testing-de-apis)
- [Gestión de Base de Datos](#gestión-de-base-de-datos)
- [Configuración de Perfiles](#configuración-de-perfiles)

### 🔧 Casos de Uso Avanzados
- [Integración con IDEs](#integración-con-ides)
- [Automatización de Tests](#automatización-de-tests)
- [Monitoreo y Logs](#monitoreo-y-logs)
- [Configuración Empresarial](#configuración-empresarial)

---

## 🚀 Desarrollo Web Local

### Ejemplo 1: Aplicación React

```bash
# 1. Crear aplicación React
npx create-react-app mi-app
cd mi-app

# 2. Iniciar servidor de desarrollo
npm start  # Corre en http://localhost:3000

# 3. Abrir en Navegador de Pruebas Locales
# - Seleccionar perfil "Desarrollador"
# - Navegar a http://localhost:3000
# - Usar herramientas de desarrollo integradas
```

**Configuración recomendada:**
- **Perfil**: Desarrollador
- **Puertos permitidos**: 3000, 3001, 5000
- **Logs**: Activar logs de navegación
- **Base de datos**: Conectar a SQLite local para datos de prueba

### Ejemplo 2: Aplicación Vue.js

```bash
# 1. Crear aplicación Vue
npm create vue@latest mi-vue-app
cd mi-vue-app
npm install

# 2. Iniciar servidor
npm run dev  # Corre en http://localhost:5173

# 3. Configurar navegador
# - Perfil personalizado con puerto 5173
# - Activar hot reload monitoring
```

---

## 🧪 Testing de APIs

### Ejemplo 3: API REST con Express

```javascript
// server.js
const express = require('express');
const app = express();
const port = 8080;

app.use(express.json());

// Datos de prueba
let users = [
  { id: 1, name: 'Juan', email: 'juan@localhost' },
  { id: 2, name: 'María', email: 'maria@localhost' }
];

// Endpoints
app.get('/api/users', (req, res) => {
  res.json(users);
});

app.post('/api/users', (req, res) => {
  const newUser = { id: Date.now(), ...req.body };
  users.push(newUser);
  res.status(201).json(newUser);
});

app.listen(port, () => {
  console.log(`API corriendo en http://localhost:${port}`);
});
```

**Testing en el navegador:**
1. Iniciar API: `node server.js`
2. Usar perfil "Testing"
3. Navegar a `http://localhost:8080/api/users`
4. Usar panel SQL para verificar datos
5. Monitorear logs de requests

### Ejemplo 4: GraphQL con Apollo Server

```javascript
// graphql-server.js
const { ApolloServer, gql } = require('apollo-server-express');
const express = require('express');

const typeDefs = gql`
  type User {
    id: ID!
    name: String!
    email: String!
  }
  
  type Query {
    users: [User!]!
    user(id: ID!): User
  }
`;

const resolvers = {
  Query: {
    users: () => users,
    user: (_, { id }) => users.find(u => u.id === id)
  }
};

async function startServer() {
  const app = express();
  const server = new ApolloServer({ typeDefs, resolvers });
  
  await server.start();
  server.applyMiddleware({ app, path: '/graphql' });
  
  app.listen(4000, () => {
    console.log('GraphQL Server: http://localhost:4000/graphql');
  });
}

startServer();
```

---

## 🗄️ Gestión de Base de Datos

### Ejemplo 5: SQLite para Desarrollo

```sql
-- Crear esquema de prueba
CREATE TABLE usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN DEFAULT 1
);

CREATE TABLE proyectos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    descripcion TEXT,
    usuario_id INTEGER,
    fecha_inicio DATE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- Insertar datos de prueba
INSERT INTO usuarios (nombre, email) VALUES 
    ('Ana García', 'ana@localhost'),
    ('Carlos López', 'carlos@localhost'),
    ('María Rodríguez', 'maria@localhost');

INSERT INTO proyectos (nombre, descripcion, usuario_id, fecha_inicio) VALUES 
    ('Proyecto Alpha', 'Aplicación web de gestión', 1, '2025-01-15'),
    ('Proyecto Beta', 'API REST para móviles', 2, '2025-02-01'),
    ('Proyecto Gamma', 'Dashboard de analytics', 1, '2025-02-15');

-- Consultas de ejemplo
SELECT u.nombre, COUNT(p.id) as total_proyectos
FROM usuarios u
LEFT JOIN proyectos p ON u.id = p.usuario_id
GROUP BY u.id, u.nombre
ORDER BY total_proyectos DESC;
```

**Uso en el navegador:**
1. Crear nueva conexión SQLite
2. Ejecutar script de creación
3. Usar editor SQL para consultas
4. Exportar resultados para análisis

### Ejemplo 6: Migraciones de Base de Datos

```sql
-- migration_001_initial_schema.sql
CREATE TABLE IF NOT EXISTS schema_version (
    version INTEGER PRIMARY KEY,
    applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS configuracion (
    clave TEXT PRIMARY KEY,
    valor TEXT NOT NULL,
    descripcion TEXT
);

INSERT OR IGNORE INTO schema_version (version) VALUES (1);

-- migration_002_add_logs_table.sql
CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nivel TEXT NOT NULL,
    mensaje TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    contexto TEXT
);

INSERT OR IGNORE INTO schema_version (version) VALUES (2);
```

---

## 👤 Configuración de Perfiles

### Ejemplo 7: Perfil para Desarrollo Frontend

```json
{
  "name": "Frontend Developer",
  "description": "Optimizado para desarrollo de interfaces",
  "security_level": "development",
  "network_config": {
    "allowed_hosts": ["localhost", "127.0.0.1"],
    "allowed_ports": [3000, 3001, 5000, 5173, 8080, 9000],
    "block_external": true
  },
  "database_config": {
    "auto_connect": true,
    "default_connection": "development.db",
    "query_timeout": 30000
  },
  "ui_config": {
    "theme": "dark",
    "show_dev_tools": true,
    "panels": ["navigation", "sql", "logs", "security"]
  },
  "logging_config": {
    "level": "debug",
    "categories": ["navigation", "security", "database"],
    "auto_export": false
  }
}
```

### Ejemplo 8: Perfil para QA Testing

```json
{
  "name": "QA Tester",
  "description": "Configuración para testing y QA",
  "security_level": "testing",
  "network_config": {
    "allowed_hosts": ["localhost", "127.0.0.1"],
    "allowed_ports": [3000, 8080, 9000],
    "block_external": true,
    "request_logging": true
  },
  "database_config": {
    "auto_connect": false,
    "read_only": true,
    "backup_before_tests": true
  },
  "ui_config": {
    "theme": "light",
    "show_performance_metrics": true,
    "panels": ["navigation", "logs", "monitor", "security"]
  },
  "testing_config": {
    "auto_screenshots": true,
    "performance_monitoring": true,
    "error_tracking": true
  }
}
```

---

## 🔧 Casos de Uso Avanzados

### Ejemplo 9: Integración con VS Code

```json
// .vscode/tasks.json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Abrir en Navegador Seguro",
      "type": "shell",
      "command": "navegador-pruebas-locales",
      "args": ["--profile", "desarrollo", "--url", "http://localhost:3000"],
      "group": "build",
      "presentation": {
        "echo": true,
        "reveal": "silent",
        "focus": false,
        "panel": "shared"
      }
    }
  ]
}
```

### Ejemplo 10: Script de Automatización

```bash
#!/bin/bash
# auto-test.sh - Script de testing automatizado

echo "🚀 Iniciando testing automatizado..."

# 1. Iniciar servicios
echo "📡 Iniciando API..."
node api-server.js &
API_PID=$!

echo "🌐 Iniciando frontend..."
npm run dev &
FRONTEND_PID=$!

# 2. Esperar que los servicios estén listos
sleep 5

# 3. Abrir navegador con perfil de testing
echo "🔍 Abriendo navegador de pruebas..."
navegador-pruebas-locales \
  --profile testing \
  --url http://localhost:3000 \
  --auto-test \
  --export-logs test-results/

# 4. Ejecutar tests
echo "🧪 Ejecutando suite de tests..."
npm run test:e2e

# 5. Limpiar
echo "🧹 Limpiando procesos..."
kill $API_PID $FRONTEND_PID

echo "✅ Testing completado!"
```

---

## 📊 Monitoreo y Logs

### Ejemplo 11: Dashboard de Métricas

```javascript
// metrics-dashboard.js
class MetricsDashboard {
  constructor() {
    this.metrics = {
      requests: 0,
      errors: 0,
      responseTime: [],
      securityBlocks: 0
    };
  }
  
  async updateMetrics() {
    try {
      const stats = await TauriAPI.getSecurityStats();
      const dbInfo = await TauriAPI.getDatabaseInfo('main');
      
      this.updateUI({
        ...stats,
        dbConnections: dbInfo.connection_count,
        uptime: stats.uptime_seconds
      });
    } catch (error) {
      console.error('Error updating metrics:', error);
    }
  }
  
  updateUI(data) {
    document.getElementById('requests-count').textContent = data.allowed_requests;
    document.getElementById('blocks-count').textContent = data.blocked_requests;
    document.getElementById('uptime').textContent = this.formatUptime(data.uptime);
  }
  
  formatUptime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
}

// Inicializar dashboard
const dashboard = new MetricsDashboard();
setInterval(() => dashboard.updateMetrics(), 5000);
```

---

## 🏢 Configuración Empresarial

### Ejemplo 12: Política de Seguridad Corporativa

```json
{
  "organization": "Mi Empresa Corp",
  "policy_version": "1.0",
  "effective_date": "2025-01-01",
  "security_policies": {
    "network": {
      "allowed_hosts": ["localhost", "127.0.0.1", "dev.miempresa.local"],
      "allowed_ports": [3000, 8080, 8443],
      "require_https": false,
      "block_external": true,
      "audit_all_requests": true
    },
    "database": {
      "require_encryption": false,
      "audit_queries": true,
      "backup_retention_days": 30,
      "max_connection_time": 3600
    },
    "logging": {
      "level": "info",
      "retention_days": 90,
      "export_format": "json",
      "include_user_actions": true
    }
  },
  "compliance": {
    "standards": ["ISO27001", "SOC2"],
    "audit_frequency": "monthly",
    "report_format": "detailed"
  }
}
```

---

## 🎯 Próximos Pasos

Después de revisar estos ejemplos:

1. **Experimenta** con diferentes configuraciones
2. **Adapta** los ejemplos a tus necesidades específicas
3. **Documenta** tus propios casos de uso
4. **Comparte** tus configuraciones con el equipo

## 📞 Soporte

Si necesitas ayuda con algún ejemplo:

- 📚 Consulta la [Documentación Técnica](../docs/DOCUMENTACION_TECNICA.md)
- 🔧 Revisa la [Guía de Instalación](../docs/GUIA_INSTALACION.md)
- 👥 Únete a las [Discusiones de la Comunidad](https://github.com/navegador-team/discussions)

---

**¡Feliz desarrollo seguro!** 🚀🔒
