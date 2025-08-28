# Script de Build para Windows - Navegador de Pruebas Locales
# PowerShell script para compilar y empaquetar la aplicación para Windows

param(
    [string]$BuildType = "release",
    [string]$Architecture = "x86_64",
    [switch]$CreateInstaller = $false,
    [switch]$SignBinary = $false,
    [string]$OutputDir = "dist/windows"
)

# Configuración
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$TauriDir = Join-Path $ProjectRoot "src-tauri"
$DistDir = Join-Path $ProjectRoot $OutputDir

Write-Host "🚀 Iniciando build para Windows" -ForegroundColor Green
Write-Host "Tipo de build: $BuildType" -ForegroundColor Cyan
Write-Host "Arquitectura: $Architecture" -ForegroundColor Cyan
Write-Host "Directorio de salida: $DistDir" -ForegroundColor Cyan

# Verificar prerrequisitos
function Test-Prerequisites {
    Write-Host "🔍 Verificando prerrequisitos..." -ForegroundColor Yellow
    
    # Verificar Rust
    if (!(Get-Command "rustc" -ErrorAction SilentlyContinue)) {
        throw "Rust no está instalado. Instala desde https://rustup.rs/"
    }
    
    # Verificar Tauri CLI
    if (!(Get-Command "cargo" -ErrorAction SilentlyContinue)) {
        throw "Cargo no está disponible"
    }
    
    # Verificar Node.js
    if (!(Get-Command "node" -ErrorAction SilentlyContinue)) {
        throw "Node.js no está instalado"
    }
    
    # Verificar npm
    if (!(Get-Command "npm" -ErrorAction SilentlyContinue)) {
        throw "npm no está disponible"
    }
    
    Write-Host "✅ Prerrequisitos verificados" -ForegroundColor Green
}

# Limpiar builds anteriores
function Clear-PreviousBuilds {
    Write-Host "🧹 Limpiando builds anteriores..." -ForegroundColor Yellow
    
    if (Test-Path $DistDir) {
        Remove-Item -Recurse -Force $DistDir
    }
    
    $TauriTargetDir = Join-Path $TauriDir "target"
    if (Test-Path $TauriTargetDir) {
        Write-Host "Limpiando directorio target de Tauri..." -ForegroundColor Gray
        Remove-Item -Recurse -Force $TauriTargetDir
    }
    
    Write-Host "✅ Limpieza completada" -ForegroundColor Green
}

# Instalar dependencias
function Install-Dependencies {
    Write-Host "📦 Instalando dependencias..." -ForegroundColor Yellow
    
    # Instalar dependencias de Node.js
    Push-Location $ProjectRoot
    try {
        npm install
        Write-Host "✅ Dependencias de Node.js instaladas" -ForegroundColor Green
    }
    finally {
        Pop-Location
    }
    
    # Instalar dependencias de Rust
    Push-Location $TauriDir
    try {
        cargo fetch
        Write-Host "✅ Dependencias de Rust instaladas" -ForegroundColor Green
    }
    finally {
        Pop-Location
    }
}

# Configurar target de Rust para Windows
function Set-RustTarget {
    Write-Host "🎯 Configurando target de Rust..." -ForegroundColor Yellow
    
    $RustTarget = switch ($Architecture) {
        "x86_64" { "x86_64-pc-windows-msvc" }
        "i686" { "i686-pc-windows-msvc" }
        "aarch64" { "aarch64-pc-windows-msvc" }
        default { "x86_64-pc-windows-msvc" }
    }
    
    Write-Host "Target: $RustTarget" -ForegroundColor Cyan
    
    # Instalar target si no existe
    rustup target add $RustTarget
    
    return $RustTarget
}

# Compilar aplicación
function Build-Application {
    param([string]$RustTarget)
    
    Write-Host "🔨 Compilando aplicación..." -ForegroundColor Yellow
    
    Push-Location $TauriDir
    try {
        $BuildArgs = @()
        
        if ($BuildType -eq "release") {
            $BuildArgs += "--release"
        }
        
        $BuildArgs += "--target", $RustTarget
        
        Write-Host "Ejecutando: cargo tauri build $($BuildArgs -join ' ')" -ForegroundColor Gray
        
        # Ejecutar build de Tauri
        $env:TAURI_PRIVATE_KEY = ""  # Deshabilitar firma automática
        cargo tauri build @BuildArgs
        
        if ($LASTEXITCODE -ne 0) {
            throw "Error en la compilación"
        }
        
        Write-Host "✅ Compilación exitosa" -ForegroundColor Green
    }
    finally {
        Pop-Location
    }
}

