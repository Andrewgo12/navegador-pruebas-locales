/**
 * @fileoverview Pruebas end-to-end para flujos completos de usuario
 * @author Navegador Team
 */

const { test, expect } = require('@playwright/test');

test.describe('Navegador de Pruebas Locales - E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Configurar página para pruebas
    await page.goto('http://localhost:3000');
    
    // Esperar a que la aplicación se cargue completamente
    await page.waitForSelector('#app', { state: 'visible' });
    await page.waitForLoadState('networkidle');
  });

  test.describe('Flujo básico de navegación', () => {
    test('debe cargar la aplicación correctamente', async ({ page }) => {
      // Verificar que los elementos principales están presentes
      await expect(page.locator('#browser-container')).toBeVisible();
      await expect(page.locator('#tab-bar')).toBeVisible();
      await expect(page.locator('#address-bar')).toBeVisible();
      await expect(page.locator('#url-input')).toBeVisible();
      await expect(page.locator('#navigate-btn')).toBeVisible();
    });

    test('debe crear nueva pestaña', async ({ page }) => {
      // Hacer clic en botón de nueva pestaña
      await page.click('[data-testid="new-tab-btn"]');
      
      // Verificar que se creó una nueva pestaña
      const tabs = await page.locator('.tab').count();
      expect(tabs).toBeGreaterThan(1);
    });

    test('debe navegar a URL válida', async ({ page }) => {
      const testUrl = 'http://localhost:8080';
      
      // Introducir URL en la barra de direcciones
      await page.fill('#url-input', testUrl);
      await page.click('#navigate-btn');
      
      // Verificar que la navegación fue exitosa
      await page.waitForTimeout(1000); // Esperar navegación
      const currentUrl = await page.locator('#url-input').inputValue();
      expect(currentUrl).toBe(testUrl);
    });

    test('debe mostrar error para URL externa', async ({ page }) => {
      const externalUrl = 'http://google.com';
      
      // Intentar navegar a URL externa
      await page.fill('#url-input', externalUrl);
      await page.click('#navigate-btn');
      
      // Verificar que se muestra mensaje de error
      await expect(page.locator('.error-message')).toBeVisible();
      await expect(page.locator('.error-message')).toContainText('URL no válida');
    });
  });

  test.describe('Herramientas de desarrollo', () => {
    test('debe abrir y cerrar herramientas de desarrollo', async ({ page }) => {
      // Abrir dev tools con F12
      await page.keyboard.press('F12');
      
      // Verificar que se abrieron las herramientas
      await expect(page.locator('#dev-tools-container')).toBeVisible();
      
      // Cerrar dev tools
      await page.keyboard.press('F12');
      
      // Verificar que se cerraron
      await expect(page.locator('#dev-tools-container')).toBeHidden();
    });

    test('debe cambiar entre paneles de dev tools', async ({ page }) => {
      // Abrir dev tools
      await page.keyboard.press('F12');
      
      // Cambiar a panel de red
      await page.click('[data-testid="network-panel-tab"]');
      await expect(page.locator('#network-panel')).toBeVisible();
      
      // Cambiar a panel de elementos
      await page.click('[data-testid="elements-panel-tab"]');
      await expect(page.locator('#elements-panel')).toBeVisible();
    });

    test('debe ejecutar código en consola', async ({ page }) => {
      // Abrir dev tools y ir a consola
      await page.keyboard.press('F12');
      await page.click('[data-testid="console-panel-tab"]');
      
      // Ejecutar código JavaScript
      await page.fill('#console-input', '2 + 2');
      await page.keyboard.press('Enter');
      
      // Verificar resultado
      await expect(page.locator('.console-output')).toContainText('4');
    });
  });

  test.describe('Sistema de archivos', () => {
    test('debe abrir explorador de archivos', async ({ page }) => {
      // Hacer clic en botón de archivos
      await page.click('[data-testid="file-manager-btn"]');
      
      // Verificar que se abre el explorador
      await expect(page.locator('#file-explorer')).toBeVisible();
    });

    test('debe crear nuevo archivo', async ({ page }) => {
      // Abrir explorador de archivos
      await page.click('[data-testid="file-manager-btn"]');
      
      // Hacer clic en nuevo archivo
      await page.click('[data-testid="new-file-btn"]');
      
      // Introducir nombre del archivo
      await page.fill('#file-name-input', 'test.txt');
      await page.click('#create-file-btn');
      
      // Verificar que se creó el archivo
      await expect(page.locator('[data-file="test.txt"]')).toBeVisible();
    });

    test('debe editar y guardar archivo', async ({ page }) => {
      // Abrir archivo existente (simulado)
      await page.click('[data-testid="file-manager-btn"]');
      await page.click('[data-file="example.txt"]');
      
      // Verificar que se abre el editor
      await expect(page.locator('#code-editor')).toBeVisible();
      
      // Editar contenido
      await page.fill('#code-editor textarea', 'Nuevo contenido del archivo');
      
      // Guardar archivo
      await page.keyboard.press('Control+S');
      
      // Verificar que se guardó (sin indicador de modificado)
      await expect(page.locator('.file-modified-indicator')).toBeHidden();
    });
  });

  test.describe('Base de datos SQL', () => {
    test('debe abrir editor SQL', async ({ page }) => {
      // Hacer clic en botón de SQL
      await page.click('[data-testid="sql-editor-btn"]');
      
      // Verificar que se abre el editor
      await expect(page.locator('#sql-editor')).toBeVisible();
    });

    test('debe ejecutar consulta SQL válida', async ({ page }) => {
      // Abrir editor SQL
      await page.click('[data-testid="sql-editor-btn"]');
      
      // Escribir consulta
      await page.fill('#sql-query-input', 'SELECT * FROM users LIMIT 10');
      
      // Ejecutar consulta
      await page.click('#execute-query-btn');
      
      // Verificar resultados
      await expect(page.locator('#query-results')).toBeVisible();
      await expect(page.locator('.result-table')).toBeVisible();
    });

    test('debe rechazar consulta SQL peligrosa', async ({ page }) => {
      // Abrir editor SQL
      await page.click('[data-testid="sql-editor-btn"]');
      
      // Intentar ejecutar consulta peligrosa
      await page.fill('#sql-query-input', 'DROP TABLE users');
      await page.click('#execute-query-btn');
      
      // Verificar mensaje de error de seguridad
      await expect(page.locator('.security-error')).toBeVisible();
      await expect(page.locator('.security-error')).toContainText('Consulta no permitida');
    });
  });

  test.describe('Flujos de trabajo completos', () => {
    test('debe completar flujo de desarrollo web completo', async ({ page }) => {
      // 1. Crear nuevo archivo HTML
      await page.click('[data-testid="file-manager-btn"]');
      await page.click('[data-testid="new-file-btn"]');
      await page.fill('#file-name-input', 'index.html');
      await page.click('#create-file-btn');
      
      // 2. Editar archivo HTML
      await page.click('[data-file="index.html"]');
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head><title>Test Page</title></head>
        <body><h1>Hello World</h1></body>
        </html>
      `;
      await page.fill('#code-editor textarea', htmlContent);
      await page.keyboard.press('Control+S');
      
      // 3. Navegar a la página creada
      await page.fill('#url-input', 'http://localhost:3000/index.html');
      await page.click('#navigate-btn');
      
      // 4. Abrir herramientas de desarrollo
      await page.keyboard.press('F12');
      
      // 5. Inspeccionar elemento
      await page.click('[data-testid="elements-panel-tab"]');
      await expect(page.locator('#elements-panel')).toBeVisible();
      
      // Verificar que todo el flujo funcionó
      expect(true).toBe(true); // Si llegamos aquí, el flujo fue exitoso
    });

    test('debe manejar múltiples pestañas con diferentes contenidos', async ({ page }) => {
      // Crear múltiples pestañas con diferentes URLs
      const urls = [
        'http://localhost:3000',
        'http://localhost:8080',
        'http://localhost:9000'
      ];
      
      for (const url of urls) {
        await page.click('[data-testid="new-tab-btn"]');
        await page.fill('#url-input', url);
        await page.click('#navigate-btn');
        await page.waitForTimeout(500);
      }
      
      // Verificar que se crearon todas las pestañas
      const tabCount = await page.locator('.tab').count();
      expect(tabCount).toBe(urls.length + 1); // +1 por la pestaña inicial
      
      // Cambiar entre pestañas y verificar URLs
      const tabs = await page.locator('.tab').all();
      for (let i = 0; i < Math.min(tabs.length, 3); i++) {
        await tabs[i].click();
        await page.waitForTimeout(200);
        // Verificar que la pestaña está activa
        await expect(tabs[i]).toHaveClass(/active/);
      }
    });
  });

  test.describe('Rendimiento y estabilidad', () => {
    test('debe mantener rendimiento con muchas operaciones', async ({ page }) => {
      const startTime = Date.now();
      
      // Realizar muchas operaciones rápidamente
      for (let i = 0; i < 10; i++) {
        await page.click('[data-testid="new-tab-btn"]');
        await page.fill('#url-input', `http://localhost:${3000 + i}`);
        await page.click('#navigate-btn');
        
        if (i % 3 === 0) {
          await page.keyboard.press('F12'); // Abrir dev tools
          await page.keyboard.press('F12'); // Cerrar dev tools
        }
      }
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Verificar que las operaciones no tomaron demasiado tiempo
      expect(duration).toBeLessThan(30000); // Menos de 30 segundos
      
      // Verificar que la aplicación sigue respondiendo
      await expect(page.locator('#app')).toBeVisible();
    });

    test('debe recuperarse de errores sin crashear', async ({ page }) => {
      // Intentar múltiples operaciones que fallan
      const invalidOperations = [
        () => page.fill('#url-input', 'http://invalid-domain.com'),
        () => page.click('#navigate-btn'),
        () => page.keyboard.press('Control+O'), // Abrir archivo inexistente
        () => page.keyboard.press('Escape')
      ];
      
      for (const operation of invalidOperations) {
        try {
          await operation();
          await page.waitForTimeout(100);
        } catch (error) {
          // Ignorar errores esperados
        }
      }
      
      // Verificar que la aplicación sigue funcionando
      await expect(page.locator('#app')).toBeVisible();
      await page.fill('#url-input', 'http://localhost:3000');
      await page.click('#navigate-btn');
      
      // La navegación válida debe seguir funcionando
      await page.waitForTimeout(1000);
      expect(true).toBe(true); // Si llegamos aquí, la app se recuperó
    });
  });

  test.describe('Accesibilidad', () => {
    test('debe ser navegable con teclado', async ({ page }) => {
      // Navegar usando solo el teclado
      await page.keyboard.press('Tab'); // Ir a barra de direcciones
      await page.keyboard.type('http://localhost:3000');
      await page.keyboard.press('Enter');
      
      await page.waitForTimeout(1000);
      
      // Abrir nueva pestaña con teclado
      await page.keyboard.press('Control+T');
      
      // Verificar que se creó nueva pestaña
      const tabCount = await page.locator('.tab').count();
      expect(tabCount).toBeGreaterThan(1);
    });

    test('debe tener etiquetas ARIA apropiadas', async ({ page }) => {
      // Verificar elementos con roles ARIA
      await expect(page.locator('[role="tablist"]')).toBeVisible();
      await expect(page.locator('[role="tab"]')).toBeVisible();
      await expect(page.locator('[role="tabpanel"]')).toBeVisible();
      
      // Verificar labels
      await expect(page.locator('#url-input')).toHaveAttribute('aria-label');
      await expect(page.locator('#navigate-btn')).toHaveAttribute('aria-label');
    });
  });

  test.describe('Responsive design', () => {
    test('debe adaptarse a diferentes tamaños de pantalla', async ({ page }) => {
      // Probar en desktop
      await page.setViewportSize({ width: 1920, height: 1080 });
      await expect(page.locator('#browser-container')).toBeVisible();
      
      // Probar en tablet
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(page.locator('#browser-container')).toBeVisible();
      
      // Probar en móvil
      await page.setViewportSize({ width: 375, height: 667 });
      await expect(page.locator('#browser-container')).toBeVisible();
      
      // Verificar que los elementos se reorganizan apropiadamente
      const isMobile = await page.locator('body').evaluate(el => 
        window.getComputedStyle(el).getPropertyValue('--is-mobile') === 'true'
      );
      
      if (isMobile) {
        // En móvil, algunos elementos pueden estar ocultos o reorganizados
        await expect(page.locator('#mobile-menu-btn')).toBeVisible();
      }
    });
  });

  test.describe('Integración completa', () => {
    test('debe completar flujo de trabajo de desarrollo completo', async ({ page }) => {
      // 1. Crear proyecto nuevo
      await page.click('[data-testid="file-manager-btn"]');
      await page.click('[data-testid="new-project-btn"]');
      await page.fill('#project-name-input', 'test-project');
      await page.click('#create-project-btn');
      
      // 2. Crear archivo HTML
      await page.click('[data-testid="new-file-btn"]');
      await page.fill('#file-name-input', 'index.html');
      await page.click('#create-file-btn');
      
      // 3. Editar archivo
      const htmlContent = `<!DOCTYPE html>
<html>
<head>
    <title>Test Project</title>
    <style>
        body { font-family: Arial, sans-serif; }
        h1 { color: #333; }
    </style>
</head>
<body>
    <h1>Hello from Test Project</h1>
    <script>
        console.log('Project loaded successfully');
    </script>
</body>
</html>`;
      
      await page.fill('#code-editor textarea', htmlContent);
      await page.keyboard.press('Control+S');
      
      // 4. Navegar a la página
      await page.fill('#url-input', 'http://localhost:3000/test-project/index.html');
      await page.click('#navigate-btn');
      
      // 5. Abrir herramientas de desarrollo
      await page.keyboard.press('F12');
      
      // 6. Verificar en consola
      await page.click('[data-testid="console-panel-tab"]');
      await expect(page.locator('.console-output')).toContainText('Project loaded successfully');
      
      // 7. Inspeccionar elementos
      await page.click('[data-testid="elements-panel-tab"]');
      await expect(page.locator('#elements-panel')).toContainText('<h1>');
      
      // 8. Verificar estilos
      await page.click('[data-testid="styles-panel-tab"]');
      await expect(page.locator('#styles-panel')).toContainText('font-family');
      
      // Verificar que todo el flujo fue exitoso
      expect(true).toBe(true);
    });

    test('debe manejar proyecto con base de datos', async ({ page }) => {
      // 1. Abrir editor SQL
      await page.click('[data-testid="sql-editor-btn"]');
      
      // 2. Crear tabla de prueba
      await page.fill('#sql-query-input', `
        CREATE TABLE IF NOT EXISTS test_users (
          id INTEGER PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT UNIQUE
        )
      `);
      await page.click('#execute-query-btn');
      
      // 3. Insertar datos de prueba
      await page.fill('#sql-query-input', `
        INSERT INTO test_users (name, email) VALUES 
        ('Juan Pérez', 'juan@example.com'),
        ('María García', 'maria@example.com')
      `);
      await page.click('#execute-query-btn');
      
      // 4. Consultar datos
      await page.fill('#sql-query-input', 'SELECT * FROM test_users');
      await page.click('#execute-query-btn');
      
      // 5. Verificar resultados
      await expect(page.locator('#query-results')).toBeVisible();
      await expect(page.locator('.result-table')).toContainText('Juan Pérez');
      await expect(page.locator('.result-table')).toContainText('María García');
      
      // 6. Exportar datos
      await page.click('[data-testid="export-results-btn"]');
      await page.selectOption('#export-format', 'csv');
      await page.click('#export-btn');
      
      // Verificar que se inició la descarga
      const downloadPromise = page.waitForEvent('download');
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toContain('.csv');
    });
  });

  test.describe('Seguridad end-to-end', () => {
    test('debe bloquear intentos de XSS', async ({ page }) => {
      // Intentar inyectar script malicioso
      const maliciousInput = '<script>alert("XSS")</script>';
      
      await page.fill('#url-input', maliciousInput);
      await page.click('#navigate-btn');
      
      // Verificar que se bloqueó
      await expect(page.locator('.security-warning')).toBeVisible();
      
      // Verificar que no se ejecutó el script
      const alerts = [];
      page.on('dialog', dialog => {
        alerts.push(dialog.message());
        dialog.dismiss();
      });
      
      await page.waitForTimeout(1000);
      expect(alerts).toHaveLength(0);
    });

    test('debe mostrar panel de seguridad', async ({ page }) => {
      // Abrir panel de seguridad
      await page.click('[data-testid="security-panel-btn"]');
      
      // Verificar elementos del panel
      await expect(page.locator('#security-panel')).toBeVisible();
      await expect(page.locator('#security-stats')).toBeVisible();
      await expect(page.locator('#security-logs')).toBeVisible();
      
      // Verificar estadísticas
      await expect(page.locator('#blocked-requests-count')).toBeVisible();
      await expect(page.locator('#security-level')).toContainText('strict');
    });
  });
});
