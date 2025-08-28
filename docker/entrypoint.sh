#!/bin/bash

# Navegador de Pruebas Locales - Docker Entrypoint
# Script de inicialización para el contenedor Docker

set -euo pipefail

# Configuración de colores para logs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Función de logging
log() {
    local level=$1
    shift
    local message="$*"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    
    case $level in
        "INFO")
            echo -e "${GREEN}[INFO]${NC} ${timestamp} - $message"
            ;;
        "WARN")
            echo -e "${YELLOW}[WARN]${NC} ${timestamp} - $message"
            ;;
        "ERROR")
            echo -e "${RED}[ERROR]${NC} ${timestamp} - $message"
            ;;
        "DEBUG")
            if [[ "${DEBUG:-false}" == "true" ]]; then
                echo -e "${BLUE}[DEBUG]${NC} ${timestamp} - $message"
            fi
            ;;
        *)
            echo "${timestamp} - $message"
            ;;
    esac
}

# Función para verificar dependencias
check_dependencies() {
    log "INFO" "Verificando dependencias del sistema..."
    
    # Verificar que los binarios necesarios existen
    if [[ ! -f "/app/bin/local-test-browser" ]]; then
        log "ERROR" "Binario principal no encontrado: /app/bin/local-test-browser"
        exit 1
    fi
    
    # Verificar permisos de ejecución
    if [[ ! -x "/app/bin/local-test-browser" ]]; then
        log "WARN" "Ajustando permisos del binario principal"
        chmod +x /app/bin/local-test-browser
    fi
    
    log "INFO" "Dependencias verificadas correctamente"
}

# Función para inicializar directorios
init_directories() {
    log "INFO" "Inicializando directorios de la aplicación..."
    
    # Crear directorios necesarios si no existen
    local dirs=("/app/data" "/app/logs" "/app/config" "/app/profiles" "/app/temp")
    
    for dir in "${dirs[@]}"; do
        if [[ ! -d "$dir" ]]; then
            log "INFO" "Creando directorio: $dir"
            mkdir -p "$dir"
        fi
        
        # Verificar permisos de escritura
        if [[ ! -w "$dir" ]]; then
            log "ERROR" "Sin permisos de escritura en: $dir"
            exit 1
        fi
    done
    
    log "INFO" "Directorios inicializados correctamente"
}

