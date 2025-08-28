# Guía de Instalación - Navegador de Pruebas Locales

## 📋 Índice

1. [Requisitos del Sistema](#requisitos-del-sistema)
2. [Descarga](#descarga)
3. [Instalación por Plataforma](#instalación-por-plataforma)
4. [Verificación de Instalación](#verificación-de-instalación)
5. [Configuración Inicial](#configuración-inicial)
6. [Solución de Problemas](#solución-de-problemas)
7. [Desinstalación](#desinstalación)

## 💻 Requisitos del Sistema

### Windows

**Requisitos Mínimos:**
- Windows 10 versión 1903 (build 18362) o superior
- Arquitectura: x64 (64-bit)
- RAM: 512 MB disponible
- Espacio en disco: 100 MB
- WebView2 Runtime (se instala automáticamente)

**Requisitos Recomendados:**
- Windows 11 o Windows 10 versión 21H2
- RAM: 2 GB o más
- Espacio en disco: 500 MB
- SSD para mejor rendimiento

### macOS

**Requisitos Mínimos:**
- macOS 10.15 (Catalina) o superior
- Arquitectura: Intel x64 o Apple Silicon (M1/M2)
- RAM: 512 MB disponible
- Espacio en disco: 100 MB

**Requisitos Recomendados:**
- macOS 12 (Monterey) o superior
- RAM: 2 GB o más
- Espacio en disco: 500 MB

### Linux

**Distribuciones Soportadas:**
- Ubuntu 18.04 LTS o superior
- Debian 10 o superior
- Fedora 30 o superior
- CentOS 7 o superior
- openSUSE Leap 15.0 o superior
- Arch Linux (rolling release)

**Requisitos Mínimos:**
- Arquitectura: x64 (64-bit)
- RAM: 512 MB disponible
- Espacio en disco: 100 MB
- GTK 3.0 o superior
- WebKitGTK 2.28 o superior

**Dependencias requeridas:**
```bash
# Ubuntu/Debian
libwebkit2gtk-4.0-37, libgtk-3-0, libglib2.0-0

# Fedora/CentOS
webkit2gtk3, gtk3, glib2

# Arch Linux
webkit2gtk, gtk3, glib2
```

## 📥 Descarga

### Archivos Disponibles

Los siguientes archivos están disponibles para descarga:

#### Windows
- `navegador-pruebas-locales-installer.msi` - Instalador MSI (Recomendado)
- `navegador-pruebas-locales.exe` - Ejecutable portable
- `navegador-pruebas-locales-windows.zip` - Archivo comprimido

#### macOS
- `navegador-pruebas-locales-macos.dmg` - Imagen de disco (Recomendado)
- `navegador-pruebas-locales-macos.zip` - Archivo comprimido

#### Linux
- `navegador-pruebas-locales.AppImage` - AppImage universal (Recomendado)
- `navegador-pruebas-locales.deb` - Paquete Debian/Ubuntu
- `navegador-pruebas-locales.rpm` - Paquete Red Hat/Fedora
- `install.sh` - Script de instalación automática

### Verificación de Integridad

Todos los archivos incluyen checksums SHA256 para verificación:

```bash
# Verificar checksum
sha256sum navegador-pruebas-locales.AppImage
# Comparar con el valor en checksums.txt

# Windows
certUtil -hashfile navegador-pruebas-locales.exe SHA256

# macOS
shasum -a 256 navegador-pruebas-locales-macos.dmg
```

## 🚀 Instalación por Plataforma

### Windows

#### Método 1: Instalador MSI (Recomendado)

1. **Descargar** `navegador-pruebas-locales-installer.msi`

2. **Ejecutar como administrador**:
   - Clic derecho en el archivo MSI
   - Seleccionar "Ejecutar como administrador"

3. **Seguir el asistente de instalación**:
   - Aceptar términos de licencia
   - Seleccionar directorio de instalación (por defecto: `C:\Program Files\Navegador de Pruebas Locales`)
   - Elegir componentes a instalar
   - Crear accesos directos (Escritorio, Menú Inicio)

4. **Completar instalación**:
   - El instalador descargará e instalará WebView2 si es necesario
   - Se creará un acceso directo en el escritorio
   - La aplicación estará disponible en el Menú Inicio

#### Método 2: Ejecutable Portable

1. **Descargar** `navegador-pruebas-locales.exe`

2. **Crear carpeta de aplicación**:
   ```cmd
   mkdir "C:\PortableApps\NavegadorPruebas"
   ```

3. **Copiar ejecutable** a la carpeta creada

4. **Crear acceso directo** (opcional):
   - Clic derecho en el escritorio > Nuevo > Acceso directo
   - Ruta: `C:\PortableApps\NavegadorPruebas\navegador-pruebas-locales.exe`
   - Nombre: "Navegador de Pruebas Locales"

#### Método 3: Archivo ZIP

1. **Descargar** `navegador-pruebas-locales-windows.zip`

2. **Extraer** a una carpeta de su elección:
   ```cmd
   # Usando PowerShell
   Expand-Archive -Path navegador-pruebas-locales-windows.zip -DestinationPath "C:\NavegadorPruebas"
   ```

3. **Ejecutar** `navegador-pruebas-locales.exe` desde la carpeta extraída

### macOS

#### Método 1: Archivo DMG (Recomendado)

1. **Descargar** `navegador-pruebas-locales-macos.dmg`

2. **Montar la imagen de disco**:
   - Doble clic en el archivo DMG
   - Se abrirá una ventana del Finder

3. **Instalar la aplicación**:
   - Arrastrar "Navegador de Pruebas Locales.app" a la carpeta "Applications"
   - Esperar a que se complete la copia

4. **Ejecutar la aplicación**:
   - Abrir Launchpad o la carpeta Applications
   - Hacer clic en "Navegador de Pruebas Locales"

5. **Permitir ejecución** (primera vez):
   - Si aparece advertencia de seguridad:
   - Ir a Preferencias del Sistema > Seguridad y Privacidad
   - Hacer clic en "Abrir de todas formas"

#### Método 2: Archivo ZIP

1. **Descargar** `navegador-pruebas-locales-macos.zip`

2. **Extraer** el archivo:
   ```bash
   unzip navegador-pruebas-locales-macos.zip
   ```

3. **Mover a Applications**:
   ```bash
   mv "Navegador de Pruebas Locales.app" /Applications/
   ```

4. **Dar permisos de ejecución**:
   ```bash
   chmod +x "/Applications/Navegador de Pruebas Locales.app/Contents/MacOS/navegador-pruebas-locales"
   ```

### Linux

#### Método 1: Script de Instalación Automática (Recomendado)

1. **Descargar** todos los archivos de instalación

2. **Ejecutar script de instalación**:
   ```bash
   chmod +x install.sh
   ./install.sh
   ```

3. **El script detectará automáticamente**:
   - Distribución de Linux
   - Método de instalación apropiado
   - Instalará dependencias si es necesario

#### Método 2: AppImage (Universal)

1. **Descargar** `navegador-pruebas-locales.AppImage`

2. **Dar permisos de ejecución**:
   ```bash
   chmod +x navegador-pruebas-locales.AppImage
   ```

3. **Ejecutar directamente**:
   ```bash
   ./navegador-pruebas-locales.AppImage
   ```

4. **Integrar con el sistema** (opcional):
   ```bash
   # Mover a directorio de aplicaciones del usuario
   mkdir -p ~/.local/bin
   mv navegador-pruebas-locales.AppImage ~/.local/bin/

   # Crear archivo .desktop
   cat > ~/.local/share/applications/navegador-pruebas-locales.desktop << EOF
   [Desktop Entry]
   Name=Navegador de Pruebas Locales
   Comment=Navegador seguro para aplicaciones locales
   Exec=$HOME/.local/bin/navegador-pruebas-locales.AppImage
   Icon=navegador-pruebas-locales
   Terminal=false
   Type=Application
   Categories=Development;WebDevelopment;
   EOF
   ```

#### Método 3: Paquete DEB (Ubuntu/Debian)

1. **Instalar dependencias**:
   ```bash
   sudo apt update
   sudo apt install libwebkit2gtk-4.0-37 libgtk-3-0
   ```

2. **Instalar paquete**:
   ```bash
   sudo dpkg -i navegador-pruebas-locales.deb
   sudo apt-get install -f  # Resolver dependencias faltantes
   ```

3. **Verificar instalación**:
   ```bash
   which navegador-pruebas-locales
   navegador-pruebas-locales --version
   ```

#### Método 4: Paquete RPM (Fedora/CentOS)

1. **Instalar dependencias**:
   ```bash
   # Fedora
   sudo dnf install webkit2gtk3 gtk3

   # CentOS/RHEL
   sudo yum install webkit2gtk3 gtk3
   ```

2. **Instalar paquete**:
   ```bash
   # Fedora
   sudo dnf install navegador-pruebas-locales.rpm

   # CentOS/RHEL
   sudo yum install navegador-pruebas-locales.rpm

   # O usando rpm directamente
   sudo rpm -i navegador-pruebas-locales.rpm
   ```

## ✅ Verificación de Instalación

### Verificar que la aplicación se instaló correctamente

#### Windows
```cmd
# Verificar en Programas Instalados
Get-WmiObject -Class Win32_Product | Where-Object {$_.Name -like "*Navegador*"}

# O buscar ejecutable
where navegador-pruebas-locales
```

#### macOS
```bash
# Verificar en Applications
ls -la "/Applications/Navegador de Pruebas Locales.app"

# Verificar que se puede ejecutar
"/Applications/Navegador de Pruebas Locales.app/Contents/MacOS/navegador-pruebas-locales" --version
```

#### Linux
```bash
# Verificar instalación del paquete
which navegador-pruebas-locales

# Verificar versión
navegador-pruebas-locales --version

# Verificar archivo .desktop
ls ~/.local/share/applications/navegador-pruebas-locales.desktop
```

### Prueba de Funcionamiento

1. **Ejecutar la aplicación**
2. **Verificar que se abre la interfaz**
3. **Probar navegación a localhost**:
   - Ingresar `http://localhost:3000` en la barra de direcciones
   - Debería mostrar mensaje de "Conexión rechazada" (normal si no hay servidor)
4. **Verificar bloqueo de Internet**:
   - Ingresar `http://google.com`
   - Debería mostrar mensaje de bloqueo de seguridad

## ⚙️ Configuración Inicial

### Primera Ejecución

1. **Seleccionar idioma** (si está disponible)

2. **Elegir perfil inicial**:
   - **Desarrollador**: Para desarrollo web general
   - **Testing**: Para pruebas y QA
   - **Demostración**: Para presentaciones
   - **Personalizado**: Configuración manual

3. **Configurar directorio de datos**:
   - Aceptar ubicación por defecto
   - O seleccionar ubicación personalizada

4. **Configurar base de datos** (opcional):
   - Crear nueva base de datos SQLite
   - O conectar a base de datos existente

### Configuración Recomendada para Desarrollo

```json
{
  "profile": "developer",
  "security": {
    "allowed_ports": [3000, 3001, 5000, 8000, 8080, 9000],
    "strict_mode": false
  },
  "database": {
    "auto_connect": true,
    "default_connection": "development.sqlite"
  },
  "interface": {
    "theme": "dark",
    "show_dev_tools": true
  }
}
```

## 🔧 Solución de Problemas

### Problemas Comunes de Instalación

#### Windows: "No se puede instalar WebView2"

**Solución:**
1. Descargar WebView2 Runtime manualmente desde Microsoft
2. Instalar como administrador
3. Reiniciar el sistema
4. Reintentar instalación

#### macOS: "La aplicación no se puede abrir porque proviene de un desarrollador no identificado"

**Solución:**
1. Ir a Preferencias del Sistema > Seguridad y Privacidad
2. En la pestaña "General", hacer clic en "Abrir de todas formas"
3. O ejecutar: `sudo spctl --master-disable`

#### Linux: "Dependencias no satisfechas"

**Solución:**
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install -f
sudo apt install libwebkit2gtk-4.0-37 libgtk-3-0

# Fedora
sudo dnf install webkit2gtk3 gtk3

# Arch Linux
sudo pacman -S webkit2gtk gtk3
```

### Verificar Logs de Instalación

#### Windows
```cmd
# Logs del instalador MSI
%TEMP%\MSI*.log

# Logs de la aplicación
%APPDATA%\navegador-pruebas-locales\logs\
```

#### macOS
```bash
# Logs del sistema
/var/log/install.log

# Logs de la aplicación
~/Library/Logs/navegador-pruebas-locales/
```

#### Linux
```bash
# Logs del gestor de paquetes
/var/log/dpkg.log  # Debian/Ubuntu
/var/log/dnf.log   # Fedora

# Logs de la aplicación
~/.local/share/navegador-pruebas-locales/logs/
```

## 🗑️ Desinstalación

### Windows

#### Método 1: Panel de Control
1. Ir a Panel de Control > Programas y características
2. Buscar "Navegador de Pruebas Locales"
3. Hacer clic en "Desinstalar"
4. Seguir el asistente de desinstalación

#### Método 2: Configuración de Windows 10/11
1. Ir a Configuración > Aplicaciones
2. Buscar "Navegador de Pruebas Locales"
3. Hacer clic en "Desinstalar"

#### Método 3: Línea de comandos
```cmd
# Usando wmic
wmic product where name="Navegador de Pruebas Locales" call uninstall

# O usando PowerShell
Get-WmiObject -Class Win32_Product | Where-Object {$_.Name -eq "Navegador de Pruebas Locales"} | ForEach-Object {$_.Uninstall()}
```

### macOS

1. **Cerrar la aplicación** si está ejecutándose
2. **Mover a la Papelera**:
   ```bash
   mv "/Applications/Navegador de Pruebas Locales.app" ~/.Trash/
   ```
3. **Limpiar datos de usuario** (opcional):
   ```bash
   rm -rf "~/Library/Application Support/navegador-pruebas-locales"
   rm -rf "~/Library/Logs/navegador-pruebas-locales"
   rm -rf "~/Library/Preferences/com.navegador-pruebas-locales.plist"
   ```

### Linux

#### Paquete DEB
```bash
sudo apt remove navegador-pruebas-locales
# O para eliminar también archivos de configuración
sudo apt purge navegador-pruebas-locales
```

#### Paquete RPM
```bash
sudo dnf remove navegador-pruebas-locales
# O
sudo yum remove navegador-pruebas-locales
# O
sudo rpm -e navegador-pruebas-locales
```

#### AppImage
```bash
# Simplemente eliminar el archivo
rm ~/.local/bin/navegador-pruebas-locales.AppImage
rm ~/.local/share/applications/navegador-pruebas-locales.desktop
```

#### Limpiar datos de usuario (todas las instalaciones)
```bash
rm -rf ~/.config/navegador-pruebas-locales
rm -rf ~/.local/share/navegador-pruebas-locales
```

---

**Versión de la Guía**: 1.0.0  
**Fecha de Actualización**: 26 de Agosto, 2025  
**Aplicación**: Navegador de Pruebas Locales v1.0.0
