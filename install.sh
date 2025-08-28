#!/bin/bash

# Script de Instalación Universal - Navegador de Pruebas Locales
# Detecta automáticamente el sistema operativo y usa el método de instalación apropiado

set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Variables
VERSION="1.0.0"
APP_NAME="Navegador de Pruebas Locales"
INSTALL_DIR=""
TEMP_DIR="/tmp/navegador-pruebas-locales-install"

echo -e "${CYAN}🌐 $APP_NAME v$VERSION - Instalador Universal${NC}"
echo -e "${CYAN}================================================${NC}"
echo ""

# Detectar sistema operativo
detect_os() {
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        OS="linux"
        if [[ -f /etc/os-release ]]; then
            . /etc/os-release
            DISTRO=$ID
            VERSION_ID=$VERSION_ID
        else
            DISTRO="unknown"
        fi
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        OS="macos"
        DISTRO="macos"
        VERSION_ID=$(sw_vers -productVersion)
    elif [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "win32" ]]; then
        OS="windows"
        DISTRO="windows"
        VERSION_ID=$(cmd //c ver 2>/dev/null | grep -o "Version [0-9.]*" | cut -d' ' -f2 || echo "unknown")
    else
        echo -e "${RED}❌ Sistema operativo no soportado: $OSTYPE${NC}"
        exit 1
    fi
    
    echo -e "${BLUE}🖥️ Sistema detectado: $OS ($DISTRO $VERSION_ID)${NC}"
}

# Verificar arquitectura
detect_architecture() {
    ARCH=$(uname -m)
    case $ARCH in
        x86_64|amd64)
            ARCH="x64"
            ;;
        aarch64|arm64)
            ARCH="arm64"
            ;;
        *)
            echo -e "${RED}❌ Arquitectura no soportada: $ARCH${NC}"
            exit 1
            ;;
    esac
    
    echo -e "${BLUE}🏛️ Arquitectura: $ARCH${NC}"
}

# Verificar requisitos del sistema
check_requirements() {
    echo -e "${YELLOW}🔍 Verificando requisitos del sistema...${NC}"
    
    case $OS in
        linux)
            # Verificar dependencias de Linux
            local missing_deps=()
            
            if ! command -v gtk-launch &> /dev/null && ! command -v gtk3-demo &> /dev/null; then
                missing_deps+=("gtk3")
            fi
            
            if ! ldconfig -p | grep -q libwebkit2gtk; then
                missing_deps+=("webkit2gtk")
            fi
            
            if [[ ${#missing_deps[@]} -gt 0 ]]; then
                echo -e "${YELLOW}⚠️ Dependencias faltantes: ${missing_deps[*]}${NC}"
                echo -e "${YELLOW}💡 Instalando dependencias automáticamente...${NC}"
                install_linux_dependencies "${missing_deps[@]}"
            fi
            ;;
        macos)
            # Verificar versión de macOS
            local macos_version=$(sw_vers -productVersion | cut -d. -f1,2)
            local required_version="10.15"
            
            if [[ $(echo "$macos_version < $required_version" | bc -l) -eq 1 ]]; then
                echo -e "${RED}❌ macOS $required_version o superior requerido (actual: $macos_version)${NC}"
                exit 1
            fi
            ;;
        windows)
            echo -e "${YELLOW}⚠️ Para Windows, usar el instalador MSI desde Windows${NC}"
            exit 1
            ;;
    esac
    
    echo -e "${GREEN}✅ Requisitos del sistema verificados${NC}"
}