# Copiar archivos de distribución
function Copy-DistributionFiles {
    param([string]$RustTarget)
    
    Write-Host "📁 Copiando archivos de distribución..." -ForegroundColor Yellow
    
    # Crear directorio de distribución
    New-Item -ItemType Directory -Force -Path $DistDir | Out-Null
    
    # Determinar directorio de build
    $BuildDir = Join-Path $TauriDir "target\$RustTarget"
    if ($BuildType -eq "release") {
        $BuildDir = Join-Path $BuildDir "release"
    } else {
        $BuildDir = Join-Path $BuildDir "debug"
    }
    
    # Buscar ejecutable principal
    $ExeName = "navegador-pruebas-locales.exe"
    $ExePath = Join-Path $BuildDir $ExeName
    
    if (!(Test-Path $ExePath)) {
        # Buscar con nombre alternativo
        $ExePath = Get-ChildItem -Path $BuildDir -Filter "*.exe" | Select-Object -First 1 -ExpandProperty FullName
        if (!$ExePath) {
            throw "No se encontró el ejecutable compilado"
        }
    }
    
    # Copiar ejecutable
    $DestExePath = Join-Path $DistDir $ExeName
    Copy-Item $ExePath $DestExePath
    Write-Host "Ejecutable copiado: $DestExePath" -ForegroundColor Green
    
    # Copiar archivos adicionales
    $AdditionalFiles = @(
        "README.md",
        "LICENSE",
        "CHANGELOG.md"
    )
    
    foreach ($File in $AdditionalFiles) {
        $SourcePath = Join-Path $ProjectRoot $File
        if (Test-Path $SourcePath) {
            $DestPath = Join-Path $DistDir $File
            Copy-Item $SourcePath $DestPath
            Write-Host "Archivo copiado: $File" -ForegroundColor Gray
        }
    }
    
    # Copiar recursos
    $ResourcesDir = Join-Path $ProjectRoot "src\assets"
    if (Test-Path $ResourcesDir) {
        $DestResourcesDir = Join-Path $DistDir "assets"
        Copy-Item -Recurse $ResourcesDir $DestResourcesDir
        Write-Host "Recursos copiados" -ForegroundColor Gray
    }
    
    return $DestExePath
}

# Firmar binario (opcional)
function Sign-Binary {
    param([string]$ExePath)
    
    if (!$SignBinary) {
        return
    }
    
    Write-Host "✍️ Firmando binario..." -ForegroundColor Yellow
    
    # Verificar si signtool está disponible
    $SignTool = Get-Command "signtool.exe" -ErrorAction SilentlyContinue
    if (!$SignTool) {
        Write-Warning "signtool.exe no encontrado. Saltando firma de código."
        return
    }
    
    # Configurar certificado (esto debe ser configurado según tu certificado)
    $CertThumbprint = $env:CODE_SIGNING_CERT_THUMBPRINT
    if (!$CertThumbprint) {
        Write-Warning "Certificado de firma no configurado. Saltando firma."
        return
    }
    
    try {
        & $SignTool.Source sign /sha1 $CertThumbprint /t http://timestamp.digicert.com /fd sha256 $ExePath
        Write-Host "✅ Binario firmado exitosamente" -ForegroundColor Green
    }
    catch {
        Write-Warning "Error firmando binario: $_"
    }
}