# Función para configurar la base de datos
setup_database() {
    log "INFO" "Configurando base de datos..."
    
    local db_path="/app/data/navegador.db"
    
    # Si no existe la base de datos, crear una nueva
    if [[ ! -f "$db_path" ]]; then
        log "INFO" "Creando nueva base de datos SQLite: $db_path"
        
        # Crear base de datos con esquema inicial
        sqlite3 "$db_path" <<EOF
CREATE TABLE IF NOT EXISTS app_config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_sessions (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS security_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    severity TEXT NOT NULL,
    message TEXT NOT NULL,
    url TEXT,
    user_agent TEXT,
    ip_address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS file_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_path TEXT NOT NULL,
    action TEXT NOT NULL,
    size INTEGER,
    checksum TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Insertar configuración inicial
INSERT OR IGNORE INTO app_config (key, value) VALUES 
    ('app_version', '1.0.0'),
    ('security_mode', 'strict'),
    ('allowed_hosts', 'localhost,127.0.0.1'),
    ('log_level', 'info'),
    ('max_file_size', '104857600'),
    ('session_timeout', '3600');
EOF
        
        log "INFO" "Base de datos inicializada correctamente"
    else
        log "INFO" "Base de datos existente encontrada: $db_path"
        
        # Verificar integridad de la base de datos
        if ! sqlite3 "$db_path" "PRAGMA integrity_check;" > /dev/null 2>&1; then
            log "ERROR" "Base de datos corrupta detectada"
            exit 1
        fi
    fi
}

# Función para configurar logging
setup_logging() {
    log "INFO" "Configurando sistema de logging..."
    
    local log_level="${LOG_LEVEL:-info}"
    local log_file="/app/logs/navegador.log"
    
    # Crear archivo de log si no existe
    touch "$log_file"
    
    # Configurar rotación de logs (mantener últimos 10 archivos de 10MB cada uno)
    if command -v logrotate > /dev/null 2>&1; then
        cat > /tmp/logrotate.conf <<EOF
/app/logs/*.log {
    daily
    rotate 10
    size 10M
    compress
    delaycompress
    missingok
    notifempty
    create 644 appuser appgroup
}
EOF
        log "INFO" "Configuración de rotación de logs creada"
    fi
    
    # Configurar nivel de logging
    export RUST_LOG="$log_level"
    
    log "INFO" "Sistema de logging configurado (nivel: $log_level)"
}

# Función para configurar seguridad
setup_security() {
    log "INFO" "Configurando políticas de seguridad..."
    
    local security_mode="${SECURITY_MODE:-strict}"
    
    # Configurar variables de entorno de seguridad
    export NAVEGADOR_SECURITY_MODE="$security_mode"
    export NAVEGADOR_ALLOWED_HOSTS="${ALLOWED_HOSTS:-localhost,127.0.0.1}"
    export NAVEGADOR_MAX_FILE_SIZE="${MAX_FILE_SIZE:-104857600}"
    export NAVEGADOR_SESSION_TIMEOUT="${SESSION_TIMEOUT:-3600}"
    
    # Configurar límites del sistema
    ulimit -n 4096  # Límite de archivos abiertos
    ulimit -u 1024  # Límite de procesos
    
    log "INFO" "Políticas de seguridad configuradas (modo: $security_mode)"
}

# Función para verificar configuración
verify_config() {
    log "INFO" "Verificando configuración de la aplicación..."
    
    # Verificar variables de entorno críticas
    local required_vars=("NODE_ENV" "DATABASE_URL")
    
    for var in "${required_vars[@]}"; do
        if [[ -z "${!var:-}" ]]; then
            log "WARN" "Variable de entorno no definida: $var"
        else
            log "DEBUG" "Variable configurada: $var=${!var}"
        fi
    done
    
    # Verificar conectividad de red (si es necesario)
    if [[ "${NETWORK_CHECK:-false}" == "true" ]]; then
        if ! ping -c 1 127.0.0.1 > /dev/null 2>&1; then
            log "ERROR" "No se puede conectar a localhost"
            exit 1
        fi
    fi
    
    log "INFO" "Configuración verificada correctamente"
}

# Función para limpiar recursos al salir
cleanup() {
    log "INFO" "Limpiando recursos antes de salir..."
    
    # Limpiar archivos temporales
    if [[ -d "/app/temp" ]]; then
        find /app/temp -type f -mtime +1 -delete 2>/dev/null || true
    fi
    
    # Cerrar conexiones de base de datos si es necesario
    if [[ -n "${DB_PID:-}" ]]; then
        kill -TERM "$DB_PID" 2>/dev/null || true
    fi
    
    log "INFO" "Limpieza completada"
}

# Función para manejar señales
handle_signal() {
    local signal=$1
    log "INFO" "Señal recibida: $signal"
    
    case $signal in
        "TERM"|"INT")
            log "INFO" "Iniciando apagado graceful..."
            cleanup
            exit 0
            ;;
        "HUP")
            log "INFO" "Recargando configuración..."
            # Aquí se podría implementar recarga de configuración
            ;;
        *)
            log "WARN" "Señal no manejada: $signal"
            ;;
    esac
}

# Configurar manejadores de señales
trap 'handle_signal TERM' TERM
trap 'handle_signal INT' INT
trap 'handle_signal HUP' HUP

# Función principal
main() {
    log "INFO" "Iniciando Navegador de Pruebas Locales v1.0.0"
    log "INFO" "Modo: ${NODE_ENV:-production}"
    
    # Ejecutar funciones de inicialización
    check_dependencies
    init_directories
    setup_database
    setup_logging
    setup_security
    verify_config
    
    log "INFO" "Inicialización completada, iniciando aplicación..."
    
    # Ejecutar la aplicación principal
    if [[ $# -eq 0 ]]; then
        # Sin argumentos, ejecutar aplicación normal
        exec /app/bin/local-test-browser
    else
        # Con argumentos, ejecutar comando específico
        case "$1" in
            "shell"|"bash")
                log "INFO" "Iniciando shell interactivo"
                exec /bin/bash
                ;;
            "test")
                log "INFO" "Ejecutando modo de prueba"
                exec /app/bin/local-test-browser --test-mode
                ;;
            "debug")
                log "INFO" "Ejecutando en modo debug"
                export RUST_LOG=debug
                exec /app/bin/local-test-browser --debug
                ;;
            *)
                log "INFO" "Ejecutando comando personalizado: $*"
                exec "$@"
                ;;
        esac
    fi
}

# Verificar si se está ejecutando como script principal
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi
