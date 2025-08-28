#!/bin/bash
# Script de Build para macOS - Navegador de Pruebas Locales
# Bash script para compilar y empaquetar la aplicación para macOS

set -e  # Salir en caso de error

# Configuración por defecto
BUILD_TYPE="release"
ARCHITECTURE="x86_64"
CREATE_DMG=false
SIGN_APP=false
NOTARIZE_APP=false
OUTPUT_DIR="dist/macos"
UNIVERSAL_BINARY=false

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Función para mostrar ayuda
show_help() {
    echo "Script de Build para macOS - Navegador de Pruebas Locales"
    echo ""
    echo "Uso: $0 [opciones]"
    echo ""
    echo "Opciones:"
    echo "  -t, --type TYPE          Tipo de build (debug|release) [default: release]"
    echo "  -a, --arch ARCH          Arquitectura (x86_64|aarch64|universal) [default: x86_64]"
    echo "  -d, --dmg                Crear archivo DMG"
    echo "  -s, --sign               Firmar aplicación"
    echo "  -n, --notarize           Notarizar aplicación (requiere firma)"
    echo "  -o, --output DIR         Directorio de salida [default: dist/macos]"
    echo "  -h, --help               Mostrar esta ayuda"
    echo ""
    echo "Ejemplos:"
    echo "  $0 --type release --arch universal --dmg --sign"
    echo "  $0 -t debug -a x86_64"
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
            if [[ "$ARCHITECTURE" == "universal" ]]; then
                UNIVERSAL_BINARY=true
            fi
            shift 2
            ;;
        -d|--dmg)
            CREATE_DMG=true
            shift
            ;;
        -s|--sign)
            SIGN_APP=true
            shift
            ;;
        -n|--notarize)
            NOTARIZE_APP=true
            SIGN_APP=true  # Notarización requiere firma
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

echo -e "${GREEN}🚀 Iniciando build para macOS${NC}"
echo -e "${CYAN}Tipo de build: $BUILD_TYPE${NC}"
echo -e "${CYAN}Arquitectura: $ARCHITECTURE${NC}"
echo -e "${CYAN}Directorio de salida: $DIST_DIR${NC}"

# Verificar prerrequisitos
check_prerequisites() {
    echo -e "${YELLOW}🔍 Verificando prerrequisitos...${NC}"
    
    # Verificar que estamos en macOS
    if [[ "$OSTYPE" != "darwin"* ]]; then
        echo -e "${RED}❌ Este script debe ejecutarse en macOS${NC}"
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
    
    # Verificar Xcode Command Line Tools
    if ! xcode-select -p &> /dev/null; then
        echo -e "${RED}❌ Xcode Command Line Tools no están instalados${NC}"
        echo "Ejecuta: xcode-select --install"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Prerrequisitos verificados${NC}"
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

# Configurar targets de Rust para macOS
setup_rust_targets() {
    echo -e "${YELLOW}🎯 Configurando targets de Rust...${NC}"
    
    if [[ "$UNIVERSAL_BINARY" == true ]]; then
        echo "Configurando para binario universal (x86_64 + aarch64)..."
        rustup target add x86_64-apple-darwin
        rustup target add aarch64-apple-darwin
        RUST_TARGETS=("x86_64-apple-darwin" "aarch64-apple-darwin")
    else
        case "$ARCHITECTURE" in
            "x86_64")
                RUST_TARGET="x86_64-apple-darwin"
                ;;
            "aarch64"|"arm64")
                RUST_TARGET="aarch64-apple-darwin"
                ;;
            *)
                echo -e "${RED}❌ Arquitectura no soportada: $ARCHITECTURE${NC}"
                exit 1
                ;;
        esac
        
        echo "Target: $RUST_TARGET"
        rustup target add "$RUST_TARGET"
        RUST_TARGETS=("$RUST_TARGET")
    fi
    
    echo -e "${GREEN}✅ Targets configurados${NC}"
}

