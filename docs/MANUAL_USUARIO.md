# Manual de Usuario - Navegador de Pruebas Locales

## 📋 Índice

1. [Introducción](#introducción)
2. [Instalación](#instalación)
3. [Primer Uso](#primer-uso)
4. [Interfaz de Usuario](#interfaz-de-usuario)
5. [Gestión de Perfiles](#gestión-de-perfiles)
6. [Base de Datos](#base-de-datos)
7. [Editor SQL](#editor-sql)
8. [Configuración de Seguridad](#configuración-de-seguridad)
9. [Solución de Problemas](#solución-de-problemas)
10. [Preguntas Frecuentes](#preguntas-frecuentes)

## 🚀 Introducción

El **Navegador de Pruebas Locales** es una aplicación especializada diseñada para desarrolladores y testers que necesitan un entorno seguro para probar aplicaciones web locales. 

### Características Principales

- **🛡️ Seguridad Total**: Bloqueo completo de Internet, solo permite conexiones localhost
- **🗄️ Base de Datos Integrada**: SQLite nativo con editor SQL avanzado
- **👤 Gestión de Perfiles**: Múltiples configuraciones para diferentes proyectos
- **🎨 Interfaz Profesional**: Diseño moderno con tema oscuro
- **📊 Sistema de Logs**: Monitoreo completo de actividad
- **⚡ Alto Rendimiento**: Construido con Rust y Tauri

### Casos de Uso

- Testing de aplicaciones web en desarrollo
- Pruebas de bases de datos locales
- Desarrollo de APIs REST locales
- Entornos de staging seguros
- Demostraciones de productos

## 💾 Instalación

### Requisitos del Sistema

#### Windows
- Windows 10 o superior (64-bit)
- 100 MB de espacio libre
- WebView2 Runtime (se instala automáticamente)

#### macOS
- macOS 10.15 (Catalina) o superior
- 100 MB de espacio libre
- Compatible con Intel y Apple Silicon

#### Linux
- Ubuntu 18.04+ / CentOS 7+ / Fedora 30+
- 100 MB de espacio libre
- GTK 3.0+ y WebKitGTK

### Métodos de Instalación

#### Windows

**Opción 1: Instalador MSI (Recomendado)**
1. Descargar `navegador-pruebas-locales-installer.msi`
2. Ejecutar como administrador
3. Seguir el asistente de instalación
4. La aplicación se instalará en `C:\Program Files\Navegador de Pruebas Locales`

**Opción 2: Ejecutable Portable**
1. Descargar `navegador-pruebas-locales.exe`
2. Colocar en una carpeta de su elección
3. Ejecutar directamente (no requiere instalación)

#### macOS

**Opción 1: Archivo DMG (Recomendado)**
1. Descargar `navegador-pruebas-locales-macos.dmg`
2. Montar el archivo DMG
3. Arrastrar la aplicación a la carpeta Applications
4. Ejecutar desde Launchpad o Applications

**Nota**: En el primer uso, macOS puede mostrar una advertencia de seguridad. Ir a Preferencias del Sistema > Seguridad y Privacidad > General y hacer clic en "Abrir de todas formas".

#### Linux

**Opción 1: Script de Instalación Automática (Recomendado)**
```bash
chmod +x install.sh
./install.sh
```

**Opción 2: AppImage (Universal)**
```bash
chmod +x navegador-pruebas-locales.AppImage
./navegador-pruebas-locales.AppImage
```

**Opción 3: Paquete DEB (Ubuntu/Debian)**
```bash
sudo dpkg -i navegador-pruebas-locales.deb
sudo apt-get install -f  # Resolver dependencias si es necesario
```

**Opción 4: Paquete RPM (Fedora/CentOS)**
```bash
sudo rpm -i navegador-pruebas-locales.rpm
# o
sudo dnf install navegador-pruebas-locales.rpm
```

### Verificación de Instalación

Para verificar que la instalación fue exitosa:

1. **Windows**: Buscar "Navegador de Pruebas Locales" en el menú Inicio
2. **macOS**: Buscar en Launchpad o Applications
3. **Linux**: Ejecutar `navegador-pruebas-locales` en terminal o buscar en el menú de aplicaciones

## 🎯 Primer Uso

### Configuración Inicial

1. **Ejecutar la aplicación** por primera vez
2. **Seleccionar perfil inicial**:
   - **Desarrollador**: Configuración optimizada para desarrollo
   - **Testing**: Configuración para pruebas y QA
   - **Demostración**: Configuración para presentaciones
   - **Personalizado**: Configuración manual

3. **Configurar base de datos** (opcional):
   - Crear nueva base de datos SQLite
   - Conectar a base de datos existente
   - Importar esquema desde archivo

4. **Verificar configuración de seguridad**:
   - Confirmar bloqueo de Internet
   - Configurar puertos permitidos (3000-9999 por defecto)
   - Establecer políticas de permisos

### Primera Navegación

1. En la barra de direcciones, ingresar una URL local:
   ```
   http://localhost:3000
   http://127.0.0.1:8080
   file:///ruta/a/archivo.html
   ```

2. La aplicación validará automáticamente que la URL es segura
3. Si la URL es válida, se cargará la página
4. Si la URL es externa, se mostrará un mensaje de bloqueo

### Configuración Rápida

Para una configuración rápida de desarrollo web:

1. **Crear perfil "Mi Proyecto"**
2. **Configurar puerto principal**: 3000
3. **Habilitar base de datos**: SQLite local
4. **Activar logs detallados**
5. **Guardar configuración**

## 🖥️ Interfaz de Usuario

### Diseño General

La interfaz está dividida en 6 paneles principales:

```
┌─────────────────────────────────────────────────────────┐
│ [Navegación] [Perfiles] [Base de Datos] [Logs] [Config] │
├─────────────────────────────────────────────────────────┤
│                                                         │
│                 ÁREA DE CONTENIDO                       │
│                                                         │
│                                                         │
├─────────────────────────────────────────────────────────┤
│ [Estado] [Conexiones] [Tiempo] [Memoria]               │
└─────────────────────────────────────────────────────────┘
```

### Panel de Navegación

**Elementos principales:**
- **Barra de direcciones**: Ingreso de URLs locales
- **Botones de navegación**: Atrás, Adelante, Recargar, Inicio
- **Pestañas**: Múltiples páginas abiertas
- **Marcadores**: URLs favoritas

**Funciones avanzadas:**
- **Historial**: Acceso a páginas visitadas
- **Búsqueda**: Buscar en página actual
- **Zoom**: Ajustar tamaño de contenido
- **Modo pantalla completa**

### Panel de Perfiles

**Gestión de perfiles:**
- **Crear nuevo perfil**
- **Editar perfil activo**
- **Cambiar entre perfiles**
- **Importar/Exportar configuraciones**

**Configuraciones por perfil:**
- Puertos permitidos
- Configuración de base de datos
- Políticas de seguridad
- Preferencias de interfaz

### Panel de Base de Datos

**Conexiones:**
- **Nueva conexión**: Crear conexión SQLite
- **Conexiones activas**: Ver conexiones abiertas
- **Historial de consultas**: Consultas ejecutadas

**Editor SQL:**
- **Syntax highlighting**: Resaltado de sintaxis
- **Autocompletado**: Sugerencias inteligentes
- **Ejecución de consultas**: Ctrl+Enter
- **Resultados tabulares**: Vista de datos

### Panel de Logs

**Tipos de logs:**
- **Navegación**: URLs visitadas, errores de carga
- **Seguridad**: Intentos de acceso bloqueados
- **Base de datos**: Consultas ejecutadas, errores
- **Sistema**: Eventos de la aplicación

**Funciones:**
- **Filtrado**: Por tipo, fecha, nivel
- **Búsqueda**: Buscar en logs
- **Exportación**: Guardar logs en archivo
- **Limpieza**: Borrar logs antiguos

### Panel de Configuración

**Categorías:**
- **General**: Idioma, tema, inicio automático
- **Seguridad**: Políticas, permisos, bloqueos
- **Red**: Puertos, timeouts, proxies
- **Base de datos**: Conexiones, backups, migraciones
- **Interfaz**: Colores, fuentes, layout
- **Avanzado**: Logs, debugging, rendimiento

### Barra de Estado

**Información mostrada:**
- **Estado de conexión**: Online/Offline
- **Conexiones activas**: Número de conexiones DB
- **Tiempo de sesión**: Duración de uso
- **Uso de memoria**: RAM utilizada
- **Versión**: Versión de la aplicación

## 👤 Gestión de Perfiles

### Tipos de Perfiles

#### Perfil Desarrollador
```json
{
  "name": "Desarrollador",
  "description": "Optimizado para desarrollo web",
  "settings": {
    "security": {
      "block_internet": true,
      "allowed_ports": [3000, 3001, 8000, 8080, 5000],
      "localhost_only": true
    },
    "database": {
      "auto_connect": true,
      "default_db": "development.sqlite"
    },
    "interface": {
      "theme": "dark",
      "show_dev_tools": true,
      "auto_reload": true
    }
  }
}
```

#### Perfil Testing
```json
{
  "name": "Testing",
  "description": "Configuración para pruebas y QA",
  "settings": {
    "security": {
      "block_internet": true,
      "allowed_ports": [3000, 8080, 9000],
      "strict_mode": true
    },
    "database": {
      "auto_connect": false,
      "read_only": true
    },
    "interface": {
      "theme": "light",
      "show_performance_metrics": true
    }
  }
}
```

### Crear Perfil Personalizado

1. **Ir al Panel de Perfiles**
2. **Hacer clic en "Nuevo Perfil"**
3. **Configurar opciones básicas**:
   - Nombre del perfil
   - Descripción
   - Icono (opcional)

4. **Configurar seguridad**:
   - Puertos permitidos
   - Nivel de restricción
   - Políticas de permisos

5. **Configurar base de datos**:
   - Conexión automática
   - Base de datos por defecto
   - Configuración de backup

6. **Configurar interfaz**:
   - Tema (claro/oscuro)
   - Fuentes y tamaños
   - Paneles visibles

7. **Guardar y activar**

### Importar/Exportar Perfiles

**Exportar perfil:**
```bash
# Desde la aplicación
Perfiles > Exportar > Seleccionar perfil > Guardar archivo .json

# Ubicación por defecto
Windows: %APPDATA%/navegador-pruebas-locales/profiles/
macOS: ~/Library/Application Support/navegador-pruebas-locales/profiles/
Linux: ~/.config/navegador-pruebas-locales/profiles/
```

**Importar perfil:**
```bash
# Desde la aplicación
Perfiles > Importar > Seleccionar archivo .json > Confirmar
```

## 🗄️ Base de Datos

### Conexiones SQLite

#### Crear Nueva Base de Datos

1. **Panel Base de Datos > Nueva Conexión**
2. **Seleccionar "Crear nueva base de datos"**
3. **Configurar parámetros**:
   - Nombre de la conexión
   - Ubicación del archivo .sqlite
   - Configuración de encoding (UTF-8 recomendado)

4. **Configuraciones avanzadas**:
   - Timeout de conexión
   - Pool de conexiones
   - Modo WAL (Write-Ahead Logging)

5. **Probar conexión y guardar**

#### Conectar a Base de Datos Existente

1. **Panel Base de Datos > Nueva Conexión**
2. **Seleccionar "Conectar a existente"**
3. **Buscar archivo .sqlite**
4. **Configurar nombre de conexión**
5. **Probar y guardar**

### Gestión de Conexiones

**Conexiones múltiples:**
- Hasta 10 conexiones simultáneas
- Cada conexión con su propio pool
- Monitoreo de rendimiento individual

**Estados de conexión:**
- 🟢 **Activa**: Conexión establecida y funcional
- 🟡 **Ocupada**: Ejecutando consulta
- 🔴 **Error**: Problema de conexión
- ⚫ **Cerrada**: Conexión terminada

### Backup y Restauración

**Backup automático:**
```sql
-- Configurar backup automático cada 24 horas
PRAGMA auto_vacuum = FULL;
PRAGMA journal_mode = WAL;

-- Crear backup manual
.backup backup_20250826.sqlite
```

**Restauración:**
```sql
-- Restaurar desde backup
.restore backup_20250826.sqlite
```

## ⚡ Editor SQL

### Características del Editor

**Syntax Highlighting:**
- Palabras clave SQL en azul
- Strings en verde
- Comentarios en gris
- Números en naranja
- Errores en rojo

**Autocompletado:**
- Nombres de tablas
- Nombres de columnas
- Funciones SQL
- Palabras clave

**Atajos de Teclado:**
- `Ctrl+Enter`: Ejecutar consulta
- `Ctrl+Shift+Enter`: Ejecutar consulta seleccionada
- `Ctrl+/`: Comentar/descomentar línea
- `Ctrl+D`: Duplicar línea
- `Ctrl+F`: Buscar en editor
- `F5`: Refrescar esquema de base de datos

### Ejemplos de Consultas

#### Consultas Básicas

```sql
-- Crear tabla
CREATE TABLE usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    email TEXT UNIQUE,
    fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Insertar datos
INSERT INTO usuarios (nombre, email) VALUES 
    ('Juan Pérez', 'juan@example.com'),
    ('María García', 'maria@example.com'),
    ('Carlos López', 'carlos@example.com');

-- Consultar datos
SELECT * FROM usuarios 
WHERE fecha_creacion >= date('now', '-7 days')
ORDER BY nombre;

-- Actualizar datos
UPDATE usuarios 
SET email = 'nuevo_email@example.com' 
WHERE id = 1;

-- Eliminar datos
DELETE FROM usuarios 
WHERE fecha_creacion < date('now', '-30 days');
```

#### Consultas Avanzadas

```sql
-- Consulta con JOIN
SELECT u.nombre, p.titulo, p.fecha_publicacion
FROM usuarios u
INNER JOIN posts p ON u.id = p.usuario_id
WHERE p.fecha_publicacion >= date('now', '-1 month')
ORDER BY p.fecha_publicacion DESC;

-- Consulta con agregaciones
SELECT 
    DATE(fecha_creacion) as fecha,
    COUNT(*) as total_usuarios,
    COUNT(DISTINCT email) as emails_unicos
FROM usuarios 
GROUP BY DATE(fecha_creacion)
HAVING COUNT(*) > 5
ORDER BY fecha DESC;

-- Consulta con subconsulta
SELECT nombre, email
FROM usuarios
WHERE id IN (
    SELECT usuario_id 
    FROM posts 
    WHERE fecha_publicacion >= date('now', '-1 week')
    GROUP BY usuario_id
    HAVING COUNT(*) > 3
);
```

### Visualización de Resultados

**Tabla de resultados:**
- Paginación automática (100 filas por página)
- Ordenamiento por columnas
- Filtrado rápido
- Exportación a CSV/JSON

**Información de consulta:**
- Tiempo de ejecución
- Número de filas afectadas
- Uso de memoria
- Plan de ejecución (EXPLAIN)

### Historial de Consultas

**Funciones:**
- Historial automático de últimas 100 consultas
- Búsqueda en historial
- Favoritos (consultas guardadas)
- Exportar historial

**Acceso rápido:**
- `Ctrl+H`: Abrir historial
- `Ctrl+Shift+H`: Buscar en historial
- `Ctrl+B`: Abrir favoritos

## 🛡️ Configuración de Seguridad

### Políticas de Seguridad

#### Política de Máxima Seguridad
```json
{
  "name": "maximum_security",
  "description": "Máxima seguridad - Solo localhost",
  "rules": {
    "internet_access": false,
    "allowed_protocols": ["http", "https", "file"],
    "allowed_hosts": ["localhost", "127.0.0.1"],
    "allowed_ports": [3000, 8000, 8080],
    "block_external_resources": true,
    "disable_javascript_eval": true,
    "disable_inline_scripts": false
  }
}
```

#### Política de Desarrollo
```json
{
  "name": "development",
  "description": "Configuración para desarrollo",
  "rules": {
    "internet_access": false,
    "allowed_protocols": ["http", "https", "file", "ws", "wss"],
    "allowed_hosts": ["localhost", "127.0.0.1", "0.0.0.0"],
    "allowed_ports": [3000, 3001, 5000, 8000, 8080, 9000],
    "block_external_resources": true,
    "disable_javascript_eval": false,
    "disable_inline_scripts": false
  }
}
```

### Configuración de Puertos

**Puertos por defecto permitidos:**
- 3000-3999: Servidores de desarrollo (React, Vue, Angular)
- 5000-5999: Servidores Python (Flask, Django)
- 8000-8999: Servidores varios (Node.js, PHP, etc.)
- 9000-9999: Servidores de testing y staging

**Configuración personalizada:**
```json
{
  "allowed_ports": [3000, 3001, 8080, 8081],
  "port_ranges": [
    {"start": 3000, "end": 3010},
    {"start": 8000, "end": 8090}
  ],
  "blocked_ports": [22, 23, 25, 53, 80, 443]
}
```

### Monitoreo de Seguridad

**Eventos monitoreados:**
- Intentos de acceso a URLs externas
- Intentos de acceso a puertos bloqueados
- Ejecución de scripts sospechosos
- Acceso a recursos del sistema
- Modificaciones de configuración

**Alertas de seguridad:**
- Notificaciones en tiempo real
- Logs detallados de eventos
- Reportes de seguridad diarios
- Exportación de eventos para auditoría

### Configuración de Permisos

**Permisos de aplicación:**
```json
{
  "permissions": {
    "camera": false,
    "microphone": false,
    "location": false,
    "notifications": true,
    "local_storage": true,
    "session_storage": true,
    "indexed_db": true,
    "web_sql": false,
    "file_system": "restricted"
  }
}
```

**Configuración por origen:**
```json
{
  "origin_permissions": {
    "http://localhost:3000": {
      "local_storage": true,
      "session_storage": true,
      "notifications": true
    },
    "http://127.0.0.1:8080": {
      "local_storage": true,
      "session_storage": false,
      "notifications": false
    }
  }
}
```

## 🔧 Solución de Problemas

### Problemas Comunes

#### La aplicación no inicia

**Síntomas:**
- Error al ejecutar la aplicación
- Pantalla en blanco
- Mensaje de error de WebView

**Soluciones:**

1. **Windows - WebView2 faltante:**
   - Descargar e instalar WebView2 Runtime desde Microsoft
   - Reiniciar el sistema después de la instalación

2. **macOS - Aplicación bloqueada por seguridad:**
   - Ir a Preferencias del Sistema > Seguridad y Privacidad
   - Hacer clic en "Abrir de todas formas"
   - O ejecutar: `sudo spctl --master-disable`

3. **Linux - Dependencias faltantes:**
   ```bash
   # Ubuntu/Debian
   sudo apt install libwebkit2gtk-4.0-37 libgtk-3-0

   # Fedora/CentOS
   sudo dnf install webkit2gtk3 gtk3
   ```

#### No se puede conectar a localhost

**Síntomas:**
- Error "Conexión rechazada"
- Página no carga
- Timeout de conexión

**Soluciones:**

1. **Verificar que el servidor local esté ejecutándose:**
   ```bash
   # Verificar puertos abiertos
   netstat -tlnp | grep :3000
   # o
   lsof -i :3000
   ```

2. **Verificar configuración de puertos:**
   - Ir a Configuración > Red
   - Verificar que el puerto esté en la lista de permitidos
   - Agregar puerto si es necesario

3. **Verificar firewall:**
   - Asegurarse de que el firewall permita conexiones locales
   - Agregar excepción para el puerto si es necesario

#### Base de datos no se conecta

**Síntomas:**
- Error "Database locked"
- Error "No such file or directory"
- Consultas fallan

**Soluciones:**

1. **Verificar permisos de archivo:**
   - Asegurarse de que el archivo .sqlite tenga permisos de lectura/escritura
   - Verificar que el directorio sea accesible

2. **Verificar que el archivo existe:**
   - Crear base de datos si no existe
   - Verificar la ruta del archivo

3. **Cerrar conexiones existentes:**
   - Ir a Panel Base de Datos
   - Cerrar todas las conexiones activas
   - Reintentar conexión

### Logs de Diagnóstico

#### Ubicación de logs

```bash
# Windows
%APPDATA%\navegador-pruebas-locales\logs\

# macOS
~/Library/Logs/navegador-pruebas-locales/

# Linux
~/.local/share/navegador-pruebas-locales/logs/
```

#### Tipos de logs

1. **application.log**: Eventos generales de la aplicación
2. **security.log**: Eventos de seguridad y bloqueos
3. **database.log**: Operaciones de base de datos
4. **network.log**: Actividad de red y navegación
5. **error.log**: Errores y excepciones

## ❓ Preguntas Frecuentes

### General

**P: ¿Es seguro usar esta aplicación para datos sensibles?**
R: Sí, la aplicación está diseñada con seguridad como prioridad. Bloquea completamente el acceso a Internet y solo permite conexiones localhost.

**P: ¿Puedo usar esta aplicación para navegar por Internet?**
R: No, esta aplicación está específicamente diseñada para bloquear el acceso a Internet. Solo permite conexiones locales.

**P: ¿Qué diferencia hay con un navegador normal?**
R: Esta aplicación incluye características específicas para desarrollo:
- Bloqueo total de Internet
- Base de datos SQLite integrada
- Editor SQL avanzado
- Gestión de perfiles de desarrollo
- Logs detallados de actividad

### Instalación

**P: ¿Necesito permisos de administrador para instalar?**
R:
- **Windows**: Sí, para el instalador MSI. El ejecutable portable no requiere permisos.
- **macOS**: No, se instala en la carpeta Applications del usuario.
- **Linux**: Depende del método. AppImage no requiere permisos, DEB/RPM sí.

**P: ¿Cómo desinstalo la aplicación?**
R:
- **Windows**: Panel de Control > Programas > Desinstalar
- **macOS**: Mover aplicación a la Papelera
- **Linux**: Usar gestor de paquetes o eliminar AppImage

### Uso

**P: ¿Puedo conectar a bases de datos remotas?**
R: No, por seguridad solo se permiten conexiones a bases de datos locales (archivos SQLite).

**P: ¿Qué puertos están permitidos por defecto?**
R: Los puertos 3000-9999 están permitidos por defecto. Puedes personalizar esta configuración.

**P: ¿Hay límite en el número de pestañas?**
R: No hay límite fijo, pero recomendamos no más de 10 pestañas simultáneas para mantener buen rendimiento.

### Base de Datos

**P: ¿Qué versión de SQLite se usa?**
R: La aplicación incluye SQLite 3.40+ con todas las extensiones estándar habilitadas.

**P: ¿Hay límite de tamaño para las bases de datos?**
R: SQLite puede manejar bases de datos grandes, pero recomendamos mantenerlas bajo 1 GB para mejor rendimiento.

### Rendimiento

**P: ¿Cuánta memoria RAM necesita la aplicación?**
R: Mínimo 512 MB, recomendado 1 GB o más para bases de datos grandes.

**P: ¿Cómo puedo mejorar el rendimiento?**
R:
- Cerrar pestañas no utilizadas
- Limpiar logs regularmente
- Optimizar bases de datos con VACUUM
- Usar perfiles específicos para cada proyecto

---

## 📞 Soporte y Contacto

### Recursos de Ayuda

- **Manual de Usuario**: Este documento
- **Documentación Técnica**: `docs/TECHNICAL.md`
- **Guía de Instalación**: `docs/INSTALLATION.md`
- **Ejemplos de Uso**: `examples/`

### Reportar Problemas

1. **Verificar FAQ**: Revisar preguntas frecuentes
2. **Buscar en Issues**: GitHub Issues del proyecto
3. **Crear nuevo Issue**: Con información detallada
4. **Incluir logs**: Adjuntar logs relevantes

### Información del Sistema

Para reportar problemas, incluye:

```bash
# Información del sistema
- SO: Windows 10 / macOS 12 / Ubuntu 20.04
- Versión de la aplicación: 1.0.0
- Arquitectura: x64 / arm64
- Memoria RAM: 8 GB

# Logs relevantes
- application.log (últimas 50 líneas)
- error.log (si existe)
- Pasos para reproducir el problema
```

---

**Versión del Manual**: 1.0.0
**Fecha de Actualización**: 26 de Agosto, 2025
**Aplicación**: Navegador de Pruebas Locales v1.0.0
