/**
 * Navegador Nativo - Script Principal
 * Maneja toda la funcionalidad del navegador como aplicación de escritorio independiente
 */

class NativeBrowser {
    constructor() {
        this.tabs = new Map();
        this.activeTabId = 'tab-home';
        this.tabCounter = 1;
        this.history = [];
        this.historyIndex = -1;
        this.bookmarks = [];
        this.downloads = [];
        this.settings = {};
        this.currentZoom = 100;
        this.devToolsLogs = [];
        this.startTime = Date.now();

        // Sistemas avanzados - Inicializados como null, se cargan después
        this.navigationSystem = null;
        this.tabSystem = null;
        this.devToolsSystem = null;
        this.extensionsSystem = null;
        this.securitySystem = null;
        this.themesSystem = null;
        this.performanceSystem = null;
        this.multimediaManager = null;
        this.productivityTools = null;
        this.smartHomepage = null;
        this.filePermissionManager = null;

        // Estado del navegador
        this.isLoading = false;
        this.canGoBack = false;
        this.canGoForward = false;
        this.currentUrl = '';
        this.pageTitle = '';
        this.favicon = '';
        this.securityState = 'unknown';

        // Configuración por defecto
        this.homeUrl = 'about:home';
        this.searchEngine = 'https://www.google.com/search?q=';
        this.userAgent = navigator.userAgent;
        this.allowPopups = false;
        this.blockAds = true;
        this.enableJavaScript = true;
        this.enableCookies = true;

        this.init();
    }

    async init() {
        console.log('🚀 Iniciando Navegador Nativo Profesional...');

        try {
            // Verificar si estamos en Tauri (aplicación nativa)
            this.isNativeApp = window.__TAURI__ !== undefined;

            if (this.isNativeApp) {
                console.log('✅ Ejecutándose como aplicación nativa de escritorio');
                await this.setupNativeApp();
            } else {
                console.log('🌐 Ejecutándose como aplicación web');
                await this.setupWebApp();
            }

            // Cargar configuración guardada
            await this.loadSettings();

            // Inicializar elementos DOM
            this.initializeElements();

            // Configurar event listeners
            this.setupEventListeners();

            // Inicializar sistemas avanzados
            await this.initializeAdvancedSystems();

            // Cargar datos guardados
            await this.loadSavedData();

            // Configurar página de inicio
            this.setupHomePage();

            // Marcar como inicializado
            this.isInitialized = true;

            console.log('✅ Navegador inicializado correctamente');
            this.updateStatus('Navegador listo');

        } catch (error) {
            console.error('❌ Error inicializando navegador:', error);
            this.showErrorDialog('Error de Inicialización', error.message);
        }
    }

    async setupNativeApp() {
        // Configuración específica para aplicación nativa
        try {
            // Configurar ventana nativa
            if (window.__TAURI__?.window) {
                const appWindow = window.__TAURI__.window.getCurrent();

                // Configurar título de ventana
                await appWindow.setTitle('Navegador Profesional');

                // Configurar tamaño mínimo
                await appWindow.setMinSize({ width: 800, height: 600 });

                // Escuchar eventos de ventana
                await appWindow.listen('tauri://close-requested', () => {
                    this.handleAppClose();
                });
            }

            // Configurar APIs nativas
            if (window.__TAURI__?.fs) {
                this.nativeFileSystem = window.__TAURI__.fs;
            }

            if (window.__TAURI__?.shell) {
                this.nativeShell = window.__TAURI__.shell;
            }

            if (window.__TAURI__?.notification) {
                this.nativeNotifications = window.__TAURI__.notification;
            }

            console.log('✅ Aplicación nativa configurada');
        } catch (error) {
            console.error('❌ Error configurando aplicación nativa:', error);
        }
    }

    async setupWebApp() {
        // Configuración específica para aplicación web
        try {
            // Configurar Service Worker para funcionalidad offline
            if ('serviceWorker' in navigator) {
                const registration = await navigator.serviceWorker.register('/sw.js');
                console.log('📱 Service Worker registrado');

                // Escuchar actualizaciones
                registration.addEventListener('updatefound', () => {
                    this.showUpdateNotification();
                });
            }

            // Configurar Web App Manifest
            this.setupWebAppManifest();

            // Configurar APIs web
            this.setupWebAPIs();

            console.log('🌐 Aplicación web configurada');
        } catch (error) {
            console.error('❌ Error configurando aplicación web:', error);
        }
    }

    setupWebAppManifest() {
        // Crear manifest dinámico si no existe
        if (!document.querySelector('link[rel="manifest"]')) {
            const manifest = {
                name: 'Navegador Profesional',
                short_name: 'NavPro',
                description: 'Navegador web profesional con herramientas avanzadas',
                start_url: '/',
                display: 'standalone',
                background_color: '#1a1a1a',
                theme_color: '#007acc',
                icons: [
                    {
                        src: '/favicon.ico',
                        sizes: '32x32',
                        type: 'image/x-icon'
                    }
                ]
            };

            const manifestBlob = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
            const manifestURL = URL.createObjectURL(manifestBlob);

            const link = document.createElement('link');
            link.rel = 'manifest';
            link.href = manifestURL;
            document.head.appendChild(link);
        }
    }

    setupWebAPIs() {
        // Configurar APIs web disponibles
        this.webAPIs = {
            geolocation: 'geolocation' in navigator,
            notifications: 'Notification' in window,
            mediaDevices: 'mediaDevices' in navigator,
            clipboard: 'clipboard' in navigator,
            share: 'share' in navigator,
            bluetooth: 'bluetooth' in navigator,
            usb: 'usb' in navigator,
            webRTC: 'RTCPeerConnection' in window,
            webGL: this.checkWebGLSupport(),
            webAssembly: 'WebAssembly' in window,
            indexedDB: 'indexedDB' in window,
            localStorage: 'localStorage' in window,
            sessionStorage: 'sessionStorage' in window,
            webWorkers: 'Worker' in window,
            sharedWorkers: 'SharedWorker' in window,
            serviceWorkers: 'serviceWorker' in navigator
        };

        console.log('🔧 APIs web detectadas:', this.webAPIs);
    }

    checkWebGLSupport() {
        try {
            const canvas = document.createElement('canvas');
            const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
            return !!gl;
        } catch (e) {
            return false;
        }
    }

    async loadSettings() {
        try {
            // Cargar configuración desde localStorage o archivo nativo
            let savedSettings = {};

            if (this.isNativeApp && this.nativeFileSystem) {
                // Cargar desde archivo en aplicación nativa
                try {
                    const settingsContent = await this.nativeFileSystem.readTextFile('settings.json', { dir: 'AppData' });
                    savedSettings = JSON.parse(settingsContent);
                } catch (error) {
                    console.log('📁 Archivo de configuración no encontrado, usando valores por defecto');
                }
            } else {
                // Cargar desde localStorage en aplicación web
                const stored = localStorage.getItem('browserSettings');
                if (stored) {
                    savedSettings = JSON.parse(stored);
                }
            }

            // Aplicar configuración cargada
            this.settings = {
                // Configuración general
                homePage: savedSettings.homePage || this.homeUrl,
                searchEngine: savedSettings.searchEngine || this.searchEngine,
                userAgent: savedSettings.userAgent || this.userAgent,

                // Configuración de privacidad
                allowPopups: savedSettings.allowPopups || false,
                blockAds: savedSettings.blockAds !== false, // true por defecto
                blockTrackers: savedSettings.blockTrackers !== false,
                enableJavaScript: savedSettings.enableJavaScript !== false,
                enableCookies: savedSettings.enableCookies !== false,
                enableGeolocation: savedSettings.enableGeolocation || false,

                // Configuración de apariencia
                theme: savedSettings.theme || 'dark',
                accentColor: savedSettings.accentColor || '#007acc',
                fontSize: savedSettings.fontSize || 'medium',
                density: savedSettings.density || 'normal',
                animations: savedSettings.animations !== false,

                // Configuración avanzada
                hardwareAcceleration: savedSettings.hardwareAcceleration !== false,
                webGL: savedSettings.webGL !== false,
                webAssembly: savedSettings.webAssembly !== false,
                experimentalFeatures: savedSettings.experimentalFeatures || false,

                // Configuración de desarrollador
                devToolsEnabled: savedSettings.devToolsEnabled !== false,
                consoleLogging: savedSettings.consoleLogging !== false,
                networkLogging: savedSettings.networkLogging !== false,
                performanceMonitoring: savedSettings.performanceMonitoring || false
            };

            // Aplicar configuración al navegador
            this.applySettings();

            console.log('⚙️ Configuración cargada:', this.settings);
        } catch (error) {
            console.error('❌ Error cargando configuración:', error);
            // Usar configuración por defecto en caso de error
            this.settings = this.getDefaultSettings();
        }
    }

    getDefaultSettings() {
        return {
            homePage: this.homeUrl,
            searchEngine: this.searchEngine,
            userAgent: this.userAgent,
            allowPopups: false,
            blockAds: true,
            blockTrackers: true,
            enableJavaScript: true,
            enableCookies: true,
            enableGeolocation: false,
            theme: 'dark',
            accentColor: '#007acc',
            fontSize: 'medium',
            density: 'normal',
            animations: true,
            hardwareAcceleration: true,
            webGL: true,
            webAssembly: true,
            experimentalFeatures: false,
            devToolsEnabled: true,
            consoleLogging: true,
            networkLogging: true,
            performanceMonitoring: false
        };
    }

    applySettings() {
        // Aplicar configuración al navegador
        try {
            // Aplicar tema
            if (this.settings.theme) {
                document.documentElement.setAttribute('data-theme', this.settings.theme);
            }

            // Aplicar color de acento
            if (this.settings.accentColor) {
                document.documentElement.style.setProperty('--accent-color', this.settings.accentColor);
            }

            // Aplicar tamaño de fuente
            if (this.settings.fontSize) {
                document.documentElement.setAttribute('data-font-size', this.settings.fontSize);
            }

            // Aplicar densidad
            if (this.settings.density) {
                document.documentElement.setAttribute('data-density', this.settings.density);
            }

            // Aplicar animaciones
            if (!this.settings.animations) {
                document.documentElement.style.setProperty('--animation-duration', '0s');
            }

            console.log('✅ Configuración aplicada al navegador');
        } catch (error) {
            console.error('❌ Error aplicando configuración:', error);
        }
    }

    async initializeAdvancedSystems() {
        try {
            console.log('🔧 Inicializando sistemas avanzados...');

            // Inicializar sistema de pestañas avanzado
            if (typeof AdvancedTabSystem !== 'undefined') {
                this.tabSystem = new AdvancedTabSystem(this);
                await this.tabSystem.init();
                console.log('✅ Sistema de pestañas inicializado');
            }

            // Inicializar DevTools integradas
            if (typeof IntegratedDevTools !== 'undefined') {
                this.devToolsSystem = new IntegratedDevTools(this);
                await this.devToolsSystem.init();
                console.log('✅ DevTools inicializadas');
            }

            // Inicializar gestor de extensiones
            if (typeof ExtensionsManager !== 'undefined') {
                this.extensionsSystem = new ExtensionsManager(this);
                await this.extensionsSystem.init();
                console.log('✅ Sistema de extensiones inicializado');
            }

            // Inicializar gestor de seguridad
            if (typeof SecurityManager !== 'undefined') {
                this.securitySystem = new SecurityManager(this);
                await this.securitySystem.init();
                console.log('✅ Sistema de seguridad inicializado');
            }

            // Inicializar sistema de temas
            if (typeof ThemesSystem !== 'undefined') {
                this.themesSystem = new ThemesSystem(this);
                await this.themesSystem.init();
                console.log('✅ Sistema de temas inicializado');
            }

            // Inicializar herramientas de productividad
            if (typeof ProductivityTools !== 'undefined') {
                this.productivityTools = new ProductivityTools(this);
                await this.productivityTools.init();
                console.log('✅ Herramientas de productividad inicializadas');
            }

            // Inicializar gestor multimedia
            if (typeof MultimediaManager !== 'undefined') {
                this.multimediaManager = new MultimediaManager(this);
                console.log('✅ Gestor multimedia inicializado');
            }

            // Inicializar página de inicio inteligente
            if (typeof SmartHomepage !== 'undefined') {
                this.smartHomepage = new SmartHomepage(this);
                await this.smartHomepage.init();
                console.log('✅ Página de inicio inteligente inicializada');
            }

            // Inicializar gestor de permisos de archivos
            if (typeof FilePermissionManager !== 'undefined') {
                this.filePermissionManager = new FilePermissionManager(this);
                await this.filePermissionManager.init();
                console.log('✅ Gestor de permisos de archivos inicializado');
            }

            // Inicializar gestor de historial y favoritos
            if (typeof HistoryBookmarkManager !== 'undefined') {
                this.historyBookmarkManager = new HistoryBookmarkManager(this);
                await this.historyBookmarkManager.init();
                console.log('✅ Gestor de historial y favoritos inicializado');
            }

            // Inicializar gestor de descargas
            if (typeof DownloadManager !== 'undefined') {
                this.downloadManager = new DownloadManager(this);
                await this.downloadManager.init();
                console.log('✅ Gestor de descargas inicializado');
            }

            // Inicializar terminal manager
            if (typeof TerminalManager !== 'undefined') {
                this.terminalManager = new TerminalManager(this);
                await this.terminalManager.init();
                console.log('✅ Terminal manager inicializado');
            }

            console.log('🎉 Todos los sistemas avanzados inicializados correctamente');
        } catch (error) {
            console.error('❌ Error inicializando sistemas avanzados:', error);
        }
    }

    async loadSavedData() {
        try {
            console.log('📊 Cargando datos guardados...');

            // Cargar historial de navegación
            await this.loadBrowsingHistory();

            // Cargar favoritos
            await this.loadBookmarks();

            // Cargar pestañas de la sesión anterior
            if (this.settings.restoreSession) {
                await this.restoreSession();
            }

            // Cargar extensiones instaladas
            await this.loadInstalledExtensions();

            console.log('✅ Datos guardados cargados correctamente');
        } catch (error) {
            console.error('❌ Error cargando datos guardados:', error);
        }
    }

    async loadBrowsingHistory() {
        try {
            let historyData = [];

            if (this.isNativeApp && this.nativeFileSystem) {
                try {
                    const historyContent = await this.nativeFileSystem.readTextFile('history.json', { dir: 'AppData' });
                    historyData = JSON.parse(historyContent);
                } catch (error) {
                    console.log('📁 Archivo de historial no encontrado');
                }
            } else {
                const stored = localStorage.getItem('browsingHistory');
                if (stored) {
                    historyData = JSON.parse(stored);
                }
            }

            this.browsingHistory = historyData;
            console.log(`📚 Cargadas ${historyData.length} entradas de historial`);
        } catch (error) {
            console.error('❌ Error cargando historial:', error);
            this.browsingHistory = [];
        }
    }

    async loadBookmarks() {
        try {
            let bookmarksData = [];

            if (this.isNativeApp && this.nativeFileSystem) {
                try {
                    const bookmarksContent = await this.nativeFileSystem.readTextFile('bookmarks.json', { dir: 'AppData' });
                    bookmarksData = JSON.parse(bookmarksContent);
                } catch (error) {
                    console.log('📁 Archivo de favoritos no encontrado');
                }
            } else {
                const stored = localStorage.getItem('bookmarks');
                if (stored) {
                    bookmarksData = JSON.parse(stored);
                }
            }

            this.bookmarks = bookmarksData;
            console.log(`⭐ Cargados ${bookmarksData.length} favoritos`);
        } catch (error) {
            console.error('❌ Error cargando favoritos:', error);
            this.bookmarks = [];
        }
    }

