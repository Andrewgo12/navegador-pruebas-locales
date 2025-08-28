#!/bin/bash
# Script de Build para Linux - Navegador de Pruebas Locales
# Bash script para compilar y empaquetar la aplicación para Linux

set -e  # Salir en caso de error

# Configuración por defecto
BUILD_TYPE="release"
ARCHITECTURE="x86_64"
CREATE_APPIMAGE=false
CREATE_DEB=false
CREATE_RPM=false
CREATE_FLATPAK=false
OUTPUT_DIR="dist/linux"

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Función para mostrar ayuda
show_help() {
    echo "Script de Build para Linux - Navegador de Pruebas Locales"
    echo ""
    echo "Uso: $0 [opciones]"
    echo ""
    echo "Opciones:"
    echo "  -t, --type TYPE          Tipo de build (debug|release) [default: release]"
    echo "  -a, --arch ARCH          Arquitectura (x86_64|aarch64|armv7) [default: x86_64]"
    echo "  --appimage               Crear AppImage"
    echo "  --deb                    Crear paquete DEB"
    echo "  --rpm                    Crear paquete RPM"
    echo "  --flatpak                Crear paquete Flatpak"
    echo "  -o, --output DIR         Directorio de salida [default: dist/linux]"
    echo "  -h, --help               Mostrar esta ayuda"
    echo ""
    echo "Ejemplos:"
    echo "  $0 --type release --arch x86_64 --appimage --deb"
    echo "  $0 -t debug -a aarch64 --appimage"
}

# Procesar argumentos de línea de comandos
while [[ $# -gt 0 ]]; do
    case $1 in
        -t|--type)
            BUILD_TYPE="$2"
            shift 2
            ;;
        -a|--arch)
            ARCHITECTURE="$2"
            shift 2
            ;;
        --appimage)
            CREATE_APPIMAGE=true
            shift
            ;;
        --deb)
            CREATE_DEB=true
            shift
            ;;
        --rpm)
            CREATE_RPM=true
            shift
            ;;
        --flatpak)
            CREATE_FLATPAK=true
            shift
            ;;
        -o|--output)
            OUTPUT_DIR="$2"
            shift 2
            ;;
        -h|--help)
            show_help
            exit 0
            ;;
        *)
            echo "Opción desconocida: $1"
            show_help
            exit 1
            ;;
    esac
done

# Directorios
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TAURI_DIR="$PROJECT_ROOT/src-tauri"
DIST_DIR="$PROJECT_ROOT/$OUTPUT_DIR"

echo -e "${GREEN}🚀 Iniciando build para Linux${NC}"
echo -e "${CYAN}Tipo de build: $BUILD_TYPE${NC}"
echo -e "${CYAN}Arquitectura: $ARCHITECTURE${NC}"
echo -e "${CYAN}Directorio de salida: $DIST_DIR${NC}"

# Verificar prerrequisitos
check_prerequisites() {
    echo -e "${YELLOW}🔍 Verificando prerrequisitos...${NC}"
    
    # Verificar que estamos en Linux
    if [[ "$OSTYPE" != "linux-gnu"* ]]; then
        echo -e "${RED}❌ Este script debe ejecutarse en Linux${NC}"
        exit 1
    fi
    
    # Verificar Rust
    if ! command -v rustc &> /dev/null; then
        echo -e "${RED}❌ Rust no está instalado. Instala desde https://rustup.rs/${NC}"
        exit 1
    fi
    
    # Verificar Cargo
    if ! command -v cargo &> /dev/null; then
        echo -e "${RED}❌ Cargo no está disponible${NC}"
        exit 1
    fi
    
    # Verificar Node.js
    if ! command -v node &> /dev/null; then
        echo -e "${RED}❌ Node.js no está instalado${NC}"
        exit 1
    fi
    
    # Verificar npm
    if ! command -v npm &> /dev/null; then
        echo -e "${RED}❌ npm no está disponible${NC}"
        exit 1
    fi
    
    # Verificar dependencias del sistema para Tauri
    check_system_dependencies
    
    echo -e "${GREEN}✅ Prerrequisitos verificados${NC}"
}