# Crear instalador (opcional)
function New-Installer {
    param([string]$ExePath)
    
    if (!$CreateInstaller) {
        return
    }
    
    Write-Host "📦 Creando instalador..." -ForegroundColor Yellow
    
    # Verificar si NSIS está disponible
    $MakeNSIS = Get-Command "makensis.exe" -ErrorAction SilentlyContinue
    if (!$MakeNSIS) {
        Write-Warning "NSIS no encontrado. Saltando creación de instalador."
        return
    }
    
    # Crear script NSIS
    $NSISScript = @"
!define APP_NAME "Navegador de Pruebas Locales"
!define APP_VERSION "1.0.0"
!define APP_PUBLISHER "Tu Empresa"
!define APP_EXE "navegador-pruebas-locales.exe"

Name "`${APP_NAME}"
OutFile "$DistDir\navegador-pruebas-locales-installer.exe"
InstallDir "`$PROGRAMFILES64\`${APP_NAME}"

Page directory
Page instfiles

Section "MainSection" SEC01
    SetOutPath "`$INSTDIR"
    File "$ExePath"
    File /r "$DistDir\assets"
    
    CreateDirectory "`$SMPROGRAMS\`${APP_NAME}"
    CreateShortCut "`$SMPROGRAMS\`${APP_NAME}\`${APP_NAME}.lnk" "`$INSTDIR\`${APP_EXE}"
    CreateShortCut "`$DESKTOP\`${APP_NAME}.lnk" "`$INSTDIR\`${APP_EXE}"
    
    WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\`${APP_NAME}" "DisplayName" "`${APP_NAME}"
    WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\`${APP_NAME}" "UninstallString" "`$INSTDIR\uninstall.exe"
    WriteUninstaller "`$INSTDIR\uninstall.exe"
SectionEnd

Section "Uninstall"
    Delete "`$INSTDIR\`${APP_EXE}"
    Delete "`$INSTDIR\uninstall.exe"
    RMDir /r "`$INSTDIR\assets"
    RMDir "`$INSTDIR"
    
    Delete "`$SMPROGRAMS\`${APP_NAME}\`${APP_NAME}.lnk"
    RMDir "`$SMPROGRAMS\`${APP_NAME}"
    Delete "`$DESKTOP\`${APP_NAME}.lnk"
    
    DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\`${APP_NAME}"
SectionEnd
"@
    
    $NSISScriptPath = Join-Path $DistDir "installer.nsi"
    $NSISScript | Out-File -FilePath $NSISScriptPath -Encoding UTF8
    
    try {
        & $MakeNSIS.Source $NSISScriptPath
        Write-Host "✅ Instalador creado exitosamente" -ForegroundColor Green
    }
    catch {
        Write-Warning "Error creando instalador: $_"
    }
    finally {
        Remove-Item $NSISScriptPath -ErrorAction SilentlyContinue
    }
}

# Generar información de build
function New-BuildInfo {
    Write-Host "📋 Generando información de build..." -ForegroundColor Yellow
    
    $BuildInfo = @{
        timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
        version = "1.0.0"
        build_type = $BuildType
        architecture = $Architecture
        platform = "windows"
        rust_version = (rustc --version)
        node_version = (node --version)
        commit_hash = if (Get-Command "git" -ErrorAction SilentlyContinue) { git rev-parse HEAD } else { "unknown" }
    }
    
    $BuildInfoPath = Join-Path $DistDir "build-info.json"
    $BuildInfo | ConvertTo-Json -Depth 2 | Out-File -FilePath $BuildInfoPath -Encoding UTF8
    
    Write-Host "✅ Información de build guardada" -ForegroundColor Green
}

# Función para generar información de build
function New-BuildInfo {
    Write-Host "📋 Generando información de build..." -ForegroundColor Yellow

    $CommitHash = try { git rev-parse HEAD 2>$null } catch { "unknown" }

    $BuildInfo = @{
        timestamp = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
        version = "1.0.0"
        build_type = $BuildType
        architecture = $Architecture
        platform = "windows"
        rust_version = (rustc --version)
        node_version = (node --version)
        powershell_version = $PSVersionTable.PSVersion.ToString()
        commit_hash = $CommitHash
        installer_created = $CreateInstaller.IsPresent
    }

    $BuildInfoPath = Join-Path $DistDir "build-info.json"
    $BuildInfo | ConvertTo-Json -Depth 3 | Out-File -FilePath $BuildInfoPath -Encoding UTF8

    Write-Host "✅ Información de build guardada en: $BuildInfoPath" -ForegroundColor Green
}

# Función para mostrar resumen del build
function Show-BuildSummary {
    Write-Host "`n📋 RESUMEN DEL BUILD" -ForegroundColor Cyan
    Write-Host "═══════════════════════════════════════" -ForegroundColor Cyan

    $Files = Get-ChildItem -Path $DistDir -File
    $TotalSize = ($Files | Measure-Object -Property Length -Sum).Sum

    Write-Host "📁 Directorio de salida: $DistDir" -ForegroundColor White
    Write-Host "📦 Archivos generados: $($Files.Count)" -ForegroundColor White

    foreach ($File in $Files) {
        $SizeInMB = [math]::Round($File.Length / 1MB, 2)
        Write-Host "   ✓ $($File.Name) ($SizeInMB MB)" -ForegroundColor Gray
    }

    $TotalSizeInMB = [math]::Round($TotalSize / 1MB, 2)
    Write-Host "📊 Tamaño total: $TotalSizeInMB MB" -ForegroundColor White

    Write-Host "`n🔐 Verificación de integridad:" -ForegroundColor Yellow
    Write-Host "   certUtil -hashfile <archivo> SHA256" -ForegroundColor Gray
}

