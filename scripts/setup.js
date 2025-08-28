#!/usr/bin/env node

/**
 * Script de Setup para Navegador de Pruebas Locales
 * 
 * Automatiza la configuración inicial del proyecto:
 * - Verifica dependencias del sistema
 * - Instala dependencias de Node.js y Rust
 * - Configura entorno de desarrollo
 * - Ejecuta verificaciones iniciales
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');
const os = require('os');

// Colores para output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function error(message) {
  log(`❌ Error: ${message}`, 'red');
}

function success(message) {
  log(`✅ ${message}`, 'green');
}

function info(message) {
  log(`ℹ️  ${message}`, 'blue');
}

function warning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

// Función para ejecutar comandos
function exec(command, options = {}) {
  try {
    const result = execSync(command, { 
      encoding: 'utf8', 
      stdio: options.silent ? 'pipe' : 'inherit',
      ...options 
    });
    return result ? result.trim() : '';
  } catch (err) {
    if (!options.allowFailure) {
      throw new Error(`Command failed: ${command}\n${err.message}`);
    }
    return null;
  }
}

// Verificar si un comando existe
function commandExists(command) {
  try {
    const which = os.platform() === 'win32' ? 'where' : 'which';
    exec(`${which} ${command}`, { silent: true });
    return true;
  } catch {
    return false;
  }
}

// Verificar versión de Node.js
function checkNodeVersion() {
  info('Verificando versión de Node.js...');
  
  const nodeVersion = process.version;
  const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
  
  if (majorVersion < 18) {
    error(`Node.js ${nodeVersion} detectado. Se requiere Node.js 18 o superior.`);
    info('Instala Node.js desde: https://nodejs.org/');
    return false;
  }
  
  success(`Node.js ${nodeVersion} ✓`);
  return true;
}

// Verificar npm
function checkNpm() {
  info('Verificando npm...');
  
  if (!commandExists('npm')) {
    error('npm no encontrado');
    return false;
  }
  
  const npmVersion = exec('npm --version', { silent: true });
  success(`npm ${npmVersion} ✓`);
  return true;
}

// Verificar Rust
function checkRust() {
  info('Verificando Rust...');
  
  if (!commandExists('rustc')) {
    warning('Rust no encontrado');
    info('Instala Rust desde: https://rustup.rs/');
    return false;
  }
  
  const rustVersion = exec('rustc --version', { silent: true });
  success(`${rustVersion} ✓`);
  
  // Verificar Cargo
  if (!commandExists('cargo')) {
    error('Cargo no encontrado');
    return false;
  }
  
  const cargoVersion = exec('cargo --version', { silent: true });
  success(`${cargoVersion} ✓`);
  
  return true;
}

// Verificar dependencias del sistema
function checkSystemDependencies() {
  info('Verificando dependencias del sistema...');
  
  const platform = os.platform();
  
  switch (platform) {
    case 'linux':
      return checkLinuxDependencies();
    case 'darwin':
      return checkMacOSDependencies();
    case 'win32':
      return checkWindowsDependencies();
    default:
      warning(`Plataforma ${platform} no soportada oficialmente`);
      return true;
  }
}

function checkLinuxDependencies() {
  const requiredPackages = [
    'libwebkit2gtk-4.0-dev',
    'build-essential',
    'curl',
    'wget',
    'libssl-dev',
    'libgtk-3-dev',
    'libayatana-appindicator3-dev',
    'librsvg2-dev'
  ];
  
  info('Verificando dependencias de Linux...');
  
  // Verificar si dpkg está disponible (Debian/Ubuntu)
  if (commandExists('dpkg')) {
    const missing = [];
    
    for (const pkg of requiredPackages) {
      const result = exec(`dpkg -l | grep ${pkg}`, { silent: true, allowFailure: true });
      if (!result) {
        missing.push(pkg);
      }
    }
    
    if (missing.length > 0) {
      warning('Dependencias faltantes detectadas:');
      missing.forEach(pkg => log(`  - ${pkg}`, 'yellow'));
      info('Instala con: sudo apt install ' + missing.join(' '));
      return false;
    }
  }
  
  success('Dependencias de Linux verificadas');
  return true;
}

function checkMacOSDependencies() {
  info('Verificando dependencias de macOS...');
  
  // Verificar Xcode Command Line Tools
  const result = exec('xcode-select -p', { silent: true, allowFailure: true });
  if (!result) {
    warning('Xcode Command Line Tools no encontradas');
    info('Instala con: xcode-select --install');
    return false;
  }
  
  success('Dependencias de macOS verificadas');
  return true;
}

function checkWindowsDependencies() {
  info('Verificando dependencias de Windows...');
  
  // Verificar Visual Studio Build Tools
  const vsWhere = 'C:\\Program Files (x86)\\Microsoft Visual Studio\\Installer\\vswhere.exe';
  
  try {
    await fs.access(vsWhere);
    success('Visual Studio Build Tools detectadas');
  } catch {
    warning('Visual Studio Build Tools no encontradas');
    info('Instala desde: https://visualstudio.microsoft.com/visual-cpp-build-tools/');
    return false;
  }
  
  return true;
}

// Instalar dependencias de Node.js
async function installNodeDependencies() {
  info('Instalando dependencias de Node.js...');
  
  try {
    exec('npm ci');
    success('Dependencias de Node.js instaladas');
  } catch (err) {
    throw new Error(`Error instalando dependencias de Node.js: ${err.message}`);
  }
}

// Configurar Rust
async function setupRust() {
  info('Configurando Rust...');
  
  try {
    // Actualizar Rust
    if (commandExists('rustup')) {
      exec('rustup update');
      success('Rust actualizado');
    }
    
    // Instalar targets necesarios
    const targets = ['wasm32-unknown-unknown'];
    for (const target of targets) {
      exec(`rustup target add ${target}`, { allowFailure: true });
    }
    
    // Instalar herramientas útiles
    const tools = ['cargo-edit', 'cargo-audit'];
    for (const tool of tools) {
      exec(`cargo install ${tool}`, { allowFailure: true });
    }
    
    success('Rust configurado');
  } catch (err) {
    warning(`Error configurando Rust: ${err.message}`);
  }
}

// Configurar Git hooks
async function setupGitHooks() {
  info('Configurando Git hooks...');
  
  try {
    const hooksDir = '.git/hooks';
    
    // Pre-commit hook
    const preCommitHook = `#!/bin/sh
# Pre-commit hook para Navegador de Pruebas Locales

echo "Ejecutando verificaciones pre-commit..."

# Ejecutar linting
npm run lint
if [ $? -ne 0 ]; then
  echo "❌ Linting falló"
  exit 1
fi

# Ejecutar formateo
npm run format:check
if [ $? -ne 0 ]; then
  echo "❌ Formateo incorrecto"
  echo "Ejecuta: npm run format"
  exit 1
fi

# Ejecutar pruebas unitarias
npm run test:unit
if [ $? -ne 0 ]; then
  echo "❌ Pruebas unitarias fallaron"
  exit 1
fi

echo "✅ Verificaciones pre-commit completadas"
`;
    
    await fs.writeFile(path.join(hooksDir, 'pre-commit'), preCommitHook);
    
    // Hacer ejecutable (Unix)
    if (os.platform() !== 'win32') {
      exec(`chmod +x ${path.join(hooksDir, 'pre-commit')}`);
    }
    
    success('Git hooks configurados');
  } catch (err) {
    warning(`No se pudieron configurar Git hooks: ${err.message}`);
  }
}

// Verificar configuración final
async function verifySetup() {
  info('Verificando configuración...');
  
  try {
    // Verificar que se puede construir
    exec('npm run build', { silent: true });
    success('Build de frontend funciona');
    
    // Verificar que las pruebas pasan
    exec('npm run test:unit', { silent: true });
    success('Pruebas unitarias pasan');
    
    // Verificar configuración de Tauri
    const tauriConf = await fs.readFile('./src-tauri/tauri.conf.json', 'utf8');
    JSON.parse(tauriConf); // Verificar que es JSON válido
    success('Configuración de Tauri válida');
    
  } catch (err) {
    throw new Error(`Verificación falló: ${err.message}`);
  }
}

// Función principal
async function main() {
  try {
    log('🔧 Configurando Navegador de Pruebas Locales...', 'cyan');
    
    // Verificaciones del sistema
    const nodeOk = checkNodeVersion();
    const npmOk = checkNpm();
    const rustOk = checkRust();
    const systemOk = checkSystemDependencies();
    
    if (!nodeOk || !npmOk) {
      error('Dependencias críticas faltantes. Setup abortado.');
      process.exit(1);
    }
    
    if (!rustOk) {
      warning('Rust no encontrado. Algunas funcionalidades pueden no estar disponibles.');
    }
    
    if (!systemOk) {
      warning('Algunas dependencias del sistema faltan. La compilación puede fallar.');
    }
    
    // Instalación y configuración
    await installNodeDependencies();
    
    if (rustOk) {
      await setupRust();
    }
    
    await setupGitHooks();
    
    // Verificación final
    await verifySetup();
    
    success('🎉 Setup completado exitosamente!');
    
    info('Comandos disponibles:');
    info('  npm run dev          - Iniciar servidor de desarrollo');
    info('  npm run tauri dev    - Iniciar aplicación Tauri');
    info('  npm run build        - Construir aplicación');
    info('  npm test             - Ejecutar pruebas');
    info('  npm run lint         - Verificar código');
    info('  npm run format       - Formatear código');
    
  } catch (err) {
    error(err.message);
    process.exit(1);
  }
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  main();
}
