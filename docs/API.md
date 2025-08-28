# API Documentation - Navegador de Pruebas Locales

Esta documentación describe las APIs internas y comandos disponibles en el Navegador de Pruebas Locales.

## Tabla de Contenidos

- [APIs de Tauri](#apis-de-tauri)
- [APIs JavaScript](#apis-javascript)
- [Comandos del Sistema](#comandos-del-sistema)
- [Eventos](#eventos)
- [Tipos de Datos](#tipos-de-datos)

## APIs de Tauri

### Comandos de Navegación

#### `create_tab(url?: string)`
Crea una nueva pestaña en el navegador.

**Parámetros:**
- `url` (opcional): URL inicial para cargar en la pestaña

**Retorna:** `Promise<string>` - ID de la pestaña creada

**Ejemplo:**
```javascript
const tabId = await window.__TAURI__.invoke('create_tab', { 
  url: 'http://localhost:3000' 
});
```

#### `close_tab(tab_id: string)`
Cierra una pestaña específica.

**Parámetros:**
- `tab_id`: ID de la pestaña a cerrar

**Retorna:** `Promise<void>`

**Ejemplo:**
```javascript
await window.__TAURI__.invoke('close_tab', { tab_id: 'tab-123' });
```

#### `navigate_to(tab_id: string, url: string)`
Navega a una URL en una pestaña específica.

**Parámetros:**
- `tab_id`: ID de la pestaña
- `url`: URL de destino

**Retorna:** `Promise<void>`

**Ejemplo:**
```javascript
await window.__TAURI__.invoke('navigate_to', { 
  tab_id: 'tab-123', 
  url: 'http://localhost:8080' 
});
```

#### `go_back(tab_id: string)`
Navega hacia atrás en el historial de una pestaña.

**Parámetros:**
- `tab_id`: ID de la pestaña

**Retorna:** `Promise<void>`

#### `go_forward(tab_id: string)`
Navega hacia adelante en el historial de una pestaña.

**Parámetros:**
- `tab_id`: ID de la pestaña

**Retorna:** `Promise<void>`

#### `reload_tab(tab_id: string)`
Recarga una pestaña específica.

**Parámetros:**
- `tab_id`: ID de la pestaña

**Retorna:** `Promise<void>`

### Comandos de Sistema de Archivos

#### `read_file(path: string)`
Lee el contenido de un archivo.

**Parámetros:**
- `path`: Ruta del archivo

**Retorna:** `Promise<string>` - Contenido del archivo

**Ejemplo:**
```javascript
const content = await window.__TAURI__.invoke('read_file', { 
  path: '/home/user/test.txt' 
});
```

#### `write_file(path: string, content: string)`
Escribe contenido a un archivo.

**Parámetros:**
- `path`: Ruta del archivo
- `content`: Contenido a escribir

**Retorna:** `Promise<void>`

#### `list_directory(path: string)`
Lista el contenido de un directorio.

**Parámetros:**
- `path`: Ruta del directorio

**Retorna:** `Promise<FileInfo[]>` - Lista de archivos y directorios

#### `create_directory(path: string)`
Crea un nuevo directorio.

**Parámetros:**
- `path`: Ruta del directorio a crear

**Retorna:** `Promise<void>`

### Comandos de Base de Datos

#### `connect_database(config: DatabaseConfig)`
Conecta a una base de datos.

**Parámetros:**
- `config`: Configuración de conexión

**Retorna:** `Promise<string>` - ID de la conexión

**Ejemplo:**
```javascript
const connectionId = await window.__TAURI__.invoke('connect_database', {
  config: {
    type: 'sqlite',
    path: '/path/to/database.db'
  }
});
```

#### `execute_query(connection_id: string, query: string)`
Ejecuta una consulta SQL.

**Parámetros:**
- `connection_id`: ID de la conexión
- `query`: Consulta SQL

**Retorna:** `Promise<QueryResult>` - Resultado de la consulta

#### `get_table_schema(connection_id: string, table_name: string)`
Obtiene el esquema de una tabla.

**Parámetros:**
- `connection_id`: ID de la conexión
- `table_name`: Nombre de la tabla

**Retorna:** `Promise<TableSchema>` - Esquema de la tabla

### Comandos de Seguridad

#### `validate_url(url: string)`
Valida si una URL es segura (localhost únicamente).

**Parámetros:**
- `url`: URL a validar

**Retorna:** `Promise<boolean>` - true si es válida

#### `get_security_stats()`
Obtiene estadísticas de seguridad.

**Retorna:** `Promise<SecurityStats>` - Estadísticas de seguridad

#### `log_security_event(event: SecurityEvent)`
Registra un evento de seguridad.

**Parámetros:**
- `event`: Evento de seguridad

**Retorna:** `Promise<void>`

## APIs JavaScript

### NativeBrowser

#### `navigateToUrl(url: string)`
Navega a una URL en la pestaña activa.

**Parámetros:**
- `url`: URL de destino

**Ejemplo:**
```javascript
window.nativeBrowser.navigateToUrl('http://localhost:3000');
```

#### `createNewTab(url?: string)`
Crea una nueva pestaña.

**Parámetros:**
- `url` (opcional): URL inicial

**Retorna:** `string` - ID de la pestaña

#### `closeTab(tabId: string)`
Cierra una pestaña.

**Parámetros:**
- `tabId`: ID de la pestaña

#### `updateStatus(message: string)`
Actualiza el mensaje de estado.

**Parámetros:**
- `message`: Mensaje de estado

### AdvancedDevTools

#### `openPanel(panelName: string)`
Abre un panel de herramientas de desarrollo.

**Parámetros:**
- `panelName`: Nombre del panel ('console', 'network', 'elements', etc.)

#### `executeCode(code: string)`
Ejecuta código JavaScript en la consola.

**Parámetros:**
- `code`: Código a ejecutar

**Retorna:** `any` - Resultado de la ejecución

#### `inspectElement(element: HTMLElement)`
Inspecciona un elemento HTML.

**Parámetros:**
- `element`: Elemento a inspeccionar

### FileSystemManager

#### `openFile(path: string)`
Abre un archivo.

**Parámetros:**
- `path`: Ruta del archivo

**Retorna:** `Promise<FileContent>` - Contenido del archivo

#### `saveFile(path: string, content: string)`
Guarda un archivo.

**Parámetros:**
- `path`: Ruta del archivo
- `content`: Contenido a guardar

**Retorna:** `Promise<void>`

#### `createFile(path: string, content: string)`
Crea un nuevo archivo.

**Parámetros:**
- `path`: Ruta del archivo
- `content`: Contenido inicial

**Retorna:** `Promise<void>`

### SecurityManager

#### `validateUrl(url: string)`
Valida una URL.

**Parámetros:**
- `url`: URL a validar

**Retorna:** `boolean` - true si es válida

#### `sanitizeInput(input: string)`
Sanitiza entrada de usuario.

**Parámetros:**
- `input`: Entrada a sanitizar

**Retorna:** `string` - Entrada sanitizada

#### `logSecurityEvent(event: SecurityEvent)`
Registra un evento de seguridad.

**Parámetros:**
- `event`: Evento de seguridad

## Comandos del Sistema

### Scripts NPM

```bash
# Desarrollo
npm run dev              # Inicia servidor de desarrollo
npm run tauri dev        # Inicia aplicación Tauri en desarrollo

# Construcción
npm run build            # Construye aplicación web
npm run tauri build      # Construye aplicación nativa

# Pruebas
npm test                 # Ejecuta todas las pruebas
npm run test:unit        # Ejecuta pruebas unitarias
npm run test:integration # Ejecuta pruebas de integración
npm run test:e2e         # Ejecuta pruebas end-to-end

# Linting y formateo
npm run lint             # Ejecuta ESLint
npm run format           # Formatea código con Prettier
npm run type-check       # Verifica tipos (si se usa TypeScript)

# Documentación
npm run docs:build       # Construye documentación
npm run docs:serve       # Sirve documentación localmente
```

## Eventos

### Eventos de Navegación

#### `tab-created`
Se emite cuando se crea una nueva pestaña.

**Payload:**
```javascript
{
  tabId: string,
  url?: string
}
```

#### `tab-closed`
Se emite cuando se cierra una pestaña.

**Payload:**
```javascript
{
  tabId: string
}
```

#### `navigation-started`
Se emite cuando inicia una navegación.

**Payload:**
```javascript
{
  tabId: string,
  url: string
}
```

#### `navigation-completed`
Se emite cuando completa una navegación.

**Payload:**
```javascript
{
  tabId: string,
  url: string,
  success: boolean
}
```

### Eventos de Sistema de Archivos

#### `file-opened`
Se emite cuando se abre un archivo.

**Payload:**
```javascript
{
  path: string,
  size: number
}
```

#### `file-saved`
Se emite cuando se guarda un archivo.

**Payload:**
```javascript
{
  path: string,
  size: number
}
```

### Eventos de Seguridad

#### `security-violation`
Se emite cuando se detecta una violación de seguridad.

**Payload:**
```javascript
{
  type: string,
  url: string,
  severity: 'low' | 'medium' | 'high' | 'critical'
}
```

## Tipos de Datos

### FileInfo
```typescript
interface FileInfo {
  name: string;
  path: string;
  size: number;
  lastModified: number;
  isDirectory: boolean;
  extension?: string;
}
```

### DatabaseConfig
```typescript
interface DatabaseConfig {
  type: 'sqlite' | 'mysql' | 'postgresql';
  path?: string;
  host?: string;
  port?: number;
  database?: string;
  username?: string;
  password?: string;
}
```

### QueryResult
```typescript
interface QueryResult {
  columns: string[];
  rows: any[][];
  rowCount: number;
  executionTime: number;
}
```

### SecurityEvent
```typescript
interface SecurityEvent {
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  url?: string;
  timestamp: number;
}
```

### SecurityStats
```typescript
interface SecurityStats {
  isEnabled: boolean;
  securityLevel: string;
  blockedRequests: number;
  allowedDomains: string[];
  lastSecurityCheck: number;
}
```

## Ejemplos de Uso

### Crear y navegar en una nueva pestaña
```javascript
// Crear nueva pestaña
const tabId = await window.__TAURI__.invoke('create_tab');

// Navegar a una URL
await window.__TAURI__.invoke('navigate_to', {
  tab_id: tabId,
  url: 'http://localhost:3000'
});
```

### Trabajar con archivos
```javascript
// Leer archivo
const content = await window.__TAURI__.invoke('read_file', {
  path: '/home/user/project/index.html'
});

// Modificar contenido
const modifiedContent = content.replace('old', 'new');

// Guardar archivo
await window.__TAURI__.invoke('write_file', {
  path: '/home/user/project/index.html',
  content: modifiedContent
});
```

### Ejecutar consulta SQL
```javascript
// Conectar a base de datos
const connectionId = await window.__TAURI__.invoke('connect_database', {
  config: {
    type: 'sqlite',
    path: '/path/to/database.db'
  }
});

// Ejecutar consulta
const result = await window.__TAURI__.invoke('execute_query', {
  connection_id: connectionId,
  query: 'SELECT * FROM users WHERE active = 1'
});

console.log('Resultados:', result.rows);
```

## Manejo de Errores

Todos los comandos de Tauri pueden lanzar errores que deben ser manejados:

```javascript
try {
  const result = await window.__TAURI__.invoke('some_command', { param: 'value' });
  // Manejar resultado exitoso
} catch (error) {
  console.error('Error ejecutando comando:', error);
  // Manejar error
}
```

## Limitaciones de Seguridad

- Solo se permiten URLs de localhost (127.0.0.1, localhost)
- Los archivos solo pueden accederse dentro de directorios permitidos
- Las conexiones de base de datos están limitadas a instancias locales
- Todas las operaciones son auditadas por el sistema de seguridad
