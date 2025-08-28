/**
 * Navegador de Pruebas Locales - Componente Principal
 * Sistema completo de pestañas y navegación para archivos locales
 */

class LocalBrowser {
    constructor(containerId, options = {}) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.options = {
            maxTabs: 10,
            defaultUrl: 'about:blank',
            allowedProtocols: ['file:', 'http://127.0.0.1', 'http://localhost', 'https://127.0.0.1', 'https://localhost'],
            showDevTools: false,
            enableJavaScript: true,
            ...options
        };
        
        this.tabs = new Map();
        this.activeTabId = null;
        this.tabCounter = 0;
        this.history = new Map();
        
        this.init();
    }
    
    async init() {
        if (!this.container) {
            console.error(`Container with id '${this.containerId}' not found`);
            return;
        }
        
        this.createBrowserHTML();
        this.setupEventListeners();
        
        // Crear primera pestaña
        await this.createTab();
        
        console.log('LocalBrowser inicializado correctamente');
    }
    
    createBrowserHTML() {
        this.container.innerHTML = `
            <div class="local-browser">
                <!-- Barra de pestañas -->
                <div class="tab-bar">
                    <div class="tabs-container" id="tabs-container">
                        <!-- Las pestañas se agregan dinámicamente -->
                    </div>
                    <div class="tab-controls">
                        <button id="new-tab-btn" class="btn btn-icon" title="Nueva pestaña">
                            <span class="icon">➕</span>
                        </button>
                        <button id="tab-menu-btn" class="btn btn-icon" title="Menú de pestañas">
                            <span class="icon">☰</span>
                        </button>
                    </div>
                </div>
                
                <!-- Barra de navegación -->
                <div class="navigation-bar">
                    <div class="nav-controls">
                        <button id="back-btn" class="btn btn-icon" title="Atrás" disabled>
                            <span class="icon">◀</span>
                        </button>
                        <button id="forward-btn" class="btn btn-icon" title="Adelante" disabled>
                            <span class="icon">▶</span>
                        </button>
                        <button id="reload-btn" class="btn btn-icon" title="Recargar">
                            <span class="icon">🔄</span>
                        </button>
                        <button id="home-btn" class="btn btn-icon" title="Inicio">
                            <span class="icon">🏠</span>
                        </button>
                    </div>
                    
                    <div class="address-bar">
                        <div class="url-input-container">
                            <span class="protocol-indicator" id="protocol-indicator">🔒</span>
                            <input type="text" id="url-input" class="url-input" placeholder="Ingresa una ruta local o URL de localhost...">
                            <button id="go-btn" class="btn btn-icon" title="Ir">
                                <span class="icon">→</span>
                            </button>
                        </div>
                    </div>
                    
                    <div class="page-controls">
                        <button id="bookmark-btn" class="btn btn-icon" title="Agregar marcador">
                            <span class="icon">⭐</span>
                        </button>
                        <button id="tools-btn" class="btn btn-icon" title="Herramientas">
                            <span class="icon">🔧</span>
                        </button>
                    </div>
                </div>
                
                <!-- Área de contenido -->
                <div class="content-area" id="content-area">
                    <!-- Los WebViews se agregan dinámicamente -->
                </div>
                
                <!-- Barra de estado -->
                <div class="status-bar">
                    <div class="status-left">
                        <span id="page-status" class="status-text">Listo</span>
                        <span id="security-status" class="security-indicator">🔒 Seguro</span>
                    </div>
                    <div class="status-center">
                        <div id="loading-progress" class="loading-progress hidden">
                            <div class="progress-bar">
                                <div class="progress-fill" id="progress-fill"></div>
                            </div>
                            <span id="loading-text" class="loading-text">Cargando...</span>
                        </div>
                    </div>
                    <div class="status-right">
                        <span id="zoom-level" class="zoom-indicator">100%</span>
                        <button id="zoom-out-btn" class="btn btn-icon btn-sm" title="Reducir zoom">
                            <span class="icon">🔍-</span>
                        </button>
                        <button id="zoom-in-btn" class="btn btn-icon btn-sm" title="Aumentar zoom">
                            <span class="icon">🔍+</span>
                        </button>
                    </div>
                </div>
            </div>
            
            <!-- Menú contextual de pestañas -->
            <div id="tab-context-menu" class="context-menu hidden">
                <div class="menu-item" data-action="reload">🔄 Recargar</div>
                <div class="menu-item" data-action="duplicate">📋 Duplicar</div>
                <div class="menu-separator"></div>
                <div class="menu-item" data-action="close">❌ Cerrar</div>
                <div class="menu-item" data-action="close-others">🗑️ Cerrar otras</div>
                <div class="menu-item" data-action="close-right">➡️ Cerrar a la derecha</div>
            </div>
            
            <!-- Modal de selección de archivo -->
            <div id="file-picker-modal" class="modal hidden">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Seleccionar archivo local</h3>
                        <button class="close-btn" onclick="closeFilePickerModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="file-picker">
                            <input type="file" id="file-input" accept=".html,.htm,.txt,.json,.xml,.css,.js">
                            <div class="file-drop-zone" id="file-drop-zone">
                                <div class="drop-zone-content">
                                    <span class="drop-icon">📁</span>
                                    <p>Arrastra un archivo aquí o haz clic para seleccionar</p>
                                    <small>Archivos soportados: HTML, TXT, JSON, XML, CSS, JS</small>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="closeFilePickerModal()">
                            Cancelar
                        </button>
                        <button type="button" id="open-file-btn" class="btn btn-primary">
                            <span class="icon">📂</span>
                            Abrir archivo
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
    
    setupEventListeners() {
        // Botones de navegación
        document.getElementById('back-btn').addEventListener('click', () => this.goBack());
        document.getElementById('forward-btn').addEventListener('click', () => this.goForward());
        document.getElementById('reload-btn').addEventListener('click', () => this.reloadCurrentTab());
        document.getElementById('home-btn').addEventListener('click', () => this.goHome());
        
        // Barra de direcciones
        const urlInput = document.getElementById('url-input');
        urlInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.navigateToUrl(urlInput.value);
            }
        });
        
        document.getElementById('go-btn').addEventListener('click', () => {
            this.navigateToUrl(urlInput.value);
        });
        
        // Controles de pestañas
        document.getElementById('new-tab-btn').addEventListener('click', () => this.createTab());
        document.getElementById('tab-menu-btn').addEventListener('click', () => this.showTabMenu());
        
        // Controles de página
        document.getElementById('bookmark-btn').addEventListener('click', () => this.addBookmark());
        document.getElementById('tools-btn').addEventListener('click', () => this.showToolsMenu());
        
        // Controles de zoom
        document.getElementById('zoom-in-btn').addEventListener('click', () => this.zoomIn());
        document.getElementById('zoom-out-btn').addEventListener('click', () => this.zoomOut());
        
        // Selector de archivos
        document.getElementById('file-input').addEventListener('change', (e) => this.handleFileSelection(e));
        document.getElementById('open-file-btn').addEventListener('click', () => this.openSelectedFile());
        
        // Drag and drop
        const dropZone = document.getElementById('file-drop-zone');
        dropZone.addEventListener('dragover', (e) => this.handleDragOver(e));
        dropZone.addEventListener('drop', (e) => this.handleFileDrop(e));
        dropZone.addEventListener('click', () => document.getElementById('file-input').click());
        
        // Menú contextual
        document.addEventListener('click', () => this.hideContextMenu());
        
        // Atajos de teclado
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
    }
    
    async createTab(url = null) {
        if (this.tabs.size >= this.options.maxTabs) {
            this.showNotification('Máximo de pestañas alcanzado', 'warning');
            return null;
        }
        
        const tabId = `tab-${++this.tabCounter}`;
        const initialUrl = url || this.options.defaultUrl;
        
        try {
            // Crear pestaña usando comando Tauri
            const { invoke } = await import('@tauri-apps/api/core');
            const createdTabId = await invoke('create_tab', { url: initialUrl });
            
            // Crear elemento de pestaña en la UI
            const tabElement = this.createTabElement(tabId, 'Nueva pestaña');
            document.getElementById('tabs-container').appendChild(tabElement);
            
            // Registrar pestaña
            const tabData = {
                id: tabId,
                tauriTabId: createdTabId,
                element: tabElement,
                url: initialUrl,
                title: 'Nueva pestaña',
                isLoading: false,
                canGoBack: false,
                canGoForward: false,
                zoomLevel: 1.0
            };
            
            this.tabs.set(tabId, tabData);
            this.history.set(tabId, []);
            
            // Activar pestaña
            await this.setActiveTab(tabId);
            
            console.log('Pestaña creada:', tabId);
            return tabId;
            
        } catch (error) {
            console.error('Error creando pestaña:', error);
            this.showNotification('Error creando pestaña', 'error');
            return null;
        }
    }
    
    createTabElement(tabId, title) {
        const tabElement = document.createElement('div');
        tabElement.className = 'tab';
        tabElement.dataset.tabId = tabId;
        
        tabElement.innerHTML = `
            <div class="tab-content">
                <span class="tab-icon">📄</span>
                <span class="tab-title" title="${title}">${this.truncateTitle(title)}</span>
                <button class="tab-close-btn" title="Cerrar pestaña">
                    <span class="icon">✕</span>
                </button>
            </div>
        `;
        
        // Event listeners para la pestaña
        tabElement.addEventListener('click', (e) => {
            if (!e.target.closest('.tab-close-btn')) {
                this.setActiveTab(tabId);
            }
        });
        
        tabElement.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.showTabContextMenu(e, tabId);
        });
        
        tabElement.querySelector('.tab-close-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.closeTab(tabId);
        });
        
        return tabElement;
    }
    
    async setActiveTab(tabId) {
        if (!this.tabs.has(tabId)) {
            console.error('Pestaña no encontrada:', tabId);
            return;
        }
        
        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const tabData = this.tabs.get(tabId);
            
            // Cambiar pestaña activa en Tauri
            await invoke('set_active_tab', { tabId: tabData.tauriTabId });
            
            // Actualizar UI
            document.querySelectorAll('.tab').forEach(tab => {
                tab.classList.remove('active');
            });
            
            tabData.element.classList.add('active');
            this.activeTabId = tabId;
            
            // Actualizar controles de navegación
            this.updateNavigationControls();
            this.updateAddressBar();
            this.updatePageStatus();
            
            console.log('Pestaña activa cambiada a:', tabId);
            
        } catch (error) {
            console.error('Error cambiando pestaña activa:', error);
            this.showNotification('Error cambiando pestaña', 'error');
        }
    }
    
    async closeTab(tabId) {
        if (!this.tabs.has(tabId)) {
            return;
        }
        
        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const tabData = this.tabs.get(tabId);
            
            // Cerrar pestaña en Tauri
            await invoke('close_tab', { tabId: tabData.tauriTabId });
            
            // Remover de UI
            tabData.element.remove();
            this.tabs.delete(tabId);
            this.history.delete(tabId);
            
            // Si era la pestaña activa, activar otra
            if (this.activeTabId === tabId) {
                const remainingTabs = Array.from(this.tabs.keys());
                if (remainingTabs.length > 0) {
                    await this.setActiveTab(remainingTabs[0]);
                } else {
                    // Crear nueva pestaña si no quedan
                    await this.createTab();
                }
            }
            
            console.log('Pestaña cerrada:', tabId);
            
        } catch (error) {
            console.error('Error cerrando pestaña:', error);
            this.showNotification('Error cerrando pestaña', 'error');
        }
    }
    
    // Métodos de utilidad
    truncateTitle(title, maxLength = 20) {
        if (title.length <= maxLength) return title;
        return title.substring(0, maxLength - 3) + '...';
    }
    
    showNotification(message, type = 'info') {
        if (window.notificationManager) {
            window.notificationManager.show(message, type);
        } else {
            console.log(`[${type.toUpperCase()}] ${message}`);
        }
    }
    
    updateNavigationControls() {
        if (!this.activeTabId) return;
        
        const tabData = this.tabs.get(this.activeTabId);
        if (!tabData) return;
        
        document.getElementById('back-btn').disabled = !tabData.canGoBack;
        document.getElementById('forward-btn').disabled = !tabData.canGoForward;
    }
    
    updateAddressBar() {
        if (!this.activeTabId) return;
        
        const tabData = this.tabs.get(this.activeTabId);
        if (!tabData) return;
        
        document.getElementById('url-input').value = tabData.url;
        this.updateProtocolIndicator(tabData.url);
    }
    
    updateProtocolIndicator(url) {
        const indicator = document.getElementById('protocol-indicator');
        
        if (url.startsWith('file://')) {
            indicator.textContent = '📁';
            indicator.title = 'Archivo local';
        } else if (url.startsWith('https://')) {
            indicator.textContent = '🔒';
            indicator.title = 'Conexión segura';
        } else if (url.startsWith('http://')) {
            indicator.textContent = '🔓';
            indicator.title = 'Conexión no segura';
        } else {
            indicator.textContent = '📄';
            indicator.title = 'Página local';
        }
    }
    
    updatePageStatus() {
        if (!this.activeTabId) return;

        const tabData = this.tabs.get(this.activeTabId);
        if (!tabData) return;

        const statusText = document.getElementById('page-status');
        const zoomLevel = document.getElementById('zoom-level');

        statusText.textContent = tabData.isLoading ? 'Cargando...' : 'Listo';
        zoomLevel.textContent = `${Math.round(tabData.zoomLevel * 100)}%`;
    }

    // =============================================================================
    // MÉTODOS DE NAVEGACIÓN
    // =============================================================================

    async navigateToUrl(url) {
        if (!this.activeTabId || !url.trim()) {
            return;
        }

        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const tabData = this.tabs.get(this.activeTabId);

            // Validar y sanitizar URL
            const sanitizedUrl = await this.validateAndSanitizeUrl(url);

            // Navegar usando comando Tauri
            await invoke('navigate_to', {
                tabId: tabData.tauriTabId,
                url: sanitizedUrl
            });

            // Actualizar estado de la pestaña
            tabData.url = sanitizedUrl;
            tabData.isLoading = true;

            // Actualizar UI
            this.updateAddressBar();
            this.updatePageStatus();
            this.showLoadingProgress();

            // Agregar al historial
            this.addToHistory(this.activeTabId, sanitizedUrl);

            console.log('Navegando a:', sanitizedUrl);

        } catch (error) {
            console.error('Error navegando:', error);
            this.showNotification('Error navegando a la URL', 'error');
        }
    }

    async validateAndSanitizeUrl(url) {
        try {
            const { invoke } = await import('@tauri-apps/api/core');

            // Si no tiene protocolo, asumir file://
            if (!url.includes('://')) {
                if (url.startsWith('/') || url.includes('\\')) {
                    // Ruta absoluta
                    return await invoke('file_path_to_url', { filePath: url });
                } else {
                    // Ruta relativa o nombre de archivo
                    url = `file://${url}`;
                }
            }

            // Validar URL usando comando Tauri
            const isValid = await invoke('validate_url', { url });

            if (!isValid) {
                throw new Error('URL no permitida');
            }

            return url;

        } catch (error) {
            throw new Error(`URL inválida: ${error.message}`);
        }
    }

    async goBack() {
        if (!this.activeTabId) return;

        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const tabData = this.tabs.get(this.activeTabId);

            await invoke('go_back', { tabId: tabData.tauriTabId });

            // Actualizar estado
            this.updateNavigationState();

            console.log('Navegando hacia atrás');

        } catch (error) {
            console.error('Error navegando hacia atrás:', error);
            this.showNotification('Error navegando hacia atrás', 'error');
        }
    }

    async goForward() {
        if (!this.activeTabId) return;

        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const tabData = this.tabs.get(this.activeTabId);

            await invoke('go_forward', { tabId: tabData.tauriTabId });

            // Actualizar estado
            this.updateNavigationState();

            console.log('Navegando hacia adelante');

        } catch (error) {
            console.error('Error navegando hacia adelante:', error);
            this.showNotification('Error navegando hacia adelante', 'error');
        }
    }

    async reloadCurrentTab() {
        if (!this.activeTabId) return;

        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const tabData = this.tabs.get(this.activeTabId);

            await invoke('reload_tab', { tabId: tabData.tauriTabId });

            // Actualizar estado
            tabData.isLoading = true;
            this.updatePageStatus();
            this.showLoadingProgress();

            console.log('Recargando pestaña');

        } catch (error) {
            console.error('Error recargando pestaña:', error);
            this.showNotification('Error recargando página', 'error');
        }
    }

    async goHome() {
        await this.navigateToUrl(this.options.defaultUrl);
    }

    async updateNavigationState() {
        if (!this.activeTabId) return;

        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const tabData = this.tabs.get(this.activeTabId);

            // Obtener información actualizada de la pestaña
            const tabInfo = await invoke('get_tab_info', { tabId: tabData.tauriTabId });

            if (tabInfo) {
                tabData.canGoBack = tabInfo.navigation_state.can_go_back;
                tabData.canGoForward = tabInfo.navigation_state.can_go_forward;
                tabData.url = tabInfo.navigation_state.current_url;
                tabData.title = tabInfo.navigation_state.title;

                // Actualizar UI
                this.updateNavigationControls();
                this.updateAddressBar();
                this.updateTabTitle(this.activeTabId, tabData.title);
            }

        } catch (error) {
            console.error('Error actualizando estado de navegación:', error);
        }
    }

    updateTabTitle(tabId, title) {
        const tabData = this.tabs.get(tabId);
        if (!tabData) return;

        tabData.title = title;
        const titleElement = tabData.element.querySelector('.tab-title');
        if (titleElement) {
            titleElement.textContent = this.truncateTitle(title);
            titleElement.title = title;
        }
    }

    addToHistory(tabId, url) {
        if (!this.history.has(tabId)) {
            this.history.set(tabId, []);
        }

        const history = this.history.get(tabId);
        history.push({
            url,
            timestamp: new Date(),
            title: this.tabs.get(tabId)?.title || 'Sin título'
        });

        // Mantener solo los últimos 50 elementos
        if (history.length > 50) {
            history.shift();
        }
    }

    showLoadingProgress() {
        const progressContainer = document.getElementById('loading-progress');
        const progressFill = document.getElementById('progress-fill');
        const loadingText = document.getElementById('loading-text');

        progressContainer.classList.remove('hidden');
        progressFill.style.width = '0%';
        loadingText.textContent = 'Cargando...';

        // Simular progreso (en una implementación real, esto vendría del WebView)
        let progress = 0;
        const progressInterval = setInterval(() => {
            progress += Math.random() * 20;
            if (progress >= 100) {
                progress = 100;
                clearInterval(progressInterval);
                setTimeout(() => {
                    progressContainer.classList.add('hidden');
                    if (this.activeTabId) {
                        const tabData = this.tabs.get(this.activeTabId);
                        if (tabData) {
                            tabData.isLoading = false;
                            this.updatePageStatus();
                        }
                    }
                }, 500);
            }
            progressFill.style.width = `${progress}%`;
        }, 100);
    }

    // =============================================================================
    // MÉTODOS DE ZOOM
    // =============================================================================

    async zoomIn() {
        await this.setZoom(1.1);
    }

    async zoomOut() {
        await this.setZoom(0.9);
    }

    async setZoom(factor) {
        if (!this.activeTabId) return;

        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const tabData = this.tabs.get(this.activeTabId);

            const newZoomLevel = Math.max(0.25, Math.min(5.0, tabData.zoomLevel * factor));

            await invoke('set_zoom', {
                tabId: tabData.tauriTabId,
                zoomFactor: newZoomLevel
            });

            tabData.zoomLevel = newZoomLevel;
            this.updatePageStatus();

            console.log('Zoom cambiado a:', newZoomLevel);

        } catch (error) {
            console.error('Error cambiando zoom:', error);
            this.showNotification('Error cambiando zoom', 'error');
        }
    }

    // =============================================================================
    // MÉTODOS DE ARCHIVOS
    // =============================================================================

    showFilePicker() {
        document.getElementById('file-picker-modal').classList.remove('hidden');
    }

    handleFileSelection(event) {
        const file = event.target.files[0];
        if (file) {
            this.openFile(file);
        }
    }

    handleDragOver(event) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        event.target.closest('.file-drop-zone').classList.add('drag-over');
    }

    handleFileDrop(event) {
        event.preventDefault();
        event.target.closest('.file-drop-zone').classList.remove('drag-over');

        const files = event.dataTransfer.files;
        if (files.length > 0) {
            this.openFile(files[0]);
        }
    }

    async openFile(file) {
        try {
            const { invoke } = await import('@tauri-apps/api/core');

            // Convertir archivo a URL
            const fileUrl = await invoke('file_path_to_url', { filePath: file.path });

            // Navegar al archivo
            await this.navigateToUrl(fileUrl);

            // Cerrar modal
            window.closeFilePickerModal();

            console.log('Archivo abierto:', file.name);

        } catch (error) {
            console.error('Error abriendo archivo:', error);
            this.showNotification('Error abriendo archivo', 'error');
        }
    }

    openSelectedFile() {
        const fileInput = document.getElementById('file-input');
        if (fileInput.files.length > 0) {
            this.openFile(fileInput.files[0]);
        }
    }

    // =============================================================================
    // MÉTODOS DE MENÚS Y CONTROLES
    // =============================================================================

    showTabMenu() {
        // Implementar menú de pestañas
        console.log('Mostrando menú de pestañas');
    }

    showTabContextMenu(event, tabId) {
        const contextMenu = document.getElementById('tab-context-menu');
        contextMenu.classList.remove('hidden');
        contextMenu.style.left = `${event.clientX}px`;
        contextMenu.style.top = `${event.clientY}px`;

        // Configurar acciones del menú
        contextMenu.onclick = (e) => {
            const action = e.target.dataset.action;
            if (action) {
                this.handleTabContextAction(action, tabId);
                this.hideContextMenu();
            }
        };
    }

    async handleTabContextAction(action, tabId) {
        switch (action) {
            case 'reload':
                await this.setActiveTab(tabId);
                await this.reloadCurrentTab();
                break;
            case 'duplicate':
                await this.duplicateTab(tabId);
                break;
            case 'close':
                await this.closeTab(tabId);
                break;
            case 'close-others':
                await this.closeOtherTabs(tabId);
                break;
            case 'close-right':
                await this.closeTabsToRight(tabId);
                break;
        }
    }

    async duplicateTab(tabId) {
        const tabData = this.tabs.get(tabId);
        if (tabData) {
            await this.createTab(tabData.url);
        }
    }

    async closeOtherTabs(keepTabId) {
        const tabsToClose = Array.from(this.tabs.keys()).filter(id => id !== keepTabId);
        for (const tabId of tabsToClose) {
            await this.closeTab(tabId);
        }
    }

    async closeTabsToRight(fromTabId) {
        const tabElements = Array.from(document.querySelectorAll('.tab'));
        const fromIndex = tabElements.findIndex(el => el.dataset.tabId === fromTabId);

        if (fromIndex >= 0) {
            const tabsToClose = tabElements.slice(fromIndex + 1).map(el => el.dataset.tabId);
            for (const tabId of tabsToClose) {
                await this.closeTab(tabId);
            }
        }
    }

    hideContextMenu() {
        document.getElementById('tab-context-menu').classList.add('hidden');
    }

    addBookmark() {
        if (!this.activeTabId) return;

        const tabData = this.tabs.get(this.activeTabId);
        if (tabData) {
            // Implementar sistema de marcadores
            console.log('Agregando marcador:', tabData.url);
            this.showNotification('Marcador agregado', 'success');
        }
    }

    showToolsMenu() {
        // Implementar menú de herramientas
        console.log('Mostrando menú de herramientas');
    }

    // =============================================================================
    // ATAJOS DE TECLADO
    // =============================================================================

    handleKeyboardShortcuts(event) {
        // Ctrl/Cmd + T - Nueva pestaña
        if ((event.ctrlKey || event.metaKey) && event.key === 't') {
            event.preventDefault();
            this.createTab();
        }

        // Ctrl/Cmd + W - Cerrar pestaña
        if ((event.ctrlKey || event.metaKey) && event.key === 'w') {
            event.preventDefault();
            if (this.activeTabId) {
                this.closeTab(this.activeTabId);
            }
        }

        // Ctrl/Cmd + R - Recargar
        if ((event.ctrlKey || event.metaKey) && event.key === 'r') {
            event.preventDefault();
            this.reloadCurrentTab();
        }

        // Ctrl/Cmd + L - Enfocar barra de direcciones
        if ((event.ctrlKey || event.metaKey) && event.key === 'l') {
            event.preventDefault();
            document.getElementById('url-input').focus();
            document.getElementById('url-input').select();
        }

        // Alt + Left - Atrás
        if (event.altKey && event.key === 'ArrowLeft') {
            event.preventDefault();
            this.goBack();
        }

        // Alt + Right - Adelante
        if (event.altKey && event.key === 'ArrowRight') {
            event.preventDefault();
            this.goForward();
        }

        // Ctrl/Cmd + Plus - Zoom in
        if ((event.ctrlKey || event.metaKey) && (event.key === '+' || event.key === '=')) {
            event.preventDefault();
            this.zoomIn();
        }

        // Ctrl/Cmd + Minus - Zoom out
        if ((event.ctrlKey || event.metaKey) && event.key === '-') {
            event.preventDefault();
            this.zoomOut();
        }

        // Ctrl/Cmd + 0 - Reset zoom
        if ((event.ctrlKey || event.metaKey) && event.key === '0') {
            event.preventDefault();
            this.resetZoom();
        }

        // Ctrl/Cmd + O - Abrir archivo
        if ((event.ctrlKey || event.metaKey) && event.key === 'o') {
            event.preventDefault();
            this.showFilePicker();
        }

        // F5 - Recargar
        if (event.key === 'F5') {
            event.preventDefault();
            this.reloadCurrentTab();
        }

        // Escape - Cerrar modales
        if (event.key === 'Escape') {
            this.hideContextMenu();
            window.closeFilePickerModal();
        }

        // Ctrl/Cmd + 1-9 - Cambiar a pestaña específica
        if ((event.ctrlKey || event.metaKey) && event.key >= '1' && event.key <= '9') {
            event.preventDefault();
            const tabIndex = parseInt(event.key) - 1;
            const tabElements = document.querySelectorAll('.tab');
            if (tabElements[tabIndex]) {
                const tabId = tabElements[tabIndex].dataset.tabId;
                this.setActiveTab(tabId);
            }
        }
    }

    async resetZoom() {
        if (!this.activeTabId) return;

        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const tabData = this.tabs.get(this.activeTabId);

            await invoke('set_zoom', {
                tabId: tabData.tauriTabId,
                zoomFactor: 1.0
            });

            tabData.zoomLevel = 1.0;
            this.updatePageStatus();

        } catch (error) {
            console.error('Error reseteando zoom:', error);
        }
    }

    // =============================================================================
    // MÉTODOS DE UTILIDAD Y ESTADO
    // =============================================================================

    async getAllTabs() {
        try {
            const { invoke } = await import('@tauri-apps/api/core');
            return await invoke('get_all_tabs');
        } catch (error) {
            console.error('Error obteniendo pestañas:', error);
            return {};
        }
    }

    async getActiveTab() {
        try {
            const { invoke } = await import('@tauri-apps/api/core');
            return await invoke('get_active_tab');
        } catch (error) {
            console.error('Error obteniendo pestaña activa:', error);
            return null;
        }
    }

    getTabHistory(tabId) {
        return this.history.get(tabId) || [];
    }

    async executeJavaScript(script) {
        if (!this.activeTabId) return;

        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const tabData = this.tabs.get(this.activeTabId);

            await invoke('execute_javascript', {
                tabId: tabData.tauriTabId,
                script
            });

            console.log('JavaScript ejecutado:', script);

        } catch (error) {
            console.error('Error ejecutando JavaScript:', error);
            this.showNotification('Error ejecutando JavaScript', 'error');
        }
    }

    // Método para limpiar recursos al destruir el componente
    destroy() {
        // Cerrar todas las pestañas
        const tabIds = Array.from(this.tabs.keys());
        tabIds.forEach(tabId => this.closeTab(tabId));

        // Limpiar event listeners
        document.removeEventListener('keydown', this.handleKeyboardShortcuts);
        document.removeEventListener('click', this.hideContextMenu);

        console.log('LocalBrowser destruido');
    }
}

// Exponer para uso global
window.LocalBrowser = LocalBrowser;

// Funciones globales para modales
window.closeFilePickerModal = function() {
    document.getElementById('file-picker-modal').classList.add('hidden');
};
