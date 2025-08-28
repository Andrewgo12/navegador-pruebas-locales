@echo off
echo 🌐 NAVEGADOR DE PRUEBAS LOCALES - MODO DESARROLLO
echo ================================================
echo.

echo 📋 Verificando dependencias...
where cargo >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Error: Rust/Cargo no está instalado
    echo 💡 Instala Rust desde: https://rustup.rs/
    pause
    exit /b 1
)

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Error: Node.js no está instalado
    echo 💡 Instala Node.js desde: https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Dependencias verificadas correctamente
echo.

echo 🔧 Instalando dependencias de desarrollo...
npm install --save-dev @tauri-apps/cli
if %errorlevel% neq 0 (
    echo ⚠️ Advertencia: Error al instalar dependencias de Tauri
    echo 💡 Continuando con las dependencias existentes...
)

echo.
echo 🚀 Iniciando aplicación en modo desarrollo...
echo 📱 Se abrirá una ventana nativa de la aplicación
echo 🔄 Los cambios se recargarán automáticamente
echo.
echo 💡 Para detener la aplicación, presiona Ctrl+C
echo.

echo ⏳ Compilando y ejecutando...
npx tauri dev

if %errorlevel% neq 0 (
    echo.
    echo ❌ Error al ejecutar en modo desarrollo
    echo 💡 Intentando método alternativo...
    echo.
    
    cd src-tauri
    cargo run
    cd ..
)

echo.
echo 👋 Aplicación cerrada
pause