# Compilar aplicación
build_application() {
    echo -e "${YELLOW}🔨 Compilando aplicación...${NC}"
    
    cd "$TAURI_DIR"
    
    BUILD_ARGS=()
    
    if [[ "$BUILD_TYPE" == "release" ]]; then
        BUILD_ARGS+=("--release")
    fi
    
    if [[ "$UNIVERSAL_BINARY" == true ]]; then
        # Build para binario universal
        BUILD_ARGS+=("--target" "universal-apple-darwin")
        echo "Ejecutando: cargo tauri build ${BUILD_ARGS[*]}"
        cargo tauri build "${BUILD_ARGS[@]}"
    else
        # Build para arquitectura específica
        BUILD_ARGS+=("--target" "$RUST_TARGET")
        echo "Ejecutando: cargo tauri build ${BUILD_ARGS[*]}"
        cargo tauri build "${BUILD_ARGS[@]}"
    fi
    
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
    if [[ "$UNIVERSAL_BINARY" == true ]]; then
        BUILD_DIR="$TAURI_DIR/target/universal-apple-darwin"
    else
        BUILD_DIR="$TAURI_DIR/target/$RUST_TARGET"
    fi
    
    if [[ "$BUILD_TYPE" == "release" ]]; then
        BUILD_DIR="$BUILD_DIR/release"
    else
        BUILD_DIR="$BUILD_DIR/debug"
    fi
    
    # Buscar aplicación .app
    APP_NAME="Navegador de Pruebas Locales.app"
    APP_PATH="$BUILD_DIR/bundle/osx/$APP_NAME"
    
    if [[ ! -d "$APP_PATH" ]]; then
        # Buscar con nombre alternativo
        APP_PATH=$(find "$BUILD_DIR/bundle/osx" -name "*.app" -type d | head -n 1)
        if [[ -z "$APP_PATH" ]]; then
            echo -e "${RED}❌ No se encontró la aplicación .app compilada${NC}"
            exit 1
        fi
        APP_NAME=$(basename "$APP_PATH")
    fi
    
    # Copiar aplicación
    DEST_APP_PATH="$DIST_DIR/$APP_NAME"
    cp -R "$APP_PATH" "$DEST_APP_PATH"
    echo -e "${GREEN}Aplicación copiada: $DEST_APP_PATH${NC}"
    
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
    
    echo -e "${GREEN}✅ Archivos de distribución copiados${NC}"
    echo "$DEST_APP_PATH"  # Retornar path de la app
}

# Firmar aplicación (opcional)
sign_application() {
    local APP_PATH="$1"
    
    if [[ "$SIGN_APP" != true ]]; then
        return
    fi
    
    echo -e "${YELLOW}✍️ Firmando aplicación...${NC}"
    
    # Verificar certificado de desarrollador
    DEVELOPER_ID="${DEVELOPER_ID_APPLICATION:-}"
    if [[ -z "$DEVELOPER_ID" ]]; then
        echo -e "${YELLOW}⚠️ DEVELOPER_ID_APPLICATION no configurado. Saltando firma.${NC}"
        return
    fi
    
    # Verificar que el certificado existe
    if ! security find-identity -v -p codesigning | grep -q "$DEVELOPER_ID"; then
        echo -e "${YELLOW}⚠️ Certificado de firma no encontrado. Saltando firma.${NC}"
        return
    fi
    
    # Firmar aplicación
    codesign --force --deep --sign "$DEVELOPER_ID" "$APP_PATH"
    
    # Verificar firma
    if codesign --verify --deep --strict "$APP_PATH"; then
        echo -e "${GREEN}✅ Aplicación firmada exitosamente${NC}"
    else
        echo -e "${RED}❌ Error verificando firma${NC}"
        exit 1
    fi
}

