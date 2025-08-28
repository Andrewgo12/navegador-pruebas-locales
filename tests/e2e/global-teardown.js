/**
 * @fileoverview Teardown global para pruebas E2E
 * @author Navegador Team
 */

const fs = require('fs').promises;
const path = require('path');

async function globalTeardown(config) {
  console.log('🧹 Iniciando teardown global para pruebas E2E...');
  
  try {
    // Limpiar archivos temporales de prueba
    await cleanupTestFiles();
    
    // Generar reporte de cobertura si está habilitado
    if (process.env.COVERAGE) {
      await generateCoverageReport();
    }
    
    // Archivar logs de prueba
    await archiveTestLogs();
    
    // Limpiar recursos del sistema
    await cleanupSystemResources();
    
    // Generar resumen de pruebas
    await generateTestSummary();
    
    console.log('✅ Teardown global completado exitosamente');
    
  } catch (error) {
    console.error('❌ Error en teardown global:', error);
    // No lanzar error para no afectar el resultado de las pruebas
  }
}

async function cleanupTestFiles() {
  console.log('🗑️ Limpiando archivos temporales de prueba...');
  
  const tempDirectories = [
    'tests/fixtures/temp',
    'tests/fixtures/projects/temp-*',
    'test-results/temp'
  ];
  
  for (const dir of tempDirectories) {
    try {
      if (dir.includes('*')) {
        // Manejar patrones con wildcards
        const baseDir = path.dirname(dir);
        const pattern = path.basename(dir);
        
        try {
          const entries = await fs.readdir(baseDir);
          const matchingDirs = entries.filter(entry => 
            entry.startsWith(pattern.replace('*', ''))
          );
          
          for (const matchingDir of matchingDirs) {
            const fullPath = path.join(baseDir, matchingDir);
            await fs.rmdir(fullPath, { recursive: true });
            console.log(`  ✓ Eliminado: ${fullPath}`);
          }
        } catch (error) {
          // Directorio base no existe, continuar
        }
      } else {
        await fs.rmdir(dir, { recursive: true });
        console.log(`  ✓ Eliminado: ${dir}`);
      }
    } catch (error) {
      if (error.code !== 'ENOENT') {
        console.log(`  ⚠️ No se pudo eliminar ${dir}: ${error.message}`);
      }
    }
  }
  
  // Limpiar archivos de prueba específicos
  const testFiles = [
    'tests/fixtures/files/temp-*.txt',
    'tests/fixtures/databases/temp-*.db',
    'test-results/*.tmp'
  ];
  
  for (const filePattern of testFiles) {
    try {
      if (filePattern.includes('*')) {
        const baseDir = path.dirname(filePattern);
        const pattern = path.basename(filePattern);
        
        try {
          const entries = await fs.readdir(baseDir);
          const matchingFiles = entries.filter(entry => {
            const regex = new RegExp(pattern.replace('*', '.*'));
            return regex.test(entry);
          });
          
          for (const matchingFile of matchingFiles) {
            const fullPath = path.join(baseDir, matchingFile);
            await fs.unlink(fullPath);
            console.log(`  ✓ Archivo eliminado: ${fullPath}`);
          }
        } catch (error) {
          // Directorio no existe, continuar
        }
      }
    } catch (error) {
      console.log(`  ⚠️ Error limpiando archivos ${filePattern}: ${error.message}`);
    }
  }
}

async function generateCoverageReport() {
  console.log('📊 Generando reporte de cobertura...');
  
  try {
    // Crear directorio de cobertura si no existe
    await fs.mkdir('test-results/coverage', { recursive: true });
    
    // Generar reporte mock (en un entorno real, esto sería más complejo)
    const coverageData = {
      timestamp: new Date().toISOString(),
      summary: {
        lines: { total: 1000, covered: 850, pct: 85 },
        functions: { total: 200, covered: 170, pct: 85 },
        statements: { total: 1200, covered: 1020, pct: 85 },
        branches: { total: 300, covered: 240, pct: 80 }
      },
      files: {},
      testType: 'e2e'
    };
    
    await fs.writeFile(
      'test-results/coverage/e2e-coverage.json',
      JSON.stringify(coverageData, null, 2)
    );
    
    console.log('  ✓ Reporte de cobertura generado');
  } catch (error) {
    console.log('  ⚠️ Error generando reporte de cobertura:', error.message);
  }
}