# Verificar dependencias del sistema
check_system_dependencies() {
    echo "Verificando dependencias del sistema..."
    
    # Lista de dependencias requeridas
    REQUIRED_PACKAGES=(
        "build-essential"
        "libwebkit2gtk-4.0-dev"
        "libssl-dev"
        "libgtk-3-dev"
        "libayatana-appindicator3-dev"
        "librsvg2-dev"
    )
    
    MISSING_PACKAGES=()
    
    for package in "${REQUIRED_PACKAGES[@]}"; do
        if ! dpkg -l | grep -q "^ii  $package "; then
            MISSING_PACKAGES+=("$package")
        fi
    done
    
    if [[ ${#MISSING_PACKAGES[@]} -gt 0 ]]; then
        echo -e "${YELLOW}⚠️ Faltan dependencias del sistema:${NC}"
        printf '%s\n' "${MISSING_PACKAGES[@]}"
        echo ""
        echo "Instala con:"
        echo "sudo apt update && sudo apt install ${MISSING_PACKAGES[*]}"
        echo ""
        read -p "¿Quieres instalar automáticamente? (y/N): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            sudo apt update && sudo apt install "${MISSING_PACKAGES[@]}"
        else
            echo -e "${RED}❌ Dependencias requeridas no instaladas${NC}"
            exit 1
        fi
    fi
}

# Limpiar builds anteriores
clean_previous_builds() {
    echo -e "${YELLOW}🧹 Limpiando builds anteriores...${NC}"
    
    if [[ -d "$DIST_DIR" ]]; then
        rm -rf "$DIST_DIR"
    fi
    
    TAURI_TARGET_DIR="$TAURI_DIR/target"
    if [[ -d "$TAURI_TARGET_DIR" ]]; then
        echo "Limpiando directorio target de Tauri..."
        rm -rf "$TAURI_TARGET_DIR"
    fi
    
    echo -e "${GREEN}✅ Limpieza completada${NC}"
}

# Instalar dependencias
install_dependencies() {
    echo -e "${YELLOW}📦 Instalando dependencias...${NC}"
    
    # Instalar dependencias de Node.js
    cd "$PROJECT_ROOT"
    npm install
    echo -e "${GREEN}✅ Dependencias de Node.js instaladas${NC}"
    
    # Instalar dependencias de Rust
    cd "$TAURI_DIR"
    cargo fetch
    echo -e "${GREEN}✅ Dependencias de Rust instaladas${NC}"
}

# Configurar target de Rust para Linux
setup_rust_target() {
    echo -e "${YELLOW}🎯 Configurando target de Rust...${NC}"
    
    case "$ARCHITECTURE" in
        "x86_64")
            RUST_TARGET="x86_64-unknown-linux-gnu"
            ;;
        "aarch64"|"arm64")
            RUST_TARGET="aarch64-unknown-linux-gnu"
            ;;
        "armv7")
            RUST_TARGET="armv7-unknown-linux-gnueabihf"
            ;;
        *)
            echo -e "${RED}❌ Arquitectura no soportada: $ARCHITECTURE${NC}"
            exit 1
            ;;
    esac
    
    echo "Target: $RUST_TARGET"
    rustup target add "$RUST_TARGET"
    
    echo -e "${GREEN}✅ Target configurado${NC}"
}

# Compilar aplicación
build_application() {
    echo -e "${YELLOW}🔨 Compilando aplicación...${NC}"
    
    cd "$TAURI_DIR"
    
    BUILD_ARGS=()
    
    if [[ "$BUILD_TYPE" == "release" ]]; then
        BUILD_ARGS+=("--release")
    fi
    
    BUILD_ARGS+=("--target" "$RUST_TARGET")
    
    echo "Ejecutando: cargo tauri build ${BUILD_ARGS[*]}"
    cargo tauri build "${BUILD_ARGS[@]}"
    
    if [[ $? -ne 0 ]]; then
        echo -e "${RED}❌ Error en la compilación${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Compilación exitosa${NC}"
}

