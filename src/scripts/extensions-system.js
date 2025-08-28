/**
 * Sistema de Extensiones
 * Soporte para extensiones personalizadas como Chrome/Firefox
 */

class ExtensionsSystem {
    constructor(browser) {
        this.browser = browser;
        this.extensions = new Map();
        this.enabledExtensions = new Set();
        this.extensionAPI = null;
        this.contentScripts = new Map();
        this.backgroundScripts = new Map();
        this.popupWindows = new Map();
        
        this.initializeAPI();
    }

    async init() {
        console.log('🧩 Inicializando Sistema de Extensiones...');
        
        await this.loadInstalledExtensions();
        this.setupExtensionMenu();
        this.registerBuiltInExtensions();
        
        console.log('✅ Sistema de Extensiones iniciado');
    }

    initializeAPI() {
        // API básica para extensiones
        this.extensionAPI = {
            // Tabs API
            tabs: {
                query: (queryInfo) => this.queryTabs(queryInfo),
                create: (createProperties) => this.createTab(createProperties),
                update: (tabId, updateProperties) => this.updateTab(tabId, updateProperties),
                remove: (tabIds) => this.removeTabs(tabIds),
                onCreated: this.createEvent(),
                onUpdated: this.createEvent(),
                onRemoved: this.createEvent()
            },
            
            // Runtime API
            runtime: {
                sendMessage: (message) => this.sendMessage(message),
                onMessage: this.createEvent(),
                getURL: (path) => this.getExtensionURL(path),
                onInstalled: this.createEvent()
            },
            
            // Storage API
            storage: {
                local: {
                    get: (keys) => this.getStorage('local', keys),
                    set: (items) => this.setStorage('local', items),
                    remove: (keys) => this.removeStorage('local', keys),
                    clear: () => this.clearStorage('local')
                },
                sync: {
                    get: (keys) => this.getStorage('sync', keys),
                    set: (items) => this.setStorage('sync', items),
                    remove: (keys) => this.removeStorage('sync', keys),
                    clear: () => this.clearStorage('sync')
                }
            },
            
            // WebRequest API
            webRequest: {
                onBeforeRequest: this.createEvent(),
                onBeforeSendHeaders: this.createEvent(),
                onHeadersReceived: this.createEvent(),
                onCompleted: this.createEvent()
            },
            
            // Bookmarks API
            bookmarks: {
                create: (bookmark) => this.createBookmark(bookmark),
                get: (idOrIdList) => this.getBookmarks(idOrIdList),
                search: (query) => this.searchBookmarks(query),
                remove: (id) => this.removeBookmark(id)
            },
            
            // History API
            history: {
                search: (query) => this.searchHistory(query),
                addUrl: (details) => this.addHistoryUrl(details),
                deleteUrl: (details) => this.deleteHistoryUrl(details)
            }
        };
    }

    createEvent() {
        const listeners = [];
        return {
            addListener: (callback) => listeners.push(callback),
            removeListener: (callback) => {
                const index = listeners.indexOf(callback);
                if (index > -1) listeners.splice(index, 1);
            },
            hasListener: (callback) => listeners.includes(callback),
            trigger: (...args) => listeners.forEach(callback => callback(...args))
        };
    }

    async loadInstalledExtensions() {
        // Cargar extensiones desde almacenamiento
        let extensionsData = [];
        
        if (window.__TAURI__) {
            try {
                extensionsData = await window.__TAURI__.invoke('load_extensions');
            } catch (error) {
                console.log('No hay extensiones instaladas');
            }
        } else {
            const stored = localStorage.getItem('browserExtensions');
            if (stored) {
                extensionsData = JSON.parse(stored);
            }
        }
        
        extensionsData.forEach(extData => {
            this.extensions.set(extData.id, extData);
            if (extData.enabled) {
                this.enabledExtensions.add(extData.id);
                this.activateExtension(extData);
            }
        });

        console.log(`📦 ${extensionsData.length} extensiones cargadas, ${this.enabledExtensions.size} habilitadas`);
    }