    // NAVEGACIÓN REAL Y FUNCIONAL
    async navigateToUrl(url) {
        try {
            if (!url || typeof url !== 'string') {
                console.warn('⚠️ URL inválida:', url);
                return false;
            }

            // Limpiar y validar URL
            url = url.trim();

            // Si no es una URL completa, tratarla como búsqueda o agregar protocolo
            if (!this.isValidUrl(url)) {
                if (this.looksLikeSearch(url)) {
                    url = this.settings.searchEngine + encodeURIComponent(url);
                } else {
                    // Intentar agregar https://
                    url = 'https://' + url;
                }
            }

            // Verificar seguridad de la URL
            if (this.securitySystem && !await this.securitySystem.checkUrlSafety(url)) {
                this.showSecurityWarning(url);
                return false;
            }

            // Mostrar estado de carga
            this.setLoadingState(true);
            this.updateAddressBar(url);
            this.updateStatus('Cargando...');

            // Navegar usando webview o iframe
            const success = await this.loadUrlInWebview(url);

            if (success) {
                // Actualizar historial
                this.addToHistory(url);

                // Actualizar estado de navegación
                this.currentUrl = url;
                this.updateNavigationButtons();

                // Actualizar título de pestaña
                if (this.tabSystem) {
                    this.tabSystem.updateCurrentTab({ url, loading: false });
                }

                console.log('✅ Navegación exitosa a:', url);
                return true;
            } else {
                this.handleNavigationError(url, 'Error de carga');
                return false;
            }

        } catch (error) {
            console.error('❌ Error navegando a URL:', error);
            this.handleNavigationError(url, error.message);
            return false;
        } finally {
            this.setLoadingState(false);
        }
    }

    async loadUrlInWebview(url) {
        try {
            // Obtener o crear webview
            let webview = this.getCurrentWebview();

            if (!webview) {
                webview = this.createWebview();
            }

            // Configurar webview para navegación real
            webview.src = url;

            // Configurar eventos del webview
            this.setupWebviewEvents(webview);

            // Esperar a que cargue
            return new Promise((resolve) => {
                const timeout = setTimeout(() => {
                    resolve(false);
                }, 30000); // 30 segundos timeout

                webview.addEventListener('load', () => {
                    clearTimeout(timeout);
                    this.handleWebviewLoad(webview);
                    resolve(true);
                }, { once: true });

                webview.addEventListener('error', () => {
                    clearTimeout(timeout);
                    resolve(false);
                }, { once: true });
            });

        } catch (error) {
            console.error('❌ Error cargando URL en webview:', error);
            return false;
        }
    }

    createWebview() {
        // Crear webview real para navegación
        const webview = document.createElement('webview');
        webview.className = 'browser-webview';
        webview.style.cssText = `
            width: 100%;
            height: 100%;
            border: none;
            background: var(--bg-primary, #1a1a1a);
        `;

        // Configurar atributos de seguridad
        webview.setAttribute('allowpopups', this.settings.allowPopups ? 'true' : 'false');
        webview.setAttribute('disablewebsecurity', 'false');
        webview.setAttribute('nodeintegration', 'false');
        webview.setAttribute('contextIsolation', 'true');
        webview.setAttribute('webSecurity', 'true');
        webview.setAttribute('allowRunningInsecureContent', 'false');

        // Configurar User Agent personalizado
        if (this.settings.userAgent) {
            webview.setAttribute('useragent', this.settings.userAgent);
        }

        // Agregar al contenedor
        const webviewContainer = document.querySelector('.webview-container');
        if (webviewContainer) {
            // Limpiar webviews anteriores
            webviewContainer.innerHTML = '';
            webviewContainer.appendChild(webview);
        }

        return webview;
    }

    setupWebviewEvents(webview) {
        // Evento de carga completada
        webview.addEventListener('dom-ready', () => {
            this.handleWebviewDomReady(webview);
        });

        // Evento de cambio de título
        webview.addEventListener('page-title-updated', (event) => {
            this.handleTitleUpdate(event.title);
        });

        // Evento de cambio de favicon
        webview.addEventListener('page-favicon-updated', (event) => {
            this.handleFaviconUpdate(event.favicons);
        });

        // Evento de nueva ventana
        webview.addEventListener('new-window', (event) => {
            this.handleNewWindow(event.url, event.disposition);
        });

        // Evento de descarga
        webview.addEventListener('will-download', (event) => {
            this.handleDownload(event.item);
        });

        // Evento de certificado de error
        webview.addEventListener('certificate-error', (event) => {
            this.handleCertificateError(event);
        });

        // Evento de permiso solicitado
        webview.addEventListener('permission-request', (event) => {
            this.handlePermissionRequest(event);
        });

        // Evento de console message
        webview.addEventListener('console-message', (event) => {
            if (this.settings.consoleLogging) {
                console.log(`[WebView Console] ${event.message}`);
            }
        });
    }

    handleWebviewLoad(webview) {
        try {
            // Obtener información de la página cargada
            const url = webview.src;
            const title = webview.getTitle ? webview.getTitle() : document.title;

            // Actualizar interfaz
            this.updateAddressBar(url);
            this.updatePageTitle(title);
            this.updateSecurityIndicator(url);

            // Inyectar scripts de mejora si están habilitados
            if (this.settings.blockAds && this.securitySystem) {
                this.securitySystem.injectAdBlocker(webview);
            }

            // Inyectar herramientas de desarrollo si están habilitadas
            if (this.settings.devToolsEnabled && this.devToolsSystem) {
                this.devToolsSystem.injectDevToolsScript(webview);
            }

            this.updateStatus('Página cargada');
            console.log('✅ Página cargada correctamente:', url);

        } catch (error) {
            console.error('❌ Error manejando carga de webview:', error);
        }
    }

    // MÉTODOS DE VALIDACIÓN Y UTILIDADES
    isValidUrl(string) {
        try {
            new URL(string);
            return true;
        } catch (_) {
            // Verificar si es una URL sin protocolo
            try {
                new URL('https://' + string);
                return string.includes('.') && !string.includes(' ');
            } catch (_) {
                return false;
            }
        }
    }

    looksLikeSearch(string) {
        // Determinar si el string parece una búsqueda en lugar de una URL
        return string.includes(' ') ||
               (!string.includes('.') && !string.includes(':')) ||
               string.match(/^[a-zA-Z0-9\s]+$/);
    }

    getCurrentWebview() {
        return document.querySelector('.browser-webview');
    }

    setLoadingState(loading) {
        this.isLoading = loading;

        // Actualizar indicador de carga
        const loadingIndicator = document.querySelector('.loading-indicator');
        if (loadingIndicator) {
            loadingIndicator.style.display = loading ? 'block' : 'none';
        }

        // Actualizar botón de recarga
        const reloadBtn = document.querySelector('.reload-btn');
        if (reloadBtn) {
            reloadBtn.textContent = loading ? '✕' : '↻';
            reloadBtn.title = loading ? 'Detener carga' : 'Recargar página';
        }
    }

    updateAddressBar(url) {
        const addressBar = document.querySelector('.address-bar');
        if (addressBar && url) {
            addressBar.value = url;
            this.currentUrl = url;
        }
    }

    updatePageTitle(title) {
        if (title) {
            this.pageTitle = title;
            document.title = `${title} - Navegador Profesional`;

            // Actualizar título de pestaña
            if (this.tabSystem) {
                this.tabSystem.updateCurrentTab({ title });
            }
        }
    }

    updateSecurityIndicator(url) {
        const securityIcon = document.querySelector('.security-indicator');
        if (securityIcon && url) {
            const isSecure = url.startsWith('https://');
            const isLocal = url.startsWith('file://') || url.includes('localhost') || url.includes('127.0.0.1');

            if (isSecure) {
                securityIcon.textContent = '🔒';
                securityIcon.title = 'Conexión segura (HTTPS)';
                securityIcon.style.color = '#51cf66';
            } else if (isLocal) {
                securityIcon.textContent = '🏠';
                securityIcon.title = 'Archivo local';
                securityIcon.style.color = '#54a0ff';
            } else {
                securityIcon.textContent = '⚠️';
                securityIcon.title = 'Conexión no segura (HTTP)';
                securityIcon.style.color = '#ff6b6b';
            }
        }
    }

    updateNavigationButtons() {
        // Actualizar botones de navegación
        const backBtn = document.querySelector('.back-btn');
        const forwardBtn = document.querySelector('.forward-btn');

        if (backBtn) {
            backBtn.disabled = !this.canGoBack;
            backBtn.style.opacity = this.canGoBack ? '1' : '0.5';
        }

        if (forwardBtn) {
            forwardBtn.disabled = !this.canGoForward;
            forwardBtn.style.opacity = this.canGoForward ? '1' : '0.5';
        }
    }

    addToHistory(url, title = '') {
        try {
            const historyEntry = {
                id: Date.now().toString(),
                url,
                title: title || this.pageTitle || url,
                timestamp: Date.now(),
                favicon: this.favicon || '',
                visitCount: 1
            };

            // Verificar si ya existe en el historial
            const existingIndex = this.browsingHistory.findIndex(entry => entry.url === url);

            if (existingIndex >= 0) {
                // Actualizar entrada existente
                this.browsingHistory[existingIndex].timestamp = Date.now();
                this.browsingHistory[existingIndex].visitCount++;
                this.browsingHistory[existingIndex].title = historyEntry.title;
            } else {
                // Agregar nueva entrada
                this.browsingHistory.unshift(historyEntry);

                // Limitar historial a 10000 entradas
                if (this.browsingHistory.length > 10000) {
                    this.browsingHistory = this.browsingHistory.slice(0, 10000);
                }
            }

            // Guardar historial
            this.saveBrowsingHistory();

            console.log('📚 Agregado al historial:', url);
        } catch (error) {
            console.error('❌ Error agregando al historial:', error);
        }
    }

    async saveBrowsingHistory() {
        try {
            if (this.isNativeApp && this.nativeFileSystem) {
                await this.nativeFileSystem.writeTextFile('history.json', JSON.stringify(this.browsingHistory), { dir: 'AppData' });
            } else {
                localStorage.setItem('browsingHistory', JSON.stringify(this.browsingHistory));
            }
        } catch (error) {
            console.error('❌ Error guardando historial:', error);
        }
    }

    handleNavigationError(url, error) {
        console.error('❌ Error de navegación:', error);

        // Mostrar página de error
        this.showErrorPage(url, error);

        // Actualizar estado
        this.updateStatus(`Error: ${error}`);
        this.setLoadingState(false);
    }

    showErrorPage(url, error) {
        const webviewContainer = document.querySelector('.webview-container');
        if (webviewContainer) {
            webviewContainer.innerHTML = `
                <div class="error-page">
                    <div class="error-content">
                        <h1>🚫 No se pudo cargar la página</h1>
                        <h2>${url}</h2>
                        <p class="error-message">${error}</p>
                        <div class="error-actions">
                            <button class="btn btn-primary" onclick="nativeBrowser.reloadPage()">
                                🔄 Intentar de nuevo
                            </button>
                            <button class="btn btn-secondary" onclick="nativeBrowser.goHome()">
                                🏠 Ir al inicio
                            </button>
                        </div>
                        <details class="error-details">
                            <summary>Detalles técnicos</summary>
                            <pre>${error}</pre>
                        </details>
                    </div>
                </div>
            `;
        }
    }

    updateStatus(message) {
        const statusBar = document.querySelector('.status-bar');
        if (statusBar) {
            statusBar.textContent = message;
        }

        // También mostrar en consola para debugging
        console.log(`[Status] ${message}`);
    }

    // MÉTODOS DE NAVEGACIÓN
    goBack() {
        try {
            const webview = this.getCurrentWebview();
            if (webview && webview.canGoBack && webview.canGoBack()) {
                webview.goBack();
                this.updateStatus('Navegando hacia atrás...');
                console.log('⬅️ Navegando hacia atrás');
            } else {
                console.log('⚠️ No se puede navegar hacia atrás');
                this.updateStatus('No hay páginas anteriores');
            }
        } catch (error) {
            console.error('❌ Error navegando hacia atrás:', error);
        }
    }

    goForward() {
        try {
            const webview = this.getCurrentWebview();
            if (webview && webview.canGoForward && webview.canGoForward()) {
                webview.goForward();
                this.updateStatus('Navegando hacia adelante...');
                console.log('➡️ Navegando hacia adelante');
            } else {
                console.log('⚠️ No se puede navegar hacia adelante');
                this.updateStatus('No hay páginas siguientes');
            }
        } catch (error) {
            console.error('❌ Error navegando hacia adelante:', error);
        }
    }

    reloadPage() {
        try {
            const webview = this.getCurrentWebview();
            if (webview) {
                if (this.isLoading) {
                    // Si está cargando, detener la carga
                    webview.stop();
                    this.setLoadingState(false);
                    this.updateStatus('Carga detenida');
                    console.log('⏹️ Carga detenida');
                } else {
                    // Si no está cargando, recargar la página
                    webview.reload();
                    this.setLoadingState(true);
                    this.updateStatus('Recargando página...');
                    console.log('🔄 Recargando página');
                }
            } else {
                console.log('⚠️ No hay página para recargar');
            }
        } catch (error) {
            console.error('❌ Error recargando página:', error);
        }
    }

    goHome() {
        try {
            if (this.smartHomepage) {
                // Mostrar página de inicio inteligente
                this.smartHomepage.show();
                this.updateAddressBar('about:home');
                this.updatePageTitle('Página de Inicio');
                this.updateStatus('Página de inicio cargada');
                console.log('🏠 Mostrando página de inicio');
            } else {
                // Navegar a URL de inicio configurada
                this.navigateToUrl(this.settings.homePage);
            }
        } catch (error) {
            console.error('❌ Error yendo al inicio:', error);
        }
    }

    // MÉTODOS DE PESTAÑAS
    createNewTab(url = null) {
        try {
            if (this.tabSystem) {
                const tabId = this.tabSystem.createTab({
                    url: url || this.settings.homePage,
                    title: 'Nueva pestaña',
                    active: true
                });

                if (url) {
                    this.navigateToUrl(url);
                }

                console.log('📑 Nueva pestaña creada:', tabId);
                return tabId;
            } else {
                console.warn('⚠️ Sistema de pestañas no disponible');
                if (url) {
                    this.navigateToUrl(url);
                }
            }
        } catch (error) {
            console.error('❌ Error creando nueva pestaña:', error);
        }
    }

    closeCurrentTab() {
        try {
            if (this.tabSystem) {
                this.tabSystem.closeCurrentTab();
                console.log('❌ Pestaña actual cerrada');
            } else {
                console.warn('⚠️ Sistema de pestañas no disponible');
            }
        } catch (error) {
            console.error('❌ Error cerrando pestaña:', error);
        }
    }

