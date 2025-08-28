/**
 * Panel de Navegador Completo - Navegador de Pruebas Locales
 * Funcionalidades completas de navegador como Chrome, Opera GX, Brave
 */

class BrowserPanel {
    constructor() {
        this.tabs = new Map();
        this.activeTabId = null;
        this.bookmarks = [];
        this.history = [];
        this.downloads = [];
        this.extensions = [];
        this.devToolsOpen = false;
        
        this.init();
    }

    init() {
        this.createBrowserInterface();
        this.setupEventListeners();
        this.loadInitialData();
    }

    createBrowserInterface() {
        const container = document.getElementById('browser-panel');
        if (!container) return;

        container.innerHTML = `
            <div class="browser-container">
                <!-- Barra de herramientas superior -->
                <div class="browser-toolbar">
                    <div class="navigation-controls">
                        <button id="back-btn" class="nav-btn" title="Atrás">
                            <i class="icon-arrow-left"></i>
                        </button>
                        <button id="forward-btn" class="nav-btn" title="Adelante">
                            <i class="icon-arrow-right"></i>
                        </button>
                        <button id="refresh-btn" class="nav-btn" title="Recargar">
                            <i class="icon-refresh"></i>
                        </button>
                        <button id="home-btn" class="nav-btn" title="Inicio">
                            <i class="icon-home"></i>
                        </button>
                    </div>
                    
                    <div class="address-bar-container">
                        <div class="security-indicator" id="security-indicator">
                            <i class="icon-shield"></i>
                        </div>
                        <input type="text" id="address-bar" class="address-bar" 
                               placeholder="Ingresa URL local (localhost, 127.0.0.1)">
                        <button id="go-btn" class="go-btn">Ir</button>
                    </div>
                    
                    <div class="browser-actions">
                        <button id="bookmark-btn" class="action-btn" title="Agregar marcador">
                            <i class="icon-bookmark"></i>
                        </button>
                        <button id="downloads-btn" class="action-btn" title="Descargas">
                            <i class="icon-download"></i>
                        </button>
                        <button id="extensions-btn" class="action-btn" title="Extensiones">
                            <i class="icon-puzzle"></i>
                        </button>
                        <button id="devtools-btn" class="action-btn" title="Herramientas de desarrollo">
                            <i class="icon-code"></i>
                        </button>
                        <button id="settings-btn" class="action-btn" title="Configuración">
                            <i class="icon-settings"></i>
                        </button>
                    </div>
                </div>

                <!-- Barra de pestañas -->
                <div class="tabs-container">
                    <div class="tabs-list" id="tabs-list">
                        <!-- Las pestañas se generan dinámicamente -->
                    </div>
                    <button id="new-tab-btn" class="new-tab-btn" title="Nueva pestaña">
                        <i class="icon-plus"></i>
                    </button>
                </div>

                <!-- Área de contenido principal -->
                <div class="browser-content">
                    <!-- WebView principal -->
                    <div class="webview-container" id="webview-container">
                        <div class="loading-indicator" id="loading-indicator">
                            <div class="spinner"></div>
                            <span>Cargando...</span>
                        </div>
                        <div class="webview-placeholder" id="webview-placeholder">
                            <div class="welcome-screen">
                                <h2>🌐 Navegador de Pruebas Locales</h2>
                                <p>Navegador seguro para desarrollo y testing local</p>
                                <div class="quick-actions">
                                    <button class="quick-action" onclick="browserPanel.navigateToUrl('http://localhost:3000')">
                                        <i class="icon-react"></i>
                                        React App (3000)
                                    </button>
                                    <button class="quick-action" onclick="browserPanel.navigateToUrl('http://localhost:8080')">
                                        <i class="icon-server"></i>
                                        API Server (8080)
                                    </button>
                                    <button class="quick-action" onclick="browserPanel.navigateToUrl('http://localhost:5000')">
                                        <i class="icon-flask"></i>
                                        Flask App (5000)
                                    </button>
                                    <button class="quick-action" onclick="browserPanel.openBookmarks()">
                                        <i class="icon-bookmark"></i>
                                        Marcadores
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Panel lateral (bookmarks, history, downloads, etc.) -->
                    <div class="sidebar" id="browser-sidebar" style="display: none;">
                        <div class="sidebar-header">
                            <h3 id="sidebar-title">Panel</h3>
                            <button id="close-sidebar" class="close-btn">
                                <i class="icon-x"></i>
                            </button>
                        </div>
                        <div class="sidebar-content" id="sidebar-content">
                            <!-- Contenido dinámico -->
                        </div>
                    </div>

                    <!-- Developer Tools -->
                    <div class="devtools-container" id="devtools-container" style="display: none;">
                        <div class="devtools-header">
                            <div class="devtools-tabs">
                                <button class="devtools-tab active" data-panel="console">Console</button>
                                <button class="devtools-tab" data-panel="network">Network</button>
                                <button class="devtools-tab" data-panel="elements">Elements</button>
                                <button class="devtools-tab" data-panel="performance">Performance</button>
                                <button class="devtools-tab" data-panel="security">Security</button>
                            </div>
                            <button id="close-devtools" class="close-btn">
                                <i class="icon-x"></i>
                            </button>
                        </div>
                        <div class="devtools-content" id="devtools-content">
                            <!-- Contenido de DevTools -->
                        </div>
                    </div>
                </div>

                <!-- Barra de estado -->
                <div class="status-bar">
                    <div class="status-left">
                        <span id="page-status">Listo</span>
                        <span id="security-status" class="security-secure">🔒 Seguro</span>
                    </div>
                    <div class="status-center">
                        <span id="url-preview"></span>
                    </div>
                    <div class="status-right">
                        <span id="zoom-level">100%</span>
                        <span id="connection-status">Conectado</span>
                        <span id="performance-indicator">⚡ Rápido</span>
                    </div>
                </div>
            </div>
        `;
    }