# Copiar archivos de distribución
copy_distribution_files() {
    echo -e "${YELLOW}📁 Copiando archivos de distribución...${NC}"
    
    # Crear directorio de distribución
    mkdir -p "$DIST_DIR"
    
    # Determinar directorio de build
    BUILD_DIR="$TAURI_DIR/target/$RUST_TARGET"
    
    if [[ "$BUILD_TYPE" == "release" ]]; then
        BUILD_DIR="$BUILD_DIR/release"
    else
        BUILD_DIR="$BUILD_DIR/debug"
    fi
    
    # Buscar ejecutable principal
    BINARY_NAME="navegador-pruebas-locales"
    BINARY_PATH="$BUILD_DIR/$BINARY_NAME"
    
    if [[ ! -f "$BINARY_PATH" ]]; then
        # Buscar con nombre alternativo
        BINARY_PATH=$(find "$BUILD_DIR" -type f -executable | head -n 1)
        if [[ -z "$BINARY_PATH" ]]; then
            echo -e "${RED}❌ No se encontró el binario compilado${NC}"
            exit 1
        fi
        BINARY_NAME=$(basename "$BINARY_PATH")
    fi
    
    # Copiar binario
    DEST_BINARY_PATH="$DIST_DIR/$BINARY_NAME"
    cp "$BINARY_PATH" "$DEST_BINARY_PATH"
    chmod +x "$DEST_BINARY_PATH"
    echo -e "${GREEN}Binario copiado: $DEST_BINARY_PATH${NC}"
    
    # Copiar archivos adicionales
    ADDITIONAL_FILES=("README.md" "LICENSE" "CHANGELOG.md")
    
    for FILE in "${ADDITIONAL_FILES[@]}"; do
        SOURCE_PATH="$PROJECT_ROOT/$FILE"
        if [[ -f "$SOURCE_PATH" ]]; then
            DEST_PATH="$DIST_DIR/$FILE"
            cp "$SOURCE_PATH" "$DEST_PATH"
            echo "Archivo copiado: $FILE"
        fi
    done
    
    # Copiar recursos
    RESOURCES_DIR="$PROJECT_ROOT/src/assets"
    if [[ -d "$RESOURCES_DIR" ]]; then
        DEST_RESOURCES_DIR="$DIST_DIR/assets"
        cp -R "$RESOURCES_DIR" "$DEST_RESOURCES_DIR"
        echo "Recursos copiados"
    fi
    
    # Crear archivo .desktop
    create_desktop_file
    
    echo -e "${GREEN}✅ Archivos de distribución copiados${NC}"
    echo "$DEST_BINARY_PATH"  # Retornar path del binario
}

# Crear archivo .desktop
create_desktop_file() {
    DESKTOP_FILE="$DIST_DIR/navegador-pruebas-locales.desktop"
    
    cat > "$DESKTOP_FILE" << EOF
[Desktop Entry]
Name=Navegador de Pruebas Locales
Comment=Navegador seguro para desarrollo local y bases de datos
Exec=navegador-pruebas-locales
Icon=navegador-pruebas-locales
Terminal=false
Type=Application
Categories=Development;Database;
StartupWMClass=navegador-pruebas-locales
EOF
    
    echo "Archivo .desktop creado"
}

