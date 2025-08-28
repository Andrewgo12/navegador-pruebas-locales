// Configuración del Navegador Profesional
const BrowserConfig = {
    // Información de la aplicación
    app: {
        name: 'Navegador Profesional',
        version: '1.0.0',
        description: 'Navegador web profesional con herramientas avanzadas',
        author: 'Navegador Profesional Team',
        homepage: 'https://navegador-profesional.com',
        repository: 'https://github.com/navegador-profesional/navegador',
        license: 'MIT'
    },

    // Configuración por defecto
    defaults: {
        // Navegación
        homePage: 'about:home',
        searchEngine: 'https://www.google.com/search?q=',
        newTabPage: 'about:newtab',
        
        // Motor de búsqueda alternativo
        searchEngines: {
            google: 'https://www.google.com/search?q=',
            bing: 'https://www.bing.com/search?q=',
            duckduckgo: 'https://duckduckgo.com/?q=',
            yahoo: 'https://search.yahoo.com/search?p=',
            yandex: 'https://yandex.com/search/?text='
        },

        // Configuración de privacidad
        privacy: {
            blockAds: true,
            blockTrackers: true,
            blockPopups: true,
            enableDoNotTrack: true,
            clearDataOnExit: false,
            incognitoByDefault: false,
            httpsUpgrade: true
        },

        // Configuración de seguridad
        security: {
            enableSandbox: true,
            blockMixedContent: true,
            enableCSP: true,
            blockDangerousDownloads: true,
            enableSafeBrowsing: true,
            certificateTransparency: true
        },

        // Configuración de apariencia
        appearance: {
            theme: 'dark',
            accentColor: '#007acc',
            fontSize: 'medium',
            density: 'normal',
            animations: true,
            borderRadius: 'normal',
            showBookmarksBar: true,
            showStatusBar: true
        },

        // Configuración de performance
        performance: {
            hardwareAcceleration: true,
            webGL: true,
            webAssembly: true,
            preloadPages: false,
            backgroundTabThrottling: true,
            memoryOptimization: true,
            diskCache: true,
            networkPrediction: false
        },

        // Configuración de desarrollador
        developer: {
            devToolsEnabled: true,
            consoleLogging: true,
            networkLogging: false,
            performanceMonitoring: false,
            experimentalFeatures: false,
            debugMode: false,
            verboseLogging: false
        },

        // Configuración de multimedia
        multimedia: {
            autoplayPolicy: 'user-gesture-required',
            enableWebRTC: true,
            enableMediaDevices: true,
            enableNotifications: true,
            enableGeolocation: false,
            enableClipboard: true,
            enableFullscreen: true
        },

        // Configuración de extensiones
        extensions: {
            enabled: true,
            allowExternalExtensions: false,
            autoUpdate: true,
            developerMode: false,
            sandboxExtensions: true
        }
    },

    // URLs especiales
    urls: {
        home: 'about:home',
        newtab: 'about:newtab',
        blank: 'about:blank',
        settings: 'about:settings',
        extensions: 'about:extensions',
        downloads: 'about:downloads',
        history: 'about:history',
        bookmarks: 'about:bookmarks',
        devtools: 'about:devtools',
        security: 'about:security',
        themes: 'about:themes',
        productivity: 'about:productivity',
        multimedia: 'about:multimedia'
    },

    // Configuración de red
    network: {
        userAgent: navigator.userAgent,
        timeout: 30000,
        maxRedirects: 10,
        enableHTTP2: true,
        enableQUIC: false,
        dnsOverHTTPS: false,
        proxySettings: {
            type: 'direct', // direct, http, socks5, pac
            host: '',
            port: 0,
            username: '',
            password: '',
            pacUrl: ''
        }
    },

    // Configuración de almacenamiento
    storage: {
        maxHistoryEntries: 10000,
        maxBookmarks: 5000,
        maxDownloads: 1000,
        maxCacheSize: 100 * 1024 * 1024, // 100MB
        enableIndexedDB: true,
        enableLocalStorage: true,
        enableSessionStorage: true,
        enableWebSQL: false
    },

    // Configuración de pestañas
    tabs: {
        maxTabs: 100,
        enableTabGroups: true,
        enableTabPinning: true,
        enableTabMuting: true,
        enableTabSuspension: true,
        suspendInactiveTabsAfter: 30 * 60 * 1000, // 30 minutos
        restoreTabsOnStartup: true,
        openLinksInNewTab: false
    },

    // Configuración de descargas
    downloads: {
        defaultPath: '',
        askWhereToSave: true,
        enableParallelDownloads: true,
        maxParallelDownloads: 3,
        enableResumeDownloads: true,
        scanDownloadsForMalware: true,
        deleteDownloadsAfter: 0 // 0 = nunca, en días
    },

    // Configuración de teclado
    keyboard: {
        shortcuts: {
            // Navegación
            'Ctrl+L': 'focusAddressBar',
            'Ctrl+R': 'reload',
            'F5': 'reload',
            'Ctrl+T': 'newTab',
            'Ctrl+W': 'closeTab',
            'Ctrl+Shift+T': 'reopenClosedTab',
            'Ctrl+Tab': 'nextTab',
            'Ctrl+Shift+Tab': 'previousTab',
            'Alt+Left': 'goBack',
            'Alt+Right': 'goForward',
            'Ctrl+D': 'addBookmark',
            'Ctrl+Shift+D': 'bookmarkAllTabs',
            'Ctrl+H': 'showHistory',
            'Ctrl+J': 'showDownloads',
            'Ctrl+Shift+Delete': 'clearBrowsingData',
            
            // Herramientas
            'F11': 'toggleFullscreen',
            'F12': 'toggleDevTools',
            'Ctrl+Shift+I': 'toggleDevTools',
            'Ctrl+U': 'viewPageSource',
            'Ctrl+F': 'findInPage',
            'Ctrl+G': 'findNext',
            'Ctrl+Shift+G': 'findPrevious',
            
            // Sistemas avanzados
            'Ctrl+Shift+E': 'openExtensions',
            'Ctrl+Shift+S': 'openSecurityCenter',
            'Ctrl+Shift+T': 'openThemes',
            'Ctrl+Shift+P': 'openProductivity',
            'Ctrl+Shift+M': 'openMultimedia',
            
            // Zoom
            'Ctrl+Plus': 'zoomIn',
            'Ctrl+Minus': 'zoomOut',
            'Ctrl+0': 'resetZoom'
        }
    },

    // Configuración de accesibilidad
    accessibility: {
        enableHighContrast: false,
        enableLargeText: false,
        enableScreenReader: false,
        enableKeyboardNavigation: true,
        enableFocusIndicator: true,
        enableReducedMotion: false
    },

    // Configuración de idioma
    language: {
        default: 'es',
        supported: ['es', 'en', 'fr', 'de', 'it', 'pt', 'ru', 'zh', 'ja', 'ko'],
        autoDetect: true,
        translatePages: false
    },

    // Configuración de actualización
    updates: {
        autoCheck: true,
        checkInterval: 24 * 60 * 60 * 1000, // 24 horas
        autoDownload: false,
        autoInstall: false,
        channel: 'stable', // stable, beta, dev
        notifyUser: true
    },

    // Configuración de telemetría
    telemetry: {
        enabled: false,
        crashReports: false,
        usageStatistics: false,
        performanceMetrics: false,
        anonymizeData: true
    },

    // Configuración de backup
    backup: {
        enabled: true,
        autoBackup: true,
        backupInterval: 7 * 24 * 60 * 60 * 1000, // 7 días
        maxBackups: 5,
        includePasswords: false,
        includeHistory: true,
        includeBookmarks: true,
        includeSettings: true,
        includeExtensions: false
    }
};