# Notarizar aplicación (opcional)
notarize_application() {
    local APP_PATH="$1"
    
    if [[ "$NOTARIZE_APP" != true ]]; then
        return
    fi
    
    echo -e "${YELLOW}📋 Notarizando aplicación...${NC}"
    
    # Verificar credenciales de notarización
    APPLE_ID="${APPLE_ID:-}"
    APPLE_PASSWORD="${APPLE_PASSWORD:-}"
    TEAM_ID="${TEAM_ID:-}"
    
    if [[ -z "$APPLE_ID" || -z "$APPLE_PASSWORD" || -z "$TEAM_ID" ]]; then
        echo -e "${YELLOW}⚠️ Credenciales de notarización no configuradas. Saltando notarización.${NC}"
        return
    fi
    
    # Crear archivo ZIP para notarización
    ZIP_PATH="$DIST_DIR/app-for-notarization.zip"
    ditto -c -k --keepParent "$APP_PATH" "$ZIP_PATH"
    
    # Enviar para notarización
    echo "Enviando aplicación para notarización..."
    xcrun notarytool submit "$ZIP_PATH" \
        --apple-id "$APPLE_ID" \
        --password "$APPLE_PASSWORD" \
        --team-id "$TEAM_ID" \
        --wait
    
    if [[ $? -eq 0 ]]; then
        # Staple del ticket de notarización
        xcrun stapler staple "$APP_PATH"
        echo -e "${GREEN}✅ Aplicación notarizada exitosamente${NC}"
    else
        echo -e "${RED}❌ Error en notarización${NC}"
        exit 1
    fi
    
    # Limpiar archivo ZIP temporal
    rm -f "$ZIP_PATH"
}

# Crear DMG (opcional)
create_dmg() {
    local APP_PATH="$1"
    
    if [[ "$CREATE_DMG" != true ]]; then
        return
    fi
    
    echo -e "${YELLOW}📦 Creando archivo DMG...${NC}"
    
    APP_NAME=$(basename "$APP_PATH" .app)
    DMG_NAME="$APP_NAME-installer.dmg"
    DMG_PATH="$DIST_DIR/$DMG_NAME"
    
    # Crear DMG temporal
    TEMP_DMG="$DIST_DIR/temp.dmg"
    
    # Calcular tamaño necesario
    APP_SIZE=$(du -sm "$APP_PATH" | cut -f1)
    DMG_SIZE=$((APP_SIZE + 50))  # Agregar 50MB de margen
    
    # Crear imagen de disco
    hdiutil create -size "${DMG_SIZE}m" -fs HFS+ -volname "$APP_NAME" "$TEMP_DMG"
    
    # Montar imagen
    MOUNT_POINT=$(hdiutil attach "$TEMP_DMG" | grep -E '^/dev/' | sed 1q | awk '{print $3}')
    
    # Copiar aplicación
    cp -R "$APP_PATH" "$MOUNT_POINT/"
    
    # Crear enlace a Applications
    ln -s /Applications "$MOUNT_POINT/Applications"
    
    # Desmontar imagen
    hdiutil detach "$MOUNT_POINT"
    
    # Convertir a DMG final comprimido
    hdiutil convert "$TEMP_DMG" -format UDZO -o "$DMG_PATH"
    
    # Limpiar DMG temporal
    rm -f "$TEMP_DMG"
    
    echo -e "${GREEN}✅ DMG creado: $DMG_PATH${NC}"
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
    "universal_binary": $UNIVERSAL_BINARY,
    "platform": "macos",
    "rust_version": "$(rustc --version)",
    "node_version": "$(node --version)",
    "xcode_version": "$(xcodebuild -version | head -n 1)",
    "commit_hash": "$(git rev-parse HEAD 2>/dev/null || echo 'unknown')"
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
    setup_rust_targets
    build_application
    
    APP_PATH=$(copy_distribution_files)
    sign_application "$APP_PATH"
    notarize_application "$APP_PATH"
    create_dmg "$APP_PATH"
    create_checksums
    generate_build_info

    local END_TIME=$(date +%s)
    local DURATION=$((END_TIME - START_TIME))
    local MINUTES=$((DURATION / 60))
    local SECONDS=$((DURATION % 60))

    echo ""
    echo -e "${GREEN}🎉 Build de macOS completado exitosamente!${NC}"
    echo -e "${CYAN}Tiempo total: ${MINUTES}:$(printf "%02d" $SECONDS)${NC}"
    echo -e "${CYAN}Archivos generados en: $DIST_DIR${NC}"

    # Mostrar resumen detallado
    echo ""
    echo -e "${CYAN}📋 RESUMEN DEL BUILD${NC}"
    echo -e "${CYAN}═══════════════════════════════════════${NC}"
    echo -e "${CYAN}📁 Directorio de salida: $DIST_DIR${NC}"
    echo -e "${CYAN}🏗️ Tipo de build: $BUILD_TYPE${NC}"
    echo -e "${CYAN}🏛️ Arquitectura: $ARCHITECTURE${NC}"
    echo -e "${CYAN}📦 DMG creado: $CREATE_DMG${NC}"
    echo -e "${CYAN}✍️ Aplicación firmada: $SIGN_APP${NC}"
    echo -e "${CYAN}🔒 Aplicación notarizada: $NOTARIZE_APP${NC}"

    echo ""
    echo -e "${YELLOW}📁 Archivos generados:${NC}"
    ls -lah "$DIST_DIR" | tail -n +2 | while read -r line; do
        echo "  $line"
    done

    echo ""
    echo -e "${YELLOW}🔐 Verificación de integridad:${NC}"
    echo -e "   shasum -a 256 <archivo>  # Generar checksum"
    echo -e "   codesign -dv --verbose=4 <app>  # Verificar firma"
}