    // MÉTODOS DE FAVORITOS
    addBookmark(url = null, title = null) {
        try {
            const bookmarkUrl = url || this.currentUrl;
            const bookmarkTitle = title || this.pageTitle || bookmarkUrl;

            if (!bookmarkUrl) {
                console.warn('⚠️ No hay URL para agregar a favoritos');
                return;
            }

            // Verificar si ya existe
            const exists = this.bookmarks.some(bookmark => bookmark.url === bookmarkUrl);
            if (exists) {
                this.updateStatus('Esta página ya está en favoritos');
                return;
            }

            const bookmark = {
                id: Date.now().toString(),
                url: bookmarkUrl,
                title: bookmarkTitle,
                favicon: this.favicon || '',
                created: Date.now(),
                folder: 'default'
            };

            this.bookmarks.unshift(bookmark);
            this.saveBookmarks();

            this.updateStatus(`⭐ Agregado a favoritos: ${bookmarkTitle}`);
            console.log('⭐ Favorito agregado:', bookmark);

            return bookmark.id;
        } catch (error) {
            console.error('❌ Error agregando favorito:', error);
        }
    }

    async saveBookmarks() {
        try {
            if (this.isNativeApp && this.nativeFileSystem) {
                await this.nativeFileSystem.writeTextFile('bookmarks.json', JSON.stringify(this.bookmarks), { dir: 'AppData' });
            } else {
                localStorage.setItem('bookmarks', JSON.stringify(this.bookmarks));
            }
        } catch (error) {
            console.error('❌ Error guardando favoritos:', error);
        }
    }

    // MÉTODOS DE CONFIGURACIÓN
    async saveSettings() {
        try {
            if (this.isNativeApp && this.nativeFileSystem) {
                await this.nativeFileSystem.writeTextFile('settings.json', JSON.stringify(this.settings), { dir: 'AppData' });
            } else {
                localStorage.setItem('browserSettings', JSON.stringify(this.settings));
            }

            console.log('⚙️ Configuración guardada');
        } catch (error) {
            console.error('❌ Error guardando configuración:', error);
        }
    }

    updateSetting(key, value) {
        try {
            this.settings[key] = value;
            this.applySettings();
            this.saveSettings();

            console.log(`⚙️ Configuración actualizada: ${key} = ${value}`);
        } catch (error) {
            console.error('❌ Error actualizando configuración:', error);
        }
    }

    // CONFIGURACIÓN DE EVENT LISTENERS
    setupEventListeners() {
        try {
            console.log('🎧 Configurando event listeners...');

            // Event listeners de navegación
            this.setupNavigationListeners();

            // Event listeners de teclado
            this.setupKeyboardListeners();

            // Event listeners de ventana
            this.setupWindowListeners();

            // Event listeners de red
            this.setupNetworkListeners();

            console.log('✅ Event listeners configurados');
        } catch (error) {
            console.error('❌ Error configurando event listeners:', error);
        }
    }