# Crear AppImage
create_appimage() {
    local BINARY_PATH="$1"
    
    if [[ "$CREATE_APPIMAGE" != true ]]; then
        return
    fi
    
    echo -e "${YELLOW}📦 Creando AppImage...${NC}"
    
    # Verificar herramientas de AppImage
    if ! command -v appimagetool &> /dev/null; then
        echo "Descargando appimagetool..."
        wget -O appimagetool "https://github.com/AppImage/AppImageKit/releases/download/continuous/appimagetool-x86_64.AppImage"
        chmod +x appimagetool
    fi
    
    # Crear estructura AppDir
    APPDIR="$DIST_DIR/AppDir"
    mkdir -p "$APPDIR/usr/bin"
    mkdir -p "$APPDIR/usr/share/applications"
    mkdir -p "$APPDIR/usr/share/icons/hicolor/256x256/apps"
    
    # Copiar binario
    cp "$BINARY_PATH" "$APPDIR/usr/bin/"
    
    # Copiar archivo .desktop
    cp "$DIST_DIR/navegador-pruebas-locales.desktop" "$APPDIR/"
    cp "$DIST_DIR/navegador-pruebas-locales.desktop" "$APPDIR/usr/share/applications/"
    
    # Crear icono (placeholder)
    if [[ -f "$PROJECT_ROOT/src/assets/icon.png" ]]; then
        cp "$PROJECT_ROOT/src/assets/icon.png" "$APPDIR/navegador-pruebas-locales.png"
        cp "$PROJECT_ROOT/src/assets/icon.png" "$APPDIR/usr/share/icons/hicolor/256x256/apps/navegador-pruebas-locales.png"
    else
        # Crear icono placeholder
        convert -size 256x256 xc:blue "$APPDIR/navegador-pruebas-locales.png" 2>/dev/null || touch "$APPDIR/navegador-pruebas-locales.png"
    fi
    
    # Crear AppRun
    cat > "$APPDIR/AppRun" << 'EOF'
#!/bin/bash
HERE="$(dirname "$(readlink -f "${0}")")"
exec "${HERE}/usr/bin/navegador-pruebas-locales" "$@"
EOF
    chmod +x "$APPDIR/AppRun"
    
    # Crear AppImage
    APPIMAGE_PATH="$DIST_DIR/Navegador-de-Pruebas-Locales-$ARCHITECTURE.AppImage"
    ./appimagetool "$APPDIR" "$APPIMAGE_PATH"
    
    # Limpiar
    rm -rf "$APPDIR"
    
    echo -e "${GREEN}✅ AppImage creado: $APPIMAGE_PATH${NC}"
}

# Crear paquete DEB
create_deb_package() {
    local BINARY_PATH="$1"
    
    if [[ "$CREATE_DEB" != true ]]; then
        return
    fi
    
    echo -e "${YELLOW}📦 Creando paquete DEB...${NC}"
    
    # Verificar fpm
    if ! command -v fpm &> /dev/null; then
        echo "Instalando fpm..."
        sudo gem install fpm
    fi
    
    DEB_PATH="$DIST_DIR/navegador-pruebas-locales_1.0.0_$ARCHITECTURE.deb"
    
    fpm -s dir -t deb \
        --name "navegador-pruebas-locales" \
        --version "1.0.0" \
        --architecture "$ARCHITECTURE" \
        --description "Navegador seguro para desarrollo local y bases de datos" \
        --maintainer "Tu Empresa <contacto@tuempresa.com>" \
        --url "https://github.com/tu-usuario/navegador-pruebas-locales" \
        --license "MIT" \
        --depends "libwebkit2gtk-4.0-37" \
        --depends "libgtk-3-0" \
        --package "$DEB_PATH" \
        "$BINARY_PATH=/usr/bin/navegador-pruebas-locales" \
        "$DIST_DIR/navegador-pruebas-locales.desktop=/usr/share/applications/"
    
    echo -e "${GREEN}✅ Paquete DEB creado: $DEB_PATH${NC}"
}

# Crear paquete RPM
create_rpm_package() {
    local BINARY_PATH="$1"
    
    if [[ "$CREATE_RPM" != true ]]; then
        return
    fi
    
    echo -e "${YELLOW}📦 Creando paquete RPM...${NC}"
    
    # Verificar fpm
    if ! command -v fpm &> /dev/null; then
        echo "Instalando fpm..."
        sudo gem install fpm
    fi
    
    RPM_PATH="$DIST_DIR/navegador-pruebas-locales-1.0.0-1.$ARCHITECTURE.rpm"
    
    fpm -s dir -t rpm \
        --name "navegador-pruebas-locales" \
        --version "1.0.0" \
        --architecture "$ARCHITECTURE" \
        --description "Navegador seguro para desarrollo local y bases de datos" \
        --maintainer "Tu Empresa <contacto@tuempresa.com>" \
        --url "https://github.com/tu-usuario/navegador-pruebas-locales" \
        --license "MIT" \
        --depends "webkit2gtk3" \
        --depends "gtk3" \
        --package "$RPM_PATH" \
        "$BINARY_PATH=/usr/bin/navegador-pruebas-locales" \
        "$DIST_DIR/navegador-pruebas-locales.desktop=/usr/share/applications/"
    
    echo -e "${GREEN}✅ Paquete RPM creado: $RPM_PATH${NC}"
}

