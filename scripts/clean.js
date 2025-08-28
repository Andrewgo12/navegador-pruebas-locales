#!/usr/bin/env node

/**
 * Script de Limpieza para Navegador de Pruebas Locales
 * 
 * Limpia archivos generados y cachés:
 * - Directorios de build
 * - Cachés de Node.js y Rust
 * - Archivos temporales
 * - Logs de desarrollo
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');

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

// Función para eliminar directorio recursivamente
async function removeDirectory(dirPath) {
  try {
    await fs.access(dirPath);
    await fs.rmdir(dirPath, { recursive: true });
    return true;
  } catch (err) {
    if (err.code !== 'ENOENT') {
      warning(`No se pudo eliminar ${dirPath}: ${err.message}`);
    }
    return false;
  }
}

// Función para eliminar archivo
async function removeFile(filePath) {
  try {
    await fs.access(filePath);
    await fs.unlink(filePath);
    return true;
  } catch (err) {
    if (err.code !== 'ENOENT') {
      warning(`No se pudo eliminar ${filePath}: ${err.message}`);
    }
    return false;
  }
}

// Limpiar directorios de build
async function cleanBuildDirectories() {
  info('Limpiando directorios de build...');
  
  const buildDirs = [
    'dist',
    'build',
    'src-tauri/target',
    '.next',
    '.nuxt',
    '.vite'
  ];
  
  let cleaned = 0;
  
  for (const dir of buildDirs) {
    if (await removeDirectory(dir)) {
      success(`Eliminado: ${dir}`);
      cleaned++;
    }
  }
  
  info(`${cleaned} directorios de build limpiados`);
}

// Limpiar cachés
async function cleanCaches() {
  info('Limpiando cachés...');
  
  const cacheDirs = [
    'node_modules/.cache',
    '.npm',
    '.yarn/cache',
    '.pnpm-store',
    '.eslintcache',
    '.jest-cache',
    '.nyc_output',
    'coverage',
    '.coverage',
    'test-results',
    '.playwright'
  ];
  
  let cleaned = 0;
  
  for (const dir of cacheDirs) {
    if (await removeDirectory(dir)) {
      success(`Cache eliminado: ${dir}`);
      cleaned++;
    }
  }
  
  // Limpiar cache de npm
  try {
    exec('npm cache clean --force', { silent: true });
    success('Cache de npm limpiado');
    cleaned++;
  } catch (err) {
    warning('No se pudo limpiar cache de npm');
  }
  
  // Limpiar cache de Cargo
  try {
    exec('cargo clean', { 
      cwd: './src-tauri',
      silent: true,
      allowFailure: true 
    });
    success('Cache de Cargo limpiado');
    cleaned++;
  } catch (err) {
    warning('No se pudo limpiar cache de Cargo');
  }
  
  info(`${cleaned} cachés limpiados`);
}

// Limpiar archivos temporales
async function cleanTempFiles() {
  info('Limpiando archivos temporales...');
  
  const tempFiles = [
    '*.log',
    '*.tmp',
    '.DS_Store',
    'Thumbs.db',
    '*.swp',
    '*.swo',
    '*~',
    '.env.local',
    '.env.development.local',
    '.env.test.local',
    '.env.production.local'
  ];
  
  let cleaned = 0;
  
  // Buscar y eliminar archivos temporales
  for (const pattern of tempFiles) {
    try {
      // Usar find en Unix o dir en Windows para buscar archivos
      const command = process.platform === 'win32' 
        ? `dir /s /b ${pattern}` 
        : `find . -name "${pattern}" -type f`;
      
      const files = exec(command, { silent: true, allowFailure: true });
      
      if (files) {
        const fileList = files.split('\n').filter(f => f.trim());
        
        for (const file of fileList) {
          if (await removeFile(file.trim())) {
            cleaned++;
          }
        }
      }
    } catch (err) {
      // Ignorar errores de búsqueda
    }
  }
  
  info(`${cleaned} archivos temporales limpiados`);
}

// Limpiar logs
async function cleanLogs() {
  info('Limpiando logs...');
  
  const logDirs = [
    'logs',
    '.logs',
    'src-tauri/logs'
  ];
  
  const logFiles = [
    'npm-debug.log*',
    'yarn-debug.log*',
    'yarn-error.log*',
    'lerna-debug.log*',
    'debug.log',
    'error.log'
  ];
  
  let cleaned = 0;
  
  // Limpiar directorios de logs
  for (const dir of logDirs) {
    if (await removeDirectory(dir)) {
      success(`Logs eliminados: ${dir}`);
      cleaned++;
    }
  }
  
  // Limpiar archivos de log individuales
  for (const pattern of logFiles) {
    try {
      const command = process.platform === 'win32' 
        ? `dir /s /b ${pattern}` 
        : `find . -name "${pattern}" -type f`;
      
      const files = exec(command, { silent: true, allowFailure: true });
      
      if (files) {
        const fileList = files.split('\n').filter(f => f.trim());
        
        for (const file of fileList) {
          if (await removeFile(file.trim())) {
            cleaned++;
          }
        }
      }
    } catch (err) {
      // Ignorar errores de búsqueda
    }
  }
  
  info(`${cleaned} archivos de log limpiados`);
}

// Limpiar dependencias (reinstalar)
async function cleanDependencies() {
  info('Limpiando dependencias...');
  
  try {
    // Eliminar node_modules
    if (await removeDirectory('node_modules')) {
      success('node_modules eliminado');
    }
    
    // Eliminar package-lock.json
    if (await removeFile('package-lock.json')) {
      success('package-lock.json eliminado');
    }
    
    // Eliminar Cargo.lock
    if (await removeFile('src-tauri/Cargo.lock')) {
      success('Cargo.lock eliminado');
    }
    
    info('Dependencias limpiadas (reinstala con npm install)');
  } catch (err) {
    warning(`Error limpiando dependencias: ${err.message}`);
  }
}

// Función principal
async function main() {
  try {
    log('🧹 Iniciando limpieza del proyecto...', 'cyan');
    
    const args = process.argv.slice(2);
    const cleanType = args[0] || 'all';
    
    switch (cleanType) {
      case 'build':
        await cleanBuildDirectories();
        break;
        
      case 'cache':
        await cleanCaches();
        break;
        
      case 'temp':
        await cleanTempFiles();
        break;
        
      case 'logs':
        await cleanLogs();
        break;
        
      case 'deps':
      case 'dependencies':
        await cleanDependencies();
        break;
        
      case 'all':
      default:
        await cleanBuildDirectories();
        await cleanCaches();
        await cleanTempFiles();
        await cleanLogs();
        break;
    }
    
    success('🎉 Limpieza completada exitosamente!');
    
    if (cleanType === 'deps' || cleanType === 'dependencies') {
      info('Recuerda ejecutar: npm install');
    }
    
  } catch (err) {
    error(err.message);
    process.exit(1);
  }
}

// Mostrar ayuda
function showHelp() {
  log('Navegador de Pruebas Locales - Script de Limpieza', 'cyan');
  log('');
  log('Uso: npm run clean [tipo]', 'blue');
  log('');
  log('Tipos de limpieza:', 'blue');
  log('  all (default)  - Limpiar todo excepto dependencias');
  log('  build          - Solo directorios de build');
  log('  cache          - Solo cachés');
  log('  temp           - Solo archivos temporales');
  log('  logs           - Solo archivos de log');
  log('  deps           - Dependencias (node_modules, etc.)');
  log('');
  log('Ejemplos:', 'blue');
  log('  npm run clean');
  log('  npm run clean build');
  log('  npm run clean cache');
}

// Verificar argumentos de ayuda
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  showHelp();
  process.exit(0);
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  main();
}

module.exports = {
  cleanBuildDirectories,
  cleanCaches,
  cleanTempFiles,
  cleanLogs,
  cleanDependencies
};