    async activateExtension(extension) {
        try {
            // Ejecutar content script si existe
            if (extension.contentScript) {
                this.injectContentScript(extension);
            }

            // Ejecutar background script si existe
            if (extension.backgroundScript) {
                this.executeBackgroundScript(extension.id, extension.backgroundScript);
            }

            // Configurar popup si existe
            if (extension.popup) {
                this.setupExtensionPopup(extension);
            }

            // Aplicar permisos
            if (extension.permissions) {
                this.grantExtensionPermissions(extension);
            }

            console.log(`✅ Extensión activada: ${extension.name}`);
        } catch (error) {
            console.error(`❌ Error activando extensión ${extension.name}:`, error);
        }
    }

    injectContentScript(extension) {
        try {
            // Inyectar script en el WebView actual
            const webviewFrame = this.browser.webviewFrame;
            if (webviewFrame && webviewFrame.contentWindow) {
                const script = webviewFrame.contentDocument.createElement('script');
                script.textContent = extension.contentScript;
                webviewFrame.contentDocument.head.appendChild(script);
            }

            // Registrar para inyección automática en nuevas páginas
            this.contentScripts.set(extension.id, extension.contentScript);
        } catch (error) {
            console.error(`Error inyectando content script para ${extension.name}:`, error);
        }
    }

    executeBackgroundScript(extensionId, scriptContent) {
        try {
            // Crear contexto aislado para el script de background
            const context = this.createExtensionContext(extensionId);

            // Ejecutar script en contexto aislado
            const func = new Function('chrome', 'browser', 'extension', scriptContent);
            func.call(context, this.extensionAPI, this.extensionAPI, this.extensions.get(extensionId));

            this.backgroundScripts.set(extensionId, context);
        } catch (error) {
            console.error(`Error ejecutando background script para ${extensionId}:`, error);
        }
    }

    createExtensionContext(extensionId) {
        const extension = this.extensions.get(extensionId);

        return {
            extensionId: extensionId,
            extension: extension,
            browser: this.browser,
            console: {
                log: (...args) => console.log(`[${extension.name}]`, ...args),
                error: (...args) => console.error(`[${extension.name}]`, ...args),
                warn: (...args) => console.warn(`[${extension.name}]`, ...args),
                info: (...args) => console.info(`[${extension.name}]`, ...args)
            },
            setTimeout: setTimeout,
            setInterval: setInterval,
            clearTimeout: clearTimeout,
            clearInterval: clearInterval,
            fetch: fetch,
            localStorage: {
                getItem: (key) => localStorage.getItem(`ext_${extensionId}_${key}`),
                setItem: (key, value) => localStorage.setItem(`ext_${extensionId}_${key}`, value),
                removeItem: (key) => localStorage.removeItem(`ext_${extensionId}_${key}`),
                clear: () => {
                    const keys = Object.keys(localStorage);
                    keys.forEach(key => {
                        if (key.startsWith(`ext_${extensionId}_`)) {
                            localStorage.removeItem(key);
                        }
                    });
                }
            },
            // APIs específicas de la extensión
            sendMessage: (message) => this.sendMessageToExtension(extensionId, message),
            onMessage: this.createExtensionMessageHandler(extensionId)
        };
    }

    setupExtensionPopup(extension) {
        // Crear botón de extensión en la barra de herramientas
        const browserActions = document.querySelector('.browser-actions');
        if (!browserActions) return;

        const extensionBtn = document.createElement('button');
        extensionBtn.className = 'action-btn extension-btn';
        extensionBtn.id = `extension-${extension.id}`;
        extensionBtn.title = extension.name;
        extensionBtn.innerHTML = extension.icon || '🧩';

        extensionBtn.addEventListener('click', () => {
            this.showExtensionPopup(extension);
        });

        browserActions.appendChild(extensionBtn);
    }

