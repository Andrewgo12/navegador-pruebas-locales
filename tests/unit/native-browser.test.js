/**
 * @fileoverview Pruebas unitarias para NativeBrowser
 * @author Navegador Team
 */

describe('NativeBrowser', () => {
  let nativeBrowser;
  let mockTauri;

  beforeEach(() => {
    // Configurar mocks de Tauri
    mockTauri = {
      invoke: jest.fn(),
      event: {
        listen: jest.fn(),
        emit: jest.fn()
      }
    };
    
    global.__TAURI__ = mockTauri;
    
    // Limpiar DOM
    document.body.innerHTML = '';
    
    // Crear instancia de NativeBrowser
    // Simular la carga del script
    const script = document.createElement('script');
    script.textContent = `
      class NativeBrowser {
        constructor() {
          this.tabs = new Map();
          this.activeTabId = null;
          this.history = [];
          this.bookmarks = [];
          this.downloads = [];
        }
        
        async navigateToUrl(url) {
          if (!this.validateUrl(url)) {
            throw new Error('URL no válida');
          }
          
          const tabId = this.activeTabId || await this.createNewTab();
          return await window.__TAURI__.invoke('navigate_to', { tab_id: tabId, url });
        }
        
        validateUrl(url) {
          const validHosts = ['localhost', '127.0.0.1'];
          try {
            const urlObj = new URL(url);
            return validHosts.includes(urlObj.hostname);
          } catch {
            return false;
          }
        }
        
        async createNewTab(url = null) {
          const tabId = 'tab-' + Date.now();
          this.tabs.set(tabId, {
            id: tabId,
            url: url,
            title: 'Nueva pestaña',
            loading: false,
            canGoBack: false,
            canGoForward: false
          });
          
          this.activeTabId = tabId;
          
          if (url) {
            await this.navigateToUrl(url);
          }
          
          return tabId;
        }
        
        async closeTab(tabId) {
          if (!this.tabs.has(tabId)) {
            throw new Error('Pestaña no encontrada');
          }
          
          this.tabs.delete(tabId);
          
          if (this.activeTabId === tabId) {
            const remainingTabs = Array.from(this.tabs.keys());
            this.activeTabId = remainingTabs.length > 0 ? remainingTabs[0] : null;
          }
          
          return await window.__TAURI__.invoke('close_tab', { tab_id: tabId });
        }
        
        getActiveTab() {
          return this.activeTabId ? this.tabs.get(this.activeTabId) : null;
        }
        
        getAllTabs() {
          return Array.from(this.tabs.values());
        }
        
        switchToTab(tabId) {
          if (!this.tabs.has(tabId)) {
            throw new Error('Pestaña no encontrada');
          }
          
          this.activeTabId = tabId;
          return this.tabs.get(tabId);
        }
        
        addToHistory(url, title) {
          this.history.unshift({
            url,
            title,
            timestamp: Date.now()
          });
          
          // Mantener solo los últimos 1000 elementos
          if (this.history.length > 1000) {
            this.history = this.history.slice(0, 1000);
          }
        }
        
        searchHistory(query) {
          return this.history.filter(item => 
            item.url.toLowerCase().includes(query.toLowerCase()) ||
            item.title.toLowerCase().includes(query.toLowerCase())
          );
        }
        
        addBookmark(url, title, folder = 'default') {
          const bookmark = {
            id: 'bookmark-' + Date.now(),
            url,
            title,
            folder,
            created: Date.now()
          };
          
          this.bookmarks.push(bookmark);
          return bookmark;
        }
        
        removeBookmark(bookmarkId) {
          const index = this.bookmarks.findIndex(b => b.id === bookmarkId);
          if (index === -1) {
            throw new Error('Marcador no encontrado');
          }
          
          return this.bookmarks.splice(index, 1)[0];
        }
        
        getBookmarks(folder = null) {
          if (folder) {
            return this.bookmarks.filter(b => b.folder === folder);
          }
          return this.bookmarks;
        }
        
        updateStatus(message) {
          const statusElement = document.getElementById('status-message');
          if (statusElement) {
            statusElement.textContent = message;
          }
        }
      }
      
      window.NativeBrowser = NativeBrowser;
    `;
    document.head.appendChild(script);
    
    nativeBrowser = new window.NativeBrowser();
  });

  afterEach(() => {
    jest.clearAllMocks();
    delete global.__TAURI__;
  });

  describe('Validación de URLs', () => {
    test('debe validar URLs de localhost correctamente', () => {
      expect(nativeBrowser.validateUrl('http://localhost:3000')).toBe(true);
      expect(nativeBrowser.validateUrl('https://localhost:8080')).toBe(true);
      expect(nativeBrowser.validateUrl('http://127.0.0.1:3000')).toBe(true);
    });

    test('debe rechazar URLs externas', () => {
      expect(nativeBrowser.validateUrl('http://google.com')).toBe(false);
      expect(nativeBrowser.validateUrl('https://github.com')).toBe(false);
      expect(nativeBrowser.validateUrl('http://192.168.1.1')).toBe(false);
    });

    test('debe rechazar URLs malformadas', () => {
      expect(nativeBrowser.validateUrl('not-a-url')).toBe(false);
      expect(nativeBrowser.validateUrl('')).toBe(false);
      expect(nativeBrowser.validateUrl('ftp://localhost')).toBe(false);
    });
  });

  describe('Gestión de pestañas', () => {
    test('debe crear una nueva pestaña', async () => {
      const tabId = await nativeBrowser.createNewTab();
      
      expect(tabId).toBeDefined();
      expect(nativeBrowser.tabs.has(tabId)).toBe(true);
      expect(nativeBrowser.activeTabId).toBe(tabId);
    });

    test('debe crear pestaña con URL inicial', async () => {
      const url = 'http://localhost:3000';
      mockTauri.invoke.mockResolvedValue(undefined);
      
      const tabId = await nativeBrowser.createNewTab(url);
      
      expect(mockTauri.invoke).toHaveBeenCalledWith('navigate_to', {
        tab_id: tabId,
        url: url
      });
    });

    test('debe cerrar una pestaña', async () => {
      const tabId = await nativeBrowser.createNewTab();
      mockTauri.invoke.mockResolvedValue(undefined);
      
      await nativeBrowser.closeTab(tabId);
      
      expect(nativeBrowser.tabs.has(tabId)).toBe(false);
      expect(mockTauri.invoke).toHaveBeenCalledWith('close_tab', { tab_id: tabId });
    });

    test('debe cambiar entre pestañas', async () => {
      const tab1 = await nativeBrowser.createNewTab();
      const tab2 = await nativeBrowser.createNewTab();
      
      nativeBrowser.switchToTab(tab1);
      expect(nativeBrowser.activeTabId).toBe(tab1);
      
      nativeBrowser.switchToTab(tab2);
      expect(nativeBrowser.activeTabId).toBe(tab2);
    });

    test('debe obtener información de la pestaña activa', async () => {
      const tabId = await nativeBrowser.createNewTab();
      const activeTab = nativeBrowser.getActiveTab();
      
      expect(activeTab).toBeDefined();
      expect(activeTab.id).toBe(tabId);
    });

    test('debe obtener todas las pestañas', async () => {
      await nativeBrowser.createNewTab();
      await nativeBrowser.createNewTab();
      
      const allTabs = nativeBrowser.getAllTabs();
      expect(allTabs).toHaveLength(2);
    });
  });

  describe('Navegación', () => {
    test('debe navegar a URL válida', async () => {
      const url = 'http://localhost:3000';
      const tabId = await nativeBrowser.createNewTab();
      mockTauri.invoke.mockResolvedValue(undefined);
      
      await nativeBrowser.navigateToUrl(url);
      
      expect(mockTauri.invoke).toHaveBeenCalledWith('navigate_to', {
        tab_id: tabId,
        url: url
      });
    });

    test('debe rechazar navegación a URL inválida', async () => {
      const url = 'http://google.com';
      
      await expect(nativeBrowser.navigateToUrl(url)).rejects.toThrow('URL no válida');
    });
  });

  describe('Historial', () => {
    test('debe agregar entrada al historial', () => {
      const url = 'http://localhost:3000';
      const title = 'Test Page';
      
      nativeBrowser.addToHistory(url, title);
      
      expect(nativeBrowser.history).toHaveLength(1);
      expect(nativeBrowser.history[0].url).toBe(url);
      expect(nativeBrowser.history[0].title).toBe(title);
    });

    test('debe buscar en el historial', () => {
      nativeBrowser.addToHistory('http://localhost:3000', 'Home Page');
      nativeBrowser.addToHistory('http://localhost:8080', 'API Server');
      
      const results = nativeBrowser.searchHistory('home');
      expect(results).toHaveLength(1);
      expect(results[0].title).toBe('Home Page');
    });

    test('debe limitar el tamaño del historial', () => {
      // Agregar más de 1000 entradas
      for (let i = 0; i < 1001; i++) {
        nativeBrowser.addToHistory(`http://localhost:${3000 + i}`, `Page ${i}`);
      }
      
      expect(nativeBrowser.history).toHaveLength(1000);
    });
  });

  describe('Marcadores', () => {
    test('debe agregar marcador', () => {
      const url = 'http://localhost:3000';
      const title = 'Test Page';
      
      const bookmark = nativeBrowser.addBookmark(url, title);
      
      expect(bookmark.id).toBeDefined();
      expect(bookmark.url).toBe(url);
      expect(bookmark.title).toBe(title);
      expect(nativeBrowser.bookmarks).toContain(bookmark);
    });

    test('debe eliminar marcador', () => {
      const bookmark = nativeBrowser.addBookmark('http://localhost:3000', 'Test');
      
      const removed = nativeBrowser.removeBookmark(bookmark.id);
      
      expect(removed).toEqual(bookmark);
      expect(nativeBrowser.bookmarks).not.toContain(bookmark);
    });

    test('debe obtener marcadores por carpeta', () => {
      nativeBrowser.addBookmark('http://localhost:3000', 'Home', 'work');
      nativeBrowser.addBookmark('http://localhost:8080', 'API', 'work');
      nativeBrowser.addBookmark('http://localhost:9000', 'Personal', 'personal');
      
      const workBookmarks = nativeBrowser.getBookmarks('work');
      expect(workBookmarks).toHaveLength(2);
      
      const allBookmarks = nativeBrowser.getBookmarks();
      expect(allBookmarks).toHaveLength(3);
    });
  });

  describe('Actualización de estado', () => {
    test('debe actualizar mensaje de estado', () => {
      // Crear elemento de estado en el DOM
      const statusElement = document.createElement('div');
      statusElement.id = 'status-message';
      document.body.appendChild(statusElement);
      
      const message = 'Test status message';
      nativeBrowser.updateStatus(message);
      
      expect(statusElement.textContent).toBe(message);
    });

    test('debe manejar elemento de estado faltante', () => {
      // No debería lanzar error si el elemento no existe
      expect(() => {
        nativeBrowser.updateStatus('Test message');
      }).not.toThrow();
    });
  });

  describe('Manejo de errores', () => {
    test('debe manejar error al cerrar pestaña inexistente', async () => {
      await expect(nativeBrowser.closeTab('tab-inexistente')).rejects.toThrow('Pestaña no encontrada');
    });

    test('debe manejar error al cambiar a pestaña inexistente', () => {
      expect(() => {
        nativeBrowser.switchToTab('tab-inexistente');
      }).toThrow('Pestaña no encontrada');
    });

    test('debe manejar error al eliminar marcador inexistente', () => {
      expect(() => {
        nativeBrowser.removeBookmark('bookmark-inexistente');
      }).toThrow('Marcador no encontrado');
    });
  });
});