    setupNavigationListeners() {
        // Botón atrás
        const backBtn = document.querySelector('.back-btn');
        if (backBtn) {
            backBtn.addEventListener('click', () => this.goBack());
        }

        // Botón adelante
        const forwardBtn = document.querySelector('.forward-btn');
        if (forwardBtn) {
            forwardBtn.addEventListener('click', () => this.goForward());
        }

        // Botón recargar
        const reloadBtn = document.querySelector('.reload-btn');
        if (reloadBtn) {
            reloadBtn.addEventListener('click', () => this.reloadPage());
        }

        // Botón inicio
        const homeBtn = document.querySelector('.home-btn');
        if (homeBtn) {
            homeBtn.addEventListener('click', () => this.goHome());
        }

        // Barra de direcciones
        const addressBar = document.querySelector('.address-bar');
        if (addressBar) {
            addressBar.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    const url = addressBar.value.trim();
                    if (url) {
                        this.navigateToUrl(url);
                    }
                }
            });

            // Autocompletado
            addressBar.addEventListener('input', (e) => {
                this.handleAddressBarInput(e.target.value);
            });
        }

        // Indicador de seguridad
        const securityIndicator = document.querySelector('.security-indicator');
        if (securityIndicator) {
            securityIndicator.addEventListener('click', () => {
                this.showSecurityInfo();
            });
        }
    }

    setupKeyboardListeners() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+L - Enfocar barra de direcciones
            if (e.ctrlKey && e.key === 'l') {
                e.preventDefault();
                const addressBar = document.querySelector('.address-bar');
                if (addressBar) {
                    addressBar.focus();
                    addressBar.select();
                }
            }

            // Ctrl+R - Recargar
            if (e.ctrlKey && e.key === 'r') {
                e.preventDefault();
                this.reloadPage();
            }

            // Ctrl+T - Nueva pestaña
            if (e.ctrlKey && e.key === 't') {
                e.preventDefault();
                this.createNewTab();
            }

            // Ctrl+W - Cerrar pestaña
            if (e.ctrlKey && e.key === 'w') {
                e.preventDefault();
                this.closeCurrentTab();
            }

            // Ctrl+D - Agregar a favoritos
            if (e.ctrlKey && e.key === 'd') {
                e.preventDefault();
                this.addBookmark();
            }

            // Alt+Left - Atrás
            if (e.altKey && e.key === 'ArrowLeft') {
                e.preventDefault();
                this.goBack();
            }

            // Alt+Right - Adelante
            if (e.altKey && e.key === 'ArrowRight') {
                e.preventDefault();
                this.goForward();
            }

            // F5 - Recargar
            if (e.key === 'F5') {
                e.preventDefault();
                this.reloadPage();
            }

            // F11 - Pantalla completa
            if (e.key === 'F11') {
                e.preventDefault();
                this.toggleFullscreen();
            }

            // F12 - DevTools
            if (e.key === 'F12') {
                e.preventDefault();
                this.toggleDevTools();
            }

            // Ctrl+Shift+I - DevTools
            if (e.ctrlKey && e.shiftKey && e.key === 'I') {
                e.preventDefault();
                this.toggleDevTools();
            }

            // Ctrl+U - Ver código fuente
            if (e.ctrlKey && e.key === 'u') {
                e.preventDefault();
                this.viewPageSource();
            }

            // Ctrl+F - Buscar en página
            if (e.ctrlKey && e.key === 'f') {
                e.preventDefault();
                this.showFindInPage();
            }
        });
    }

    setupWindowListeners() {
        // Evento de cierre de ventana
        window.addEventListener('beforeunload', (e) => {
            this.handleBeforeUnload(e);
        });

        // Evento de cambio de tamaño
        window.addEventListener('resize', () => {
            this.handleWindowResize();
        });

        // Evento de cambio de foco
        window.addEventListener('focus', () => {
            this.handleWindowFocus();
        });

        window.addEventListener('blur', () => {
            this.handleWindowBlur();
        });

        // Evento de cambio de estado online/offline
        window.addEventListener('online', () => {
            this.handleOnlineStatusChange(true);
        });

        window.addEventListener('offline', () => {
            this.handleOnlineStatusChange(false);
        });
    }

    setupNetworkListeners() {
        // Interceptar requests para análisis y bloqueo
        if (this.securitySystem) {
            this.securitySystem.setupNetworkInterception();
        }
    }

    // MANEJADORES DE EVENTOS
    handleAddressBarInput(value) {
        try {
            if (!value || value.length < 2) {
                this.hideAddressBarSuggestions();
                return;
            }

            // Generar sugerencias basadas en historial y favoritos
            const suggestions = this.generateSuggestions(value);
            this.showAddressBarSuggestions(suggestions);
        } catch (error) {
            console.error('❌ Error manejando input de barra de direcciones:', error);
        }
    }

    generateSuggestions(query) {
        const suggestions = [];
        const queryLower = query.toLowerCase();

        // Sugerencias de historial
        const historyMatches = this.browsingHistory
            .filter(entry =>
                entry.url.toLowerCase().includes(queryLower) ||
                entry.title.toLowerCase().includes(queryLower)
            )
            .slice(0, 5)
            .map(entry => ({
                type: 'history',
                url: entry.url,
                title: entry.title,
                favicon: entry.favicon
            }));

        // Sugerencias de favoritos
        const bookmarkMatches = this.bookmarks
            .filter(bookmark =>
                bookmark.url.toLowerCase().includes(queryLower) ||
                bookmark.title.toLowerCase().includes(queryLower)
            )
            .slice(0, 3)
            .map(bookmark => ({
                type: 'bookmark',
                url: bookmark.url,
                title: bookmark.title,
                favicon: bookmark.favicon
            }));

        // Sugerencia de búsqueda
        if (!this.isValidUrl(query)) {
            suggestions.push({
                type: 'search',
                url: this.settings.searchEngine + encodeURIComponent(query),
                title: `Buscar "${query}"`,
                favicon: '🔍'
            });
        }

        return [...bookmarkMatches, ...historyMatches, ...suggestions].slice(0, 8);
    }

    showAddressBarSuggestions(suggestions) {
        // Implementar dropdown de sugerencias
        let dropdown = document.querySelector('.address-suggestions');

        if (!dropdown) {
            dropdown = document.createElement('div');
            dropdown.className = 'address-suggestions';
            dropdown.style.cssText = `
                position: absolute;
                top: 100%;
                left: 0;
                right: 0;
                background: var(--bg-secondary, #2d2d2d);
                border: 1px solid var(--border-color, #555);
                border-top: none;
                border-radius: 0 0 8px 8px;
                max-height: 300px;
                overflow-y: auto;
                z-index: 1000;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
            `;

            const addressBarContainer = document.querySelector('.address-bar-container');
            if (addressBarContainer) {
                addressBarContainer.style.position = 'relative';
                addressBarContainer.appendChild(dropdown);
            }
        }

        dropdown.innerHTML = suggestions.map((suggestion, index) => `
            <div class="suggestion-item" data-url="${suggestion.url}" data-index="${index}">
                <div class="suggestion-icon">${suggestion.favicon || '🌐'}</div>
                <div class="suggestion-content">
                    <div class="suggestion-title">${suggestion.title}</div>
                    <div class="suggestion-url">${suggestion.url}</div>
                </div>
                <div class="suggestion-type">${suggestion.type}</div>
            </div>
        `).join('');

        // Agregar event listeners a las sugerencias
        dropdown.querySelectorAll('.suggestion-item').forEach(item => {
            item.addEventListener('click', () => {
                const url = item.dataset.url;
                this.navigateToUrl(url);
                this.hideAddressBarSuggestions();
            });
        });

        dropdown.style.display = 'block';
    }

    hideAddressBarSuggestions() {
        const dropdown = document.querySelector('.address-suggestions');
        if (dropdown) {
            dropdown.style.display = 'none';
        }
    }

    // MÉTODOS AVANZADOS
    toggleFullscreen() {
        try {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen();
                this.updateStatus('Modo pantalla completa activado');
            } else {
                document.exitFullscreen();
                this.updateStatus('Modo pantalla completa desactivado');
            }
        } catch (error) {
            console.error('❌ Error cambiando pantalla completa:', error);
        }
    }

    toggleDevTools() {
        try {
            if (this.devToolsSystem) {
                this.devToolsSystem.toggle();
            } else {
                console.warn('⚠️ DevTools no disponibles');
            }
        } catch (error) {
            console.error('❌ Error abriendo DevTools:', error);
        }
    }

    viewPageSource() {
        try {
            const webview = this.getCurrentWebview();
            if (webview && webview.getWebContents) {
                webview.getWebContents().executeJavaScript('document.documentElement.outerHTML')
                    .then(html => {
                        this.showSourceViewer(html);
                    });
            } else {
                console.warn('⚠️ No se puede obtener código fuente');
            }
        } catch (error) {
            console.error('❌ Error viendo código fuente:', error);
        }
    }

    showSourceViewer(html) {
        const sourceWindow = window.open('', '_blank', 'width=800,height=600');
        sourceWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Código Fuente - ${this.pageTitle}</title>
                <style>
                    body { font-family: monospace; margin: 20px; background: #1a1a1a; color: #fff; }
                    pre { white-space: pre-wrap; word-wrap: break-word; }
                </style>
            </head>
            <body>
                <h1>Código Fuente</h1>
                <pre>${html.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
            </body>
            </html>
        `);
    }

    showFindInPage() {
        try {
            // Mostrar barra de búsqueda en página
            let findBar = document.querySelector('.find-in-page-bar');

            if (!findBar) {
                findBar = document.createElement('div');
                findBar.className = 'find-in-page-bar';
                findBar.innerHTML = `
                    <div class="find-controls">
                        <input type="text" class="find-input" placeholder="Buscar en página...">
                        <button class="find-prev">↑</button>
                        <button class="find-next">↓</button>
                        <span class="find-results">0/0</span>
                        <button class="find-close">×</button>
                    </div>
                `;

                findBar.style.cssText = `
                    position: fixed;
                    top: 60px;
                    right: 20px;
                    background: var(--bg-secondary, #2d2d2d);
                    border: 1px solid var(--border-color, #555);
                    border-radius: 6px;
                    padding: 8px;
                    z-index: 1000;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                `;

                document.body.appendChild(findBar);

                // Event listeners para la barra de búsqueda
                const findInput = findBar.querySelector('.find-input');
                const findPrev = findBar.querySelector('.find-prev');
                const findNext = findBar.querySelector('.find-next');
                const findClose = findBar.querySelector('.find-close');

                findInput.addEventListener('input', (e) => {
                    this.findInPage(e.target.value);
                });

                findPrev.addEventListener('click', () => {
                    this.findInPage(findInput.value, 'previous');
                });

                findNext.addEventListener('click', () => {
                    this.findInPage(findInput.value, 'next');
                });

                findClose.addEventListener('click', () => {
                    this.closeFindInPage();
                });

                findInput.focus();
            } else {
                findBar.style.display = 'block';
                findBar.querySelector('.find-input').focus();
            }
        } catch (error) {
            console.error('❌ Error mostrando búsqueda en página:', error);
        }
    }

    findInPage(query, direction = 'next') {
        try {
            const webview = this.getCurrentWebview();
            if (webview && webview.findInPage) {
                webview.findInPage(query, {
                    forward: direction === 'next',
                    findNext: direction !== 'new'
                });
            }
        } catch (error) {
            console.error('❌ Error buscando en página:', error);
        }
    }

    closeFindInPage() {
        const findBar = document.querySelector('.find-in-page-bar');
        if (findBar) {
            findBar.style.display = 'none';
        }

        const webview = this.getCurrentWebview();
        if (webview && webview.stopFindInPage) {
            webview.stopFindInPage('clearSelection');
        }
    }

    showSecurityInfo() {
        try {
            const url = this.currentUrl;
            if (!url) return;

            const isSecure = url.startsWith('https://');
            const isLocal = url.startsWith('file://') || url.includes('localhost');

            const modal = document.createElement('div');
            modal.className = 'security-info-modal';
            modal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>🔒 Información de Seguridad</h3>
                        <button onclick="this.closest('.security-info-modal').remove()">×</button>
                    </div>
                    <div class="modal-body">
                        <div class="security-status ${isSecure ? 'secure' : 'insecure'}">
                            <div class="status-icon">${isSecure ? '🔒' : '⚠️'}</div>
                            <div class="status-text">
                                ${isSecure ? 'Conexión segura' : isLocal ? 'Archivo local' : 'Conexión no segura'}
                            </div>
                        </div>
                        <div class="security-details">
                            <p><strong>URL:</strong> ${url}</p>
                            ${isSecure ? '<p><strong>Protocolo:</strong> HTTPS</p>' : ''}
                            ${isLocal ? '<p><strong>Tipo:</strong> Archivo local</p>' : ''}
                        </div>
                    </div>
                </div>
            `;

            modal.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0, 0, 0, 0.7);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10000;
            `;

            document.body.appendChild(modal);
        } catch (error) {
            console.error('❌ Error mostrando información de seguridad:', error);
        }
    }

    handleBeforeUnload(e) {
        try {
            // Guardar datos antes de cerrar
            this.saveBrowsingHistory();
            this.saveBookmarks();
            this.saveSettings();

            // Guardar sesión de pestañas
            if (this.tabSystem) {
                this.tabSystem.saveSession();
            }

            console.log('💾 Datos guardados antes de cerrar');
        } catch (error) {
            console.error('❌ Error guardando datos antes de cerrar:', error);
        }
    }

    handleWindowResize() {
        try {
            // Ajustar interfaz al nuevo tamaño
            if (this.devToolsSystem && this.devToolsSystem.isVisible) {
                this.devToolsSystem.adjustLayout();
            }
        } catch (error) {
            console.error('❌ Error manejando cambio de tamaño:', error);
        }
    }

    handleWindowFocus() {
        // Reactivar funcionalidades cuando la ventana obtiene foco
        console.log('🔍 Ventana enfocada');
    }

    handleWindowBlur() {
        // Pausar funcionalidades no esenciales cuando la ventana pierde foco
        console.log('😴 Ventana desenfocada');
    }

    handleOnlineStatusChange(isOnline) {
        try {
            this.isOnline = isOnline;
            this.updateStatus(isOnline ? '🌐 Conectado' : '📡 Sin conexión');

            if (!isOnline) {
                this.showOfflineNotification();
            }

            console.log(`📡 Estado de conexión: ${isOnline ? 'online' : 'offline'}`);
        } catch (error) {
            console.error('❌ Error manejando cambio de estado de red:', error);
        }
    }

    showOfflineNotification() {
        const notification = document.createElement('div');
        notification.className = 'offline-notification';
        notification.innerHTML = `
            <div class="notification-content">
                <span class="notification-icon">📡</span>
                <span class="notification-text">Sin conexión a Internet</span>
                <button onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
        `;

        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--warning-color, #feca57);
            color: #000;
            padding: 12px 16px;
            border-radius: 6px;
            z-index: 1000;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        `;

        document.body.appendChild(notification);

        // Auto-remover después de 5 segundos
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }

    showErrorDialog(title, message) {
        const modal = document.createElement('div');
        modal.className = 'error-dialog';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>❌ ${title}</h3>
                    <button onclick="this.closest('.error-dialog').remove()">×</button>
                </div>
                <div class="modal-body">
                    <p>${message}</p>
                </div>
                <div class="modal-actions">
                    <button class="btn btn-primary" onclick="this.closest('.error-dialog').remove()">Aceptar</button>
                </div>
            </div>
        `;

        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.7);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
        `;

        document.body.appendChild(modal);
    }

    // MÉTODO DE LIMPIEZA
    destroy() {
        try {
            console.log('🧹 Limpiando navegador...');

            // Detener todos los sistemas
            if (this.tabSystem) this.tabSystem.destroy();
            if (this.devToolsSystem) this.devToolsSystem.destroy();
            if (this.extensionsSystem) this.extensionsSystem.destroy();
            if (this.securitySystem) this.securitySystem.destroy();
            if (this.themesSystem) this.themesSystem.destroy();
            if (this.productivityTools) this.productivityTools.destroy();
            if (this.multimediaManager) this.multimediaManager.destroy();

            // Guardar datos finales
            this.saveBrowsingHistory();
            this.saveBookmarks();
            this.saveSettings();

            console.log('✅ Navegador limpiado correctamente');
        } catch (error) {
            console.error('❌ Error limpiando navegador:', error);
        }
    }
}

// INICIALIZACIÓN GLOBAL
let nativeBrowser = null;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', async () => {
    try {
        console.log('🚀 Iniciando Navegador Profesional...');

        // Crear instancia del navegador
        nativeBrowser = new NativeBrowser();

        // Inicializar
        await nativeBrowser.init();

        // Hacer disponible globalmente
        window.nativeBrowser = nativeBrowser;

        console.log('✅ Navegador Profesional iniciado correctamente');

        // Mostrar página de inicio por defecto
        nativeBrowser.goHome();

    } catch (error) {
        console.error('❌ Error crítico iniciando navegador:', error);

        // Mostrar error en la interfaz
        document.body.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: center; height: 100vh; background: #1a1a1a; color: #fff; font-family: Arial, sans-serif;">
                <div style="text-align: center; max-width: 500px; padding: 40px;">
                    <h1 style="color: #ff6b6b; margin-bottom: 20px;">❌ Error Crítico</h1>
                    <p style="margin-bottom: 20px;">No se pudo inicializar el navegador:</p>
                    <pre style="background: #2d2d2d; padding: 20px; border-radius: 8px; text-align: left; overflow: auto;">${error.message}</pre>
                    <button onclick="location.reload()" style="margin-top: 20px; padding: 10px 20px; background: #007acc; color: white; border: none; border-radius: 4px; cursor: pointer;">
                        🔄 Reintentar
                    </button>
                </div>
            </div>
        `;
    }
});

// Limpiar al cerrar la ventana
window.addEventListener('beforeunload', () => {
    if (nativeBrowser) {
        nativeBrowser.destroy();
    }
});

// Exportar para uso en módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NativeBrowser;
}

// Exportar para uso global
window.NativeBrowser = NativeBrowser;

        // Configurar atajos de teclado
        this.setupKeyboardShortcuts();

        // Cargar configuración
        await this.loadSettings();

        // Aplicar tema
        this.applyTheme();

        // Inicializar pestaña de inicio
        this.initializeHomeTab();

        // Configurar interceptores de performance
        this.setupPerformanceInterceptors();

        // Inicializar sistemas avanzados
        await this.initializeAdvancedSystems();

        // Inicializar sistema avanzado de pestañas
        this.advancedTabSystem = new AdvancedTabSystem(this);

        // Inicializar sistema de historial y favoritos
        this.historyBookmarkManager = new HistoryBookmarkManager(this);

        // Inicializar sistema de permisos de archivos
        this.filePermissionManager = new FilePermissionManager(this);

        // Inicializar página de inicio inteligente
        this.smartHomepage = new SmartHomepage(this);

        // Inicializar sistema de extensiones
        this.extensionsManager = new ExtensionsManager(this);

        // Inicializar gestor de seguridad
        this.securityManager = new SecurityManager(this);

        // Inicializar sistema de temas
        this.themesSystem = new ThemesSystem(this);
        this.themesSystem.init();

        // Inicializar herramientas de productividad
        this.productivityTools = new ProductivityTools(this);

        console.log('✅ Navegador Nativo iniciado correctamente');
        this.updateStatus('Navegador independiente listo - Aplicación de escritorio');
    }

    async setupNativeApp() {
        try {
            // Configurar ventana principal como navegador nativo
            await window.__TAURI__.invoke('setup_native_browser_window');

            // Obtener información del sistema
            this.systemInfo = await window.__TAURI__.invoke('get_system_info');
            console.log('💻 Sistema:', this.systemInfo);

            // Configurar título de ventana
            await window.__TAURI__.window.getCurrent().setTitle('Navegador de Pruebas Locales - Aplicación Independiente');

            // Configurar eventos de ventana
            this.setupWindowEvents();

        } catch (error) {
            console.error('Error al configurar aplicación nativa:', error);
        }
    }

    setupWindowEvents() {
        if (!this.isNativeApp) return;

        const currentWindow = window.__TAURI__.window.getCurrent();

        // Evento de cierre de ventana
        currentWindow.listen('tauri://close-requested', async () => {
            console.log('🔄 Guardando estado antes de cerrar...');
            await this.saveSession();
            await currentWindow.close();
        });

        // Evento de cambio de foco
        currentWindow.listen('tauri://focus', () => {
            console.log('👁️ Ventana enfocada');
            this.updateStatus('Navegador activo');
        });

        // Evento de pérdida de foco
        currentWindow.listen('tauri://blur', () => {
            console.log('👁️ Ventana desenfocada');
            this.updateStatus('Navegador en segundo plano');
        });

        // Evento de zoom
        currentWindow.listen('zoom-changed', (event) => {
            this.handleZoomChange(event.payload);
        });
    }

    setupPerformanceInterceptors() {
        // Interceptar console para DevTools
        const originalConsole = {
            log: console.log,
            error: console.error,
            warn: console.warn,
            info: console.info
        };

        console.log = (...args) => {
            originalConsole.log(...args);
            this.addToDevToolsConsole('log', args);
        };

        console.error = (...args) => {
            originalConsole.error(...args);
            this.addToDevToolsConsole('error', args);
        };

        console.warn = (...args) => {
            originalConsole.warn(...args);
            this.addToDevToolsConsole('warn', args);
        };

        console.info = (...args) => {
            originalConsole.info(...args);
            this.addToDevToolsConsole('info', args);
        };

        // Interceptar errores globales
        window.addEventListener('error', (event) => {
            this.addToDevToolsConsole('error', [`Error: ${event.error.message}`, event.error.stack]);
        });

        window.addEventListener('unhandledrejection', (event) => {
            this.addToDevToolsConsole('error', [`Unhandled Promise Rejection: ${event.reason}`]);
        });
    }

    async initializeAdvancedSystems() {
        console.log('🚀 Inicializando sistemas avanzados del navegador...');

        try {
            // Sistema de navegación avanzado
            if (window.AdvancedNavigationSystem) {
                this.navigationSystem = new window.AdvancedNavigationSystem(this);
                console.log('✅ Sistema de navegación avanzado inicializado');
            }

            // Sistema de pestañas avanzado
            if (window.AdvancedTabSystem) {
                this.tabSystem = new window.AdvancedTabSystem(this);
                await this.tabSystem.init();
                console.log('✅ Sistema de pestañas avanzado inicializado');
            }

            // DevTools integradas
            if (window.IntegratedDevTools) {
                this.devToolsSystem = new window.IntegratedDevTools(this);
                await this.devToolsSystem.init();
                console.log('✅ DevTools integradas inicializadas');
            }

            // Sistema de extensiones
            if (window.ExtensionsSystem) {
                this.extensionsSystem = new window.ExtensionsSystem(this);
                await this.extensionsSystem.init();
                console.log('✅ Sistema de extensiones inicializado');
            }

            // Sistema de seguridad avanzado
            if (window.AdvancedSecuritySystem) {
                this.securitySystem = new window.AdvancedSecuritySystem(this);
                await this.securitySystem.init();
                console.log('✅ Sistema de seguridad avanzado inicializado');
            }

            // Sistema de temas
            if (window.ThemesSystem) {
                this.themesSystem = new window.ThemesSystem(this);
                await this.themesSystem.init();
                console.log('✅ Sistema de temas inicializado');
            }

            // Sistema de performance
            if (window.PerformanceOptimizationSystem) {
                this.performanceSystem = new window.PerformanceOptimizationSystem(this);
                await this.performanceSystem.init();
                console.log('✅ Sistema de performance inicializado');
            }

            // Suite de herramientas de desarrollo avanzadas
            if (window.AdvancedDevToolsSuite) {
                this.advancedDevTools = new window.AdvancedDevToolsSuite(this);
                await this.advancedDevTools.init();
                console.log('✅ Suite de herramientas de desarrollo avanzadas inicializada');
            }

            // Utilidades de programación
            if (window.ProgrammingUtilities) {
                this.programmingUtilities = new window.ProgrammingUtilities(this);
                await this.programmingUtilities.init();
                console.log('✅ Utilidades de programación inicializadas');
            }

            // Entorno de desarrollo
            if (window.DevelopmentEnvironment) {
                this.developmentEnvironment = new window.DevelopmentEnvironment(this);
                await this.developmentEnvironment.init();
                console.log('✅ Entorno de desarrollo inicializado');
            }

            // Sistema de optimización de performance
            if (window.PerformanceOptimizationSystem) {
                this.performanceOptimization = new window.PerformanceOptimizationSystem(this);
                await this.performanceOptimization.init();
                console.log('✅ Sistema de optimización de performance inicializado');
            }

            // File System Manager
            if (window.FileSystemManager) {
                this.fileSystemManager = new window.FileSystemManager(this);
                await this.fileSystemManager.init();
                console.log('✅ File System Manager inicializado');
            }

            // Terminal Manager
            if (window.TerminalManager) {
                this.terminalManager = new window.TerminalManager(this);
                await this.terminalManager.init();
                console.log('✅ Terminal Manager inicializado');
            }

            // Download Manager
            if (window.DownloadManager) {
                this.downloadManager = new window.DownloadManager(this);
                await this.downloadManager.init();
                console.log('✅ Download Manager inicializado');
            }

            console.log('🎉 Todos los sistemas avanzados inicializados correctamente');

        } catch (error) {
            console.error('❌ Error al inicializar sistemas avanzados:', error);
        }
    }

    initializeElements() {
        // Elementos de navegación
        this.backBtn = document.getElementById('backBtn');
        this.forwardBtn = document.getElementById('forwardBtn');
        this.refreshBtn = document.getElementById('refreshBtn');
        this.homeBtn = document.getElementById('homeBtn');
        this.addressBar = document.getElementById('addressBar');
        
        // Elementos de pestañas
        this.tabsContainer = document.getElementById('tabsContainer');
        this.newTabBtn = document.getElementById('newTabBtn');
        
        // Elementos de contenido
        this.webviewFrame = document.getElementById('webviewFrame');
        this.welcomeScreen = document.getElementById('welcomeScreen');
        this.loadingIndicator = document.getElementById('loadingIndicator');
        
        // Elementos de UI
        this.sidebar = document.getElementById('sidebar');
        this.statusText = document.getElementById('statusText');
        this.zoomLevel = document.getElementById('zoomLevel');
        this.securityStatus = document.getElementById('securityStatus');
        
        // Botones de acción
        this.bookmarksBtn = document.getElementById('bookmarksBtn');
        this.historyBtn = document.getElementById('historyBtn');
        this.downloadsBtn = document.getElementById('downloadsBtn');
        this.extensionsBtn = document.getElementById('extensionsBtn');
        this.securityBtn = document.getElementById('securityBtn');
        this.themesBtn = document.getElementById('themesBtn');
        this.productivityBtn = document.getElementById('productivityBtn');
        this.multimediaBtn = document.getElementById('multimediaBtn');
        this.settingsBtn = document.getElementById('settingsBtn');
        this.devtoolsBtn = document.getElementById('devtoolsBtn');
    }

    setupEventListeners() {
        // Navegación
        this.backBtn.addEventListener('click', () => this.goBack());
        this.forwardBtn.addEventListener('click', () => this.goForward());
        this.refreshBtn.addEventListener('click', () => this.refresh());
        this.homeBtn.addEventListener('click', () => this.goHome());
        
        // Barra de direcciones
        this.addressBar.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.navigateToUrl(this.addressBar.value);
            }
        });

        // Autocompletado de URLs
        this.addressBar.addEventListener('input', (e) => {
            this.handleAddressBarInput(e.target.value);
        });

        this.addressBar.addEventListener('focus', () => {
            this.showUrlSuggestions();
        });

        this.addressBar.addEventListener('blur', () => {
            // Ocultar sugerencias después de un pequeño delay para permitir clicks
            setTimeout(() => this.hideUrlSuggestions(), 200);
        });
        
        // Pestañas
        this.newTabBtn.addEventListener('click', () => this.createNewTab());
        
        // Botones de acción
        this.bookmarksBtn.addEventListener('click', () => this.toggleBookmarks());
        this.historyBtn.addEventListener('click', () => this.toggleHistory());
        this.downloadsBtn.addEventListener('click', () => this.toggleDownloads());
        this.extensionsBtn.addEventListener('click', () => this.openExtensions());
        this.securityBtn.addEventListener('click', () => this.openSecurityCenter());
        this.themesBtn.addEventListener('click', () => this.openThemesPanel());
        this.productivityBtn.addEventListener('click', () => this.openProductivityDashboard());
        this.multimediaBtn.addEventListener('click', () => this.openMultimediaCenter());
        this.settingsBtn.addEventListener('click', () => this.openSettings());
        this.devtoolsBtn.addEventListener('click', () => this.toggleDevTools());

        // Botones de herramientas avanzadas
        const advancedDevToolsBtn = document.getElementById('advancedDevToolsBtn');
        if (advancedDevToolsBtn) {
            advancedDevToolsBtn.addEventListener('click', () => {
                if (this.advancedDevTools) {
                    this.advancedDevTools.toggle();
                }
            });
        }

        const programmingUtilitiesBtn = document.getElementById('programmingUtilitiesBtn');
        if (programmingUtilitiesBtn) {
            programmingUtilitiesBtn.addEventListener('click', () => {
                if (this.programmingUtilities) {
                    this.programmingUtilities.toggle();
                }
            });
        }

        const developmentEnvironmentBtn = document.getElementById('developmentEnvironmentBtn');
        if (developmentEnvironmentBtn) {
            developmentEnvironmentBtn.addEventListener('click', () => {
                if (this.developmentEnvironment) {
                    this.developmentEnvironment.toggle();
                }
            });
        }
        
        // WebView events
        this.webviewFrame.addEventListener('load', () => this.onPageLoad());

        // Configurar menús desplegables
        this.setupDropdownMenus();
    }

    setupDropdownMenus() {
        // Menú desplegable de herramientas de desarrollo
        const devToolsDropdown = document.getElementById('devToolsDropdown');
        const devToolsMenu = document.getElementById('devToolsMenu');

        if (devToolsDropdown && devToolsMenu) {
            devToolsDropdown.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleDropdownMenu('devToolsDropdown', 'devToolsMenu');
            });
        }

        // Cerrar menús al hacer clic fuera
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.dropdown-container')) {
                this.closeAllDropdowns();
            }
        });

        // Cerrar menús con Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllDropdowns();
            }
        });
    }

    toggleDropdownMenu(triggerId, menuId) {
        const trigger = document.getElementById(triggerId);
        const menu = document.getElementById(menuId);
        const container = trigger?.closest('.dropdown-container');

        if (!trigger || !menu || !container) return;

        // Cerrar otros menús primero
        this.closeAllDropdowns();

        // Toggle del menú actual
        const isOpen = container.classList.contains('open');

        if (!isOpen) {
            container.classList.add('open');
            menu.classList.add('visible');

            // Agregar animación escalonada a los elementos del menú
            const items = menu.querySelectorAll('.dropdown-item');
            items.forEach((item, index) => {
                item.style.animationDelay = `${index * 0.05}s`;
                item.classList.add('stagger-in');
            });
        }
    }

    closeAllDropdowns() {
        const openContainers = document.querySelectorAll('.dropdown-container.open');
        openContainers.forEach(container => {
            const menu = container.querySelector('.dropdown-menu');
            if (menu) {
                menu.classList.remove('visible');
                container.classList.remove('open');

                // Limpiar animaciones
                const items = menu.querySelectorAll('.dropdown-item');
                items.forEach(item => {
                    item.style.animationDelay = '';
                    item.classList.remove('stagger-in');
                });
            }
        });
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+T - Nueva pestaña
            if (e.ctrlKey && e.key === 't') {
                e.preventDefault();
                this.createNewTab();
            }
            
            // Ctrl+W - Cerrar pestaña
            if (e.ctrlKey && e.key === 'w') {
                e.preventDefault();
                this.closeActiveTab();
            }
            
            // Ctrl+R - Recargar
            if (e.ctrlKey && e.key === 'r') {
                e.preventDefault();
                this.refresh();
            }
            
            // Ctrl+L - Enfocar barra de direcciones
            if (e.ctrlKey && e.key === 'l') {
                e.preventDefault();
                this.addressBar.focus();
                this.addressBar.select();
            }
            
            // F12 - DevTools
            if (e.key === 'F12') {
                e.preventDefault();
                this.toggleDevTools();
            }
            
            // Ctrl+H - Historial
            if (e.ctrlKey && e.key === 'h') {
                e.preventDefault();
                this.toggleHistory();
            }
            
            // Ctrl+Shift+B - Marcadores
            if (e.ctrlKey && e.shiftKey && e.key === 'B') {
                e.preventDefault();
                this.toggleBookmarks();
            }
            
            // Ctrl+J - Descargas
            if (e.ctrlKey && e.key === 'j') {
                e.preventDefault();
                this.toggleDownloads();
            }

            // Ctrl+Shift+E - Extensiones
            if (e.ctrlKey && e.shiftKey && e.key === 'E') {
                e.preventDefault();
                this.openExtensions();
            }

            // Ctrl+Shift+S - Centro de Seguridad
            if (e.ctrlKey && e.shiftKey && e.key === 'S') {
                e.preventDefault();
                this.openSecurityCenter();
            }

            // Ctrl+Shift+T - Temas
            if (e.ctrlKey && e.shiftKey && e.key === 'T') {
                e.preventDefault();
                this.openThemesPanel();
            }

            // Ctrl+Shift+P - Productividad (solo si no hay DevTools abiertas)
            if (e.ctrlKey && e.shiftKey && e.key === 'P' && !this.devToolsVisible) {
                e.preventDefault();
                this.openProductivityDashboard();
            }

            // Ctrl+Shift+M - Centro Multimedia
            if (e.ctrlKey && e.shiftKey && e.key === 'M') {
                e.preventDefault();
                this.openMultimediaCenter();
            }
            
            // Alt+Left - Atrás
            if (e.altKey && e.key === 'ArrowLeft') {
                e.preventDefault();
                this.goBack();
            }
            
            // Alt+Right - Adelante
            if (e.altKey && e.key === 'ArrowRight') {
                e.preventDefault();
                this.goForward();
            }

            // Ctrl+Shift+D - Advanced DevTools
            if (e.ctrlKey && e.shiftKey && e.key === 'D') {
                e.preventDefault();
                if (this.advancedDevTools) {
                    this.advancedDevTools.toggle();
                }
            }

            // Ctrl+Shift+U - Programming Utilities
            if (e.ctrlKey && e.shiftKey && e.key === 'U') {
                e.preventDefault();
                if (this.programmingUtilities) {
                    this.programmingUtilities.toggle();
                }
            }

            // Ctrl+` - Terminal (Advanced DevTools)
            if (e.ctrlKey && e.key === '`') {
                e.preventDefault();
                if (this.advancedDevTools) {
                    this.advancedDevTools.switchPanel('terminal');
                    this.advancedDevTools.open();
                }
            }

            // Ctrl+Shift+I - Incognito Mode
            if (e.ctrlKey && e.shiftKey && e.key === 'I') {
                e.preventDefault();
                if (this.securitySystem) {
                    this.securitySystem.toggleIncognitoMode();
                }
            }

            // Ctrl+Shift+T - Themes
            if (e.ctrlKey && e.shiftKey && e.key === 'T') {
                e.preventDefault();
                if (this.themesSystem) {
                    this.themesSystem.showThemesDialog();
                }
            }

            // Ctrl+Shift+E - Extensions
            if (e.ctrlKey && e.shiftKey && e.key === 'E') {
                e.preventDefault();
                if (this.extensionsSystem) {
                    this.extensionsSystem.showExtensionsManager();
                }
            }

            // Ctrl+Shift+V - Development Environment
            if (e.ctrlKey && e.shiftKey && e.key === 'V') {
                e.preventDefault();
                if (this.developmentEnvironment) {
                    this.developmentEnvironment.toggle();
                }
            }
        });
    }

    async loadSettings() {
        try {
            if (window.__TAURI__) {
                this.settings = await window.__TAURI__.invoke('get_browser_settings');
            } else {
                // Configuración por defecto para modo desarrollo
                this.settings = {
                    theme: 'dark',
                    homepage: 'welcome',
                    security_level: 'strict',
                    zoom_level: 100
                };
            }
        } catch (error) {
            console.warn('No se pudieron cargar las configuraciones:', error);
            this.settings = {
                theme: 'dark',
                homepage: 'welcome',
                security_level: 'strict',
                zoom_level: 100
            };
        }
    }

    applyTheme() {
        const theme = this.settings.theme || 'dark';
        document.body.setAttribute('data-theme', theme);
        
        if (theme === 'dark') {
            document.documentElement.style.setProperty('--bg-primary', '#1a1a1a');
            document.documentElement.style.setProperty('--bg-secondary', '#2d2d2d');
            document.documentElement.style.setProperty('--bg-tertiary', '#3d3d3d');
            document.documentElement.style.setProperty('--text-primary', '#ffffff');
            document.documentElement.style.setProperty('--accent-color', '#007acc');
        } else if (theme === 'light') {
            document.documentElement.style.setProperty('--bg-primary', '#ffffff');
            document.documentElement.style.setProperty('--bg-secondary', '#f5f5f5');
            document.documentElement.style.setProperty('--bg-tertiary', '#e0e0e0');
            document.documentElement.style.setProperty('--text-primary', '#000000');
            document.documentElement.style.setProperty('--accent-color', '#0066cc');
        }
    }

    initializeHomeTab() {
        const homeTab = {
            id: 'tab-home',
            title: 'Página de Inicio',
            url: 'welcome',
            favicon: '🏠',
            isActive: true
        };
        
        this.tabs.set('tab-home', homeTab);
        this.showWelcomeScreen();
    }

    showWelcomeScreen() {
        this.welcomeScreen.style.display = 'flex';
        this.webviewFrame.style.display = 'none';
        this.updateStatus('Página de inicio - Navegador independiente');
        this.updateSecurityStatus('🔒 Modo Seguro');
    }

    hideWelcomeScreen() {
        this.welcomeScreen.style.display = 'none';
        this.webviewFrame.style.display = 'block';
    }

    async navigateToUrl(url) {
        if (!url) return;

        try {
            let validatedUrl;

            if (this.isNativeApp) {
                // Usar validación del backend en aplicación nativa
                const isValid = await window.__TAURI__.core.invoke('validate_url_for_navigation', { url });
                if (!isValid) {
                    this.showError('URL no válida o no permitida');
                    return;
                }
                validatedUrl = url;
            } else {
                // Usar validación local en modo desarrollo
                validatedUrl = this.validateAndNormalizeUrl(url);
                if (!validatedUrl) {
                    this.showError('URL no válida o no permitida. Solo se permiten URLs locales.');
                    return;
                }
            }

            this.showLoading();
            this.hideWelcomeScreen();

            // Actualizar barra de direcciones
            this.addressBar.value = validatedUrl;

            // Navegar en el frame con manejo de errores real
            const webviewFrame = this.webviewFrame;

            // Configurar listeners para eventos de carga
            const loadPromise = new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error('Timeout: La página tardó demasiado en cargar'));
                }, 30000); // 30 segundos timeout

                const onLoad = () => {
                    clearTimeout(timeout);
                    webviewFrame.removeEventListener('load', onLoad);
                    webviewFrame.removeEventListener('error', onError);
                    this.hideLoading();
                    this.updateStatus(`✅ Página cargada: ${validatedUrl}`);
                    resolve();
                };

                const onError = (error) => {
                    clearTimeout(timeout);
                    webviewFrame.removeEventListener('load', onLoad);
                    webviewFrame.removeEventListener('error', onError);
                    this.hideLoading();
                    this.showError(`Error al cargar la página: ${error.message || 'Error desconocido'}`);
                    reject(error);
                };

                webviewFrame.addEventListener('load', onLoad);
                webviewFrame.addEventListener('error', onError);
            });

            // Iniciar la navegación
            webviewFrame.src = validatedUrl;

            // Esperar a que termine la carga
            await loadPromise;

            // Actualizar historial
            this.addToHistory(validatedUrl);

            // Actualizar pestaña activa
            await this.updateActiveTab(validatedUrl);

            // Actualizar estado en backend si es aplicación nativa
            if (this.isNativeApp) {
                await window.__TAURI__.invoke('update_native_tab', {
                    tabId: this.activeTabId,
                    url: validatedUrl,
                    isLoading: false
                });
            }

            // Actualizar título de la pestaña con el título real de la página
            this.updateTabTitle(validatedUrl);

        } catch (error) {
            console.error('Error al navegar:', error);
            this.showError(`Error al cargar la página: ${error.message || error}`);
            this.hideLoading();
        }
    }

    updateTabTitle(url) {
        try {
            const webviewFrame = this.webviewFrame;
            if (webviewFrame && webviewFrame.contentDocument) {
                const title = webviewFrame.contentDocument.title || url;
                const activeTab = this.tabs.get(this.activeTabId);
                if (activeTab) {
                    activeTab.title = title;
                    this.renderTabs();
                }
            }
        } catch (error) {
            console.warn('No se pudo obtener el título de la página:', error);
        }
    }

    async handleAddressBarInput(query) {
        if (!query || query.length < 2) {
            this.hideUrlSuggestions();
            return;
        }

        try {
            let suggestions = [];

            if (this.isNativeApp) {
                // Obtener sugerencias del backend
                suggestions = await window.__TAURI__.core.invoke('get_url_suggestions', {
                    query,
                    history: Array.from(this.history).map(url => ({
                        url,
                        title: url,
                        visit_time: Date.now(),
                        visit_count: 1
                    })),
                    bookmarks: Array.from(this.bookmarks).map(bookmark => ({
                        url: bookmark.url,
                        title: bookmark.title
                    }))
                });
            } else {
                // Generar sugerencias localmente
                suggestions = this.generateLocalSuggestions(query);
            }

            this.showUrlSuggestions(suggestions);
        } catch (error) {
            console.error('Error obteniendo sugerencias:', error);
        }
    }

    generateLocalSuggestions(query) {
        const suggestions = [];
        const lowerQuery = query.toLowerCase();

        // Sugerencias del historial
        for (const url of this.history) {
            if (url.toLowerCase().includes(lowerQuery) && suggestions.length < 5) {
                suggestions.push(url);
            }
        }

        // Sugerencias de favoritos
        for (const bookmark of this.bookmarks) {
            if ((bookmark.url.toLowerCase().includes(lowerQuery) ||
                 bookmark.title.toLowerCase().includes(lowerQuery)) &&
                 suggestions.length < 8) {
                suggestions.push(bookmark.url);
            }
        }

        // Sugerencias de URLs comunes
        if (query.startsWith('localhost') || query.startsWith('127.0.0.1')) {
            const commonPorts = ['3000', '8080', '5000', '4200', '8000'];
            for (const port of commonPorts) {
                if (suggestions.length < 10) {
                    suggestions.push(`http://${query}:${port}`);
                }
            }
        }

        // Remover duplicados
        return [...new Set(suggestions)];
    }

    showUrlSuggestions(suggestions = []) {
        if (!suggestions.length) {
            this.hideUrlSuggestions();
            return;
        }

        let suggestionsContainer = document.getElementById('urlSuggestions');
        if (!suggestionsContainer) {
            suggestionsContainer = document.createElement('div');
            suggestionsContainer.id = 'urlSuggestions';
            suggestionsContainer.className = 'url-suggestions';
            this.addressBar.parentNode.appendChild(suggestionsContainer);
        }

        suggestionsContainer.innerHTML = suggestions.map(url => `
            <div class="suggestion-item" onclick="nativeBrowser.navigateToUrl('${url}')">
                <span class="suggestion-icon">🌐</span>
                <span class="suggestion-url">${url}</span>
            </div>
        `).join('');

        suggestionsContainer.style.display = 'block';
    }

    hideUrlSuggestions() {
        const suggestionsContainer = document.getElementById('urlSuggestions');
        if (suggestionsContainer) {
            suggestionsContainer.style.display = 'none';
        }
    }

    validateAndNormalizeUrl(url) {
        // Permitir solo URLs locales
        const localPatterns = [
            /^https?:\/\/localhost(:\d+)?(\/.*)?$/,
            /^https?:\/\/127\.0\.0\.1(:\d+)?(\/.*)?$/,
            /^file:\/\/.*$/,
            /^http:\/\/192\.168\.\d+\.\d+(:\d+)?(\/.*)?$/,
            /^http:\/\/10\.\d+\.\d+\.\d+(:\d+)?(\/.*)?$/
        ];
        
        // Normalizar URL
        let normalizedUrl = url.trim();
        
        // Si no tiene protocolo, asumir http://localhost
        if (!normalizedUrl.includes('://')) {
            if (normalizedUrl.startsWith('localhost') || normalizedUrl.startsWith('127.0.0.1')) {
                normalizedUrl = 'http://' + normalizedUrl;
            } else if (normalizedUrl.includes('.html') || normalizedUrl.includes('.htm')) {
                normalizedUrl = 'file://' + normalizedUrl;
            } else {
                normalizedUrl = 'http://localhost:' + normalizedUrl;
            }
        }
        
        // Validar contra patrones permitidos
        const isValid = localPatterns.some(pattern => pattern.test(normalizedUrl));
        
        return isValid ? normalizedUrl : null;
    }

    async createNewTab(url = null) {
        try {
            if (this.isNativeApp) {
                // Crear pestaña usando el backend nativo
                const newTab = await window.__TAURI__.invoke('create_native_tab', { url });
                this.tabs.set(newTab.id, newTab);
                this.renderTabs();
                this.switchToTab(newTab.id);

                if (url) {
                    await this.navigateToUrl(url);
                }
            } else {
                // Modo desarrollo - crear pestaña local completamente funcional
                this.tabCounter++;
                const tabId = `tab-${this.tabCounter}`;

                const newTab = {
                    id: tabId,
                    title: url ? 'Cargando...' : 'Nueva pestaña',
                    url: url || 'about:blank',
                    favicon: '🌐',
                    isActive: false,
                    isLoading: false,
                    canGoBack: false,
                    canGoForward: false,
                    history: [],
                    historyIndex: -1,
                    created: Date.now()
                };

                this.tabs.set(tabId, newTab);
                this.renderTabsWithAnimation('opening');
                this.switchToTabWithAnimation(tabId);

                if (url) {
                    await this.navigateToUrl(url);
                } else {
                    this.showWelcomeScreen();
                }
            }
        } catch (error) {
            console.error('Error al crear nueva pestaña:', error);
            this.showError('Error al crear nueva pestaña');
        }
    }

    async closeTab(tabId) {
        try {
            const tabToClose = this.tabs.get(tabId);
            if (!tabToClose) {
                console.warn('Pestaña no encontrada:', tabId);
                return;
            }

            // Confirmar cierre si hay cambios no guardados
            if (tabToClose.hasUnsavedChanges) {
                const confirmed = confirm('Esta pestaña tiene cambios no guardados. ¿Desea cerrarla?');
                if (!confirmed) return;
            }

            if (this.tabs.size <= 1) {
                // No cerrar la última pestaña, crear una nueva en su lugar
                await this.createNewTab();
                return;
            }

            if (this.isNativeApp) {
                // Cerrar pestaña usando el backend nativo
                await window.__TAURI__.invoke('close_native_tab', { tabId });
            }

            // Limpiar recursos de la pestaña
            this.cleanupTabResources(tabId);

            this.tabs.delete(tabId);

            // Si era la pestaña activa, activar otra
            if (this.activeTabId === tabId) {
                const remainingTabs = Array.from(this.tabs.keys());
                await this.switchToTab(remainingTabs[0]);
            }

            this.renderTabs();

        } catch (error) {
            console.error('Error al cerrar pestaña:', error);
            this.showError('Error al cerrar pestaña');
        }
    }

    cleanupTabResources(tabId) {
        // Limpiar recursos específicos de la pestaña
        const tab = this.tabs.get(tabId);
        if (!tab) return;

        // Limpiar timers o intervalos asociados a la pestaña
        if (tab.timers) {
            tab.timers.forEach(timer => clearTimeout(timer));
        }
        if (tab.intervals) {
            tab.intervals.forEach(interval => clearInterval(interval));
        }

        // Limpiar event listeners específicos de la pestaña
        if (tab.eventListeners) {
            tab.eventListeners.forEach(({ element, event, handler }) => {
                element.removeEventListener(event, handler);
            });
        }

        // Notificar a sistemas que la pestaña se está cerrando
        if (this.tabSystem) {
            this.tabSystem.onTabClosing(tabId);
        }

        console.log(`🧹 Recursos limpiados para pestaña: ${tabId}`);
    }

    async switchToTab(tabId) {
        try {
            const targetTab = this.tabs.get(tabId);
            if (!targetTab) {
                console.warn('Pestaña no encontrada:', tabId);
                return;
            }

            if (this.isNativeApp) {
                // Cambiar pestaña usando el backend nativo
                const updatedTab = await window.__TAURI__.invoke('switch_native_tab', { tabId });
                this.tabs.set(tabId, updatedTab);
            }

            // Guardar estado de la pestaña anterior
            if (this.activeTabId && this.activeTabId !== tabId) {
                const oldTab = this.tabs.get(this.activeTabId);
                if (oldTab) {
                    oldTab.isActive = false;
                    // Guardar scroll position y otros estados
                    this.saveTabState(oldTab);
                }
            }

            // Activar nueva pestaña
            targetTab.isActive = true;
            this.activeTabId = tabId;

            // Actualizar contenido según el tipo de pestaña
            if (targetTab.url === 'about:blank' || targetTab.url === 'welcome') {
                this.showWelcomeScreen();
            } else if (targetTab.url.startsWith('chrome://') || targetTab.url.startsWith('browser://')) {
                this.showInternalPage(targetTab.url);
            } else {
                // Restaurar contenido de la pestaña
                await this.restoreTabContent(targetTab);
            }

            // Actualizar barra de direcciones
            this.addressBar.value = targetTab.url === 'welcome' || targetTab.url === 'about:blank' ? '' : targetTab.url;

            // Actualizar botones de navegación
            this.updateNavigationButtons();

            // Actualizar título de la ventana
            document.title = targetTab.title ? `${targetTab.title} - Local Test Browser` : 'Local Test Browser';

            // Notificar cambio de pestaña a otros sistemas
            this.notifyTabSwitch(tabId);

            // Renderizar pestañas para actualizar la UI
            this.renderTabs();

            this.renderTabs();

        } catch (error) {
            console.error('Error al cambiar pestaña:', error);
            this.showError('Error al cambiar pestaña');
        }
    }

    saveTabState(tab) {
        try {
            const webviewFrame = this.webviewFrame;
            if (webviewFrame && webviewFrame.contentWindow) {
                // Guardar posición de scroll
                tab.scrollX = webviewFrame.contentWindow.scrollX;
                tab.scrollY = webviewFrame.contentWindow.scrollY;

                // Guardar estado del formulario si existe
                const forms = webviewFrame.contentDocument.querySelectorAll('form');
                if (forms.length > 0) {
                    tab.formData = Array.from(forms).map(form => {
                        const formData = new FormData(form);
                        return Object.fromEntries(formData.entries());
                    });
                }
            }
        } catch (error) {
            console.warn('No se pudo guardar el estado de la pestaña:', error);
        }
    }

    async restoreTabContent(tab) {
        try {
            if (tab.url && tab.url !== this.webviewFrame.src) {
                // Cargar la URL de la pestaña
                await this.navigateToUrl(tab.url);

                // Restaurar scroll position después de cargar
                setTimeout(() => {
                    if (tab.scrollX !== undefined && tab.scrollY !== undefined) {
                        try {
                            this.webviewFrame.contentWindow.scrollTo(tab.scrollX, tab.scrollY);
                        } catch (error) {
                            console.warn('No se pudo restaurar la posición de scroll:', error);
                        }
                    }
                }, 500);
            }
        } catch (error) {
            console.error('Error al restaurar contenido de pestaña:', error);
        }
    }

    showInternalPage(url) {
        // Mostrar páginas internas del navegador
        switch (url) {
            case 'chrome://settings':
            case 'browser://settings':
                this.openSettings();
                break;
            case 'chrome://history':
            case 'browser://history':
                this.toggleHistory();
                break;
            case 'chrome://bookmarks':
            case 'browser://bookmarks':
                this.toggleBookmarks();
                break;
            case 'chrome://downloads':
            case 'browser://downloads':
                this.toggleDownloads();
                break;
            default:
                this.showWelcomeScreen();
        }
    }

    notifyTabSwitch(tabId) {
        // Notificar a otros sistemas sobre el cambio de pestaña
        if (this.tabSystem) {
            this.tabSystem.onTabActivated(tabId);
        }

        if (this.devToolsSystem) {
            this.devToolsSystem.onTabChanged(tabId);
        }

        if (this.extensionsSystem) {
            this.extensionsSystem.onTabActivated(tabId);
        }
    }

    renderTabs() {
        const container = this.tabsContainer;
        if (!container) return;

        // Limpiar pestañas existentes (excepto el botón +)
        const existingTabs = container.querySelectorAll('.tab');
        existingTabs.forEach(tab => tab.remove());

        // Renderizar pestañas ordenadas por fecha de creación
        const sortedTabs = Array.from(this.tabs.values()).sort((a, b) => a.created - b.created);

        sortedTabs.forEach(tab => {
            const tabElement = this.createTabElement(tab);
            container.insertBefore(tabElement, this.newTabBtn);
        });

        // Actualizar contador de pestañas
        this.updateTabsCounter();

        // Aplicar scroll si hay muchas pestañas
        this.handleTabsOverflow();
    }

    createTabElement(tab) {
        const tabElement = document.createElement('div');

        // Clases CSS dinámicas
        const classes = ['tab'];
        if (tab.isActive) classes.push('active');
        if (tab.isLoading) classes.push('loading');
        if (tab.hasUnsavedChanges) classes.push('modified');
        if (tab.isPinned) classes.push('pinned');

        tabElement.className = classes.join(' ');
        tabElement.setAttribute('data-tab-id', tab.id);

        // Título truncado para pestañas largas
        const displayTitle = tab.title.length > 20 ? tab.title.substring(0, 17) + '...' : tab.title;

        tabElement.innerHTML = `
            <div class="tab-favicon">
                ${tab.isLoading ?
                    '<div class="loading-spinner"></div>' :
                    `<img src="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>${tab.favicon}</text></svg>" alt="Favicon">`
                }
            </div>
            <span class="tab-title" title="${tab.title}">${displayTitle}</span>
            ${tab.hasUnsavedChanges ? '<span class="tab-modified-indicator">●</span>' : ''}
            ${!tab.isPinned ? '<button class="tab-close" title="Cerrar pestaña">×</button>' : ''}
        `;

        // Event listeners
        tabElement.addEventListener('click', (e) => {
            if (!e.target.classList.contains('tab-close')) {
                this.switchToTab(tab.id);
            }
        });

        // Context menu para opciones avanzadas
        tabElement.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.showTabContextMenu(e, tab);
        });

        // Drag and drop para reordenar pestañas
        tabElement.draggable = true;
        tabElement.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', tab.id);
            tabElement.classList.add('dragging');
        });

        tabElement.addEventListener('dragend', () => {
            tabElement.classList.remove('dragging');
        });

        tabElement.addEventListener('dragover', (e) => {
            e.preventDefault();
        });

        tabElement.addEventListener('drop', (e) => {
            e.preventDefault();
            const draggedTabId = e.dataTransfer.getData('text/plain');
            this.reorderTabs(draggedTabId, tab.id);
        });

        // Botón de cerrar
        const closeBtn = tabElement.querySelector('.tab-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.closeTab(tab.id);
            });
        }

        return tabElement;
    }

    updateTabsCounter() {
        // Actualizar contador de pestañas si existe
        const counter = document.querySelector('.tabs-counter');
        if (counter) {
            counter.textContent = this.tabs.size;
        }
    }

    renderTabsWithAnimation(animationType = 'none') {
        const container = this.tabsContainer;
        if (!container) return;

        if (animationType === 'opening') {
            container.classList.add('stagger-animation');
        }

        this.renderTabs();

        if (animationType === 'opening') {
            setTimeout(() => {
                container.classList.remove('stagger-animation');
            }, 1000);
        }
    }

    switchToTabWithAnimation(tabId) {
        // Agregar animación de transición suave
        const webviewFrame = this.webviewFrame;
        const welcomeScreen = this.welcomeScreen;

        if (webviewFrame) {
            webviewFrame.classList.add('loading');
            setTimeout(() => {
                this.switchToTab(tabId);
                webviewFrame.classList.remove('loading');
                webviewFrame.classList.add('loaded');
            }, 200);
        } else {
            this.switchToTab(tabId);
        }
    }

    closeTabWithAnimation(tabId) {
        const tabElement = document.querySelector(`[data-tab-id="${tabId}"]`);
        if (tabElement) {
            tabElement.classList.add('closing');

            setTimeout(() => {
                this.closeTab(tabId);
            }, 300);
        } else {
            this.closeTab(tabId);
        }
    }

    handleTabsOverflow() {
        // Manejar overflow cuando hay muchas pestañas
        const container = this.tabsContainer;
        if (container.scrollWidth > container.clientWidth) {
            container.classList.add('overflow');
            // Scroll hacia la pestaña activa
            const activeTab = container.querySelector('.tab.active');
            if (activeTab) {
                activeTab.scrollIntoView({ behavior: 'smooth', inline: 'center' });
            }
        } else {
            container.classList.remove('overflow');
        }
    }

    showTabContextMenu(event, tab) {
        // Crear menú contextual para pestañas
        const contextMenu = document.createElement('div');
        contextMenu.className = 'tab-context-menu';
        contextMenu.innerHTML = `
            <div class="context-menu-item" data-action="duplicate">🔄 Duplicar pestaña</div>
            <div class="context-menu-item" data-action="pin">${tab.isPinned ? '📌 Desfijar' : '📌 Fijar'} pestaña</div>
            <div class="context-menu-item" data-action="reload">🔄 Recargar</div>
            <div class="context-menu-separator"></div>
            <div class="context-menu-item" data-action="close-others">❌ Cerrar otras</div>
            <div class="context-menu-item" data-action="close-right">➡️ Cerrar a la derecha</div>
            <div class="context-menu-separator"></div>
            <div class="context-menu-item" data-action="close">❌ Cerrar pestaña</div>
        `;

        // Posicionar menú
        contextMenu.style.position = 'fixed';
        contextMenu.style.left = event.clientX + 'px';
        contextMenu.style.top = event.clientY + 'px';
        contextMenu.style.zIndex = '10000';

        document.body.appendChild(contextMenu);

        // Event listeners para opciones del menú
        contextMenu.addEventListener('click', (e) => {
            const action = e.target.dataset.action;
            if (action) {
                this.handleTabContextAction(action, tab);
            }
            document.body.removeChild(contextMenu);
        });

        // Cerrar menú al hacer clic fuera
        const closeMenu = (e) => {
            if (!contextMenu.contains(e.target)) {
                document.body.removeChild(contextMenu);
                document.removeEventListener('click', closeMenu);
            }
        };
        setTimeout(() => document.addEventListener('click', closeMenu), 0);
    }

    handleTabContextAction(action, tab) {
        switch (action) {
            case 'duplicate':
                this.duplicateTab(tab.id);
                break;
            case 'pin':
                this.togglePinTab(tab.id);
                break;
            case 'reload':
                if (tab.isActive) {
                    this.refresh();
                } else {
                    this.reloadTab(tab.id);
                }
                break;
            case 'close-others':
                this.closeOtherTabs(tab.id);
                break;
            case 'close-right':
                this.closeTabsToRight(tab.id);
                break;
            case 'close':
                this.closeTab(tab.id);
                break;
        }
    }

    async duplicateTab(tabId) {
        const tab = this.tabs.get(tabId);
        if (tab) {
            await this.createNewTab(tab.url);
        }
    }

    togglePinTab(tabId) {
        const tab = this.tabs.get(tabId);
        if (tab) {
            tab.isPinned = !tab.isPinned;
            this.renderTabs();
            this.updateStatus(`Pestaña ${tab.isPinned ? 'fijada' : 'desfijada'}: ${tab.title}`);
        }
    }

    async reloadTab(tabId) {
        const currentActive = this.activeTabId;
        await this.switchToTab(tabId);
        this.refresh();
        if (currentActive !== tabId) {
            await this.switchToTab(currentActive);
        }
    }

    closeOtherTabs(keepTabId) {
        const tabsToClose = Array.from(this.tabs.keys()).filter(id => id !== keepTabId);
        tabsToClose.forEach(tabId => {
            const tab = this.tabs.get(tabId);
            if (!tab.isPinned) {
                this.closeTab(tabId);
            }
        });
    }

    closeTabsToRight(fromTabId) {
        const tabIds = Array.from(this.tabs.keys());
        const fromIndex = tabIds.indexOf(fromTabId);
        if (fromIndex !== -1) {
            const tabsToClose = tabIds.slice(fromIndex + 1);
            tabsToClose.forEach(tabId => {
                const tab = this.tabs.get(tabId);
                if (!tab.isPinned) {
                    this.closeTab(tabId);
                }
            });
        }
    }

    reorderTabs(draggedTabId, targetTabId) {
        // Reordenar pestañas mediante drag and drop
        if (draggedTabId === targetTabId) return;

        const draggedTab = this.tabs.get(draggedTabId);
        const targetTab = this.tabs.get(targetTabId);

        if (draggedTab && targetTab) {
            // Intercambiar posiciones de creación para reordenar
            const tempCreated = draggedTab.created;
            draggedTab.created = targetTab.created;
            targetTab.created = tempCreated;

            this.renderTabs();
            this.updateStatus(`Pestaña reordenada: ${draggedTab.title}`);
        }
    }

    goBack() {
        const activeTab = this.tabs.get(this.activeTabId);
        if (!activeTab) return;

        if (activeTab.historyIndex > 0) {
            activeTab.historyIndex--;
            const url = activeTab.history[activeTab.historyIndex];

            // Navegar sin agregar al historial
            this.navigateToUrlWithoutHistory(url);
            this.updateNavigationButtons();
            this.updateStatus(`⬅️ Navegando atrás: ${url}`);
        } else {
            this.updateStatus('❌ No hay páginas anteriores');
        }
    }

    goForward() {
        const activeTab = this.tabs.get(this.activeTabId);
        if (!activeTab) return;

        if (activeTab.historyIndex < activeTab.history.length - 1) {
            activeTab.historyIndex++;
            const url = activeTab.history[activeTab.historyIndex];

            // Navegar sin agregar al historial
            this.navigateToUrlWithoutHistory(url);
            this.updateNavigationButtons();
            this.updateStatus(`➡️ Navegando adelante: ${url}`);
        } else {
            this.updateStatus('❌ No hay páginas siguientes');
        }
    }

    async refresh() {
        const activeTab = this.tabs.get(this.activeTabId);
        if (!activeTab) return;

        if (activeTab.url === 'welcome' || activeTab.url === 'about:blank') {
            this.showWelcomeScreen();
            return;
        }

        try {
            this.showLoading();
            activeTab.isLoading = true;
            this.renderTabs();

            // Forzar recarga del iframe
            const webviewFrame = this.webviewFrame;
            const currentUrl = webviewFrame.src;

            // Agregar timestamp para forzar recarga
            const separator = currentUrl.includes('?') ? '&' : '?';
            const refreshUrl = `${currentUrl}${separator}_refresh=${Date.now()}`;

            webviewFrame.src = refreshUrl;

            // Esperar a que termine la carga
            await new Promise((resolve) => {
                const onLoad = () => {
                    webviewFrame.removeEventListener('load', onLoad);
                    this.hideLoading();
                    activeTab.isLoading = false;
                    this.renderTabs();
                    this.updateStatus(`🔄 Página recargada: ${activeTab.url}`);
                    resolve();
                };
                webviewFrame.addEventListener('load', onLoad);

                // Timeout de seguridad
                setTimeout(() => {
                    webviewFrame.removeEventListener('load', onLoad);
                    this.hideLoading();
                    activeTab.isLoading = false;
                    this.renderTabs();
                    resolve();
                }, 10000);
            });

        } catch (error) {
            console.error('Error al recargar:', error);
            this.hideLoading();
            activeTab.isLoading = false;
            this.renderTabs();
            this.updateStatus(`❌ Error al recargar: ${error.message}`);
        }
    }

    async navigateToUrlWithoutHistory(url) {
        // Navegar sin agregar al historial (usado para back/forward)
        try {
            const validatedUrl = this.validateAndNormalizeUrl(url);
            if (!validatedUrl) {
                this.showError('URL no válida');
                return;
            }

            this.showLoading();
            this.addressBar.value = validatedUrl;

            const webviewFrame = this.webviewFrame;
            webviewFrame.src = validatedUrl;

            // Actualizar pestaña activa sin modificar historial
            const activeTab = this.tabs.get(this.activeTabId);
            if (activeTab) {
                activeTab.url = validatedUrl;
                activeTab.isLoading = true;
                this.renderTabs();
            }

        } catch (error) {
            console.error('Error en navegación sin historial:', error);
            this.hideLoading();
        }
    }

    goHome() {
        this.showSmartHomepage();
        this.addressBar.value = 'about:home';
        this.updateActiveTab('home', 'Página de Inicio', '🏠');
        this.updateStatus('🏠 Página de inicio inteligente');
    }

    showSmartHomepage() {
        // Ocultar webview
        if (this.webviewFrame) {
            this.webviewFrame.style.display = 'none';
        }

        // Mostrar contenedor de homepage
        let homepageContainer = document.getElementById('homepageContent');
        if (!homepageContainer) {
            homepageContainer = document.createElement('div');
            homepageContainer.id = 'homepageContent';
            homepageContainer.className = 'homepage-container';
            homepageContainer.style.cssText = `
                padding: 20px;
                overflow-y: auto;
                height: 100%;
                background: var(--bg-primary, #1a1a1a);
            `;

            // Insertar en el contenido principal
            const webviewContainer = document.querySelector('.webview-container');
            if (webviewContainer) {
                webviewContainer.appendChild(homepageContainer);
            }
        }

        homepageContainer.style.display = 'block';

        // Renderizar página de inicio inteligente
        if (this.smartHomepage) {
            this.smartHomepage.renderHomepage();
        }
    }

    addToHistory(url) {
        const activeTab = this.tabs.get(this.activeTabId);
        if (!activeTab) return;

        // Eliminar entradas futuras si estamos en el medio del historial de la pestaña
        if (activeTab.historyIndex < activeTab.history.length - 1) {
            activeTab.history = activeTab.history.slice(0, activeTab.historyIndex + 1);
        }

        // No agregar URLs duplicadas consecutivas
        if (activeTab.history.length === 0 || activeTab.history[activeTab.history.length - 1] !== url) {
            activeTab.history.push(url);
            activeTab.historyIndex = activeTab.history.length - 1;
        }

        // También agregar al historial global del navegador
        this.addToGlobalHistory(url, activeTab.title);

        this.updateNavigationButtons();
    }

    addToGlobalHistory(url, title) {
        // Agregar al historial global para la funcionalidad de historial del navegador
        if (this.navigationSystem && this.navigationSystem.history) {
            this.navigationSystem.history.addEntry({
                url: url,
                title: title || url,
                timestamp: Date.now(),
                tabId: this.activeTabId
            });
        }
    }

    updateNavigationButtons() {
        const activeTab = this.tabs.get(this.activeTabId);
        if (!activeTab) {
            this.backBtn.disabled = true;
            this.forwardBtn.disabled = true;
            return;
        }

        this.backBtn.disabled = activeTab.historyIndex <= 0;
        this.forwardBtn.disabled = activeTab.historyIndex >= activeTab.history.length - 1;

        // Actualizar tooltips con información útil
        if (activeTab.historyIndex > 0) {
            const prevUrl = activeTab.history[activeTab.historyIndex - 1];
            this.backBtn.title = `Ir atrás: ${prevUrl}`;
        } else {
            this.backBtn.title = 'Ir atrás (no disponible)';
        }

        if (activeTab.historyIndex < activeTab.history.length - 1) {
            const nextUrl = activeTab.history[activeTab.historyIndex + 1];
            this.forwardBtn.title = `Ir adelante: ${nextUrl}`;
        } else {
            this.forwardBtn.title = 'Ir adelante (no disponible)';
        }
    }

    updateActiveTab(url, title = null, favicon = null) {
        const activeTab = this.tabs.get(this.activeTabId);
        if (activeTab) {
            activeTab.url = url;
            if (title) activeTab.title = title;
            if (favicon) activeTab.favicon = favicon;
            this.renderTabs();
        }
    }

    showLoading() {
        this.loadingIndicator.classList.add('active');
        this.webviewFrame.classList.remove('loaded');
        this.webviewFrame.classList.add('loading');
        this.updateStatus('🔄 Cargando...');

        // Agregar animación de pulso al botón de refresh
        this.refreshBtn.classList.add('loading');
    }

    hideLoading() {
        this.loadingIndicator.classList.remove('active');
        this.webviewFrame.classList.remove('loading');
        this.webviewFrame.classList.add('loaded');
        this.refreshBtn.classList.remove('loading');

        // Animación suave de aparición del contenido
        setTimeout(() => {
            this.webviewFrame.style.opacity = '1';
        }, 100);
    }

    showWelcomeScreen() {
        if (this.welcomeScreen) {
            this.welcomeScreen.style.display = 'flex';
            this.welcomeScreen.classList.remove('hiding');
            this.welcomeScreen.classList.add('showing');

            // Agregar animación escalonada a las quick actions
            const quickActions = this.welcomeScreen.querySelector('.quick-actions');
            if (quickActions) {
                quickActions.classList.add('stagger-animation');
                setTimeout(() => {
                    quickActions.classList.remove('stagger-animation');
                }, 1500);
            }
        }

        if (this.webviewFrame) {
            this.webviewFrame.style.display = 'none';
            this.webviewFrame.classList.remove('loaded');
        }
    }

    hideWelcomeScreen() {
        if (this.welcomeScreen) {
            this.welcomeScreen.classList.remove('showing');
            this.welcomeScreen.classList.add('hiding');

            setTimeout(() => {
                this.welcomeScreen.style.display = 'none';
                this.welcomeScreen.classList.remove('hiding');
            }, 500);
        }

        if (this.webviewFrame) {
            this.webviewFrame.style.display = 'block';
            this.webviewFrame.style.opacity = '0';
        }
    }

    onPageLoad() {
        this.hideLoading();
        
        try {
            // Obtener título de la página
            const frameDocument = this.webviewFrame.contentDocument;
            if (frameDocument) {
                const title = frameDocument.title || 'Página sin título';
                this.updateActiveTab(this.webviewFrame.src, title);
                this.updateStatus(`Cargado: ${title}`);
            }
        } catch (error) {
            // Error de CORS - normal para páginas externas
            this.updateStatus('Página cargada');
        }
    }

    toggleBookmarks() {
        // Abrir página de favoritos en nueva pestaña
        this.createNewTab('bookmarks.html');
    }

    toggleHistory() {
        // Abrir página de historial en nueva pestaña
        this.createNewTab('history.html');
    }

    toggleDownloads() {
        // Abrir página de descargas en nueva pestaña
        this.createNewTab('downloads.html');
    }

    toggleSidebar(type, title) {
        const isVisible = this.sidebar.classList.contains('visible');

        if (isVisible && this.currentSidebarType === type) {
            // Cerrar sidebar con animación
            this.closeSidebarWithAnimation();
        } else {
            // Abrir o cambiar contenido del sidebar con animación
            this.openSidebarWithAnimation(type, title);
        }
    }

    closeSidebarWithAnimation() {
        this.sidebar.classList.remove('visible');
        this.currentSidebarType = null;

        // Agregar clase de animación de cierre
        setTimeout(() => {
            const content = document.getElementById('sidebarContent');
            if (content) {
                content.innerHTML = '';
            }
        }, 300);
    }

    openSidebarWithAnimation(type, title) {
        // Si ya está visible, cambiar contenido suavemente
        if (this.sidebar.classList.contains('visible')) {
            const content = document.getElementById('sidebarContent');
            if (content) {
                content.style.opacity = '0';
                content.style.transform = 'translateX(-20px)';

                setTimeout(() => {
                    document.getElementById('sidebarTitle').textContent = title;
                    this.loadSidebarContent(type);
                    this.currentSidebarType = type;

                    content.style.opacity = '1';
                    content.style.transform = 'translateX(0)';
                }, 150);
            }
        } else {
            // Abrir sidebar por primera vez
            this.sidebar.classList.add('visible');
            this.currentSidebarType = type;
            document.getElementById('sidebarTitle').textContent = title;

            setTimeout(() => {
                this.loadSidebarContent(type);
            }, 100);
        }
    }

    loadSidebarContent(type) {
        const content = document.getElementById('sidebarContent');
        
        switch (type) {
            case 'bookmarks':
                content.innerHTML = `
                    <div class="sidebar-section">
                        <h4>📁 Carpetas</h4>
                        <div class="bookmark-folder">📁 Desarrollo Local</div>
                        <div class="bookmark-folder">📁 Proyectos</div>
                    </div>
                    <div class="sidebar-section">
                        <h4>⭐ Favoritos</h4>
                        <div class="bookmark-item" onclick="openQuickUrl('http://localhost:3000')">
                            🚀 React App - localhost:3000
                        </div>
                        <div class="bookmark-item" onclick="openQuickUrl('http://localhost:8080')">
                            ☕ Spring Boot - localhost:8080
                        </div>
                    </div>
                `;
                break;
                
            case 'history':
                content.innerHTML = `
                    <div class="sidebar-section">
                        <h4>📖 Historial Reciente</h4>
                        ${this.history.slice(-10).reverse().map(url => 
                            `<div class="history-item" onclick="nativeBrowser.navigateToUrl('${url}')">${url}</div>`
                        ).join('')}
                    </div>
                `;
                break;
                
            case 'downloads':
                content.innerHTML = `
                    <div class="sidebar-section">
                        <h4>📥 Descargas</h4>
                        <p>No hay descargas recientes</p>
                    </div>
                `;
                break;
        }
    }

    openExtensions() {
        // Abrir página de extensiones
        if (this.extensionsManager) {
            this.extensionsManager.openExtensionsPage();
        }
    }

    openSecurityCenter() {
        // Abrir centro de seguridad
        if (this.securityManager) {
            this.securityManager.openSecurityCenter();
        }
    }

    openThemesPanel() {
        // Abrir panel de temas
        if (this.themesSystem) {
            this.themesSystem.openThemeSelector();
        }
    }

    openProductivityDashboard() {
        // Abrir dashboard de productividad
        if (this.productivityTools) {
            this.productivityTools.openProductivityDashboard();
        }
    }

    openMultimediaCenter() {
        // Abrir centro multimedia
        if (this.multimediaManager) {
            this.multimediaManager.openMultimediaCenter();
        }
    }

    openSettings() {
        // Abrir página de configuración en nueva pestaña
        this.createNewTab('settings.html');
    }

    applySettings(settings) {
        // Aplicar configuración al navegador
        if (settings.homePage) {
            this.homeUrl = settings.homePage;
        }

        if (settings.searchEngine) {
            this.searchEngine = settings.searchEngine;
        }

        // Aplicar tema si está especificado
        if (settings.theme) {
            this.themesSystem?.applyTheme(settings.theme);
        }

        // Aplicar otras configuraciones
        this.updateStatus('⚙️ Configuración aplicada');
    }

    toggleDevTools() {
        if (this.devToolsSystem) {
            this.devToolsSystem.toggle();
        } else {
            console.log('🔧 DevTools - Funcionalidad disponible en modo desarrollo');
            this.updateStatus('DevTools - Disponible en modo desarrollo');
        }
    }

    showError(message) {
        this.updateStatus(`❌ Error: ${message}`);
        console.error(message);
    }

    updateStatus(text) {
        this.statusText.textContent = text;
    }

    updateSecurityStatus(status) {
        this.securityStatus.textContent = status;
    }

    closeActiveTab() {
        this.closeTab(this.activeTabId);
    }

    // Funcionalidades adicionales para navegador nativo

    async saveSession() {
        if (!this.isNativeApp) return;

        try {
            const sessionData = {
                tabs: Array.from(this.tabs.values()),
                activeTabId: this.activeTabId,
                history: this.history,
                settings: this.settings
            };

            await window.__TAURI__.invoke('save_browser_session', { sessionData });
            console.log('💾 Sesión guardada correctamente');
        } catch (error) {
            console.error('Error al guardar sesión:', error);
        }
    }

    async loadSession() {
        if (!this.isNativeApp) return;

        try {
            const sessionData = await window.__TAURI__.invoke('load_browser_session');

            if (sessionData && sessionData.tabs) {
                this.tabs.clear();
                sessionData.tabs.forEach(tab => {
                    this.tabs.set(tab.id, tab);
                });

                this.activeTabId = sessionData.activeTabId || 'tab-home';
                this.history = sessionData.history || [];
                this.settings = { ...this.settings, ...sessionData.settings };

                this.renderTabs();
                console.log('📂 Sesión restaurada correctamente');
            }
        } catch (error) {
            console.warn('No se pudo restaurar la sesión:', error);
        }
    }

    handleZoomChange(zoomLevel) {
        this.currentZoom = zoomLevel;
        document.getElementById('zoomLevel').textContent = `${Math.round(zoomLevel)}%`;

        // Aplicar zoom al contenido
        this.webviewFrame.style.transform = `scale(${zoomLevel / 100})`;
        this.webviewFrame.style.transformOrigin = 'top left';
    }

    addToDevToolsConsole(type, args) {
        // Agregar entrada a las DevTools internas
        const timestamp = new Date().toLocaleTimeString();
        const message = args.map(arg =>
            typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
        ).join(' ');

        // Almacenar en memoria para DevTools
        if (!this.devToolsLogs) this.devToolsLogs = [];
        this.devToolsLogs.push({
            timestamp,
            type,
            message,
            stack: type === 'error' && args[1] ? args[1] : null
        });

        // Mantener solo los últimos 1000 logs
        if (this.devToolsLogs.length > 1000) {
            this.devToolsLogs = this.devToolsLogs.slice(-1000);
        }
    }

    async openDevTools() {
        if (this.isNativeApp) {
            try {
                // Abrir DevTools nativas de Tauri
                const currentWindow = window.__TAURI__.window.getCurrent();
                await currentWindow.openDevtools();
            } catch (error) {
                console.error('Error al abrir DevTools:', error);
            }
        } else {
            // En modo desarrollo, mostrar DevTools internas
            this.toggleDevTools();
        }
    }

    async getSystemStats() {
        if (!this.isNativeApp) return null;

        try {
            const stats = await window.__TAURI__.invoke('get_native_browser_stats');
            return stats;
        } catch (error) {
            console.error('Error al obtener estadísticas:', error);
            return null;
        }
    }

    async exportBrowserData() {
        if (!this.isNativeApp) return;

        try {
            const config = await window.__TAURI__.invoke('export_native_browser_config');

            // Guardar archivo
            const filePath = await window.__TAURI__.dialog.save({
                defaultPath: 'navegador-backup.json',
                filters: [{
                    name: 'JSON',
                    extensions: ['json']
                }]
            });

            if (filePath) {
                await window.__TAURI__.fs.writeTextFile(filePath, JSON.stringify(config, null, 2));
                this.updateStatus('✅ Configuración exportada correctamente');
            }
        } catch (error) {
            console.error('Error al exportar:', error);
            this.showError('Error al exportar configuración');
        }
    }

    async importBrowserData() {
        if (!this.isNativeApp) return;

        try {
            const filePath = await window.__TAURI__.dialog.open({
                filters: [{
                    name: 'JSON',
                    extensions: ['json']
                }]
            });

            if (filePath) {
                const configText = await window.__TAURI__.fs.readTextFile(filePath);
                const config = JSON.parse(configText);

                await window.__TAURI__.invoke('import_native_browser_config', { config });

                // Recargar interfaz
                location.reload();
            }
        } catch (error) {
            console.error('Error al importar:', error);
            this.showError('Error al importar configuración');
        }
    }
}