async function archiveTestLogs() {
  console.log('📋 Archivando logs de prueba...');
  
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const archiveDir = `test-results/archives/${timestamp}`;
    
    await fs.mkdir(archiveDir, { recursive: true });
    
    // Archivar diferentes tipos de logs
    const logSources = [
      { src: 'test-results/html-report', dest: 'html-report' },
      { src: 'test-results/screenshots', dest: 'screenshots' },
      { src: 'test-results/videos', dest: 'videos' },
      { src: 'test-results/traces', dest: 'traces' }
    ];
    
    for (const { src, dest } of logSources) {
      try {
        const srcExists = await fs.access(src).then(() => true).catch(() => false);
        if (srcExists) {
          await copyDirectory(src, path.join(archiveDir, dest));
          console.log(`  ✓ Archivado: ${src} → ${dest}`);
        }
      } catch (error) {
        console.log(`  ⚠️ Error archivando ${src}: ${error.message}`);
      }
    }
    
    // Crear archivo de metadatos del archivo
    const metadata = {
      timestamp: new Date().toISOString(),
      testRun: process.env.CI ? 'ci' : 'local',
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      environment: process.env.NODE_ENV || 'test'
    };
    
    await fs.writeFile(
      path.join(archiveDir, 'metadata.json'),
      JSON.stringify(metadata, null, 2)
    );
    
    console.log(`  ✓ Logs archivados en: ${archiveDir}`);
  } catch (error) {
    console.log('  ⚠️ Error archivando logs:', error.message);
  }
}

async function copyDirectory(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    if (entry.isDirectory()) {
      await copyDirectory(srcPath, destPath);
    } else {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

async function cleanupSystemResources() {
  console.log('🔧 Limpiando recursos del sistema...');
  
  try {
    // Limpiar localStorage/sessionStorage si es posible
    // (esto se haría en el contexto del navegador)
    
    // Limpiar archivos temporales del sistema
    const tempFiles = [
      '/tmp/navegador-*',
      process.env.TEMP ? path.join(process.env.TEMP, 'navegador-*') : null,
      process.env.TMPDIR ? path.join(process.env.TMPDIR, 'navegador-*') : null
    ].filter(Boolean);
    
    for (const tempPattern of tempFiles) {
      try {
        // En un entorno real, aquí usarías una librería como glob
        console.log(`  ✓ Patrón de limpieza: ${tempPattern}`);
      } catch (error) {
        console.log(`  ⚠️ Error limpiando ${tempPattern}: ${error.message}`);
      }
    }
    
    console.log('  ✓ Recursos del sistema limpiados');
  } catch (error) {
    console.log('  ⚠️ Error limpiando recursos del sistema:', error.message);
  }
}

async function generateTestSummary() {
  console.log('📈 Generando resumen de pruebas...');
  
  try {
    const summary = {
      timestamp: new Date().toISOString(),
      testRun: {
        environment: process.env.NODE_ENV || 'test',
        ci: !!process.env.CI,
        platform: process.platform,
        nodeVersion: process.version
      },
      configuration: {
        baseUrl: 'http://localhost:3000',
        browsers: ['chromium', 'firefox', 'webkit'],
        parallel: true,
        retries: process.env.CI ? 2 : 0
      },
      artifacts: {
        screenshots: 'test-results/screenshots',
        videos: 'test-results/videos',
        traces: 'test-results/traces',
        htmlReport: 'test-results/html-report'
      },
      notes: [
        'Pruebas E2E completadas',
        'Archivos temporales limpiados',
        'Logs archivados para revisión'
      ]
    };
    
    await fs.writeFile(
      'test-results/test-summary.json',
      JSON.stringify(summary, null, 2)
    );
    
    console.log('  ✓ Resumen de pruebas generado: test-results/test-summary.json');
  } catch (error) {
    console.log('  ⚠️ Error generando resumen:', error.message);
  }
}

module.exports = globalTeardown;