# Función para crear instalador MSI mejorado
function New-MSIInstaller {
    param([string]$ExePath)

    Write-Host "📦 Creando instalador MSI..." -ForegroundColor Yellow

    # Verificar WiX Toolset
    $WixPath = Get-Command "candle.exe" -ErrorAction SilentlyContinue
    if (!$WixPath) {
        Write-Warning "WiX Toolset no está instalado. Saltando creación de instalador MSI."
        return
    }

    # Crear archivo WXS simplificado
    $WxsContent = @"
<?xml version="1.0" encoding="UTF-8"?>
<Wix xmlns="http://schemas.microsoft.com/wix/2006/wi">
    <Product Id="*" Name="Navegador de Pruebas Locales" Language="3082" Version="1.0.0.0"
             Manufacturer="Local Test Browser" UpgradeCode="12345678-1234-1234-1234-123456789012">

        <Package InstallerVersion="200" Compressed="yes" InstallScope="perMachine" />
        <MajorUpgrade DowngradeErrorMessage="Una versión más reciente ya está instalada." />
        <MediaTemplate EmbedCab="yes" />

        <Feature Id="ProductFeature" Title="Navegador de Pruebas Locales" Level="1">
            <ComponentGroupRef Id="ProductComponents" />
        </Feature>

        <Directory Id="TARGETDIR" Name="SourceDir">
            <Directory Id="ProgramFiles64Folder">
                <Directory Id="INSTALLFOLDER" Name="Navegador de Pruebas Locales" />
            </Directory>
        </Directory>

        <ComponentGroup Id="ProductComponents" Directory="INSTALLFOLDER">
            <Component Id="MainExecutable" Guid="*">
                <File Id="MainExe" Source="$ExePath" KeyPath="yes" />
            </Component>
        </ComponentGroup>

    </Product>
</Wix>
"@

    $WxsPath = Join-Path $DistDir "installer.wxs"
    $WxsContent | Out-File -FilePath $WxsPath -Encoding UTF8

    try {
        # Compilar WXS a WIXOBJ
        $WixObjPath = Join-Path $DistDir "installer.wixobj"
        & candle.exe -out $WixObjPath $WxsPath

        # Crear MSI
        $MsiPath = Join-Path $DistDir "navegador-pruebas-locales-installer.msi"
        & light.exe -out $MsiPath $WixObjPath

        Write-Host "✅ Instalador MSI creado exitosamente: $MsiPath" -ForegroundColor Green

        # Limpiar archivos temporales
        Remove-Item $WxsPath -ErrorAction SilentlyContinue
        Remove-Item $WixObjPath -ErrorAction SilentlyContinue

    } catch {
        Write-Warning "Error creando instalador MSI: $_"
    }
}

# Función principal
function Main {
    try {
        $StartTime = Get-Date
        
        Test-Prerequisites
        Clear-PreviousBuilds
        Install-Dependencies
        
        $RustTarget = Set-RustTarget
        Build-Application -RustTarget $RustTarget
        $ExePath = Copy-DistributionFiles -RustTarget $RustTarget
        
        Sign-Binary -ExePath $ExePath
        New-Installer -ExePath $ExePath
        New-BuildInfo
        
        $EndTime = Get-Date
        $Duration = $EndTime - $StartTime
        
        Write-Host ""
        Write-Host "🎉 Build completado exitosamente!" -ForegroundColor Green
        Write-Host "Tiempo total: $($Duration.ToString('mm\:ss'))" -ForegroundColor Cyan
        Write-Host "Archivos generados en: $DistDir" -ForegroundColor Cyan
        
        # Mostrar archivos generados
        Write-Host ""
        Write-Host "📁 Archivos generados:" -ForegroundColor Yellow
        Get-ChildItem -Path $DistDir | ForEach-Object {
            $Size = if ($_.PSIsContainer) { "DIR" } else { "{0:N0} KB" -f ($_.Length / 1KB) }
            Write-Host "  $($_.Name) ($Size)" -ForegroundColor Gray
        }
        
    }
    catch {
        Write-Host ""
        Write-Host "❌ Error durante el build: $_" -ForegroundColor Red
        exit 1
    }
}

# Ejecutar función principal
Main
