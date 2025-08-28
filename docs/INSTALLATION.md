# Guía de Instalación - Navegador de Pruebas Locales

Esta guía te ayudará a instalar y configurar el Navegador de Pruebas Locales en tu sistema.

## Tabla de Contenidos

- [Requisitos del Sistema](#requisitos-del-sistema)
- [Instalación Rápida](#instalación-rápida)
- [Instalación desde Código Fuente](#instalación-desde-código-fuente)
- [Instalación con Docker](#instalación-con-docker)
- [Configuración Inicial](#configuración-inicial)
- [Verificación de la Instalación](#verificación-de-la-instalación)
- [Solución de Problemas](#solución-de-problemas)

## Requisitos del Sistema

### Requisitos Mínimos

**Windows:**
- Windows 10 versión 1903 o superior
- 4 GB de RAM
- 500 MB de espacio libre en disco
- Resolución mínima: 1024x768

**macOS:**
- macOS 10.13 (High Sierra) o superior
- 4 GB de RAM
- 500 MB de espacio libre en disco
- Soporte para aplicaciones de 64 bits

**Linux:**
- Ubuntu 18.04 LTS o superior (o distribución equivalente)
- 4 GB de RAM
- 500 MB de espacio libre en disco
- X11 o Wayland
- GTK 3.0 o superior

### Requisitos Recomendados

- 8 GB de RAM o más
- 2 GB de espacio libre en disco
- Resolución: 1920x1080 o superior
- Conexión a internet (para actualizaciones)

### Dependencias de Desarrollo (solo si compilas desde código fuente)

- **Node.js** 18.0 o superior
- **npm** 8.0 o superior
- **Rust** 1.70 o superior
- **Cargo** (incluido con Rust)

## Instalación Rápida

### Windows

1. **Descargar el instalador:**
   ```
   https://github.com/navegador-team/navegador-pruebas-locales/releases/latest/download/navegador-pruebas-locales_x64_setup.exe
   ```

2. **Ejecutar el instalador:**
   - Hacer doble clic en el archivo descargado
   - Seguir las instrucciones del asistente de instalación
   - Aceptar los términos de licencia
   - Elegir la ubicación de instalación (opcional)
   - Completar la instalación

3. **Iniciar la aplicación:**
   - Buscar "Navegador de Pruebas Locales" en el menú Inicio
   - O usar el acceso directo del escritorio

### macOS

1. **Descargar el archivo DMG:**
   ```
   https://github.com/navegador-team/navegador-pruebas-locales/releases/latest/download/navegador-pruebas-locales_x64.dmg
   ```

2. **Instalar la aplicación:**
   - Abrir el archivo DMG descargado
   - Arrastrar la aplicación a la carpeta Applications
   - Expulsar el volumen DMG

3. **Iniciar la aplicación:**
   - Abrir Launchpad o Applications
   - Buscar "Navegador de Pruebas Locales"
   - La primera vez, hacer clic derecho → Abrir (debido a Gatekeeper)

### Linux

#### Ubuntu/Debian (DEB)

1. **Descargar el paquete DEB:**
   ```bash
   wget https://github.com/navegador-team/navegador-pruebas-locales/releases/latest/download/navegador-pruebas-locales_amd64.deb
   ```

2. **Instalar el paquete:**
   ```bash
   sudo dpkg -i navegador-pruebas-locales_amd64.deb
   sudo apt-get install -f  # Resolver dependencias si es necesario
   ```

3. **Iniciar la aplicación:**
   ```bash
   navegador-pruebas-locales
   ```

#### Otras distribuciones (AppImage)

1. **Descargar AppImage:**
   ```bash
   wget https://github.com/navegador-team/navegador-pruebas-locales/releases/latest/download/navegador-pruebas-locales_x86_64.AppImage
   ```

2. **Hacer ejecutable:**
   ```bash
   chmod +x navegador-pruebas-locales_x86_64.AppImage
   ```

3. **Ejecutar:**
   ```bash
   ./navegador-pruebas-locales_x86_64.AppImage
   ```

## Instalación desde Código Fuente

### Prerrequisitos

1. **Instalar Node.js:**
   ```bash
   # Ubuntu/Debian
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   
   # macOS (con Homebrew)
   brew install node
   
   # Windows (descargar desde nodejs.org)
   ```

2. **Instalar Rust:**
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   source ~/.cargo/env
   ```

3. **Instalar dependencias del sistema (Linux):**
   ```bash
   # Ubuntu/Debian
   sudo apt update
   sudo apt install -y libwebkit2gtk-4.0-dev \
       build-essential \
       curl \
       wget \
       libssl-dev \
       libgtk-3-dev \
       libayatana-appindicator3-dev \
       librsvg2-dev
   ```

### Compilación

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/navegador-team/navegador-pruebas-locales.git
   cd navegador-pruebas-locales
   ```

2. **Instalar dependencias de Node.js:**
   ```bash
   npm install
   ```

3. **Compilar la aplicación:**
   ```bash
   npm run tauri build
   ```

4. **Encontrar el ejecutable:**
   - **Windows:** `src-tauri/target/release/navegador-de-pruebas-locales.exe`
   - **macOS:** `src-tauri/target/release/bundle/macos/Navegador de Pruebas Locales.app`
   - **Linux:** `src-tauri/target/release/navegador-de-pruebas-locales`

## Instalación con Docker

### Desarrollo

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/navegador-team/navegador-pruebas-locales.git
   cd navegador-pruebas-locales
   ```

2. **Construir y ejecutar con Docker Compose:**
   ```bash
   docker-compose up --build navegador-dev
   ```

3. **Acceder a la aplicación:**
   - Abrir navegador web en `http://localhost:3000`

### Producción

1. **Construir imagen Docker:**
   ```bash
   docker build -t navegador-pruebas-locales .
   ```

2. **Ejecutar contenedor:**
   ```bash
   docker run -d \
     --name navegador-local \
     -p 3000:3000 \
     -v navegador_data:/app/data \
     navegador-pruebas-locales
   ```

## Configuración Inicial

### Primera Ejecución

1. **Configuración de Seguridad:**
   - La aplicación solicitará configurar las políticas de seguridad
   - Recomendado: Mantener configuración por defecto (solo localhost)

2. **Directorio de Trabajo:**
   - Seleccionar directorio por defecto para proyectos
   - Recomendado: `~/Documents/NavegadorLocal` o `C:\Users\[Usuario]\Documents\NavegadorLocal`

3. **Configuración de Base de Datos:**
   - Configurar conexiones de base de datos si es necesario
   - SQLite está habilitado por defecto

### Configuración Avanzada

#### Archivo de Configuración

Crear archivo `~/.navegador-local/config.json`:

```json
{
  "security": {
    "allowedHosts": ["localhost", "127.0.0.1"],
    "allowedPorts": [3000, 8000, 8080, 8888, 9000],
    "strictMode": true
  },
  "ui": {
    "theme": "dark",
    "language": "es",
    "fontSize": 14
  },
  "development": {
    "autoReload": true,
    "showDevTools": true,
    "logLevel": "info"
  },
  "database": {
    "defaultType": "sqlite",
    "connectionTimeout": 30000,
    "queryTimeout": 60000
  }
}
```

#### Variables de Entorno

```bash
# Configuración de logging
export RUST_LOG=info
export NAVEGADOR_LOG_LEVEL=info

# Configuración de directorios
export NAVEGADOR_DATA_DIR=~/.navegador-local/data
export NAVEGADOR_CONFIG_DIR=~/.navegador-local/config

# Configuración de desarrollo
export NAVEGADOR_DEV_MODE=false
export NAVEGADOR_HOT_RELOAD=false
```

## Verificación de la Instalación

### Verificación Básica

1. **Iniciar la aplicación**
2. **Verificar que se abre la ventana principal**
3. **Navegar a `http://localhost:3000` (si tienes un servidor local)**
4. **Verificar que las herramientas de desarrollo funcionan**

### Verificación Avanzada

```bash
# Verificar versión
navegador-pruebas-locales --version

# Verificar configuración
navegador-pruebas-locales --check-config

# Ejecutar diagnósticos
navegador-pruebas-locales --diagnostics
```

### Pruebas de Funcionalidad

1. **Navegación:**
   - Crear nueva pestaña
   - Navegar a diferentes URLs locales
   - Usar botones de navegación (atrás, adelante, recargar)

2. **Herramientas de Desarrollo:**
   - Abrir consola de desarrollador
   - Inspeccionar elementos
   - Ver logs de red

3. **Sistema de Archivos:**
   - Abrir archivo local
   - Editar y guardar archivo
   - Crear nuevo archivo

4. **Base de Datos:**
   - Conectar a base de datos SQLite
   - Ejecutar consulta simple
   - Ver esquema de tabla

## Solución de Problemas

### Problemas Comunes

#### La aplicación no inicia

**Windows:**
```cmd
# Verificar dependencias
dism /online /get-features | findstr "WebView"

# Instalar WebView2 si es necesario
# Descargar desde: https://developer.microsoft.com/microsoft-edge/webview2/
```

**Linux:**
```bash
# Verificar dependencias
ldd navegador-de-pruebas-locales

# Instalar dependencias faltantes
sudo apt install libwebkit2gtk-4.0-37 libgtk-3-0
```

**macOS:**
```bash
# Verificar permisos de seguridad
spctl --assess --verbose navegador-de-pruebas-locales.app

# Permitir aplicación no firmada
sudo spctl --master-disable
```

#### Error de conexión a base de datos

1. **Verificar que la base de datos esté ejecutándose**
2. **Verificar credenciales de conexión**
3. **Verificar que el puerto esté disponible**
4. **Revisar logs de la aplicación**

#### Problemas de rendimiento

1. **Verificar uso de memoria:**
   ```bash
   # Linux/macOS
   ps aux | grep navegador
   
   # Windows
   tasklist | findstr navegador
   ```

2. **Limpiar caché:**
   - Ir a Configuración → Avanzado → Limpiar Caché
   - O eliminar directorio `~/.navegador-local/cache`

3. **Verificar espacio en disco:**
   ```bash
   df -h  # Linux/macOS
   dir    # Windows
   ```

### Logs y Diagnósticos

#### Ubicación de Logs

- **Windows:** `%APPDATA%\navegador-local\logs\`
- **macOS:** `~/Library/Application Support/navegador-local/logs/`
- **Linux:** `~/.local/share/navegador-local/logs/`

#### Habilitar Logging Detallado

```bash
# Variable de entorno
export RUST_LOG=debug

# O en archivo de configuración
{
  "logging": {
    "level": "debug",
    "file": true,
    "console": true
  }
}
```

### Obtener Ayuda

1. **Documentación:** [docs/README.md](README.md)
2. **Issues:** [GitHub Issues](https://github.com/navegador-team/navegador-pruebas-locales/issues)
3. **Discusiones:** [GitHub Discussions](https://github.com/navegador-team/navegador-pruebas-locales/discussions)
4. **Email:** support@navegador-team.com

### Desinstalación

#### Windows
- Panel de Control → Programas → Desinstalar "Navegador de Pruebas Locales"
- O usar el desinstalador en el directorio de instalación

#### macOS
- Mover la aplicación a la Papelera desde Applications
- Eliminar datos: `~/Library/Application Support/navegador-local`

#### Linux
```bash
# Si se instaló con DEB
sudo apt remove navegador-pruebas-locales

# Si se usó AppImage
rm navegador-pruebas-locales_x86_64.AppImage

# Eliminar datos de usuario
rm -rf ~/.local/share/navegador-local
rm -rf ~/.config/navegador-local
```