# Generar información de build
generate_build_info() {
    echo -e "${YELLOW}📋 Generando información de build...${NC}"

    local build_info_file="$DIST_DIR/build-info.json"
    local commit_hash=$(git rev-parse HEAD 2>/dev/null || echo "unknown")

    cat > "$build_info_file" << EOF
{
    "timestamp": "$(date -u +"%Y-%m-%d %H:%M:%S")",
    "version": "1.0.0",
    "build_type": "$BUILD_TYPE",
    "architecture": "$ARCHITECTURE",
    "platform": "macos",
    "rust_version": "$(rustc --version)",
    "node_version": "$(node --version)",
    "xcode_version": "$(xcodebuild -version | head -n 1)",
    "macos_version": "$(sw_vers -productVersion)",
    "commit_hash": "$commit_hash",
    "universal_binary": $UNIVERSAL_BINARY,
    "dmg_created": $CREATE_DMG,
    "app_signed": $SIGN_APP,
    "app_notarized": $NOTARIZE_APP
}
EOF

    echo -e "${GREEN}✅ Información de build guardada en: $build_info_file${NC}"
}

# Crear checksums para verificación
create_checksums() {
    echo -e "${YELLOW}🔐 Generando checksums...${NC}"

    local checksums_file="$DIST_DIR/checksums.txt"

    echo "# Checksums SHA256 para Navegador de Pruebas Locales v1.0.0" > "$checksums_file"
    echo "# Generado el: $(date)" >> "$checksums_file"
    echo "" >> "$checksums_file"

    for file in "$DIST_DIR"/*.{dmg,zip} 2>/dev/null; do
        if [[ -f "$file" ]]; then
            local checksum=$(shasum -a 256 "$file" | cut -d' ' -f1)
            local filename=$(basename "$file")
            echo "$checksum  $filename" >> "$checksums_file"
            echo -e "   ✓ $filename: ${checksum:0:16}..."
        fi
    done

    # También incluir aplicaciones .app
    for app in "$DIST_DIR"/*.app 2>/dev/null; do
        if [[ -d "$app" ]]; then
            # Crear ZIP temporal para checksum de la app
            local temp_zip="$DIST_DIR/temp_$(basename "$app" .app).zip"
            ditto -c -k --keepParent "$app" "$temp_zip"
            local checksum=$(shasum -a 256 "$temp_zip" | cut -d' ' -f1)
            local appname=$(basename "$app")
            echo "$checksum  $appname (as ZIP)" >> "$checksums_file"
            echo -e "   ✓ $appname: ${checksum:0:16}..."
            rm "$temp_zip"
        fi
    done

    echo -e "${GREEN}✅ Checksums guardados en: $checksums_file${NC}"
}

# Ejecutar función principal
main "$@"