// Funciones globales para acceso desde HTML
function openQuickUrl(url) {
    if (window.nativeBrowser) {
        window.nativeBrowser.navigateToUrl(url);
    }
}

function openFileDialog() {
    if (window.__TAURI__ && window.nativeBrowser) {
        // Usar comando nativo para abrir archivo
        window.__TAURI__.invoke('open_local_file_native')
            .then(fileUrl => {
                if (fileUrl) {
                    window.nativeBrowser.navigateToUrl(fileUrl);
                }
            })
            .catch(error => {
                console.error('Error al abrir archivo:', error);
            });
    } else if (window.nativeBrowser) {
        // Fallback para modo desarrollo
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.html,.htm';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                const url = URL.createObjectURL(file);
                window.nativeBrowser.navigateToUrl(url);
            }
        };
        input.click();
    }
}

// Funciones adicionales para la aplicación nativa
function toggleFullscreen() {
    if (window.__TAURI__) {
        const currentWindow = window.__TAURI__.window.getCurrent();
        currentWindow.isFullscreen().then(isFullscreen => {
            if (isFullscreen) {
                currentWindow.setFullscreen(false);
            } else {
                currentWindow.setFullscreen(true);
            }
        });
    }
}

function minimizeWindow() {
    if (window.__TAURI__) {
        window.__TAURI__.window.getCurrent().minimize();
    }
}