// Validador de configuración
const ConfigValidator = {
    validate(config) {
        const errors = [];
        
        // Validar configuración básica
        if (!config.app || !config.app.name) {
            errors.push('Nombre de aplicación requerido');
        }
        
        if (!config.app || !config.app.version) {
            errors.push('Versión de aplicación requerida');
        }
        
        // Validar URLs
        if (config.defaults && config.defaults.searchEngine) {
            try {
                new URL(config.defaults.searchEngine + 'test');
            } catch (e) {
                errors.push('URL de motor de búsqueda inválida');
            }
        }
        
        // Validar configuración de red
        if (config.network && config.network.timeout < 1000) {
            errors.push('Timeout de red debe ser al menos 1000ms');
        }
        
        // Validar configuración de almacenamiento
        if (config.storage && config.storage.maxHistoryEntries < 100) {
            errors.push('Máximo de entradas de historial debe ser al menos 100');
        }
        
        return {
            valid: errors.length === 0,
            errors
        };
    }
};

// Gestor de configuración
const ConfigManager = {
    current: null,
    
    init() {
        this.current = { ...BrowserConfig };
        this.loadUserConfig();
        return this.current;
    },
    
    loadUserConfig() {
        try {
            const userConfig = localStorage.getItem('browserConfig');
            if (userConfig) {
                const parsed = JSON.parse(userConfig);
                this.current = this.mergeConfig(this.current, parsed);
            }
        } catch (error) {
            console.error('Error cargando configuración de usuario:', error);
        }
    },
    
    saveUserConfig() {
        try {
            localStorage.setItem('browserConfig', JSON.stringify(this.current));
            return true;
        } catch (error) {
            console.error('Error guardando configuración de usuario:', error);
            return false;
        }
    },
    
    mergeConfig(base, user) {
        const merged = { ...base };
        
        for (const key in user) {
            if (typeof user[key] === 'object' && !Array.isArray(user[key])) {
                merged[key] = this.mergeConfig(merged[key] || {}, user[key]);
            } else {
                merged[key] = user[key];
            }
        }
        
        return merged;
    },
    
    get(path) {
        const keys = path.split('.');
        let value = this.current;
        
        for (const key of keys) {
            if (value && typeof value === 'object') {
                value = value[key];
            } else {
                return undefined;
            }
        }
        
        return value;
    },
    
    set(path, value) {
        const keys = path.split('.');
        const lastKey = keys.pop();
        let target = this.current;
        
        for (const key of keys) {
            if (!target[key] || typeof target[key] !== 'object') {
                target[key] = {};
            }
            target = target[key];
        }
        
        target[lastKey] = value;
        this.saveUserConfig();
    },
    
    reset() {
        this.current = { ...BrowserConfig };
        localStorage.removeItem('browserConfig');
    },
    
    export() {
        return JSON.stringify(this.current, null, 2);
    },
    
    import(configJson) {
        try {
            const config = JSON.parse(configJson);
            const validation = ConfigValidator.validate(config);
            
            if (validation.valid) {
                this.current = config;
                this.saveUserConfig();
                return { success: true };
            } else {
                return { success: false, errors: validation.errors };
            }
        } catch (error) {
            return { success: false, errors: ['JSON inválido'] };
        }
    }
};

// Exportar para uso global
if (typeof window !== 'undefined') {
    window.BrowserConfig = BrowserConfig;
    window.ConfigManager = ConfigManager;
    window.ConfigValidator = ConfigValidator;
}

// Exportar para Node.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        BrowserConfig,
        ConfigManager,
        ConfigValidator
    };
}