    setupEventListeners() {
        // Navegación
        document.getElementById('back-btn')?.addEventListener('click', () => this.goBack());
        document.getElementById('forward-btn')?.addEventListener('click', () => this.goForward());
        document.getElementById('refresh-btn')?.addEventListener('click', () => this.refresh());
        document.getElementById('home-btn')?.addEventListener('click', () => this.goHome());
        document.getElementById('go-btn')?.addEventListener('click', () => this.navigate());

        // Barra de direcciones
        const addressBar = document.getElementById('address-bar');
        addressBar?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.navigate();
            }
        });
        addressBar?.addEventListener('input', (e) => this.onAddressBarInput(e));

        // Acciones del navegador
        document.getElementById('bookmark-btn')?.addEventListener('click', () => this.toggleBookmarks());
        document.getElementById('downloads-btn')?.addEventListener('click', () => this.toggleDownloads());
        document.getElementById('extensions-btn')?.addEventListener('click', () => this.toggleExtensions());
        document.getElementById('devtools-btn')?.addEventListener('click', () => this.toggleDevTools());
        document.getElementById('settings-btn')?.addEventListener('click', () => this.openSettings());

        // Pestañas
        document.getElementById('new-tab-btn')?.addEventListener('click', () => this.createNewTab());

        // Sidebar
        document.getElementById('close-sidebar')?.addEventListener('click', () => this.closeSidebar());

        // DevTools
        document.getElementById('close-devtools')?.addEventListener('click', () => this.closeDevTools());

        // Tabs de DevTools
        document.querySelectorAll('.devtools-tab').forEach(tab => {
            tab.addEventListener('click', (e) => this.switchDevToolsPanel(e.target.dataset.panel));
        });

        // Zoom con Ctrl+Scroll
        document.addEventListener('wheel', (e) => {
            if (e.ctrlKey) {
                e.preventDefault();
                const delta = e.deltaY > 0 ? -0.1 : 0.1;
                this.adjustZoom(delta);
            }
        });

        // Atajos de teclado
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
    }

    async loadInitialData() {
        try {
            // Cargar datos iniciales
            await this.loadBookmarks();
            await this.loadHistory();
            await this.loadDownloads();
            await this.loadExtensions();
            await this.createDefaultTab();
            
            console.log('✅ Datos iniciales del navegador cargados');
        } catch (error) {
            console.error('❌ Error cargando datos iniciales:', error);
        }
    }

    // === NAVEGACIÓN ===

    async navigate() {
        const addressBar = document.getElementById('address-bar');
        const url = addressBar?.value?.trim();
        
        if (!url) return;

        try {
            // Validar URL local
            const validation = await TauriAPI.validateLocalUrl(url);
            if (!validation.is_valid) {
                this.showError('URL no válida: Solo se permiten URLs locales');
                return;
            }

            // Navegar en pestaña activa
            if (this.activeTabId) {
                await TauriAPI.navigateBrowserTab(this.activeTabId, validation.normalized_url);
                await this.updateTabInfo(this.activeTabId, validation.normalized_url);
                this.updateSecurityIndicator(validation.normalized_url);
            }
        } catch (error) {
            this.showError(`Error navegando: ${error.message}`);
        }
    }

    async navigateToUrl(url) {
        const addressBar = document.getElementById('address-bar');
        if (addressBar) {
            addressBar.value = url;
            await this.navigate();
        }
    }

    async goBack() {
        if (this.activeTabId) {
            // Implementar navegación hacia atrás
            console.log('Navegando hacia atrás');
        }
    }

    async goForward() {
        if (this.activeTabId) {
            // Implementar navegación hacia adelante
            console.log('Navegando hacia adelante');
        }
    }

    async refresh() {
        if (this.activeTabId) {
            const tab = this.tabs.get(this.activeTabId);
            if (tab) {
                await this.navigateToUrl(tab.url);
            }
        }
    }

    async goHome() {
        await this.navigateToUrl('http://localhost:3000');
    }

    // === GESTIÓN DE PESTAÑAS ===

    async createNewTab(url = null) {
        try {
            const tabId = await TauriAPI.createBrowserTab(url, 'Nueva pestaña');
            await this.loadTabsFromBackend();
            await this.setActiveTab(tabId);
            
            if (url) {
                await this.navigateToUrl(url);
            }
        } catch (error) {
            this.showError(`Error creando pestaña: ${error.message}`);
        }
    }

    async closeTab(tabId) {
        try {
            await TauriAPI.closeBrowserTab(tabId);
            this.tabs.delete(tabId);
            
            if (this.activeTabId === tabId) {
                // Activar otra pestaña
                const remainingTabs = Array.from(this.tabs.keys());
                if (remainingTabs.length > 0) {
                    await this.setActiveTab(remainingTabs[0]);
                } else {
                    await this.createNewTab();
                }
            }
            
            this.renderTabs();
        } catch (error) {
            this.showError(`Error cerrando pestaña: ${error.message}`);
        }
    }

    async setActiveTab(tabId) {
        try {
            await TauriAPI.setActiveBrowserTab(tabId);
            this.activeTabId = tabId;
            
            // Actualizar UI
            this.renderTabs();
            await this.updateAddressBar();
            await this.updateTabInfo(tabId);
        } catch (error) {
            this.showError(`Error activando pestaña: ${error.message}`);
        }
    }

    async loadTabsFromBackend() {
        try {
            const tabs = await TauriAPI.getAllBrowserTabs();
            this.tabs.clear();
            
            tabs.forEach(tab => {
                this.tabs.set(tab.id, tab);
                if (tab.is_active) {
                    this.activeTabId = tab.id;
                }
            });
            
            this.renderTabs();
        } catch (error) {
            console.error('Error cargando pestañas:', error);
        }
    }

    renderTabs() {
        const tabsList = document.getElementById('tabs-list');
        if (!tabsList) return;

        tabsList.innerHTML = '';

        this.tabs.forEach((tab, tabId) => {
            const tabElement = document.createElement('div');
            tabElement.className = `tab ${tab.is_active ? 'active' : ''}`;
            tabElement.innerHTML = `
                <div class="tab-favicon">
                    ${tab.favicon_url ? `<img src="${tab.favicon_url}" alt="">` : '<i class="icon-globe"></i>'}
                </div>
                <div class="tab-title" title="${tab.title}">${tab.title}</div>
                <div class="tab-controls">
                    ${tab.is_muted ? '<i class="icon-volume-off tab-muted"></i>' : ''}
                    ${tab.is_loading ? '<div class="tab-spinner"></div>' : ''}
                    <button class="tab-close" onclick="browserPanel.closeTab('${tabId}')">
                        <i class="icon-x"></i>
                    </button>
                </div>
            `;
            
            tabElement.addEventListener('click', (e) => {
                if (!e.target.closest('.tab-close')) {
                    this.setActiveTab(tabId);
                }
            });

            tabsList.appendChild(tabElement);
        });
    }

    // === MARCADORES ===

    async toggleBookmarks() {
        await this.openSidebar('bookmarks', 'Marcadores');
    }

    async loadBookmarks() {
        try {
            const result = await TauriAPI.searchBookmarks('', 100);
            this.bookmarks = result.bookmarks;
        } catch (error) {
            console.error('Error cargando marcadores:', error);
        }
    }

    async addCurrentPageToBookmarks() {
        if (!this.activeTabId) return;

        const tab = this.tabs.get(this.activeTabId);
        if (!tab) return;

        try {
            await TauriAPI.addBookmark(tab.title, tab.url, [], null);
            await this.loadBookmarks();
            this.showSuccess('Marcador agregado');
        } catch (error) {
            this.showError(`Error agregando marcador: ${error.message}`);
        }
    }

    renderBookmarksPanel() {
        const content = document.getElementById('sidebar-content');
        if (!content) return;

        const bookmarksHtml = `
            <div class="bookmarks-panel">
                <div class="bookmarks-toolbar">
                    <input type="text" id="bookmarks-search" placeholder="Buscar marcadores..." class="search-input">
                    <button id="add-bookmark-folder" class="btn-secondary">Nueva carpeta</button>
                </div>
                <div class="bookmarks-list" id="bookmarks-list">
                    ${this.bookmarks.map(bookmark => `
                        <div class="bookmark-item" data-id="${bookmark.id}">
                            <div class="bookmark-favicon">
                                ${bookmark.favicon_url ? `<img src="${bookmark.favicon_url}" alt="">` : '<i class="icon-globe"></i>'}
                            </div>
                            <div class="bookmark-info">
                                <div class="bookmark-title">${bookmark.title}</div>
                                <div class="bookmark-url">${bookmark.url}</div>
                                <div class="bookmark-tags">
                                    ${bookmark.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
                                </div>
                            </div>
                            <div class="bookmark-actions">
                                <button class="bookmark-favorite ${bookmark.is_favorite ? 'active' : ''}" 
                                        onclick="browserPanel.toggleBookmarkFavorite('${bookmark.id}')">
                                    <i class="icon-star"></i>
                                </button>
                                <button class="bookmark-edit" onclick="browserPanel.editBookmark('${bookmark.id}')">
                                    <i class="icon-edit"></i>
                                </button>
                                <button class="bookmark-delete" onclick="browserPanel.deleteBookmark('${bookmark.id}')">
                                    <i class="icon-trash"></i>
                                </button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        content.innerHTML = bookmarksHtml;

        // Setup search
        const searchInput = document.getElementById('bookmarks-search');
        searchInput?.addEventListener('input', (e) => this.searchBookmarks(e.target.value));
    }

    // === HISTORIAL ===

    async toggleHistory() {
        await this.openSidebar('history', 'Historial');
    }

    async loadHistory() {
        try {
            this.history = await TauriAPI.getRecentHistory(100);
        } catch (error) {
            console.error('Error cargando historial:', error);
        }
    }

    renderHistoryPanel() {
        const content = document.getElementById('sidebar-content');
        if (!content) return;

        const historyHtml = `
            <div class="history-panel">
                <div class="history-toolbar">
                    <input type="text" id="history-search" placeholder="Buscar en historial..." class="search-input">
                    <button id="clear-history" class="btn-danger">Limpiar historial</button>
                </div>
                <div class="history-list" id="history-list">
                    ${this.history.map(entry => `
                        <div class="history-item" data-id="${entry.id}">
                            <div class="history-time">${new Date(entry.visit_time).toLocaleString()}</div>
                            <div class="history-info">
                                <div class="history-title">${entry.title}</div>
                                <div class="history-url">${entry.url}</div>
                            </div>
                            <div class="history-actions">
                                <button onclick="browserPanel.navigateToUrl('${entry.url}')">
                                    <i class="icon-external-link"></i>
                                </button>
                                <button onclick="browserPanel.addBookmarkFromHistory('${entry.id}')">
                                    <i class="icon-bookmark"></i>
                                </button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        content.innerHTML = historyHtml;
    }

    // === DESCARGAS ===

    async toggleDownloads() {
        await this.openSidebar('downloads', 'Descargas');
    }

    async loadDownloads() {
        try {
            this.downloads = await TauriAPI.getAllDownloads();
        } catch (error) {
            console.error('Error cargando descargas:', error);
        }
    }

    renderDownloadsPanel() {
        const content = document.getElementById('sidebar-content');
        if (!content) return;

        const downloadsHtml = `
            <div class="downloads-panel">
                <div class="downloads-toolbar">
                    <button id="clear-downloads" class="btn-secondary">Limpiar completadas</button>
                </div>
                <div class="downloads-list" id="downloads-list">
                    ${this.downloads.map(download => `
                        <div class="download-item" data-id="${download.id}">
                            <div class="download-info">
                                <div class="download-filename">${download.filename}</div>
                                <div class="download-url">${download.url}</div>
                                <div class="download-progress">
                                    <div class="progress-bar">
                                        <div class="progress-fill" style="width: ${this.calculateDownloadProgress(download)}%"></div>
                                    </div>
                                    <span class="progress-text">${this.formatDownloadStatus(download)}</span>
                                </div>
                            </div>
                            <div class="download-actions">
                                ${this.renderDownloadActions(download)}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        content.innerHTML = downloadsHtml;
    }

    // === DEVELOPER TOOLS ===

    async toggleDevTools() {
        const devtools = document.getElementById('devtools-container');
        if (!devtools) return;

        this.devToolsOpen = !this.devToolsOpen;
        devtools.style.display = this.devToolsOpen ? 'block' : 'none';

        if (this.devToolsOpen) {
            await this.loadDevToolsData();
        }
    }

    async loadDevToolsData() {
        if (!this.activeTabId) return;

        try {
            // Cargar datos de DevTools para la pestaña activa
            const consoleMessages = await TauriAPI.getConsoleMessages(this.activeTabId);
            const networkRequests = await TauriAPI.getNetworkRequests(this.activeTabId);
            const performanceMetrics = await TauriAPI.getPerformanceMetrics(this.activeTabId);

            this.renderDevToolsConsole(consoleMessages);
            this.renderDevToolsNetwork(networkRequests);
            this.renderDevToolsPerformance(performanceMetrics);
        } catch (error) {
            console.error('Error cargando datos de DevTools:', error);
        }
    }

    // === UTILIDADES ===

    async openSidebar(type, title) {
        const sidebar = document.getElementById('browser-sidebar');
        const sidebarTitle = document.getElementById('sidebar-title');
        
        if (!sidebar || !sidebarTitle) return;

        sidebarTitle.textContent = title;
        sidebar.style.display = 'block';

        switch (type) {
            case 'bookmarks':
                this.renderBookmarksPanel();
                break;
            case 'history':
                this.renderHistoryPanel();
                break;
            case 'downloads':
                this.renderDownloadsPanel();
                break;
            case 'extensions':
                this.renderExtensionsPanel();
                break;
        }
    }

    closeSidebar() {
        const sidebar = document.getElementById('browser-sidebar');
        if (sidebar) {
            sidebar.style.display = 'none';
        }
    }

    updateSecurityIndicator(url) {
        const indicator = document.getElementById('security-indicator');
        const status = document.getElementById('security-status');
        
        if (!indicator || !status) return;

        if (url.startsWith('https://')) {
            indicator.className = 'security-indicator secure';
            status.textContent = '🔒 Seguro';
            status.className = 'security-secure';
        } else if (url.startsWith('http://localhost') || url.startsWith('http://127.0.0.1')) {
            indicator.className = 'security-indicator local';
            status.textContent = '🏠 Local';
            status.className = 'security-local';
        } else {
            indicator.className = 'security-indicator insecure';
            status.textContent = '⚠️ No seguro';
            status.className = 'security-insecure';
        }
    }

    showError(message) {
        // Implementar sistema de notificaciones
        console.error(message);
        alert(message); // Temporal
    }

    showSuccess(message) {
        // Implementar sistema de notificaciones
        console.log(message);
    }

    handleKeyboardShortcuts(e) {
        if (e.ctrlKey || e.metaKey) {
            switch (e.key) {
                case 't':
                    e.preventDefault();
                    this.createNewTab();
                    break;
                case 'w':
                    e.preventDefault();
                    if (this.activeTabId) {
                        this.closeTab(this.activeTabId);
                    }
                    break;
                case 'r':
                    e.preventDefault();
                    this.refresh();
                    break;
                case 'l':
                    e.preventDefault();
                    document.getElementById('address-bar')?.focus();
                    break;
                case 'd':
                    e.preventDefault();
                    this.addCurrentPageToBookmarks();
                    break;
                case 'h':
                    e.preventDefault();
                    this.toggleHistory();
                    break;
                case 'j':
                    e.preventDefault();
                    this.toggleDownloads();
                    break;
                case 'F12':
                case 'i':
                    e.preventDefault();
                    this.toggleDevTools();
                    break;
            }
        }
    }
}

// Inicializar panel del navegador
let browserPanel;
document.addEventListener('DOMContentLoaded', () => {
    browserPanel = new BrowserPanel();
});

// Exportar para uso global
window.BrowserPanel = BrowserPanel;