function maximizeWindow() {
    if (window.__TAURI__) {
        const currentWindow = window.__TAURI__.window.getCurrent();
        currentWindow.isMaximized().then(isMaximized => {
            if (isMaximized) {
                currentWindow.unmaximize();
            } else {
                currentWindow.maximize();
            }
        });
    }
}

function closeWindow() {
    if (window.__TAURI__) {
        window.__TAURI__.window.getCurrent().close();
    }
}

// Funciones de zoom
function zoomIn() {
    if (window.nativeBrowser) {
        const newZoom = Math.min(window.nativeBrowser.currentZoom + 10, 500);
        window.nativeBrowser.handleZoomChange(newZoom);

        if (window.__TAURI__) {
            window.__TAURI__.invoke('set_native_zoom', { zoomLevel: newZoom });
        }
    }
}

function zoomOut() {
    if (window.nativeBrowser) {
        const newZoom = Math.max(window.nativeBrowser.currentZoom - 10, 25);
        window.nativeBrowser.handleZoomChange(newZoom);

        if (window.__TAURI__) {
            window.__TAURI__.invoke('set_native_zoom', { zoomLevel: newZoom });
        }
    }
}

function resetZoom() {
    if (window.nativeBrowser) {
        window.nativeBrowser.handleZoomChange(100);

        if (window.__TAURI__) {
            window.__TAURI__.invoke('set_native_zoom', { zoomLevel: 100 });
        }
    }
}