    showExtensionPopup(extension) {
        // Crear popup de extensión
        const popup = document.createElement('div');
        popup.className = 'extension-popup';
        popup.innerHTML = `
            <div class="popup-header">
                <span class="popup-title">${extension.icon} ${extension.name}</span>
                <button class="popup-close">×</button>
            </div>
            <div class="popup-content">
                ${extension.popup || `
                    <div class="extension-info">
                        <p>${extension.description}</p>
                        <div class="extension-actions">
                            <button class="btn-secondary" onclick="extensionsSystem.toggleExtension('${extension.id}')">
                                ${extension.enabled ? 'Deshabilitar' : 'Habilitar'}
                            </button>
                            <button class="btn-secondary" onclick="extensionsSystem.showExtensionSettings('${extension.id}')">
                                Configuración
                            </button>
                        </div>
                    </div>
                `}
            </div>
        `;

        // Posicionar popup
        const rect = document.getElementById(`extension-${extension.id}`).getBoundingClientRect();
        popup.style.position = 'fixed';
        popup.style.top = (rect.bottom + 5) + 'px';
        popup.style.right = (window.innerWidth - rect.right) + 'px';
        popup.style.zIndex = '10000';

        document.body.appendChild(popup);

        // Cerrar popup
        popup.querySelector('.popup-close').addEventListener('click', () => {
            document.body.removeChild(popup);
        });

        // Cerrar al hacer clic fuera
        const closeOnOutsideClick = (e) => {
            if (!popup.contains(e.target)) {
                document.body.removeChild(popup);
                document.removeEventListener('click', closeOnOutsideClick);
            }
        };
        setTimeout(() => document.addEventListener('click', closeOnOutsideClick), 0);
    }

    grantExtensionPermissions(extension) {
        // Procesar permisos de la extensión
        extension.permissions.forEach(permission => {
            switch (permission) {
                case 'webRequest':
                    this.setupWebRequestInterception(extension);
                    break;
                case 'storage':
                    // Ya configurado en createExtensionContext
                    break;
                case 'tabs':
                    this.setupTabsPermission(extension);
                    break;
                case 'activeTab':
                    this.setupActiveTabPermission(extension);
                    break;
                default:
                    console.warn(`Permiso desconocido: ${permission}`);
            }
        });
    }

    setupWebRequestInterception(extension) {
        // Configurar interceptación de requests web
        if (extension.webRequestRules) {
            extension.webRequestRules.forEach(rule => {
                this.addWebRequestRule(extension.id, rule);
            });
        }
    }

    registerBuiltInExtensions() {
        // Extensión de bloqueador de anuncios básico
        this.registerExtension({
            id: 'builtin-adblocker',
            name: 'Bloqueador de Anuncios',
            version: '1.0.0',
            description: 'Bloquea anuncios y rastreadores básicos',
            icon: '🛡️',
            enabled: true,
            builtin: true,
            contentScript: this.createAdBlockerScript(),
            permissions: ['webRequest', 'storage']
        });
        
        // Extensión de modo oscuro
        this.registerExtension({
            id: 'builtin-darkmode',
            name: 'Modo Oscuro Universal',
            version: '1.0.0',
            description: 'Aplica modo oscuro a todas las páginas web',
            icon: '🌙',
            enabled: false,
            builtin: true,
            contentScript: this.createDarkModeScript(),
            permissions: ['activeTab']
        });
        
        // Extensión de traductor
        this.registerExtension({
            id: 'builtin-translator',
            name: 'Traductor Rápido',
            version: '1.0.0',
            description: 'Traduce texto seleccionado',
            icon: '🌐',
            enabled: false,
            builtin: true,
            contentScript: this.createTranslatorScript(),
            permissions: ['activeTab', 'contextMenus']
        });
        
        // Extensión de captura de pantalla
        this.registerExtension({
            id: 'builtin-screenshot',
            name: 'Captura de Pantalla',
            version: '1.0.0',
            description: 'Captura pantallas completas o parciales',
            icon: '📸',
            enabled: false,
            builtin: true,
            browserAction: this.createScreenshotAction(),
            permissions: ['activeTab']
        });
    }

    registerExtension(extensionData) {
        this.extensions.set(extensionData.id, extensionData);
        
        if (extensionData.enabled) {
            this.enableExtension(extensionData.id);
        }
        
        console.log(`📦 Extensión registrada: ${extensionData.name}`);
    }

