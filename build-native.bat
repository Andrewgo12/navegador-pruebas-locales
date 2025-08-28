@echo off
echo 🌐 NAVEGADOR DE PRUEBAS LOCALES - CONSTRUCCION NATIVA
echo =====================================================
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

echo 🔧 Instalando dependencias de Tauri...
npm install --save-dev @tauri-apps/cli
if %errorlevel% neq 0 (
    echo ❌ Error al instalar dependencias de Tauri
    pause
    exit /b 1
)

echo ✅ Dependencias de Tauri instaladas
echo.

echo 🏗️ Construyendo aplicación nativa...
echo 📦 Esto puede tomar varios minutos...
echo.

cd src-tauri
cargo build --release
if %errorlevel% neq 0 (
    echo ❌ Error en la construcción de Rust
    echo 💡 Revisa los errores de compilación arriba
    pause
    exit /b 1
)

echo ✅ Construcción de Rust completada
echo.

cd ..
npx tauri build
if %errorlevel% neq 0 (
    echo ❌ Error en la construcción de Tauri
    echo 💡 Revisa los errores de construcción arriba
    pause
    exit /b 1
)

echo.
echo 🎉 ¡CONSTRUCCIÓN COMPLETADA EXITOSAMENTE!
echo ==========================================
echo.
echo 📁 Los archivos de instalación se encuentran en:
echo    📂 src-tauri\target\release\bundle\
echo.
echo 🚀 Archivos generados:
echo    📦 Windows: .msi y .exe
echo    📦 Instalador NSIS: setup.exe
echo.
echo 💡 Para ejecutar la aplicación directamente:
echo    ▶️  src-tauri\target\release\local-test-browser.exe
echo.

echo 🔍 Abriendo carpeta de distribución...
start "" "src-tauri\target\release\bundle\"

echo.
echo ✨ El Navegador de Pruebas Locales está listo para usar
echo 🌐 Aplicación nativa independiente de escritorio
echo 🔒 Especializada en desarrollo local y bases de datos
echo.
pause