// Inicializar navegador nativo cuando el DOM esté listo
let nativeBrowser;

document.addEventListener('DOMContentLoaded', async () => {
    console.log('🌐 Inicializando Navegador de Pruebas Locales...');

    try {
        nativeBrowser = new NativeBrowser();
        window.nativeBrowser = nativeBrowser;

        // Configurar eventos globales
        setupGlobalEvents();

        console.log('🎉 Navegador de Pruebas Locales iniciado como aplicación independiente');

    } catch (error) {
        console.error('❌ Error al inicializar navegador:', error);

        // Mostrar error en la interfaz
        document.body.innerHTML = `
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; background: #1a1a1a; color: white; font-family: Arial, sans-serif;">
                <h1>❌ Error al inicializar</h1>
                <p>No se pudo inicializar el Navegador de Pruebas Locales</p>
                <p style="color: #ff6b6b; font-family: monospace;">${error.message}</p>
                <button onclick="location.reload()" style="margin-top: 20px; padding: 10px 20px; background: #007acc; color: white; border: none; border-radius: 5px; cursor: pointer;">
                    🔄 Reintentar
                </button>
            </div>
        `;
    }
});

function setupGlobalEvents() {
    // Prevenir comportamientos por defecto del navegador web
    document.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
    });

    document.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();

        // Manejar archivos arrastrados
        const files = Array.from(e.dataTransfer.files);
        const htmlFiles = files.filter(file =>
            file.name.endsWith('.html') || file.name.endsWith('.htm')
        );

        if (htmlFiles.length > 0 && window.nativeBrowser) {
            const fileUrl = URL.createObjectURL(htmlFiles[0]);
            window.nativeBrowser.navigateToUrl(fileUrl);
        }
    });

    // Manejar atajos de teclado globales adicionales
    document.addEventListener('keydown', (e) => {
        // Ctrl+Shift+I - DevTools
        if (e.ctrlKey && e.shiftKey && e.key === 'I') {
            e.preventDefault();
            if (window.nativeBrowser) {
                window.nativeBrowser.openDevTools();
            }
        }

        // F11 - Pantalla completa
        if (e.key === 'F11') {
            e.preventDefault();
            toggleFullscreen();
        }

        // Ctrl+Plus - Zoom in
        if (e.ctrlKey && (e.key === '+' || e.key === '=')) {
            e.preventDefault();
            zoomIn();
        }

        // Ctrl+Minus - Zoom out
        if (e.ctrlKey && e.key === '-') {
            e.preventDefault();
            zoomOut();
        }

        // Ctrl+0 - Reset zoom
        if (e.ctrlKey && e.key === '0') {
            e.preventDefault();
            resetZoom();
        }
    });

    // Manejar cierre de ventana
    window.addEventListener('beforeunload', async (e) => {
        if (window.nativeBrowser && window.nativeBrowser.isNativeApp) {
            // Guardar sesión antes de cerrar
            await window.nativeBrowser.saveSession();
        }
    });

    // Manejar errores no capturados
    window.addEventListener('error', (e) => {
        console.error('Error global capturado:', e.error);
        if (window.nativeBrowser) {
            window.nativeBrowser.showError(`Error: ${e.error.message}`);
        }
    });

    window.addEventListener('unhandledrejection', (e) => {
        console.error('Promise rejection no manejada:', e.reason);
        if (window.nativeBrowser) {
            window.nativeBrowser.showError(`Promise rejection: ${e.reason}`);
        }
    });
}