# Instalar dependencias de Linux
install_linux_dependencies() {
    local deps=("$@")
    
    case $DISTRO in
        ubuntu|debian|linuxmint)
            echo -e "${YELLOW}📦 Instalando dependencias con apt...${NC}"
            sudo apt update
            for dep in "${deps[@]}"; do
                case $dep in
                    gtk3)
                        sudo apt install -y libgtk-3-0 libgtk-3-dev
                        ;;
                    webkit2gtk)
                        sudo apt install -y libwebkit2gtk-4.0-37 libwebkit2gtk-4.0-dev
                        ;;
                esac
            done
            ;;
        fedora|centos|rhel)
            echo -e "${YELLOW}📦 Instalando dependencias con dnf/yum...${NC}"
            for dep in "${deps[@]}"; do
                case $dep in
                    gtk3)
                        sudo dnf install -y gtk3 gtk3-devel || sudo yum install -y gtk3 gtk3-devel
                        ;;
                    webkit2gtk)
                        sudo dnf install -y webkit2gtk3 webkit2gtk3-devel || sudo yum install -y webkit2gtk3 webkit2gtk3-devel
                        ;;
                esac
            done
            ;;
        arch|manjaro)
            echo -e "${YELLOW}📦 Instalando dependencias con pacman...${NC}"
            for dep in "${deps[@]}"; do
                case $dep in
                    gtk3)
                        sudo pacman -S --noconfirm gtk3
                        ;;
                    webkit2gtk)
                        sudo pacman -S --noconfirm webkit2gtk
                        ;;
                esac
            done
            ;;
        *)
            echo -e "${YELLOW}⚠️ Distribución no reconocida, intentando con AppImage...${NC}"
            ;;
    esac
}

# Instalar aplicación
install_application() {
    echo -e "${YELLOW}📦 Instalando $APP_NAME...${NC}"
    
    case $OS in
        linux)
            install_linux_app
            ;;
        macos)
            install_macos_app
            ;;
        *)
            echo -e "${RED}❌ Instalación no soportada para $OS${NC}"
            exit 1
            ;;
    esac
}

# Instalar en Linux
install_linux_app() {
    # Buscar archivos de instalación en el directorio actual
    local appimage_file=$(ls navegador-pruebas-locales*.AppImage 2>/dev/null | head -n1)
    local deb_file=$(ls navegador-pruebas-locales*.deb 2>/dev/null | head -n1)
    local rpm_file=$(ls navegador-pruebas-locales*.rpm 2>/dev/null | head -n1)
    
    # Intentar instalación por orden de preferencia
    case $DISTRO in
        ubuntu|debian|linuxmint)
            if [[ -n "$deb_file" ]]; then
                echo -e "${YELLOW}📦 Instalando paquete DEB...${NC}"
                sudo dpkg -i "$deb_file"
                sudo apt-get install -f  # Resolver dependencias
                echo -e "${GREEN}✅ Paquete DEB instalado${NC}"
                return 0
            fi
            ;;
        fedora|centos|rhel)
            if [[ -n "$rpm_file" ]]; then
                echo -e "${YELLOW}📦 Instalando paquete RPM...${NC}"
                if command -v dnf &> /dev/null; then
                    sudo dnf install -y "$rpm_file"
                else
                    sudo yum install -y "$rpm_file"
                fi
                echo -e "${GREEN}✅ Paquete RPM instalado${NC}"
                return 0
            fi
            ;;
    esac
    
    # Fallback a AppImage
    if [[ -n "$appimage_file" ]]; then
        echo -e "${YELLOW}📦 Instalando AppImage...${NC}"
        
        # Crear directorios necesarios
        mkdir -p "$HOME/.local/bin"
        mkdir -p "$HOME/.local/share/applications"
        
        # Copiar AppImage
        cp "$appimage_file" "$HOME/.local/bin/navegador-pruebas-locales"
        chmod +x "$HOME/.local/bin/navegador-pruebas-locales"
        
        # Crear archivo .desktop
        cat > "$HOME/.local/share/applications/navegador-pruebas-locales.desktop" << EOF
[Desktop Entry]
Name=Navegador de Pruebas Locales
Comment=Navegador seguro para aplicaciones locales
Exec=$HOME/.local/bin/navegador-pruebas-locales
Icon=navegador-pruebas-locales
Terminal=false
Type=Application
Categories=Development;WebDevelopment;
EOF
        
        echo -e "${GREEN}✅ AppImage instalado en $HOME/.local/bin/${NC}"
        echo -e "${GREEN}✅ Acceso directo creado${NC}"
        return 0
    fi
    
    echo -e "${RED}❌ No se encontraron archivos de instalación${NC}"
    exit 1
}

