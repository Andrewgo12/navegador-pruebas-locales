#!/bin/bash

# Navegador de Pruebas Locales - Docker Healthcheck
# Script para verificar el estado de salud del contenedor

set -euo pipefail

# Configuración
HEALTH_CHECK_URL="http://localhost:3000/health"
TIMEOUT=10
MAX_RETRIES=3
VERBOSE=${VERBOSE:-false}

# Función de logging
log() {
    if [[ "$VERBOSE" == "true" ]]; then
        echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" >&2
    fi
}

# Función para verificar conectividad básica
check_basic_connectivity() {
    log "Verificando conectividad básica..."
    
    # Verificar que el proceso principal esté ejecutándose
    if ! pgrep -f "local-test-browser" > /dev/null; then
        log "ERROR: Proceso principal no encontrado"
        return 1
    fi
    
    # Verificar que el puerto esté escuchando
    if ! netstat -ln 2>/dev/null | grep -q ":3000.*LISTEN" && \
       ! ss -ln 2>/dev/null | grep -q ":3000.*LISTEN"; then
        log "ERROR: Puerto 3000 no está escuchando"
        return 1
    fi
    
    log "Conectividad básica OK"
    return 0
}

# Función para verificar endpoint de salud
check_health_endpoint() {
    log "Verificando endpoint de salud..."
    
    local retry=0
    while [[ $retry -lt $MAX_RETRIES ]]; do
        if curl -f -s --max-time $TIMEOUT "$HEALTH_CHECK_URL" > /dev/null 2>&1; then
            log "Endpoint de salud OK"
            return 0
        fi
        
        retry=$((retry + 1))
        log "Intento $retry/$MAX_RETRIES falló, reintentando..."
        sleep 1
    done
    
    log "ERROR: Endpoint de salud no responde después de $MAX_RETRIES intentos"
    return 1
}

# Función para verificar base de datos
check_database() {
    log "Verificando base de datos..."
    
    local db_path="/app/data/navegador.db"
    
    # Verificar que el archivo de base de datos existe
    if [[ ! -f "$db_path" ]]; then
        log "ERROR: Archivo de base de datos no encontrado: $db_path"
        return 1
    fi
    
    # Verificar integridad de la base de datos
    if ! sqlite3 "$db_path" "PRAGMA integrity_check;" | grep -q "ok"; then
        log "ERROR: Base de datos corrupta"
        return 1
    fi
    
    # Verificar que se puede hacer una consulta simple
    if ! sqlite3 "$db_path" "SELECT COUNT(*) FROM app_config;" > /dev/null 2>&1; then
        log "ERROR: No se puede consultar la base de datos"
        return 1
    fi
    
    log "Base de datos OK"
    return 0
}

# Función para verificar sistema de archivos
check_filesystem() {
    log "Verificando sistema de archivos..."
    
    local dirs=("/app/data" "/app/logs" "/app/config" "/app/profiles")
    
    for dir in "${dirs[@]}"; do
        if [[ ! -d "$dir" ]]; then
            log "ERROR: Directorio no encontrado: $dir"
            return 1
        fi
        
        if [[ ! -w "$dir" ]]; then
            log "ERROR: Sin permisos de escritura en: $dir"
            return 1
        fi
    done
    
    # Verificar espacio en disco
    local available_space
    available_space=$(df /app | awk 'NR==2 {print $4}')
    local min_space=102400  # 100MB en KB
    
    if [[ $available_space -lt $min_space ]]; then
        log "ERROR: Espacio en disco insuficiente: ${available_space}KB disponible, mínimo ${min_space}KB"
        return 1
    fi
    
    log "Sistema de archivos OK"
    return 0
}

# Función para verificar memoria
check_memory() {
    log "Verificando uso de memoria..."
    
    # Obtener uso de memoria del proceso principal
    local memory_usage
    memory_usage=$(ps -o pid,vsz,rss,comm -p $(pgrep -f "local-test-browser") 2>/dev/null | awk 'NR==2 {print $3}')
    
    if [[ -z "$memory_usage" ]]; then
        log "ERROR: No se puede obtener información de memoria"
        return 1
    fi
    
    # Verificar que el uso de memoria no sea excesivo (más de 1GB)
    local max_memory=1048576  # 1GB en KB
    
    if [[ $memory_usage -gt $max_memory ]]; then
        log "WARN: Uso de memoria alto: ${memory_usage}KB (máximo recomendado: ${max_memory}KB)"
        # No fallar por alto uso de memoria, solo advertir
    fi
    
    log "Memoria OK (usando ${memory_usage}KB)"
    return 0
}

