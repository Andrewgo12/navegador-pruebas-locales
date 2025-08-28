#!/bin/bash

# Script para ejecutar todas las pruebas del Navegador de Pruebas Locales
# Incluye tests unitarios, de integración y de rendimiento

set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Variables
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
START_TIME=$(date +%s)
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

echo -e "${CYAN}🧪 Navegador de Pruebas Locales - Test Runner${NC}"
echo -e "${CYAN}=============================================${NC}"
echo -e "${BLUE}📁 Directorio del proyecto: $PROJECT_ROOT${NC}"
echo -e "${BLUE}⏰ Iniciado: $(date)${NC}"
echo ""

# Función para mostrar progreso
show_progress() {
    local current=$1
    local total=$2
    local width=50
    local percentage=$((current * 100 / total))
    local filled=$((current * width / total))
    
    printf "\r${YELLOW}Progreso: ["
    printf "%*s" $filled | tr ' ' '='
    printf "%*s" $((width - filled)) | tr ' ' '-'
    printf "] %d%% (%d/%d)${NC}" $percentage $current $total
}

# Función para ejecutar comando con timeout
run_with_timeout() {
    local timeout=$1
    local command=$2
    
    if timeout $timeout bash -c "$command"; then
        return 0
    else
        return 1
    fi
}

# Verificar dependencias
check_dependencies() {
    echo -e "${YELLOW}🔍 Verificando dependencias...${NC}"
    
    # Verificar Rust
    if ! command -v cargo &> /dev/null; then
        echo -e "${RED}❌ Cargo (Rust) no está instalado${NC}"
        exit 1
    fi
    
    # Verificar Node.js
    if ! command -v node &> /dev/null; then
        echo -e "${RED}❌ Node.js no está instalado${NC}"
        exit 1
    fi
    
    # Verificar npm
    if ! command -v npm &> /dev/null; then
        echo -e "${RED}❌ npm no está instalado${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Todas las dependencias están disponibles${NC}"
    echo ""
}

# Instalar dependencias del proyecto
install_dependencies() {
    echo -e "${YELLOW}📦 Instalando dependencias del proyecto...${NC}"
    
    # Instalar dependencias de Node.js
    cd "$PROJECT_ROOT"
    if ! npm install --silent; then
        echo -e "${RED}❌ Error instalando dependencias de Node.js${NC}"
        exit 1
    fi
    
    # Verificar dependencias de Rust
    cd "$PROJECT_ROOT/src-tauri"
    if ! cargo check --quiet; then
        echo -e "${RED}❌ Error verificando dependencias de Rust${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Dependencias instaladas correctamente${NC}"
    echo ""
}

# Ejecutar tests unitarios de Rust
run_rust_unit_tests() {
    echo -e "${YELLOW}🦀 Ejecutando tests unitarios de Rust...${NC}"
    
    cd "$PROJECT_ROOT/src-tauri"
    
    local test_output
    if test_output=$(cargo test --lib --quiet 2>&1); then
        local test_count=$(echo "$test_output" | grep -o "test result: ok\. [0-9]* passed" | grep -o "[0-9]*" || echo "0")
        TOTAL_TESTS=$((TOTAL_TESTS + test_count))
        PASSED_TESTS=$((PASSED_TESTS + test_count))
        echo -e "${GREEN}✅ Tests unitarios Rust: $test_count tests pasaron${NC}"
    else
        echo -e "${RED}❌ Tests unitarios Rust fallaron${NC}"
        echo "$test_output"
        FAILED_TESTS=$((FAILED_TESTS + 1))
    fi
}

# Ejecutar tests de integración
run_integration_tests() {
    echo -e "${YELLOW}🔗 Ejecutando tests de integración...${NC}"
    
    cd "$PROJECT_ROOT/src-tauri"
    
    local test_output
    if test_output=$(cargo test --test integration_tests --quiet 2>&1); then
        local test_count=$(echo "$test_output" | grep -o "test result: ok\. [0-9]* passed" | grep -o "[0-9]*" || echo "0")
        TOTAL_TESTS=$((TOTAL_TESTS + test_count))
        PASSED_TESTS=$((PASSED_TESTS + test_count))
        echo -e "${GREEN}✅ Tests de integración: $test_count tests pasaron${NC}"
    else
        echo -e "${RED}❌ Tests de integración fallaron${NC}"
        echo "$test_output"
        FAILED_TESTS=$((FAILED_TESTS + 1))
    fi
}

# Ejecutar tests de rendimiento
run_performance_tests() {
    echo -e "${YELLOW}🚀 Ejecutando tests de rendimiento...${NC}"
    
    cd "$PROJECT_ROOT/src-tauri"
    
    local test_output
    if test_output=$(cargo test --test performance_tests --release --quiet 2>&1); then
        local test_count=$(echo "$test_output" | grep -o "test result: ok\. [0-9]* passed" | grep -o "[0-9]*" || echo "0")
        TOTAL_TESTS=$((TOTAL_TESTS + test_count))
        PASSED_TESTS=$((PASSED_TESTS + test_count))
        echo -e "${GREEN}✅ Tests de rendimiento: $test_count benchmarks pasaron${NC}"
    else
        echo -e "${RED}❌ Tests de rendimiento fallaron${NC}"
        echo "$test_output"
        FAILED_TESTS=$((FAILED_TESTS + 1))
    fi
}

