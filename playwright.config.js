/**
 * Playwright Configuration para Navegador de Pruebas Locales
 * 
 * Configuración para pruebas end-to-end automatizadas
 */

const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  // Directorio de pruebas
  testDir: './tests/e2e',
  
  // Timeout global para pruebas
  timeout: 30000,
  
  // Timeout para expect
  expect: {
    timeout: 5000
  },
  
  // Configuración de ejecución
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  
  // Configuración de reportes
  reporter: [
    ['html', { 
      outputFolder: 'test-results/html-report',
      open: 'never'
    }],
    ['json', { 
      outputFile: 'test-results/results.json' 
    }],
    ['junit', { 
      outputFile: 'test-results/junit.xml' 
    }],
    ['line']
  ],
  
  // Configuración de output
  outputDir: 'test-results/artifacts',
  
  // Configuración global
  use: {
    // URL base para las pruebas
    baseURL: 'http://localhost:3000',
    
    // Configuración de trazas
    trace: 'on-first-retry',
    
    // Screenshots en fallos
    screenshot: 'only-on-failure',
    
    // Videos en fallos
    video: 'retain-on-failure',
    
    // Configuración de navegador
    headless: !!process.env.CI,
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
    
    // Configuración de timeouts
    actionTimeout: 10000,
    navigationTimeout: 30000,
    
    // Configuración de locale
    locale: 'es-ES',
    timezoneId: 'Europe/Madrid',
    
    // Configuración de permisos
    permissions: ['clipboard-read', 'clipboard-write'],
    
    // Configuración de storage
    storageState: undefined,
    
    // Headers personalizados
    extraHTTPHeaders: {
      'X-Test-Environment': 'e2e',
      'X-Test-Runner': 'playwright'
    }
  },

  // Configuración de proyectos (diferentes navegadores)
  projects: [
    {
      name: 'chromium',
      use: { 
        ...devices['Desktop Chrome'],
        channel: 'chrome'
      },
    },
    
    {
      name: 'firefox',
      use: { 
        ...devices['Desktop Firefox'] 
      },
    },
    
    {
      name: 'webkit',
      use: { 
        ...devices['Desktop Safari'] 
      },
    },
    
    // Pruebas en móvil
    {
      name: 'Mobile Chrome',
      use: { 
        ...devices['Pixel 5'] 
      },
    },
    
    {
      name: 'Mobile Safari',
      use: { 
        ...devices['iPhone 12'] 
      },
    },
    
    // Pruebas en tablet
    {
      name: 'Tablet',
      use: { 
        ...devices['iPad Pro'] 
      },
    }
  ],

  // Configuración del servidor web para pruebas
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
    env: {
      NODE_ENV: 'test',
      PORT: '3000'
    }
  },
  
  // Configuración de setup global
  globalSetup: require.resolve('./tests/e2e/global-setup.js'),
  globalTeardown: require.resolve('./tests/e2e/global-teardown.js'),
  
  // Configuración de metadata
  metadata: {
    'test-type': 'e2e',
    'application': 'Navegador de Pruebas Locales',
    'version': '1.0.0',
    'environment': process.env.NODE_ENV || 'test'
  }
});