    async enableExtension(extensionId) {
        const extension = this.extensions.get(extensionId);
        if (!extension) return false;
        
        this.enabledExtensions.add(extensionId);
        extension.enabled = true;
        
        // Ejecutar content script si existe
        if (extension.contentScript) {
            this.injectContentScript(extensionId, extension.contentScript);
        }
        
        // Ejecutar background script si existe
        if (extension.backgroundScript) {
            this.executeBackgroundScript(extensionId, extension.backgroundScript);
        }
        
        // Registrar browser action si existe
        if (extension.browserAction) {
            this.registerBrowserAction(extensionId, extension.browserAction);
        }
        
        await this.saveExtensions();
        this.updateExtensionMenu();
        
        console.log(`✅ Extensión habilitada: ${extension.name}`);
        return true;
    }

    async disableExtension(extensionId) {
        const extension = this.extensions.get(extensionId);
        if (!extension) return false;
        
        this.enabledExtensions.delete(extensionId);
        extension.enabled = false;
        
        // Remover content script
        this.removeContentScript(extensionId);
        
        // Remover background script
        this.removeBackgroundScript(extensionId);
        
        // Remover browser action
        this.removeBrowserAction(extensionId);
        
        await this.saveExtensions();
        this.updateExtensionMenu();
        
        console.log(`❌ Extensión deshabilitada: ${extension.name}`);
        return true;
    }

    injectContentScript(extensionId, script) {
        // Inyectar script en la página actual
        const webviewFrame = document.getElementById('webviewFrame');
        if (webviewFrame && webviewFrame.contentWindow) {
            try {
                const scriptElement = webviewFrame.contentDocument.createElement('script');
                scriptElement.textContent = `
                    (function() {
                        const chrome = window.chrome || {};
                        chrome.runtime = chrome.runtime || {};
                        chrome.storage = chrome.storage || {};
                        
                        ${script}
                    })();
                `;
                webviewFrame.contentDocument.head.appendChild(scriptElement);
                
                this.contentScripts.set(extensionId, scriptElement);
            } catch (error) {
                console.warn(`Error al inyectar content script para ${extensionId}:`, error);
            }
        }
    }

    removeContentScript(extensionId) {
        const script = this.contentScripts.get(extensionId);
        if (script && script.parentNode) {
            script.parentNode.removeChild(script);
            this.contentScripts.delete(extensionId);
        }
    }