// Funciones para menús desplegables
function toggleAdvancedDevTools() {
    if (window.nativeBrowser && window.nativeBrowser.advancedDevToolsSuite) {
        window.nativeBrowser.advancedDevToolsSuite.toggle();
        window.nativeBrowser.closeAllDropdowns();
    }
}

function toggleProgrammingUtilities() {
    if (window.nativeBrowser && window.nativeBrowser.programmingUtilities) {
        window.nativeBrowser.programmingUtilities.toggle();
        window.nativeBrowser.closeAllDropdowns();
    }
}

function toggleDevelopmentEnvironment() {
    if (window.nativeBrowser && window.nativeBrowser.developmentEnvironment) {
        window.nativeBrowser.developmentEnvironment.toggle();
        window.nativeBrowser.closeAllDropdowns();
    }
}

// Exportar funciones para uso global
window.openQuickUrl = openQuickUrl;
window.openFileDialog = openFileDialog;
window.toggleFullscreen = toggleFullscreen;
window.minimizeWindow = minimizeWindow;
window.maximizeWindow = maximizeWindow;
window.closeWindow = closeWindow;
window.zoomIn = zoomIn;
window.zoomOut = zoomOut;
window.resetZoom = resetZoom;
window.toggleAdvancedDevTools = toggleAdvancedDevTools;
window.toggleProgrammingUtilities = toggleProgrammingUtilities;
window.toggleDevelopmentEnvironment = toggleDevelopmentEnvironment;

// Información de la aplicación
console.log(`
🌐 NAVEGADOR DE PRUEBAS LOCALES
📱 Aplicación de Escritorio Independiente
🔒 Especializado en Desarrollo Local
⚡ Versión: 1.0.0
🏠 Plataforma: ${navigator.platform}
🌟 Estado: ${window.__TAURI__ ? 'Aplicación Nativa' : 'Modo Desarrollo'}
`);

// Mensaje de bienvenida
if (window.__TAURI__) {
    console.log('✅ Ejecutándose como aplicación nativa de escritorio');
    console.log('🔧 Todas las funcionalidades del navegador están disponibles');
} else {
    console.log('⚠️ Ejecutándose en modo desarrollo web');
    console.log('💡 Para funcionalidad completa, ejecuta como aplicación Tauri');
}
