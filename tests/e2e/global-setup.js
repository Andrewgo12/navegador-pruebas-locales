/**
 * @fileoverview Setup global para pruebas E2E
 * @author Navegador Team
 */

const { chromium } = require('@playwright/test');
const fs = require('fs').promises;
const path = require('path');

async function globalSetup(config) {
  console.log('🚀 Iniciando setup global para pruebas E2E...');
  
  try {
    // Crear directorios necesarios para pruebas
    await createTestDirectories();
    
    // Preparar datos de prueba
    await prepareTestData();
    
    // Verificar que el servidor está ejecutándose
    await verifyServerRunning(config.webServer.url);
    
    // Configurar estado inicial de la aplicación
    await setupInitialState(config.webServer.url);
    
    console.log('✅ Setup global completado exitosamente');
    
  } catch (error) {
    console.error('❌ Error en setup global:', error);
    throw error;
  }
}

async function createTestDirectories() {
  console.log('📁 Creando directorios de prueba...');
  
  const directories = [
    'test-results',
    'test-results/screenshots',
    'test-results/videos',
    'test-results/traces',
    'test-results/html-report',
    'tests/fixtures/files',
    'tests/fixtures/databases',
    'tests/fixtures/projects'
  ];
  
  for (const dir of directories) {
    try {
      await fs.mkdir(dir, { recursive: true });
      console.log(`  ✓ Creado: ${dir}`);
    } catch (error) {
      if (error.code !== 'EEXIST') {
        throw error;
      }
    }
  }
}

async function prepareTestData() {
  console.log('📋 Preparando datos de prueba...');
  
  // Crear archivos de prueba
  const testFiles = [
    {
      path: 'tests/fixtures/files/test.html',
      content: `<!DOCTYPE html>
<html>
<head>
    <title>Test Page</title>
</head>
<body>
    <h1>Test Page</h1>
    <p>This is a test page for E2E testing.</p>
</body>
</html>`
    },
    {
      path: 'tests/fixtures/files/test.css',
      content: `body {
    font-family: Arial, sans-serif;
    margin: 0;
    padding: 20px;
}

h1 {
    color: #333;
    border-bottom: 2px solid #007acc;
}`
    },
    {
      path: 'tests/fixtures/files/test.js',
      content: `// Test JavaScript file
console.log('Test file loaded');

function testFunction() {
    return 'Hello from test function';
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded in test file');
});`
    },
    {
      path: 'tests/fixtures/files/test.json',
      content: JSON.stringify({
        name: 'Test Project',
        version: '1.0.0',
        description: 'Test project for E2E testing',
        author: 'Test Author',
        dependencies: {
          'test-lib': '^1.0.0'
        }
      }, null, 2)
    },
    {
      path: 'tests/fixtures/files/test.sql',
      content: `-- Test SQL file
CREATE TABLE IF NOT EXISTS test_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO test_users (name, email) VALUES 
('Test User 1', 'user1@test.com'),
('Test User 2', 'user2@test.com'),
('Test User 3', 'user3@test.com');

SELECT * FROM test_users;`
    }
  ];
  
  for (const file of testFiles) {
    try {
      await fs.mkdir(path.dirname(file.path), { recursive: true });
      await fs.writeFile(file.path, file.content);
      console.log(`  ✓ Archivo creado: ${file.path}`);
    } catch (error) {
      console.error(`  ❌ Error creando ${file.path}:`, error);
    }
  }
  
  // Crear base de datos SQLite de prueba
  await createTestDatabase();
}

async function createTestDatabase() {
  console.log('🗄️ Creando base de datos de prueba...');
  
  const dbPath = 'tests/fixtures/databases/test.db';
  
  try {
    // Crear directorio si no existe
    await fs.mkdir(path.dirname(dbPath), { recursive: true });
    
    // Crear archivo de base de datos vacío
    await fs.writeFile(dbPath, '');
    
    console.log(`  ✓ Base de datos creada: ${dbPath}`);
  } catch (error) {
    console.error('  ❌ Error creando base de datos:', error);
  }
}

async function verifyServerRunning(baseUrl) {
  console.log('🌐 Verificando que el servidor esté ejecutándose...');
  
  const maxRetries = 30;
  const retryDelay = 2000;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      const browser = await chromium.launch();
      const page = await browser.newPage();
      
      const response = await page.goto(baseUrl, { 
        waitUntil: 'networkidle',
        timeout: 10000 
      });
      
      if (response && response.ok()) {
        console.log('  ✓ Servidor respondiendo correctamente');
        await browser.close();
        return;
      }
      
      await browser.close();
    } catch (error) {
      console.log(`  ⏳ Intento ${i + 1}/${maxRetries} - Esperando servidor...`);
      
      if (i === maxRetries - 1) {
        throw new Error(`Servidor no disponible después de ${maxRetries} intentos: ${error.message}`);
      }
      
      await new Promise(resolve => setTimeout(resolve, retryDelay));
    }
  }
}

async function setupInitialState(baseUrl) {
  console.log('⚙️ Configurando estado inicial de la aplicación...');
  
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  try {
    // Navegar a la aplicación
    await page.goto(baseUrl);
    
    // Esperar a que la aplicación se cargue
    await page.waitForSelector('#app', { state: 'visible' });
    
    // Configurar localStorage con datos de prueba
    await page.evaluate(() => {
      localStorage.setItem('navegador-test-mode', 'true');
      localStorage.setItem('navegador-security-level', 'strict');
      localStorage.setItem('navegador-theme', 'dark');
      localStorage.setItem('navegador-language', 'es');
    });
    
    // Verificar que los componentes principales están cargados
    const componentsLoaded = await page.evaluate(() => {
      return !!(
        window.NativeBrowser &&
        window.AdvancedDevTools &&
        window.FileSystemManager &&
        window.SecurityManager
      );
    });
    
    if (!componentsLoaded) {
      throw new Error('Componentes principales no se cargaron correctamente');
    }
    
    console.log('  ✓ Estado inicial configurado');
    
  } catch (error) {
    console.error('  ❌ Error configurando estado inicial:', error);
    throw error;
  } finally {
    await browser.close();
  }
}

module.exports = globalSetup;