# Función para verificar logs
check_logs() {
    log "Verificando logs..."
    
    local log_file="/app/logs/navegador.log"
    
    # Verificar que el archivo de log existe
    if [[ ! -f "$log_file" ]]; then
        log "WARN: Archivo de log no encontrado: $log_file"
        return 0  # No es crítico
    fi
    
    # Verificar que no hay errores críticos recientes (últimos 5 minutos)
    local recent_errors
    recent_errors=$(find "$log_file" -mmin -5 -exec grep -c "ERROR\|CRITICAL\|FATAL" {} \; 2>/dev/null || echo "0")
    
    if [[ $recent_errors -gt 10 ]]; then
        log "ERROR: Demasiados errores recientes en logs: $recent_errors"
        return 1
    fi
    
    log "Logs OK"
    return 0
}

# Función para verificar configuración de seguridad
check_security() {
    log "Verificando configuración de seguridad..."
    
    # Verificar que las variables de entorno de seguridad están configuradas
    local security_vars=("NAVEGADOR_SECURITY_MODE" "NAVEGADOR_ALLOWED_HOSTS")
    
    for var in "${security_vars[@]}"; do
        if [[ -z "${!var:-}" ]]; then
            log "WARN: Variable de seguridad no configurada: $var"
        fi
    done
    
    # Verificar que el modo de seguridad no es 'disabled'
    if [[ "${NAVEGADOR_SECURITY_MODE:-}" == "disabled" ]]; then
        log "WARN: Modo de seguridad deshabilitado"
    fi
    
    log "Configuración de seguridad OK"
    return 0
}

# Función principal de healthcheck
main() {
    local exit_code=0
    local checks_passed=0
    local total_checks=7
    
    log "Iniciando healthcheck..."
    
    # Ejecutar todas las verificaciones
    local checks=(
        "check_basic_connectivity"
        "check_health_endpoint"
        "check_database"
        "check_filesystem"
        "check_memory"
        "check_logs"
        "check_security"
    )
    
    for check in "${checks[@]}"; do
        if $check; then
            checks_passed=$((checks_passed + 1))
        else
            exit_code=1
        fi
    done
    
    # Resultado final
    if [[ $exit_code -eq 0 ]]; then
        log "Healthcheck PASSED: $checks_passed/$total_checks verificaciones exitosas"
        echo "healthy"
    else
        log "Healthcheck FAILED: $checks_passed/$total_checks verificaciones exitosas"
        echo "unhealthy"
    fi
    
    return $exit_code
}

# Función para mostrar ayuda
show_help() {
    cat << EOF
Navegador de Pruebas Locales - Healthcheck Script

Uso: $0 [opciones]

Opciones:
    -v, --verbose    Mostrar salida detallada
    -h, --help       Mostrar esta ayuda
    --basic          Solo verificaciones básicas
    --full           Verificaciones completas (por defecto)

Variables de entorno:
    VERBOSE          Habilitar salida detallada (true/false)
    TIMEOUT          Timeout para verificaciones HTTP (segundos)
    MAX_RETRIES      Número máximo de reintentos

Códigos de salida:
    0    Healthcheck exitoso
    1    Healthcheck falló
    2    Error en argumentos

EOF
}

# Procesar argumentos de línea de comandos
while [[ $# -gt 0 ]]; do
    case $1 in
        -v|--verbose)
            VERBOSE=true
            shift
            ;;
        -h|--help)
            show_help
            exit 0
            ;;
        --basic)
            # Solo verificaciones básicas
            main() {
                check_basic_connectivity && check_health_endpoint
            }
            shift
            ;;
        --full)
            # Verificaciones completas (comportamiento por defecto)
            shift
            ;;
        *)
            echo "Argumento desconocido: $1" >&2
            show_help
            exit 2
            ;;
    esac
done

# Ejecutar healthcheck
main