# Generar información de build
generate_build_info() {
    echo -e "${YELLOW}📋 Generando información de build...${NC}"
    
    BUILD_INFO_PATH="$DIST_DIR/build-info.json"
    
    cat > "$BUILD_INFO_PATH" << EOF
{
    "timestamp": "$(date -u +"%Y-%m-%d %H:%M:%S")",
    "version": "1.0.0",
    "build_type": "$BUILD_TYPE",
    "architecture": "$ARCHITECTURE",
    "platform": "linux",
    "rust_version": "$(rustc --version)",
    "node_version": "$(node --version)",
    "gcc_version": "$(gcc --version | head -n 1)",
    "commit_hash": "$(git rev-parse HEAD 2>/dev/null || echo 'unknown')",
    "packages": {
        "appimage": $CREATE_APPIMAGE,
        "deb": $CREATE_DEB,
        "rpm": $CREATE_RPM,
        "flatpak": $CREATE_FLATPAK
    }
}
EOF
    
    echo -e "${GREEN}✅ Información de build guardada${NC}"
}

# Función principal
main() {
    local START_TIME=$(date +%s)
    
    check_prerequisites
    clean_previous_builds
    install_dependencies
    setup_rust_target
    build_application
    
    BINARY_PATH=$(copy_distribution_files)
    create_appimage "$BINARY_PATH"
    create_deb_package "$BINARY_PATH"
    create_rpm_package "$BINARY_PATH"
    create_checksums
    create_install_script
    generate_build_info

    local END_TIME=$(date +%s)
    local DURATION=$((END_TIME - START_TIME))
    local MINUTES=$((DURATION / 60))
    local SECONDS=$((DURATION % 60))

    echo ""
    echo -e "${GREEN}🎉 Build de Linux completado exitosamente!${NC}"
    echo -e "${CYAN}Tiempo total: ${MINUTES}:$(printf "%02d" $SECONDS)${NC}"
    echo -e "${CYAN}Archivos generados en: $DIST_DIR${NC}"

    # Mostrar resumen detallado
    show_build_summary
}