# Instalar en macOS
install_macos_app() {
    local dmg_file=$(ls navegador-pruebas-locales*.dmg 2>/dev/null | head -n1)
    local app_file=$(ls -d "Navegador de Pruebas Locales.app" 2>/dev/null | head -n1)
    
    if [[ -n "$dmg_file" ]]; then
        echo -e "${YELLOW}📦 Instalando desde DMG...${NC}"
        
        # Montar DMG
        local mount_point=$(hdiutil attach "$dmg_file" | grep "/Volumes" | cut -f3)
        
        # Copiar aplicación
        cp -R "$mount_point/Navegador de Pruebas Locales.app" /Applications/
        
        # Desmontar DMG
        hdiutil detach "$mount_point"
        
        echo -e "${GREEN}✅ Aplicación instalada en /Applications/${NC}"
        
    elif [[ -n "$app_file" ]]; then
        echo -e "${YELLOW}📦 Instalando aplicación...${NC}"
        
        # Copiar aplicación directamente
        cp -R "$app_file" /Applications/
        
        echo -e "${GREEN}✅ Aplicación instalada en /Applications/${NC}"
    else
        echo -e "${RED}❌ No se encontró archivo DMG o aplicación${NC}"
        exit 1
    fi
}

# Verificar instalación
verify_installation() {
    echo -e "${YELLOW}🔍 Verificando instalación...${NC}"
    
    case $OS in
        linux)
            if command -v navegador-pruebas-locales &> /dev/null; then
                echo -e "${GREEN}✅ Aplicación instalada correctamente${NC}"
                echo -e "${BLUE}💡 Ejecutar con: navegador-pruebas-locales${NC}"
            elif [[ -f "$HOME/.local/bin/navegador-pruebas-locales" ]]; then
                echo -e "${GREEN}✅ AppImage instalado correctamente${NC}"
                echo -e "${BLUE}💡 Ejecutar con: $HOME/.local/bin/navegador-pruebas-locales${NC}"
            else
                echo -e "${RED}❌ Instalación no verificada${NC}"
                exit 1
            fi
            ;;
        macos)
            if [[ -d "/Applications/Navegador de Pruebas Locales.app" ]]; then
                echo -e "${GREEN}✅ Aplicación instalada correctamente${NC}"
                echo -e "${BLUE}💡 Buscar en Launchpad o Applications${NC}"
            else
                echo -e "${RED}❌ Instalación no verificada${NC}"
                exit 1
            fi
            ;;
    esac
}

# Mostrar información final
show_final_info() {
    echo ""
    echo -e "${CYAN}🎉 ¡Instalación completada exitosamente!${NC}"
    echo -e "${CYAN}=====================================${NC}"
    echo ""
    echo -e "${GREEN}✅ $APP_NAME v$VERSION instalado${NC}"
    echo -e "${BLUE}🖥️ Sistema: $OS ($DISTRO)${NC}"
    echo -e "${BLUE}🏛️ Arquitectura: $ARCH${NC}"
    echo ""
    echo -e "${YELLOW}🚀 Cómo usar:${NC}"
    
    case $OS in
        linux)
            echo -e "   • Ejecutar desde terminal: ${CYAN}navegador-pruebas-locales${NC}"
            echo -e "   • O buscar en el menú de aplicaciones"
            ;;
        macos)
            echo -e "   • Buscar en Launchpad: ${CYAN}$APP_NAME${NC}"
            echo -e "   • O abrir desde Applications"
            ;;
    esac
    
    echo ""
    echo -e "${YELLOW}📚 Documentación:${NC}"
    echo -e "   • Manual de Usuario: docs/MANUAL_USUARIO.md"
    echo -e "   • Guía Técnica: docs/DOCUMENTACION_TECNICA.md"
    echo ""
    echo -e "${YELLOW}🔐 Características de Seguridad:${NC}"
    echo -e "   • Bloqueo total de Internet"
    echo -e "   • Solo conexiones localhost permitidas"
    echo -e "   • Base de datos SQLite integrada"
    echo -e "   • Editor SQL avanzado"
    echo ""
    echo -e "${GREEN}¡Disfruta usando $APP_NAME!${NC}"
}

# Función principal
main() {
    echo -e "${BLUE}🚀 Iniciando instalación...${NC}"
    echo ""
    
    # Detectar sistema
    detect_os
    detect_architecture
    echo ""
    
    # Verificar requisitos
    check_requirements
    echo ""
    
    # Instalar aplicación
    install_application
    echo ""
    
    # Verificar instalación
    verify_installation
    
    # Mostrar información final
    show_final_info
}

# Manejar errores
trap 'echo -e "\n${RED}❌ Instalación interrumpida${NC}"; exit 1' INT TERM

# Verificar que se ejecuta como script
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi
