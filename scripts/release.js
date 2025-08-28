#!/usr/bin/env node

/**
 * Script de Release para Navegador de Pruebas Locales
 * 
 * Automatiza el proceso de creación de releases:
 * - Actualiza versiones
 * - Genera changelog
 * - Crea tags
 * - Construye binarios
 * - Publica release
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');
const readline = require('readline');

// Configuración
const CONFIG = {
  packageJsonPath: './package.json',
  cargoTomlPath: './src-tauri/Cargo.toml',
  tauriConfPath: './src-tauri/tauri.conf.json',
  changelogPath: './CHANGELOG.md',
  readmePath: './README.md'
};

// Colores para output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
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
      stdio: 'pipe',
      ...options 
    });
    return result.trim();
  } catch (err) {
    throw new Error(`Command failed: ${command}\n${err.message}`);
  }
}

// Función para hacer preguntas al usuario
function question(prompt) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  return new Promise(resolve => {
    rl.question(prompt, answer => {
      rl.close();
      resolve(answer);
    });
  });
}

// Validar que estamos en un repositorio git limpio
function validateGitState() {
  info('Validando estado del repositorio Git...');
  
  try {
    // Verificar que estamos en un repo git
    exec('git rev-parse --git-dir');
    
    // Verificar que no hay cambios sin commit
    const status = exec('git status --porcelain');
    if (status) {
      throw new Error('Hay cambios sin commit. Commit o stash los cambios antes de hacer release.');
    }
    
    // Verificar que estamos en main/master
    const branch = exec('git branch --show-current');
    if (!['main', 'master'].includes(branch)) {
      const proceed = await question(`Estás en la rama '${branch}'. ¿Continuar? (y/N): `);
      if (proceed.toLowerCase() !== 'y') {
        throw new Error('Release cancelado por el usuario');
      }
    }
    
    success('Estado de Git validado');
  } catch (err) {
    error(err.message);
    process.exit(1);
  }
}

// Obtener versión actual
async function getCurrentVersion() {
  try {
    const packageJson = JSON.parse(await fs.readFile(CONFIG.packageJsonPath, 'utf8'));
    return packageJson.version;
  } catch (err) {
    throw new Error(`No se pudo leer la versión actual: ${err.message}`);
  }
}

// Validar formato de versión
function validateVersion(version) {
  const semverRegex = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
  return semverRegex.test(version);
}

// Actualizar versión en todos los archivos
async function updateVersions(newVersion) {
  info(`Actualizando versión a ${newVersion}...`);
  
  try {
    // Actualizar package.json
    const packageJson = JSON.parse(await fs.readFile(CONFIG.packageJsonPath, 'utf8'));
    packageJson.version = newVersion;
    await fs.writeFile(CONFIG.packageJsonPath, JSON.stringify(packageJson, null, 2) + '\n');
    
    // Actualizar Cargo.toml
    let cargoToml = await fs.readFile(CONFIG.cargoTomlPath, 'utf8');
    cargoToml = cargoToml.replace(/^version = ".*"$/m, `version = "${newVersion}"`);
    await fs.writeFile(CONFIG.cargoTomlPath, cargoToml);
    
    // Actualizar tauri.conf.json
    const tauriConf = JSON.parse(await fs.readFile(CONFIG.tauriConfPath, 'utf8'));
    tauriConf.package.version = newVersion;
    await fs.writeFile(CONFIG.tauriConfPath, JSON.stringify(tauriConf, null, 2) + '\n');
    
    success('Versiones actualizadas en todos los archivos');
  } catch (err) {
    throw new Error(`Error actualizando versiones: ${err.message}`);
  }
}

// Generar changelog
async function updateChangelog(version) {
  info('Actualizando CHANGELOG...');
  
  try {
    const date = new Date().toISOString().split('T')[0];
    const gitLog = exec('git log --oneline --since="1 month ago"');
    
    let changelog = await fs.readFile(CONFIG.changelogPath, 'utf8');
    
    const newEntry = `
## [${version}] - ${date}

### Added
- Nueva funcionalidad agregada en esta versión

### Changed
- Mejoras y cambios en funcionalidades existentes

### Fixed
- Bugs corregidos en esta versión

### Security
- Mejoras de seguridad implementadas

`;
    
    // Insertar nueva entrada después del header
    const lines = changelog.split('\n');
    const insertIndex = lines.findIndex(line => line.startsWith('## [')) || 2;
    lines.splice(insertIndex, 0, newEntry);
    
    await fs.writeFile(CONFIG.changelogPath, lines.join('\n'));
    
    success('CHANGELOG actualizado');
  } catch (err) {
    warning(`No se pudo actualizar CHANGELOG automáticamente: ${err.message}`);
  }
}

// Ejecutar pruebas
async function runTests() {
  info('Ejecutando pruebas...');
  
  try {
    // Pruebas unitarias
    exec('npm run test:unit');
    success('Pruebas unitarias pasaron');
    
    // Linting
    exec('npm run lint');
    success('Linting pasó');
    
    // Formateo
    exec('npm run format:check');
    success('Formateo verificado');
    
  } catch (err) {
    throw new Error(`Las pruebas fallaron: ${err.message}`);
  }
}

// Construir aplicación
async function buildApp() {
  info('Construyendo aplicación...');
  
  try {
    // Limpiar builds anteriores
    exec('npm run clean');
    
    // Construir frontend
    exec('npm run build');
    success('Frontend construido');
    
    // Construir aplicación Tauri
    exec('npm run tauri build');
    success('Aplicación Tauri construida');
    
  } catch (err) {
    throw new Error(`Error en construcción: ${err.message}`);
  }
}

// Crear tag y commit
async function createGitTag(version) {
  info('Creando tag de Git...');
  
  try {
    // Commit cambios de versión
    exec('git add .');
    exec(`git commit -m "chore: release v${version}"`);
    
    // Crear tag
    exec(`git tag -a v${version} -m "Release v${version}"`);
    
    success(`Tag v${version} creado`);
  } catch (err) {
    throw new Error(`Error creando tag: ${err.message}`);
  }
}

// Función principal
async function main() {
  try {
    log('🚀 Iniciando proceso de release...', 'cyan');
    
    // Validar argumentos
    const args = process.argv.slice(2);
    if (args.length === 0) {
      error('Uso: npm run release <version>');
      error('Ejemplo: npm run release 1.0.1');
      process.exit(1);
    }
    
    const newVersion = args[0];
    
    // Validar formato de versión
    if (!validateVersion(newVersion)) {
      error('Formato de versión inválido. Use formato semver (ej: 1.0.1)');
      process.exit(1);
    }
    
    // Obtener versión actual
    const currentVersion = await getCurrentVersion();
    info(`Versión actual: ${currentVersion}`);
    info(`Nueva versión: ${newVersion}`);
    
    // Confirmar con usuario
    const confirm = await question(`¿Proceder con release v${newVersion}? (y/N): `);
    if (confirm.toLowerCase() !== 'y') {
      warning('Release cancelado por el usuario');
      process.exit(0);
    }
    
    // Validar estado de Git
    await validateGitState();
    
    // Ejecutar pruebas
    await runTests();
    
    // Actualizar versiones
    await updateVersions(newVersion);
    
    // Actualizar changelog
    await updateChangelog(newVersion);
    
    // Construir aplicación
    await buildApp();
    
    // Crear tag de Git
    await createGitTag(newVersion);
    
    success(`🎉 Release v${newVersion} completado exitosamente!`);
    
    info('Próximos pasos:');
    info('1. Revisar los archivos generados');
    info('2. Push del tag: git push origin v' + newVersion);
    info('3. Push de los cambios: git push origin main');
    info('4. Crear release en GitHub con los binarios generados');
    
  } catch (err) {
    error(err.message);
    process.exit(1);
  }
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  main();
}

module.exports = {
  validateVersion,
  getCurrentVersion,
  updateVersions,
  updateChangelog,
  runTests,
  buildApp,
  createGitTag
};
