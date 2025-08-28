class ExtensionsManager {
    constructor(browser) {
        this.browser = browser;
        this.extensions = new Map();
        this.extensionStore = new Map();
        this.activeExtensions = new Set();
        this.extensionAPIs = new Map();
        
        this.init();
    }

    async init() {
        await this.loadExtensions();
        await this.loadExtensionStore();
        this.setupExtensionAPIs();
        this.setupEventListeners();
        
        console.log('🧩 Extensions Manager inicializado');
    }

    async loadExtensions() {
        try {
            // Cargar extensiones instaladas
            const stored = localStorage.getItem('installedExtensions');
            if (stored) {
                const extensionsList = JSON.parse(stored);
                extensionsList.forEach(ext => {
                    this.extensions.set(ext.id, ext);
                    if (ext.enabled) {
                        this.activeExtensions.add(ext.id);
                    }
                });
            }

            // Cargar extensiones por defecto
            await this.loadDefaultExtensions();
            
            console.log(`📦 Cargadas ${this.extensions.size} extensiones`);
        } catch (error) {
            console.error('Error cargando extensiones:', error);
        }
    }

    async loadDefaultExtensions() {
        const defaultExtensions = [
            {
                id: 'ad-blocker',
                name: 'Ad Blocker Pro',
                version: '1.0.0',
                description: 'Bloquea anuncios y rastreadores automáticamente',
                icon: '🛡️',
                enabled: true,
                permissions: ['activeTab', 'webRequest', 'storage'],
                type: 'content-blocker',
                manifest: {
                    content_scripts: [{
                        matches: ['<all_urls>'],
                        js: ['content-blocker.js']
                    }],
                    background: {
                        scripts: ['background-blocker.js'],
                        persistent: false
                    }
                }
            },
            {
                id: 'dark-reader',
                name: 'Dark Mode Plus',
                version: '1.2.0',
                description: 'Modo oscuro inteligente para todos los sitios web',
                icon: '🌙',
                enabled: false,
                permissions: ['activeTab', 'storage'],
                type: 'theme-modifier',
                manifest: {
                    content_scripts: [{
                        matches: ['<all_urls>'],
                        js: ['dark-mode.js'],
                        css: ['dark-mode.css']
                    }]
                }
            },
            {
                id: 'password-manager',
                name: 'Secure Passwords',
                version: '2.1.0',
                description: 'Gestor de contraseñas seguro y local',
                icon: '🔐',
                enabled: false,
                permissions: ['activeTab', 'storage', 'clipboardWrite'],
                type: 'security',
                manifest: {
                    content_scripts: [{
                        matches: ['<all_urls>'],
                        js: ['password-manager.js']
                    }],
                    popup: 'popup.html'
                }
            },
            {
                id: 'developer-tools',
                name: 'Dev Tools Extended',
                version: '1.5.0',
                description: 'Herramientas adicionales para desarrolladores',
                icon: '🔧',
                enabled: true,
                permissions: ['activeTab', 'debugger', 'storage'],
                type: 'developer',
                manifest: {
                    devtools_page: 'devtools.html',
                    content_scripts: [{
                        matches: ['<all_urls>'],
                        js: ['dev-tools-extended.js']
                    }]
                }
            },
            {
                id: 'screenshot-tool',
                name: 'Screenshot Master',
                version: '1.0.5',
                description: 'Capturas de pantalla avanzadas con anotaciones',
                icon: '📸',
                enabled: false,
                permissions: ['activeTab', 'downloads'],
                type: 'utility',
                manifest: {
                    browser_action: {
                        default_popup: 'screenshot-popup.html'
                    },
                    content_scripts: [{
                        matches: ['<all_urls>'],
                        js: ['screenshot-tool.js']
                    }]
                }
            }
        ];

        defaultExtensions.forEach(ext => {
            if (!this.extensions.has(ext.id)) {
                this.extensions.set(ext.id, ext);
                if (ext.enabled) {
                    this.activeExtensions.add(ext.id);
                }
            }
        });
    }

    async loadExtensionStore() {
        // Simular tienda de extensiones
        const storeExtensions = [
            {
                id: 'json-formatter',
                name: 'JSON Formatter Pro',
                version: '2.0.0',
                description: 'Formatea y valida JSON automáticamente',
                icon: '📋',
                rating: 4.8,
                downloads: 15420,
                category: 'developer',
                price: 'free',
                screenshots: ['json1.png', 'json2.png']
            },
            {
                id: 'color-picker-pro',
                name: 'Color Picker Professional',
                version: '1.3.0',
                description: 'Selector de colores avanzado para diseñadores',
                icon: '🎨',
                rating: 4.6,
                downloads: 8930,
                category: 'design',
                price: 'free'
            },
            {
                id: 'tab-manager',
                name: 'Tab Manager Ultimate',
                version: '3.1.0',
                description: 'Gestión avanzada de pestañas con grupos y búsqueda',
                icon: '📑',
                rating: 4.9,
                downloads: 25670,
                category: 'productivity',
                price: 'premium'
            }
        ];

        storeExtensions.forEach(ext => {
            this.extensionStore.set(ext.id, ext);
        });
    }

    setupExtensionAPIs() {
        // API para extensiones
        window.extensionAPI = {
            // Tabs API
            tabs: {
                query: (queryInfo) => this.browser.queryTabs(queryInfo),
                create: (createProperties) => this.browser.createNewTab(createProperties.url),
                update: (tabId, updateProperties) => this.browser.updateTab(tabId, updateProperties),
                remove: (tabId) => this.browser.closeTab(tabId),
                onActivated: this.createEventEmitter(),
                onUpdated: this.createEventEmitter()
            },

            // Storage API
            storage: {
                local: {
                    get: (keys) => this.getStorageData('local', keys),
                    set: (items) => this.setStorageData('local', items),
                    remove: (keys) => this.removeStorageData('local', keys),
                    clear: () => this.clearStorageData('local')
                },
                sync: {
                    get: (keys) => this.getStorageData('sync', keys),
                    set: (items) => this.setStorageData('sync', items),
                    remove: (keys) => this.removeStorageData('sync', keys),
                    clear: () => this.clearStorageData('sync')
                }
            },

            // Runtime API
            runtime: {
                sendMessage: (extensionId, message) => this.sendMessage(extensionId, message),
                onMessage: this.createEventEmitter(),
                getManifest: () => this.getCurrentExtensionManifest(),
                getURL: (path) => this.getExtensionURL(path)
            },

            // WebRequest API
            webRequest: {
                onBeforeRequest: this.createEventEmitter(),
                onBeforeSendHeaders: this.createEventEmitter(),
                onHeadersReceived: this.createEventEmitter(),
                onCompleted: this.createEventEmitter()
            },

            // Notifications API
            notifications: {
                create: (notificationId, options) => this.createNotification(notificationId, options),
                clear: (notificationId) => this.clearNotification(notificationId),
                onClicked: this.createEventEmitter()
            }
        };
    }

    createEventEmitter() {
        const listeners = [];
        return {
            addListener: (callback) => listeners.push(callback),
            removeListener: (callback) => {
                const index = listeners.indexOf(callback);
                if (index > -1) listeners.splice(index, 1);
            },
            emit: (...args) => listeners.forEach(callback => callback(...args))
        };
    }

    setupEventListeners() {
        // Escuchar eventos del navegador para notificar a extensiones
        document.addEventListener('tab-activated', (e) => {
            this.notifyExtensions('tabs.onActivated', e.detail);
        });

        document.addEventListener('tab-updated', (e) => {
            this.notifyExtensions('tabs.onUpdated', e.detail);
        });

        document.addEventListener('web-request', (e) => {
            this.handleWebRequest(e.detail);
        });
    }

    async enableExtension(extensionId) {
        const extension = this.extensions.get(extensionId);
        if (!extension) return false;

        try {
            // Verificar permisos
            const hasPermissions = await this.checkPermissions(extension.permissions);
            if (!hasPermissions) {
                const granted = await this.requestPermissions(extension);
                if (!granted) return false;
            }

            // Cargar scripts de la extensión
            await this.loadExtensionScripts(extension);
            
            extension.enabled = true;
            this.activeExtensions.add(extensionId);
            
            await this.saveExtensions();
            this.browser.updateStatus(`🧩 Extensión habilitada: ${extension.name}`);
            
            return true;
        } catch (error) {
            console.error('Error habilitando extensión:', error);
            return false;
        }
    }

    async disableExtension(extensionId) {
        const extension = this.extensions.get(extensionId);
        if (!extension) return false;

        try {
            // Descargar scripts de la extensión
            await this.unloadExtensionScripts(extension);
            
            extension.enabled = false;
            this.activeExtensions.delete(extensionId);
            
            await this.saveExtensions();
            this.browser.updateStatus(`🧩 Extensión deshabilitada: ${extension.name}`);
            
            return true;
        } catch (error) {
            console.error('Error deshabilitando extensión:', error);
            return false;
        }
    }

    async installExtension(extensionData) {
        try {
            // Validar extensión
            if (!this.validateExtension(extensionData)) {
                throw new Error('Extensión inválida');
            }

            // Verificar permisos
            const hasPermissions = await this.requestPermissions(extensionData);
            if (!hasPermissions) {
                throw new Error('Permisos denegados');
            }

            // Instalar extensión
            const extensionId = extensionData.id || this.generateExtensionId();
            extensionData.id = extensionId;
            extensionData.installDate = Date.now();
            extensionData.enabled = true;

            this.extensions.set(extensionId, extensionData);
            this.activeExtensions.add(extensionId);

            // Cargar scripts
            await this.loadExtensionScripts(extensionData);
            
            await this.saveExtensions();
            this.browser.updateStatus(`✅ Extensión instalada: ${extensionData.name}`);
            
            return extensionId;
        } catch (error) {
            console.error('Error instalando extensión:', error);
            this.browser.updateStatus(`❌ Error instalando extensión: ${error.message}`);
            throw error;
        }
    }

    async uninstallExtension(extensionId) {
        const extension = this.extensions.get(extensionId);
        if (!extension) return false;

        try {
            // Descargar scripts
            await this.unloadExtensionScripts(extension);
            
            // Limpiar datos de la extensión
            await this.clearExtensionData(extensionId);
            
            this.extensions.delete(extensionId);
            this.activeExtensions.delete(extensionId);
            
            await this.saveExtensions();
            this.browser.updateStatus(`🗑️ Extensión desinstalada: ${extension.name}`);
            
            return true;
        } catch (error) {
            console.error('Error desinstalando extensión:', error);
            return false;
        }
    }

    async loadExtensionScripts(extension) {
        if (!extension.manifest) return;

        // Cargar content scripts
        if (extension.manifest.content_scripts) {
            for (const contentScript of extension.manifest.content_scripts) {
                await this.injectContentScript(extension.id, contentScript);
            }
        }

        // Cargar background scripts
        if (extension.manifest.background) {
            await this.loadBackgroundScript(extension.id, extension.manifest.background);
        }

        // Cargar popup
        if (extension.manifest.browser_action?.default_popup) {
            this.registerPopup(extension.id, extension.manifest.browser_action.default_popup);
        }
    }

    async injectContentScript(extensionId, contentScript) {
        // Simular inyección de content script
        const scriptContent = this.getExtensionScript(extensionId, contentScript.js[0]);
        if (scriptContent) {
            const script = document.createElement('script');
            script.textContent = scriptContent;
            script.setAttribute('data-extension-id', extensionId);
            document.head.appendChild(script);
        }
    }

    getExtensionScript(extensionId, scriptName) {
        // Scripts simulados para extensiones por defecto
        const scripts = {
            'ad-blocker': {
                'content-blocker.js': `
                    // Ad Blocker Content Script
                    (function() {
                        const adSelectors = [
                            '[class*="ad"]', '[id*="ad"]', '.advertisement',
                            '.google-ads', '.adsystem', '[class*="banner"]'
                        ];
                        
                        function blockAds() {
                            adSelectors.forEach(selector => {
                                document.querySelectorAll(selector).forEach(el => {
                                    if (el.offsetHeight > 50 || el.offsetWidth > 50) {
                                        el.style.display = 'none';
                                        console.log('🛡️ Ad blocked:', el);
                                    }
                                });
                            });
                        }
                        
                        blockAds();
                        setInterval(blockAds, 2000);
                        
                        // Bloquear requests de anuncios
                        const originalFetch = window.fetch;
                        window.fetch = function(...args) {
                            const url = args[0];
                            if (typeof url === 'string' && 
                                (url.includes('doubleclick') || url.includes('googlesyndication') || 
                                 url.includes('googleadservices') || url.includes('facebook.com/tr'))) {
                                console.log('🛡️ Blocked ad request:', url);
                                return Promise.reject(new Error('Blocked by Ad Blocker'));
                            }
                            return originalFetch.apply(this, args);
                        };
                    })();
                `
            },
            'dark-reader': {
                'dark-mode.js': `
                    // Dark Mode Content Script
                    (function() {
                        function applyDarkMode() {
                            if (document.getElementById('dark-mode-extension')) return;
                            
                            const style = document.createElement('style');
                            style.id = 'dark-mode-extension';
                            style.textContent = \`
                                html { filter: invert(1) hue-rotate(180deg) !important; }
                                img, video, iframe, svg, embed, object { filter: invert(1) hue-rotate(180deg) !important; }
                                [style*="background-image"] { filter: invert(1) hue-rotate(180deg) !important; }
                            \`;
                            document.head.appendChild(style);
                            console.log('🌙 Dark mode applied');
                        }
                        
                        if (document.readyState === 'loading') {
                            document.addEventListener('DOMContentLoaded', applyDarkMode);
                        } else {
                            applyDarkMode();
                        }
                    })();
                `
            },
            'developer-tools': {
                'dev-tools-extended.js': `
                    // Developer Tools Extended
                    (function() {
                        // Agregar herramientas adicionales
                        window.devToolsExtended = {
                            highlightElement: function(selector) {
                                document.querySelectorAll(selector).forEach(el => {
                                    el.style.outline = '2px solid #ff0000';
                                    el.style.backgroundColor = 'rgba(255, 0, 0, 0.1)';
                                });
                            },
                            
                            getElementInfo: function(element) {
                                return {
                                    tagName: element.tagName,
                                    className: element.className,
                                    id: element.id,
                                    attributes: Array.from(element.attributes).map(attr => ({
                                        name: attr.name,
                                        value: attr.value
                                    })),
                                    computedStyle: window.getComputedStyle(element)
                                };
                            },
                            
                            measurePerformance: function() {
                                return {
                                    navigation: performance.getEntriesByType('navigation')[0],
                                    resources: performance.getEntriesByType('resource'),
                                    memory: performance.memory
                                };
                            }
                        };
                        
                        console.log('🔧 Developer Tools Extended loaded');
                    })();
                `
            }
        };

        return scripts[extensionId]?.[scriptName] || '';
    }

    validateExtension(extensionData) {
        return extensionData.name && 
               extensionData.version && 
               extensionData.manifest &&
               Array.isArray(extensionData.permissions);
    }

    async checkPermissions(permissions) {
        // Verificar si ya tenemos los permisos
        const grantedPermissions = JSON.parse(localStorage.getItem('extensionPermissions') || '{}');
        return permissions.every(permission => grantedPermissions[permission]);
    }

    async requestPermissions(extension) {
        return new Promise((resolve) => {
            const modal = this.createPermissionModal(extension, resolve);
            document.body.appendChild(modal);
        });
    }

    createPermissionModal(extension, resolve) {
        const modal = document.createElement('div');
        modal.className = 'extension-permission-modal';
        modal.innerHTML = `
            <div class="permission-dialog">
                <div class="permission-header">
                    <div class="extension-info">
                        <span class="extension-icon">${extension.icon}</span>
                        <div>
                            <h3>${extension.name}</h3>
                            <p>v${extension.version}</p>
                        </div>
                    </div>
                </div>
                <div class="permission-content">
                    <h4>Esta extensión solicita los siguientes permisos:</h4>
                    <ul class="permission-list">
                        ${extension.permissions.map(permission => `
                            <li>
                                <span class="permission-icon">${this.getPermissionIcon(permission)}</span>
                                <div>
                                    <strong>${this.getPermissionName(permission)}</strong>
                                    <p>${this.getPermissionDescription(permission)}</p>
                                </div>
                            </li>
                        `).join('')}
                    </ul>
                </div>
                <div class="permission-actions">
                    <button class="btn-secondary" onclick="this.closest('.extension-permission-modal').remove(); resolve(false)">
                        Cancelar
                    </button>
                    <button class="btn-primary" onclick="grantPermissions('${extension.id}', ${JSON.stringify(extension.permissions)})">
                        Conceder Permisos
                    </button>
                </div>
            </div>
        `;

        // Función global para conceder permisos
        window.grantPermissions = (extensionId, permissions) => {
            const grantedPermissions = JSON.parse(localStorage.getItem('extensionPermissions') || '{}');
            permissions.forEach(permission => {
                grantedPermissions[permission] = true;
            });
            localStorage.setItem('extensionPermissions', JSON.stringify(grantedPermissions));
            
            modal.remove();
            resolve(true);
        };

        return modal;
    }

    getPermissionIcon(permission) {
        const icons = {
            'activeTab': '📑',
            'webRequest': '🌐',
            'storage': '💾',
            'downloads': '📥',
            'clipboardWrite': '📋',
            'debugger': '🔧',
            'notifications': '🔔'
        };
        return icons[permission] || '⚙️';
    }

    getPermissionName(permission) {
        const names = {
            'activeTab': 'Acceso a pestaña activa',
            'webRequest': 'Interceptar requests web',
            'storage': 'Almacenamiento local',
            'downloads': 'Gestionar descargas',
            'clipboardWrite': 'Escribir al portapapeles',
            'debugger': 'Herramientas de depuración',
            'notifications': 'Mostrar notificaciones'
        };
        return names[permission] || permission;
    }

    getPermissionDescription(permission) {
        const descriptions = {
            'activeTab': 'Leer y modificar el contenido de la pestaña actual',
            'webRequest': 'Interceptar y modificar requests de red',
            'storage': 'Guardar y leer datos localmente',
            'downloads': 'Iniciar y gestionar descargas de archivos',
            'clipboardWrite': 'Copiar texto al portapapeles',
            'debugger': 'Acceder a herramientas de depuración del navegador',
            'notifications': 'Mostrar notificaciones del sistema'
        };
        return descriptions[permission] || 'Permiso del sistema';
    }

    async saveExtensions() {
        const extensionsList = Array.from(this.extensions.values());
        localStorage.setItem('installedExtensions', JSON.stringify(extensionsList));
    }

    generateExtensionId() {
        return 'ext-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    }

    notifyExtensions(event, data) {
        // Notificar a todas las extensiones activas
        this.activeExtensions.forEach(extensionId => {
            const extension = this.extensions.get(extensionId);
            if (extension) {
                // Simular evento a la extensión
                console.log(`📡 Event ${event} sent to ${extension.name}:`, data);
            }
        });
    }

    handleWebRequest(requestData) {
        // Procesar request a través de extensiones activas
        this.activeExtensions.forEach(extensionId => {
            const extension = this.extensions.get(extensionId);
            if (extension && extension.permissions.includes('webRequest')) {
                // Simular procesamiento de request
                console.log(`🌐 WebRequest processed by ${extension.name}:`, requestData);
            }
        });
    }

    openExtensionsPage() {
        // Crear página de gestión de extensiones
        this.browser.createNewTab('data:text/html,' + encodeURIComponent(this.generateExtensionsPage()));
    }

    generateExtensionsPage() {
        const extensionsList = Array.from(this.extensions.values());
        const storeList = Array.from(this.extensionStore.values());

        return `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Extensiones</title>
                <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #1a1a1a; color: #fff; }
                    .extensions-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
                    .extensions-tabs { display: flex; gap: 16px; margin-bottom: 30px; }
                    .tab-btn { padding: 8px 16px; border: none; border-radius: 6px; cursor: pointer; background: #2d2d2d; color: #fff; }
                    .tab-btn.active { background: #007acc; }
                    .extensions-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; }
                    .extension-card { background: #2d2d2d; border-radius: 8px; padding: 20px; border: 1px solid #555; }
                    .extension-header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
                    .extension-icon { font-size: 32px; }
                    .extension-info h3 { margin: 0; color: #fff; }
                    .extension-info p { margin: 4px 0 0 0; color: #ccc; font-size: 12px; }
                    .extension-description { color: #ccc; font-size: 14px; margin-bottom: 16px; line-height: 1.4; }
                    .extension-actions { display: flex; gap: 8px; }
                    .btn { padding: 8px 16px; border: none; border-radius: 4px; cursor: pointer; font-size: 12px; }
                    .btn-primary { background: #007acc; color: white; }
                    .btn-secondary { background: #555; color: white; }
                    .btn-danger { background: #ff6b6b; color: white; }
                    .extension-toggle { position: relative; width: 40px; height: 20px; background: #555; border-radius: 10px; cursor: pointer; }
                    .extension-toggle.enabled { background: #007acc; }
                    .extension-toggle::after { content: ''; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; background: white; border-radius: 50%; transition: transform 0.2s; }
                    .extension-toggle.enabled::after { transform: translateX(20px); }
                </style>
            </head>
            <body>
                <div class="extensions-header">
                    <h1>🧩 Extensiones</h1>
                    <button class="btn btn-primary" onclick="installFromFile()">📁 Instalar desde archivo</button>
                </div>
                
                <div class="extensions-tabs">
                    <button class="tab-btn active" onclick="showTab('installed')">Instaladas</button>
                    <button class="tab-btn" onclick="showTab('store')">Tienda</button>
                </div>
                
                <div id="installed-tab" class="extensions-grid">
                    ${extensionsList.map(ext => `
                        <div class="extension-card">
                            <div class="extension-header">
                                <span class="extension-icon">${ext.icon}</span>
                                <div class="extension-info">
                                    <h3>${ext.name}</h3>
                                    <p>v${ext.version}</p>
                                </div>
                                <div class="extension-toggle ${ext.enabled ? 'enabled' : ''}" onclick="toggleExtension('${ext.id}')"></div>
                            </div>
                            <div class="extension-description">${ext.description}</div>
                            <div class="extension-actions">
                                <button class="btn btn-secondary" onclick="configureExtension('${ext.id}')">⚙️ Configurar</button>
                                <button class="btn btn-danger" onclick="uninstallExtension('${ext.id}')">🗑️ Desinstalar</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
                
                <div id="store-tab" class="extensions-grid" style="display: none;">
                    ${storeList.map(ext => `
                        <div class="extension-card">
                            <div class="extension-header">
                                <span class="extension-icon">${ext.icon}</span>
                                <div class="extension-info">
                                    <h3>${ext.name}</h3>
                                    <p>⭐ ${ext.rating} • ${ext.downloads} descargas</p>
                                </div>
                            </div>
                            <div class="extension-description">${ext.description}</div>
                            <div class="extension-actions">
                                <button class="btn btn-primary" onclick="installFromStore('${ext.id}')">📥 Instalar</button>
                                <button class="btn btn-secondary" onclick="viewDetails('${ext.id}')">ℹ️ Detalles</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
                
                <script>
                    function showTab(tabName) {
                        document.querySelectorAll('.extensions-grid').forEach(tab => tab.style.display = 'none');
                        document.getElementById(tabName + '-tab').style.display = 'grid';
                        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
                        event.target.classList.add('active');
                    }
                    
                    function toggleExtension(extensionId) {
                        if (window.parent && window.parent.nativeBrowser) {
                            const extensionsManager = window.parent.nativeBrowser.extensionsManager;
                            const extension = extensionsManager.extensions.get(extensionId);
                            if (extension.enabled) {
                                extensionsManager.disableExtension(extensionId);
                            } else {
                                extensionsManager.enableExtension(extensionId);
                            }
                            setTimeout(() => location.reload(), 500);
                        }
                    }
                    
                    function uninstallExtension(extensionId) {
                        if (confirm('¿Desinstalar esta extensión?')) {
                            if (window.parent && window.parent.nativeBrowser) {
                                window.parent.nativeBrowser.extensionsManager.uninstallExtension(extensionId);
                                setTimeout(() => location.reload(), 500);
                            }
                        }
                    }
                    
                    function installFromStore(extensionId) {
                        alert('Instalación desde tienda en desarrollo');
                    }
                    
                    function installFromFile() {
                        const input = document.createElement('input');
                        input.type = 'file';
                        input.accept = '.zip,.crx';
                        input.onchange = (e) => {
                            const file = e.target.files[0];
                            if (file) {
                                alert('Instalación desde archivo en desarrollo');
                            }
                        };
                        input.click();
                    }
                </script>
            </body>
            </html>
        `;
    }

    // Métodos de API para extensiones
    async getStorageData(type, keys) {
        const storageKey = `extension-storage-${type}`;
        const data = JSON.parse(localStorage.getItem(storageKey) || '{}');
        
        if (Array.isArray(keys)) {
            const result = {};
            keys.forEach(key => {
                if (data.hasOwnProperty(key)) {
                    result[key] = data[key];
                }
            });
            return result;
        } else if (typeof keys === 'string') {
            return { [keys]: data[keys] };
        } else {
            return data;
        }
    }

    async setStorageData(type, items) {
        const storageKey = `extension-storage-${type}`;
        const data = JSON.parse(localStorage.getItem(storageKey) || '{}');
        
        Object.assign(data, items);
        localStorage.setItem(storageKey, JSON.stringify(data));
    }

    createNotification(notificationId, options) {
        const notification = document.createElement('div');
        notification.className = 'extension-notification';
        notification.innerHTML = `
            <div class="notification-content">
                <div class="notification-icon">${options.iconUrl || '🔔'}</div>
                <div class="notification-text">
                    <div class="notification-title">${options.title}</div>
                    <div class="notification-message">${options.message}</div>
                </div>
                <button class="notification-close" onclick="this.closest('.extension-notification').remove()">×</button>
            </div>
        `;
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #2d2d2d;
            border: 1px solid #555;
            border-radius: 8px;
            padding: 16px;
            z-index: 10000;
            max-width: 300px;
            animation: slideInRight 0.3s ease;
        `;
        
        document.body.appendChild(notification);
        
        // Auto-remove después de 5 segundos
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
        
        return notificationId;
    }
}

// Exportar para uso global
window.ExtensionsManager = ExtensionsManager;