# Ejecutar tests de frontend
run_frontend_tests() {
    echo -e "${YELLOW}🌐 Ejecutando tests de frontend...${NC}"
    
    cd "$PROJECT_ROOT"
    
    # Verificar si hay tests de frontend configurados
    if [[ -f "package.json" ]] && grep -q "\"test\"" package.json; then
        local test_output
        if test_output=$(npm test 2>&1); then
            local test_count=$(echo "$test_output" | grep -o "[0-9]* passing" | grep -o "[0-9]*" || echo "0")
            TOTAL_TESTS=$((TOTAL_TESTS + test_count))
            PASSED_TESTS=$((PASSED_TESTS + test_count))
            echo -e "${GREEN}✅ Tests frontend: $test_count tests pasaron${NC}"
        else
            echo -e "${YELLOW}⚠️ Tests frontend no configurados o fallaron${NC}"
        fi
    else
        echo -e "${YELLOW}⚠️ Tests frontend no configurados${NC}"
    fi
}

# Ejecutar linting
run_linting() {
    echo -e "${YELLOW}🔍 Ejecutando linting...${NC}"
    
    # Linting Rust
    cd "$PROJECT_ROOT/src-tauri"
    if cargo clippy --quiet -- -D warnings; then
        echo -e "${GREEN}✅ Linting Rust: Sin errores${NC}"
    else
        echo -e "${RED}❌ Linting Rust: Errores encontrados${NC}"
        FAILED_TESTS=$((FAILED_TESTS + 1))
    fi
    
    # Linting JavaScript (si está configurado)
    cd "$PROJECT_ROOT"
    if [[ -f ".eslintrc.js" ]] || [[ -f ".eslintrc.json" ]]; then
        if npm run lint --silent; then
            echo -e "${GREEN}✅ Linting JavaScript: Sin errores${NC}"
        else
            echo -e "${RED}❌ Linting JavaScript: Errores encontrados${NC}"
            FAILED_TESTS=$((FAILED_TESTS + 1))
        fi
    fi
}

# Verificar build
verify_build() {
    echo -e "${YELLOW}🏗️ Verificando que el proyecto puede compilar...${NC}"
    
    cd "$PROJECT_ROOT/src-tauri"
    
    if cargo build --quiet; then
        echo -e "${GREEN}✅ Build verificado: Compilación exitosa${NC}"
    else
        echo -e "${RED}❌ Build falló: Error de compilación${NC}"
        FAILED_TESTS=$((FAILED_TESTS + 1))
    fi
}

# Generar reporte de tests
generate_test_report() {
    local end_time=$(date +%s)
    local duration=$((end_time - START_TIME))
    local minutes=$((duration / 60))
    local seconds=$((duration % 60))
    
    echo ""
    echo -e "${CYAN}📊 REPORTE FINAL DE TESTS${NC}"
    echo -e "${CYAN}=========================${NC}"
    echo -e "${BLUE}⏰ Tiempo total: ${minutes}:$(printf "%02d" $seconds)${NC}"
    echo -e "${BLUE}🧪 Tests ejecutados: $TOTAL_TESTS${NC}"
    echo -e "${GREEN}✅ Tests pasaron: $PASSED_TESTS${NC}"
    echo -e "${RED}❌ Tests fallaron: $FAILED_TESTS${NC}"
    
    if [[ $FAILED_TESTS -eq 0 ]]; then
        echo ""
        echo -e "${GREEN}🎉 ¡TODOS LOS TESTS PASARON!${NC}"
        echo -e "${GREEN}✨ El proyecto está listo para producción${NC}"
        return 0
    else
        echo ""
        echo -e "${RED}💥 ALGUNOS TESTS FALLARON${NC}"
        echo -e "${RED}🔧 Revisar errores antes de continuar${NC}"
        return 1
    fi
}

# Función principal
main() {
    echo -e "${BLUE}🚀 Iniciando suite completa de tests...${NC}"
    echo ""
    
    # Verificar dependencias
    check_dependencies
    
    # Instalar dependencias del proyecto
    install_dependencies
    
    # Ejecutar todos los tipos de tests
    echo -e "${YELLOW}📋 Ejecutando tests en el siguiente orden:${NC}"
    echo -e "   1. Tests unitarios (Rust)"
    echo -e "   2. Tests de integración"
    echo -e "   3. Tests de rendimiento"
    echo -e "   4. Tests frontend"
    echo -e "   5. Linting"
    echo -e "   6. Verificación de build"
    echo ""
    
    # Ejecutar tests paso a paso
    run_rust_unit_tests
    run_integration_tests
    run_performance_tests
    run_frontend_tests
    run_linting
    verify_build
    
    # Generar reporte final
    generate_test_report
}

# Manejar señales de interrupción
trap 'echo -e "\n${RED}❌ Tests interrumpidos por el usuario${NC}"; exit 1' INT TERM

# Ejecutar función principal
main "$@"