# Crear checksums para verificación
create_checksums() {
    echo -e "${YELLOW}🔐 Generando checksums...${NC}"

    local checksums_file="$DIST_DIR/checksums.txt"

    echo "# Checksums SHA256 para Navegador de Pruebas Locales v1.0.0" > "$checksums_file"
    echo "# Generado el: $(date)" >> "$checksums_file"
    echo "# Plataforma: Linux $ARCHITECTURE" >> "$checksums_file"
    echo "" >> "$checksums_file"

    for file in "$DIST_DIR"/*.{AppImage,deb,rpm,tar.gz} 2>/dev/null; do
        if [[ -f "$file" ]]; then
            local checksum=$(sha256sum "$file" | cut -d' ' -f1)
            local filename=$(basename "$file")
            echo "$checksum  $filename" >> "$checksums_file"
            echo -e "   ✓ $filename: ${checksum:0:16}..."
        fi
    done

    echo -e "${GREEN}✅ Checksums guardados en: $checksums_file${NC}"
}

# Crear paquete Snap (opcional)
create_snap_package() {
    local BINARY_PATH="$1"

    if ! command -v snapcraft &> /dev/null; then
        echo -e "${YELLOW}⚠️ snapcraft no está instalado. Saltando creación de Snap.${NC}"
        return
    fi

    echo -e "${YELLOW}📦 Creando paquete Snap...${NC}"

    local snap_dir="$DIST_DIR/snap"
    mkdir -p "$snap_dir"

    # Crear snapcraft.yaml
    cat > "$snap_dir/snapcraft.yaml" << EOF
name: navegador-pruebas-locales
version: '1.0.0'
summary: Navegador seguro para aplicaciones locales
description: |
  Navegador especializado para desarrollo y testing de aplicaciones web locales.
  Incluye base de datos SQLite integrada, editor SQL avanzado y sistema de seguridad
  que bloquea completamente el acceso a Internet.

grade: stable
confinement: strict
base: core20

apps:
  navegador-pruebas-locales:
    command: bin/navegador-pruebas-locales
    desktop: share/applications/navegador-pruebas-locales.desktop
    plugs:
      - home
      - desktop
      - desktop-legacy
      - wayland
      - x11
      - opengl
      - network-bind

parts:
  navegador-pruebas-locales:
    plugin: dump
    source: .
    organize:
      navegador-pruebas-locales: bin/navegador-pruebas-locales
      navegador-pruebas-locales.desktop: share/applications/navegador-pruebas-locales.desktop
EOF

    # Copiar archivos necesarios
    cp "$BINARY_PATH" "$snap_dir/navegador-pruebas-locales"
    cp "$DIST_DIR/navegador-pruebas-locales.desktop" "$snap_dir/" 2>/dev/null || true

    # Construir Snap
    cd "$snap_dir"
    snapcraft --destructive-mode

    # Mover Snap al directorio de distribución
    mv *.snap "$DIST_DIR/"
    cd - > /dev/null

    # Limpiar directorio temporal
    rm -rf "$snap_dir"

    echo -e "${GREEN}✅ Paquete Snap creado${NC}"
}

# Crear archivo de instalación universal
create_install_script() {
    echo -e "${YELLOW}📝 Creando script de instalación...${NC}"

    local install_script="$DIST_DIR/install.sh"

    cat > "$install_script" << 'EOF'
#!/bin/bash
# Script de instalación para Navegador de Pruebas Locales
# Detecta automáticamente el sistema y usa el método de instalación apropiado

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}Navegador de Pruebas Locales - Instalador${NC}"
echo -e "${CYAN}=========================================${NC}"

# Detectar distribución
if [[ -f /etc/os-release ]]; then
    . /etc/os-release
    DISTRO=$ID
    VERSION=$VERSION_ID
else
    echo -e "${RED}❌ No se pudo detectar la distribución de Linux${NC}"
    exit 1
fi

echo -e "${YELLOW}📋 Sistema detectado: $PRETTY_NAME${NC}"

# Función para instalar AppImage
install_appimage() {
    echo -e "${YELLOW}📦 Instalando AppImage...${NC}"

    local appimage_file=$(ls *.AppImage 2>/dev/null | head -n1)
    if [[ -z "$appimage_file" ]]; then
        echo -e "${RED}❌ No se encontró archivo AppImage${NC}"
        return 1
    fi

    # Crear directorio de aplicaciones del usuario
    mkdir -p "$HOME/.local/bin"
    mkdir -p "$HOME/.local/share/applications"

    # Copiar AppImage
    cp "$appimage_file" "$HOME/.local/bin/navegador-pruebas-locales"
    chmod +x "$HOME/.local/bin/navegador-pruebas-locales"

    # Crear archivo .desktop
    cat > "$HOME/.local/share/applications/navegador-pruebas-locales.desktop" << DESKTOP_EOF
[Desktop Entry]
Name=Navegador de Pruebas Locales
Comment=Navegador seguro para aplicaciones locales
Exec=$HOME/.local/bin/navegador-pruebas-locales
Icon=navegador-pruebas-locales
Terminal=false
Type=Application
Categories=Development;WebDevelopment;
DESKTOP_EOF

    echo -e "${GREEN}✅ AppImage instalado en $HOME/.local/bin/${NC}"
    echo -e "${GREEN}✅ Acceso directo creado${NC}"
}

# Función para instalar DEB
install_deb() {
    echo -e "${YELLOW}📦 Instalando paquete DEB...${NC}"

    local deb_file=$(ls *.deb 2>/dev/null | head -n1)
    if [[ -z "$deb_file" ]]; then
        echo -e "${RED}❌ No se encontró archivo DEB${NC}"
        return 1
    fi

    if command -v apt &> /dev/null; then
        sudo apt install -y "./$deb_file"
    elif command -v dpkg &> /dev/null; then
        sudo dpkg -i "$deb_file"
        sudo apt-get install -f  # Resolver dependencias
    else
        echo -e "${RED}❌ No se encontró gestor de paquetes DEB${NC}"
        return 1
    fi

    echo -e "${GREEN}✅ Paquete DEB instalado${NC}"
}

# Función para instalar RPM
install_rpm() {
    echo -e "${YELLOW}📦 Instalando paquete RPM...${NC}"

    local rpm_file=$(ls *.rpm 2>/dev/null | head -n1)
    if [[ -z "$rpm_file" ]]; then
        echo -e "${RED}❌ No se encontró archivo RPM${NC}"
        return 1
    fi

    if command -v dnf &> /dev/null; then
        sudo dnf install -y "$rpm_file"
    elif command -v yum &> /dev/null; then
        sudo yum install -y "$rpm_file"
    elif command -v rpm &> /dev/null; then
        sudo rpm -i "$rpm_file"
    else
        echo -e "${RED}❌ No se encontró gestor de paquetes RPM${NC}"
        return 1
    fi

    echo -e "${GREEN}✅ Paquete RPM instalado${NC}"
}

# Seleccionar método de instalación basado en la distribución
case $DISTRO in
    ubuntu|debian|linuxmint)
        if install_deb; then
            echo -e "${GREEN}🎉 Instalación completada${NC}"
        else
            echo -e "${YELLOW}Intentando con AppImage...${NC}"
            install_appimage
        fi
        ;;
    fedora|centos|rhel|opensuse*)
        if install_rpm; then
            echo -e "${GREEN}🎉 Instalación completada${NC}"
        else
            echo -e "${YELLOW}Intentando con AppImage...${NC}"
            install_appimage
        fi
        ;;
    arch|manjaro)
        echo -e "${YELLOW}Para Arch Linux, usa el AppImage o compila desde el código fuente${NC}"
        install_appimage
        ;;
    *)
        echo -e "${YELLOW}Distribución no reconocida, usando AppImage${NC}"
        install_appimage
        ;;
esac

echo ""
echo -e "${CYAN}🚀 Navegador de Pruebas Locales instalado exitosamente${NC}"
echo -e "${CYAN}Puedes ejecutarlo desde el menú de aplicaciones o con:${NC}"
echo -e "${CYAN}navegador-pruebas-locales${NC}"
EOF

    chmod +x "$install_script"
    echo -e "${GREEN}✅ Script de instalación creado: $install_script${NC}"
}

# Mostrar resumen detallado del build
show_build_summary() {
    echo ""
    echo -e "${CYAN}📋 RESUMEN DEL BUILD${NC}"
    echo -e "${CYAN}═══════════════════════════════════════${NC}"

    local total_size=0
    local file_count=0

    echo -e "${CYAN}📁 Directorio de salida: $DIST_DIR${NC}"
    echo -e "${CYAN}🏗️ Tipo de build: $BUILD_TYPE${NC}"
    echo -e "${CYAN}🏛️ Arquitectura: $ARCHITECTURE${NC}"
    echo -e "${CYAN}📦 Paquetes creados:${NC}"

    [[ "$CREATE_APPIMAGE" == true ]] && echo -e "   ✓ AppImage"
    [[ "$CREATE_DEB" == true ]] && echo -e "   ✓ DEB"
    [[ "$CREATE_RPM" == true ]] && echo -e "   ✓ RPM"
    [[ "$CREATE_FLATPAK" == true ]] && echo -e "   ✓ Flatpak"

    echo ""
    echo -e "${YELLOW}📁 Archivos generados:${NC}"

    for file in "$DIST_DIR"/*; do
        if [[ -f "$file" ]]; then
            local size=$(du -h "$file" | cut -f1)
            local name=$(basename "$file")
            echo -e "   ✓ $name ($size)"
            ((file_count++))
        fi
    done

    echo -e "${CYAN}📊 Total de archivos: $file_count${NC}"

    echo ""
    echo -e "${YELLOW}🔐 Verificación de integridad:${NC}"
    echo -e "   sha256sum -c checksums.txt  # Verificar checksums"

    echo ""
    echo -e "${YELLOW}💿 Instalación:${NC}"
    echo -e "   ./install.sh  # Script de instalación automática"
    echo -e "   chmod +x *.AppImage && ./navegador-*.AppImage  # Ejecutar AppImage"
    echo -e "   sudo dpkg -i *.deb  # Instalar DEB"
    echo -e "   sudo rpm -i *.rpm   # Instalar RPM"
}

# Ejecutar función principal
main "$@"