    executeBackgroundScript(extensionId, script) {
        try {
            // Crear contexto aislado para el background script
            const backgroundContext = {
                chrome: this.extensionAPI,
                console: console,
                setTimeout: setTimeout,
                setInterval: setInterval,
                clearTimeout: clearTimeout,
                clearInterval: clearInterval
            };
            
            const backgroundFunction = new Function('chrome', 'console', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', script);
            backgroundFunction.call(backgroundContext, this.extensionAPI, console, setTimeout, setInterval, clearTimeout, clearInterval);
            
            this.backgroundScripts.set(extensionId, backgroundFunction);
        } catch (error) {
            console.error(`Error al ejecutar background script para ${extensionId}:`, error);
        }
    }

    removeBackgroundScript(extensionId) {
        this.backgroundScripts.delete(extensionId);
    }

    registerBrowserAction(extensionId, action) {
        // Agregar botón de extensión a la barra de herramientas
        const browserActions = document.querySelector('.browser-actions');
        if (!browserActions) return;
        
        const actionButton = document.createElement('button');
        actionButton.className = 'action-btn extension-btn';
        actionButton.id = `extension-${extensionId}`;
        actionButton.title = action.title || 'Extensión';
        actionButton.innerHTML = action.icon || '🧩';
        
        actionButton.addEventListener('click', () => {
            if (action.popup) {
                this.showExtensionPopup(extensionId, action.popup);
            } else if (action.onClick) {
                action.onClick();
            }
        });
        
        browserActions.appendChild(actionButton);
    }

    removeBrowserAction(extensionId) {
        const actionButton = document.getElementById(`extension-${extensionId}`);
        if (actionButton) {
            actionButton.remove();
        }
    }

    setupExtensionMenu() {
        // Agregar botón de extensiones a la barra de herramientas
        const browserActions = document.querySelector('.browser-actions');
        if (!browserActions) return;
        
        const extensionsButton = document.createElement('button');
        extensionsButton.className = 'action-btn';
        extensionsButton.id = 'extensionsBtn';
        extensionsButton.title = 'Extensiones';
        extensionsButton.innerHTML = '🧩';
        
        extensionsButton.addEventListener('click', () => {
            this.showExtensionsManager();
        });
        
        browserActions.appendChild(extensionsButton);
    }

    showExtensionsManager() {
        const dialog = document.createElement('div');
        dialog.className = 'extensions-dialog';
        dialog.innerHTML = `
            <div class="dialog-overlay">
                <div class="dialog-content extensions-manager">
                    <div class="dialog-header">
                        <h3>Administrador de Extensiones</h3>
                        <button class="dialog-close">×</button>
                    </div>
                    <div class="extensions-list">
                        ${Array.from(this.extensions.values()).map(ext => `
                            <div class="extension-item ${ext.enabled ? 'enabled' : 'disabled'}">
                                <div class="extension-icon">${ext.icon}</div>
                                <div class="extension-info">
                                    <div class="extension-name">${ext.name}</div>
                                    <div class="extension-description">${ext.description}</div>
                                    <div class="extension-version">v${ext.version}</div>
                                </div>
                                <div class="extension-controls">
                                    <label class="extension-toggle">
                                        <input type="checkbox" ${ext.enabled ? 'checked' : ''} 
                                               data-extension-id="${ext.id}">
                                        <span class="toggle-slider"></span>
                                    </label>
                                    ${!ext.builtin ? '<button class="extension-remove">🗑️</button>' : ''}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                    <div class="extensions-actions">
                        <button class="btn-primary" id="loadExtension">📁 Cargar Extensión</button>
                        <button class="btn-secondary" id="createExtension">➕ Crear Extensión</button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(dialog);
        
        // Event listeners
        dialog.querySelector('.dialog-close').addEventListener('click', () => {
            document.body.removeChild(dialog);
        });
        
        dialog.querySelectorAll('.extension-toggle input').forEach(toggle => {
            toggle.addEventListener('change', async (e) => {
                const extensionId = e.target.dataset.extensionId;
                if (e.target.checked) {
                    await this.enableExtension(extensionId);
                } else {
                    await this.disableExtension(extensionId);
                }
            });
        });
        
        dialog.querySelector('#loadExtension').addEventListener('click', () => {
            this.showLoadExtensionDialog();
        });
        
        dialog.querySelector('#createExtension').addEventListener('click', () => {
            this.showCreateExtensionDialog();
        });
    }

    // Scripts de extensiones integradas
    createAdBlockerScript() {
        return `
            // Bloqueador de anuncios básico
            const adSelectors = [
                '[class*="ad"]', '[id*="ad"]', '[class*="banner"]', 
                '[class*="popup"]', '[class*="overlay"]', '.advertisement',
                'iframe[src*="doubleclick"]', 'iframe[src*="googlesyndication"]'
            ];
            
            function blockAds() {
                adSelectors.forEach(selector => {
                    document.querySelectorAll(selector).forEach(el => {
                        if (el.offsetHeight > 50 || el.offsetWidth > 50) {
                            el.style.display = 'none';
                        }
                    });
                });
            }
            
            // Ejecutar al cargar y en mutaciones
            blockAds();
            new MutationObserver(blockAds).observe(document.body, {
                childList: true, subtree: true
            });
        `;
    }

    createDarkModeScript() {
        return `
            // Modo oscuro universal
            const darkModeCSS = \`
                * {
                    background-color: #1a1a1a !important;
                    color: #ffffff !important;
                    border-color: #555555 !important;
                }
                
                img, video, iframe, svg {
                    filter: brightness(0.8) !important;
                }
                
                a {
                    color: #74c0fc !important;
                }
                
                input, textarea, select {
                    background-color: #2d2d2d !important;
                    color: #ffffff !important;
                }
            \`;
            
            const style = document.createElement('style');
            style.textContent = darkModeCSS;
            document.head.appendChild(style);
        `;
    }

    createTranslatorScript() {
        return `
            // Traductor rápido
            document.addEventListener('mouseup', function() {
                const selection = window.getSelection().toString().trim();
                if (selection.length > 0 && selection.length < 500) {
                    // Mostrar botón de traducción
                    showTranslateButton(selection);
                }
            });
            
            function showTranslateButton(text) {
                const existing = document.getElementById('quick-translate');
                if (existing) existing.remove();
                
                const button = document.createElement('div');
                button.id = 'quick-translate';
                button.innerHTML = '🌐 Traducir';
                button.style.cssText = \`
                    position: fixed;
                    top: 10px;
                    right: 10px;
                    background: #007acc;
                    color: white;
                    padding: 8px 12px;
                    border-radius: 4px;
                    cursor: pointer;
                    z-index: 10000;
                    font-size: 12px;
                \`;
                
                button.onclick = () => {
                    // Simulación de traducción
                    alert('Traducción: ' + text + ' (función de demostración)');
                    button.remove();
                };
                
                document.body.appendChild(button);
                setTimeout(() => button.remove(), 5000);
            }
        `;
    }

    createScreenshotAction() {
        return {
            title: 'Capturar pantalla',
            icon: '📸',
            onClick: () => {
                this.takeScreenshot();
            }
        };
    }

    async takeScreenshot() {
        try {
            if (window.__TAURI__) {
                // Usar API nativa de Tauri para captura
                const screenshot = await window.__TAURI__.invoke('take_screenshot');
                this.browser.updateStatus('Captura de pantalla guardada');
            } else {
                // Fallback para desarrollo web
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                
                canvas.width = window.innerWidth;
                canvas.height = window.innerHeight;
                
                // Capturar contenido visible (limitado en navegadores web)
                html2canvas(document.body).then(canvas => {
                    const link = document.createElement('a');
                    link.download = `screenshot-${Date.now()}.png`;
                    link.href = canvas.toDataURL();
                    link.click();
                });
            }
        } catch (error) {
            console.error('Error al capturar pantalla:', error);
            this.browser.updateStatus('Error al capturar pantalla');
        }
    }

    async saveExtensions() {
        const extensionsData = Array.from(this.extensions.values());
        
        if (window.__TAURI__) {
            try {
                await window.__TAURI__.invoke('save_extensions', { extensionsData });
            } catch (error) {
                console.error('Error al guardar extensiones:', error);
            }
        } else {
            localStorage.setItem('browserExtensions', JSON.stringify(extensionsData));
        }
    }

    updateExtensionMenu() {
        // Actualizar indicadores visuales de extensiones activas
        const extensionsBtn = document.getElementById('extensionsBtn');
        if (extensionsBtn) {
            const activeCount = this.enabledExtensions.size;
            extensionsBtn.title = `Extensiones (${activeCount} activas)`;
            
            if (activeCount > 0) {
                extensionsBtn.style.background = 'var(--accent-color, #007acc)';
            } else {
                extensionsBtn.style.background = '';
            }
        }
    }

    // API Methods para extensiones
    async queryTabs(queryInfo) {
        const tabs = Array.from(this.browser.tabs.values());
        return tabs.filter(tab => {
            if (queryInfo.active && !tab.isActive) return false;
            if (queryInfo.url && !tab.url.includes(queryInfo.url)) return false;
            return true;
        });
    }

    async createTab(createProperties) {
        return await this.browser.createNewTab(createProperties.url);
    }

    async updateTab(tabId, updateProperties) {
        const tab = this.browser.tabs.get(tabId);
        if (!tab) return null;
        
        if (updateProperties.url) {
            await this.browser.navigateToUrl(updateProperties.url);
        }
        
        return tab;
    }

    async removeTabs(tabIds) {
        const ids = Array.isArray(tabIds) ? tabIds : [tabIds];
        for (const id of ids) {
            await this.browser.closeTab(id);
        }
    }

    getStats() {
        return {
            totalExtensions: this.extensions.size,
            enabledExtensions: this.enabledExtensions.size,
            builtinExtensions: Array.from(this.extensions.values()).filter(ext => ext.builtin).length,
            customExtensions: Array.from(this.extensions.values()).filter(ext => !ext.builtin).length
        };
    }
}

// Exportar para uso global
window.ExtensionsSystem = ExtensionsSystem;
