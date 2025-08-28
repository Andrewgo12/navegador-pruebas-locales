/**
 * @fileoverview Pruebas de integración para el navegador completo
 * @author Navegador Team
 */

describe('Browser Integration Tests', () => {
  let browser;
  let devTools;
  let fileManager;
  let securityManager;
  let mockTauri;

  beforeAll(async () => {
    // Configurar timeout más largo para pruebas de integración
    jest.setTimeout(30000);
  });

  beforeEach(async () => {
    // Configurar mocks de Tauri más completos
    mockTauri = {
      invoke: jest.fn(),
      event: {
        listen: jest.fn(),
        emit: jest.fn(),
        once: jest.fn()
      },
      fs: {
        readTextFile: jest.fn(),
        writeTextFile: jest.fn(),
        readDir: jest.fn(),
        createDir: jest.fn(),
        exists: jest.fn()
      },
      dialog: {
        open: jest.fn(),
        save: jest.fn(),
        message: jest.fn()
      }
    };
    
    global.__TAURI__ = mockTauri;
    
    // Limpiar DOM completamente
    document.body.innerHTML = '';
    document.head.innerHTML = '';
    localStorage.clear();
    sessionStorage.clear();
    
    // Crear estructura DOM básica
    document.body.innerHTML = `
      <div id="app">
        <div id="browser-container">
          <div id="tab-bar"></div>
          <div id="address-bar">
            <input id="url-input" type="text" />
            <button id="navigate-btn">Go</button>
          </div>
          <div id="webview-container"></div>
          <div id="status-bar">
            <span id="status-message"></span>
          </div>
        </div>
        <div id="dev-tools-container" style="display: none;">
          <div id="dev-tools-tabs"></div>
          <div id="dev-tools-content"></div>
        </div>
      </div>
    `;
    
    // Inicializar componentes
    await initializeComponents();
  });

  afterEach(() => {
    jest.clearAllMocks();
    delete global.__TAURI__;
  });

  async function initializeComponents() {
    // Simular carga de scripts de componentes
    const components = [
      'NativeBrowser',
      'AdvancedDevTools', 
      'FileSystemManager',
      'SecurityManager'
    ];
    
    for (const component of components) {
      const script = document.createElement('script');
      script.textContent = getComponentScript(component);
      document.head.appendChild(script);
    }
    
    // Inicializar instancias
    browser = new window.NativeBrowser();
    devTools = new window.AdvancedDevTools(browser);
    fileManager = new window.FileSystemManager(browser);
    securityManager = new window.SecurityManager();
    
    // Configurar relaciones entre componentes
    browser.devTools = devTools;
    browser.fileManager = fileManager;
    browser.securityManager = securityManager;
    
    await browser.initialize();
  }

  function getComponentScript(componentName) {
    // Scripts simplificados para pruebas de integración
    const scripts = {
      NativeBrowser: `
        class NativeBrowser {
          constructor() {
            this.tabs = new Map();
            this.activeTabId = null;
            this.initialized = false;
          }
          
          async initialize() {
            this.initialized = true;
            await this.createNewTab('http://localhost:3000');
          }
          
          async createNewTab(url = null) {
            const tabId = 'tab-' + Date.now();
            this.tabs.set(tabId, { id: tabId, url, loading: false });
            this.activeTabId = tabId;
            
            if (url) {
              await this.navigateToUrl(url);
            }
            
            return tabId;
          }
          
          async navigateToUrl(url) {
            if (!this.securityManager.validateUrl(url)) {
              throw new Error('URL no válida');
            }
            
            const tab = this.tabs.get(this.activeTabId);
            tab.loading = true;
            tab.url = url;
            
            await window.__TAURI__.invoke('navigate_to', { 
              tab_id: this.activeTabId, 
              url 
            });
            
            tab.loading = false;
            return true;
          }
          
          openDevTools() {
            if (this.devTools) {
              this.devTools.show();
            }
          }
        }
        window.NativeBrowser = NativeBrowser;
      `,
      
      AdvancedDevTools: `
        class AdvancedDevTools {
          constructor(browser) {
            this.browser = browser;
            this.visible = false;
            this.activePanel = 'console';
            this.panels = new Map();
          }
          
          show() {
            this.visible = true;
            const container = document.getElementById('dev-tools-container');
            if (container) {
              container.style.display = 'block';
            }
          }
          
          hide() {
            this.visible = false;
            const container = document.getElementById('dev-tools-container');
            if (container) {
              container.style.display = 'none';
            }
          }
          
          openPanel(panelName) {
            this.activePanel = panelName;
            this.show();
          }
          
          executeCode(code) {
            try {
              return eval(code);
            } catch (error) {
              return { error: error.message };
            }
          }
        }
        window.AdvancedDevTools = AdvancedDevTools;
      `,
      
      FileSystemManager: `
        class FileSystemManager {
          constructor(browser) {
            this.browser = browser;
            this.openFiles = new Map();
            this.recentFiles = [];
          }
          
          async openFile(path) {
            if (!this.browser.securityManager.validateFileAccess(path)) {
              throw new Error('Acceso a archivo no permitido');
            }
            
            const content = await window.__TAURI__.fs.readTextFile(path);
            const fileInfo = { path, content, modified: false };
            
            this.openFiles.set(path, fileInfo);
            this.addToRecentFiles(path);
            
            return fileInfo;
          }
          
          async saveFile(path, content) {
            await window.__TAURI__.fs.writeTextFile(path, content);
            
            const fileInfo = this.openFiles.get(path);
            if (fileInfo) {
              fileInfo.content = content;
              fileInfo.modified = false;
            }
          }
          
          addToRecentFiles(path) {
            this.recentFiles = this.recentFiles.filter(f => f !== path);
            this.recentFiles.unshift(path);
            this.recentFiles = this.recentFiles.slice(0, 10);
          }
        }
        window.FileSystemManager = FileSystemManager;
      `,
      
      SecurityManager: `
        class SecurityManager {
          constructor() {
            this.allowedHosts = ['localhost', '127.0.0.1'];
            this.blockedRequests = 0;
          }
          
          validateUrl(url) {
            try {
              const urlObj = new URL(url);
              return this.allowedHosts.includes(urlObj.hostname);
            } catch {
              return false;
            }
          }
          
          validateFileAccess(path) {
            return !path.includes('../') && !path.includes('..\\\\');
          }
        }
        window.SecurityManager = SecurityManager;
      `
    };
    
    return scripts[componentName] || '';
  }

  describe('Inicialización del navegador', () => {
    test('debe inicializar todos los componentes correctamente', async () => {
      expect(browser.initialized).toBe(true);
      expect(browser.tabs.size).toBe(1);
      expect(browser.activeTabId).toBeDefined();
      expect(browser.devTools).toBeDefined();
      expect(browser.fileManager).toBeDefined();
      expect(browser.securityManager).toBeDefined();
    });

    test('debe crear pestaña inicial con URL por defecto', async () => {
      const activeTab = browser.tabs.get(browser.activeTabId);
      expect(activeTab.url).toBe('http://localhost:3000');
    });
  });

  describe('Flujo completo de navegación', () => {
    test('debe navegar a URL válida y actualizar interfaz', async () => {
      const url = 'http://localhost:8080';
      mockTauri.invoke.mockResolvedValue(undefined);
      
      await browser.navigateToUrl(url);
      
      const activeTab = browser.tabs.get(browser.activeTabId);
      expect(activeTab.url).toBe(url);
      expect(activeTab.loading).toBe(false);
      expect(mockTauri.invoke).toHaveBeenCalledWith('navigate_to', {
        tab_id: browser.activeTabId,
        url: url
      });
    });

    test('debe rechazar navegación a URL externa', async () => {
      const url = 'http://google.com';
      
      await expect(browser.navigateToUrl(url)).rejects.toThrow('URL no válida');
      expect(securityManager.blockedRequests).toBeGreaterThan(0);
    });

    test('debe crear múltiples pestañas y cambiar entre ellas', async () => {
      const tab2 = await browser.createNewTab('http://localhost:9000');
      const tab3 = await browser.createNewTab('http://localhost:3001');
      
      expect(browser.tabs.size).toBe(3);
      expect(browser.activeTabId).toBe(tab3);
      
      // Cambiar a tab2
      browser.activeTabId = tab2;
      expect(browser.tabs.get(browser.activeTabId).url).toBe('http://localhost:9000');
    });
  });

  describe('Integración con herramientas de desarrollo', () => {
    test('debe abrir herramientas de desarrollo', () => {
      expect(devTools.visible).toBe(false);
      
      browser.openDevTools();
      
      expect(devTools.visible).toBe(true);
      const container = document.getElementById('dev-tools-container');
      expect(container.style.display).toBe('block');
    });

    test('debe cambiar entre paneles de dev tools', () => {
      devTools.openPanel('network');
      
      expect(devTools.activePanel).toBe('network');
      expect(devTools.visible).toBe(true);
    });

    test('debe ejecutar código JavaScript en consola', () => {
      const result = devTools.executeCode('2 + 2');
      expect(result).toBe(4);
      
      const errorResult = devTools.executeCode('invalid.code');
      expect(errorResult.error).toBeDefined();
    });
  });

  describe('Integración con sistema de archivos', () => {
    test('debe abrir archivo válido', async () => {
      const path = '/home/user/test.txt';
      const content = 'Hello, world!';
      mockTauri.fs.readTextFile.mockResolvedValue(content);
      
      const fileInfo = await fileManager.openFile(path);
      
      expect(fileInfo.path).toBe(path);
      expect(fileInfo.content).toBe(content);
      expect(fileManager.openFiles.has(path)).toBe(true);
      expect(fileManager.recentFiles).toContain(path);
    });

    test('debe rechazar acceso a archivo peligroso', async () => {
      const path = '../../../etc/passwd';
      
      await expect(fileManager.openFile(path)).rejects.toThrow('Acceso a archivo no permitido');
    });

    test('debe guardar archivo modificado', async () => {
      const path = '/home/user/test.txt';
      const originalContent = 'Original content';
      const newContent = 'Modified content';
      
      mockTauri.fs.readTextFile.mockResolvedValue(originalContent);
      mockTauri.fs.writeTextFile.mockResolvedValue(undefined);
      
      // Abrir archivo
      await fileManager.openFile(path);
      
      // Guardar con nuevo contenido
      await fileManager.saveFile(path, newContent);
      
      expect(mockTauri.fs.writeTextFile).toHaveBeenCalledWith(path, newContent);
      
      const fileInfo = fileManager.openFiles.get(path);
      expect(fileInfo.content).toBe(newContent);
      expect(fileInfo.modified).toBe(false);
    });
  });

  describe('Integración de seguridad', () => {
    test('debe bloquear múltiples intentos de acceso no autorizado', async () => {
      const externalUrls = [
        'http://google.com',
        'https://github.com',
        'http://malicious-site.com'
      ];
      
      for (const url of externalUrls) {
        await expect(browser.navigateToUrl(url)).rejects.toThrow('URL no válida');
      }
      
      expect(securityManager.blockedRequests).toBe(externalUrls.length);
    });

    test('debe validar archivos y URLs en flujo completo', async () => {
      // Intentar navegar a URL externa
      await expect(browser.navigateToUrl('http://evil.com')).rejects.toThrow();
      
      // Intentar acceder a archivo peligroso
      await expect(fileManager.openFile('../../../etc/passwd')).rejects.toThrow();
      
      // Verificar que las operaciones válidas siguen funcionando
      await expect(browser.navigateToUrl('http://localhost:3000')).resolves.toBe(true);
    });
  });

  describe('Flujos de trabajo complejos', () => {
    test('debe manejar flujo completo: navegación + dev tools + archivos', async () => {
      // 1. Navegar a una página
      mockTauri.invoke.mockResolvedValue(undefined);
      await browser.navigateToUrl('http://localhost:3000');
      
      // 2. Abrir herramientas de desarrollo
      browser.openDevTools();
      expect(devTools.visible).toBe(true);
      
      // 3. Abrir un archivo
      const path = '/home/user/project/index.html';
      const content = '<html><body>Hello</body></html>';
      mockTauri.fs.readTextFile.mockResolvedValue(content);
      
      const fileInfo = await fileManager.openFile(path);
      expect(fileInfo.content).toBe(content);
      
      // 4. Ejecutar código en consola
      const result = devTools.executeCode('document.title');
      expect(result).toBeDefined();
      
      // 5. Verificar estado final
      expect(browser.tabs.size).toBeGreaterThan(0);
      expect(fileManager.openFiles.size).toBe(1);
      expect(devTools.visible).toBe(true);
    });

    test('debe manejar errores en flujo complejo sin corromper estado', async () => {
      // Intentar operaciones que fallan
      await expect(browser.navigateToUrl('http://invalid-url')).rejects.toThrow();
      await expect(fileManager.openFile('../invalid-path')).rejects.toThrow();
      
      // Verificar que el estado sigue siendo válido
      expect(browser.tabs.size).toBeGreaterThan(0);
      expect(browser.activeTabId).toBeDefined();
      
      // Verificar que operaciones válidas siguen funcionando
      mockTauri.invoke.mockResolvedValue(undefined);
      await expect(browser.navigateToUrl('http://localhost:8080')).resolves.toBe(true);
    });
  });

  describe('Gestión de memoria y recursos', () => {
    test('debe limpiar recursos al cerrar pestañas', async () => {
      // Crear múltiples pestañas
      const tabs = [];
      for (let i = 0; i < 5; i++) {
        const tabId = await browser.createNewTab(`http://localhost:${3000 + i}`);
        tabs.push(tabId);
      }
      
      expect(browser.tabs.size).toBe(6); // 5 nuevas + 1 inicial
      
      // Cerrar algunas pestañas
      mockTauri.invoke.mockResolvedValue(undefined);
      for (let i = 0; i < 3; i++) {
        await browser.closeTab(tabs[i]);
      }
      
      expect(browser.tabs.size).toBe(3);
    });

    test('debe mantener archivos recientes limitados', async () => {
      mockTauri.fs.readTextFile.mockResolvedValue('content');
      
      // Abrir más de 10 archivos
      for (let i = 0; i < 15; i++) {
        await fileManager.openFile(`/home/user/file${i}.txt`);
      }
      
      // Verificar que solo se mantienen los últimos 10
      expect(fileManager.recentFiles.length).toBe(10);
      expect(fileManager.recentFiles[0]).toBe('/home/user/file14.txt'); // El más reciente
    });
  });

  describe('Eventos y comunicación entre componentes', () => {
    test('debe propagar eventos entre componentes', async () => {
      const eventSpy = jest.fn();
      mockTauri.event.listen.mockImplementation((event, callback) => {
        if (event === 'navigation-completed') {
          eventSpy.mockImplementation(callback);
        }
      });
      
      // Simular navegación
      mockTauri.invoke.mockResolvedValue(undefined);
      await browser.navigateToUrl('http://localhost:3000');
      
      // Simular evento de navegación completada
      if (eventSpy.mock.calls.length > 0) {
        eventSpy({ url: 'http://localhost:3000', success: true });
      }
      
      expect(mockTauri.event.listen).toHaveBeenCalled();
    });
  });
});
