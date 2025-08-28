class SecurityManager {
    constructor(browser) {
        this.browser = browser;
        this.blockedDomains = new Set();
        this.trackerBlocking = true;
        this.adBlocking = true;
        this.httpsUpgrade = true;
        this.incognitoMode = false;
        this.certificateStore = new Map();
        this.securityPolicies = new Map();
        this.blockedRequests = new Map();
        this.securityStats = {
            trackersBlocked: 0,
            adsBlocked: 0,
            httpsUpgrades: 0,
            malwareBlocked: 0
        };
        
        this.init();
    }

    async init() {
        await this.loadSecuritySettings();
        await this.loadBlocklists();
        this.setupSecurityInterception();
        this.setupEventListeners();
        
        console.log('🛡️ Security Manager inicializado');
    }

    async loadSecuritySettings() {
        try {
            const settings = JSON.parse(localStorage.getItem('securitySettings') || '{}');
            this.trackerBlocking = settings.trackerBlocking !== false;
            this.adBlocking = settings.adBlocking !== false;
            this.httpsUpgrade = settings.httpsUpgrade !== false;
            
            console.log('🔒 Configuración de seguridad cargada');
        } catch (error) {
            console.error('Error cargando configuración de seguridad:', error);
        }
    }

    async loadBlocklists() {
        // Listas de bloqueo integradas
        const trackerDomains = [
            'doubleclick.net', 'googleadservices.com', 'googlesyndication.com',
            'facebook.com/tr', 'google-analytics.com', 'googletagmanager.com',
            'scorecardresearch.com', 'quantserve.com', 'outbrain.com',
            'taboola.com', 'amazon-adsystem.com', 'adsystem.amazon.com'
        ];

        const adDomains = [
            'ads.yahoo.com', 'adsystem.amazon.com', 'googlesyndication.com',
            'doubleclick.net', 'adsystem.amazon.co.uk', 'amazon-adsystem.com',
            'media.net', 'adsystem.amazon.de', 'adsystem.amazon.fr'
        ];

        const malwareDomains = [
            'malware-example.com', 'phishing-site.net', 'suspicious-domain.org'
        ];

        // Agregar dominios a la lista de bloqueo
        [...trackerDomains, ...adDomains, ...malwareDomains].forEach(domain => {
            this.blockedDomains.add(domain);
        });

        console.log(`🚫 Cargados ${this.blockedDomains.size} dominios bloqueados`);
    }

    setupSecurityInterception() {
        // Interceptar requests de red
        if (window.fetch) {
            const originalFetch = window.fetch;
            window.fetch = async (...args) => {
                const url = args[0];
                const securityCheck = await this.checkRequestSecurity(url);
                
                if (!securityCheck.allowed) {
                    this.updateSecurityStats(securityCheck.reason);
                    throw new Error(`Blocked by Security Manager: ${securityCheck.reason}`);
                }
                
                // Upgrade HTTP to HTTPS si está habilitado
                if (this.httpsUpgrade && typeof url === 'string' && url.startsWith('http://')) {
                    args[0] = url.replace('http://', 'https://');
                    this.securityStats.httpsUpgrades++;
                }
                
                return originalFetch.apply(this, args);
            };
        }

        // Interceptar XMLHttpRequest
        if (window.XMLHttpRequest) {
            const originalOpen = XMLHttpRequest.prototype.open;
            XMLHttpRequest.prototype.open = function(method, url, ...args) {
                const securityCheck = this.checkRequestSecurity(url);
                if (!securityCheck.allowed) {
                    throw new Error(`Blocked by Security Manager: ${securityCheck.reason}`);
                }
                
                if (this.httpsUpgrade && typeof url === 'string' && url.startsWith('http://')) {
                    url = url.replace('http://', 'https://');
                    this.securityStats.httpsUpgrades++;
                }
                
                return originalOpen.call(this, method, url, ...args);
            }.bind(this);
        }
    }

    async checkRequestSecurity(url) {
        if (typeof url !== 'string') return { allowed: true };

        try {
            const urlObj = new URL(url);
            const domain = urlObj.hostname;

            // Verificar lista de bloqueo
            if (this.blockedDomains.has(domain)) {
                const reason = this.getBlockReason(domain);
                return { allowed: false, reason, domain };
            }

            // Verificar patrones de tracking
            if (this.trackerBlocking && this.isTrackingRequest(url)) {
                return { allowed: false, reason: 'tracker', domain };
            }

            // Verificar patrones de anuncios
            if (this.adBlocking && this.isAdRequest(url)) {
                return { allowed: false, reason: 'advertisement', domain };
            }

            // Verificar malware
            if (await this.isMalwareRequest(url)) {
                return { allowed: false, reason: 'malware', domain };
            }

            return { allowed: true };
        } catch (error) {
            console.warn('Error verificando seguridad de URL:', error);
            return { allowed: true };
        }
    }

    isTrackingRequest(url) {
        const trackingPatterns = [
            /analytics/i, /tracking/i, /tracker/i, /pixel/i,
            /beacon/i, /telemetry/i, /metrics/i, /stats/i
        ];
        
        return trackingPatterns.some(pattern => pattern.test(url));
    }

    isAdRequest(url) {
        const adPatterns = [
            /\/ads\//, /\/ad\//, /advertisement/i, /banner/i,
            /popup/i, /sponsor/i, /promo/i, /marketing/i
        ];
        
        return adPatterns.some(pattern => pattern.test(url));
    }

    async isMalwareRequest(url) {
        // Verificación básica de malware (en producción usaría APIs reales)
        const malwarePatterns = [
            /malware/i, /phishing/i, /scam/i, /virus/i,
            /trojan/i, /suspicious/i
        ];
        
        return malwarePatterns.some(pattern => pattern.test(url));
    }

    getBlockReason(domain) {
        if (domain.includes('analytics') || domain.includes('tracking')) return 'tracker';
        if (domain.includes('ads') || domain.includes('advertisement')) return 'advertisement';
        if (domain.includes('malware') || domain.includes('phishing')) return 'malware';
        return 'blocked-domain';
    }

    updateSecurityStats(reason) {
        switch (reason) {
            case 'tracker':
                this.securityStats.trackersBlocked++;
                break;
            case 'advertisement':
                this.securityStats.adsBlocked++;
                break;
            case 'malware':
                this.securityStats.malwareBlocked++;
                break;
        }
        
        this.notifySecurityEvent(reason);
    }

    notifySecurityEvent(reason) {
        const messages = {
            'tracker': '🛡️ Rastreador bloqueado',
            'advertisement': '🚫 Anuncio bloqueado',
            'malware': '⚠️ Malware bloqueado'
        };
        
        if (this.browser.updateStatus) {
            this.browser.updateStatus(messages[reason] || '🛡️ Contenido bloqueado');
        }
    }

    setupEventListeners() {
        // Escuchar eventos de navegación para aplicar políticas de seguridad
        document.addEventListener('navigation-start', (e) => {
            this.applySecurityPolicies(e.detail.url);
        });

        // Escuchar cambios de pestaña para aplicar modo incógnito
        document.addEventListener('tab-activated', (e) => {
            if (this.incognitoMode) {
                this.applyIncognitoMode(e.detail.tabId);
            }
        });
    }

    async enableIncognitoMode() {
        this.incognitoMode = true;
        
        // Limpiar datos de sesión
        this.clearSessionData();
        
        // Aplicar políticas de incógnito
        this.applyIncognitoMode();
        
        this.browser.updateStatus('🕵️ Modo incógnito activado');
        
        // Cambiar apariencia visual
        document.body.classList.add('incognito-mode');
    }

    async disableIncognitoMode() {
        this.incognitoMode = false;
        
        // Limpiar todos los datos de incógnito
        await this.clearIncognitoData();
        
        this.browser.updateStatus('👤 Modo incógnito desactivado');
        
        // Restaurar apariencia normal
        document.body.classList.remove('incognito-mode');
    }

    applyIncognitoMode(tabId = null) {
        if (!this.incognitoMode) return;

        // Deshabilitar almacenamiento persistente
        this.disablePersistentStorage();
        
        // Configurar políticas de cookies
        this.setIncognitoCookiePolicy();
        
        // Deshabilitar cache
        this.disableCache();
    }

    clearSessionData() {
        // Limpiar datos de sesión sin afectar datos permanentes
        sessionStorage.clear();
        
        // Limpiar cookies de sesión
        document.cookie.split(";").forEach(cookie => {
            const eqPos = cookie.indexOf("=");
            const name = eqPos > -1 ? cookie.substr(0, eqPos) : cookie;
            document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
        });
    }

    async clearIncognitoData() {
        // Limpiar todos los datos generados en modo incógnito
        sessionStorage.clear();
        
        // Limpiar cache de incógnito
        if ('caches' in window) {
            const cacheNames = await caches.keys();
            await Promise.all(
                cacheNames.map(cacheName => caches.delete(cacheName))
            );
        }
        
        // Limpiar IndexedDB temporal
        if ('indexedDB' in window) {
            // Implementar limpieza de IndexedDB si es necesario
        }
    }

    disablePersistentStorage() {
        // Interceptar localStorage para evitar persistencia
        const originalSetItem = localStorage.setItem;
        localStorage.setItem = function(key, value) {
            console.warn('🕵️ Almacenamiento persistente bloqueado en modo incógnito');
            return;
        };
    }

    setIncognitoCookiePolicy() {
        // Configurar política de cookies para incógnito
        const originalCookieDescriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
        
        Object.defineProperty(document, 'cookie', {
            get: function() {
                return originalCookieDescriptor.get.call(this);
            },
            set: function(value) {
                // Solo permitir cookies de sesión en modo incógnito
                if (!value.includes('expires=') && !value.includes('max-age=')) {
                    originalCookieDescriptor.set.call(this, value);
                }
            }
        });
    }

    disableCache() {
        // Deshabilitar cache en modo incógnito
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistrations().then(registrations => {
                registrations.forEach(registration => {
                    registration.unregister();
                });
            });
        }
    }

    async checkCertificate(url) {
        try {
            const urlObj = new URL(url);
            if (urlObj.protocol !== 'https:') {
                return { valid: false, reason: 'not-https' };
            }

            // En una implementación real, verificaríamos el certificado SSL
            // Por ahora, simulamos la verificación
            const certificate = {
                issuer: 'Let\'s Encrypt',
                subject: urlObj.hostname,
                validFrom: new Date('2024-01-01'),
                validTo: new Date('2024-12-31'),
                fingerprint: 'SHA256:' + Math.random().toString(36).substr(2, 32)
            };

            this.certificateStore.set(urlObj.hostname, certificate);
            
            return { valid: true, certificate };
        } catch (error) {
            return { valid: false, reason: 'invalid-url' };
        }
    }

    getSecurityIndicator(url) {
        try {
            const urlObj = new URL(url);
            
            if (urlObj.protocol === 'https:') {
                return {
                    level: 'secure',
                    icon: '🔒',
                    text: 'Conexión segura',
                    color: '#51cf66'
                };
            } else if (urlObj.protocol === 'http:') {
                return {
                    level: 'insecure',
                    icon: '⚠️',
                    text: 'No seguro',
                    color: '#ff6b6b'
                };
            } else {
                return {
                    level: 'unknown',
                    icon: 'ℹ️',
                    text: 'Información',
                    color: '#54a0ff'
                };
            }
        } catch (error) {
            return {
                level: 'error',
                icon: '❌',
                text: 'Error',
                color: '#ff6b6b'
            };
        }
    }

    updateSecurityIndicator(url) {
        const indicator = this.getSecurityIndicator(url);
        const securityIcon = document.getElementById('securityIcon');
        
        if (securityIcon) {
            securityIcon.textContent = indicator.icon;
            securityIcon.title = indicator.text;
            securityIcon.style.color = indicator.color;
        }
    }

    applySecurityPolicies(url) {
        // Aplicar Content Security Policy
        this.setContentSecurityPolicy();
        
        // Verificar certificado
        this.checkCertificate(url);
        
        // Actualizar indicador de seguridad
        this.updateSecurityIndicator(url);
    }

    setContentSecurityPolicy() {
        // Configurar CSP básico
        const csp = [
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: https:",
            "connect-src 'self' https:",
            "font-src 'self' https:",
            "media-src 'self' https:",
            "frame-src 'self' https:"
        ].join('; ');

        const meta = document.createElement('meta');
        meta.httpEquiv = 'Content-Security-Policy';
        meta.content = csp;
        
        // Remover CSP anterior si existe
        const existingCSP = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
        if (existingCSP) {
            existingCSP.remove();
        }
        
        document.head.appendChild(meta);
    }

    getSecurityStats() {
        return {
            ...this.securityStats,
            incognitoMode: this.incognitoMode,
            trackerBlocking: this.trackerBlocking,
            adBlocking: this.adBlocking,
            httpsUpgrade: this.httpsUpgrade,
            blockedDomains: this.blockedDomains.size
        };
    }

    async saveSecuritySettings() {
        const settings = {
            trackerBlocking: this.trackerBlocking,
            adBlocking: this.adBlocking,
            httpsUpgrade: this.httpsUpgrade
        };
        
        localStorage.setItem('securitySettings', JSON.stringify(settings));
    }

    toggleTrackerBlocking() {
        this.trackerBlocking = !this.trackerBlocking;
        this.saveSecuritySettings();
        this.browser.updateStatus(`🛡️ Bloqueo de rastreadores: ${this.trackerBlocking ? 'ON' : 'OFF'}`);
    }

    toggleAdBlocking() {
        this.adBlocking = !this.adBlocking;
        this.saveSecuritySettings();
        this.browser.updateStatus(`🚫 Bloqueo de anuncios: ${this.adBlocking ? 'ON' : 'OFF'}`);
    }

    toggleHttpsUpgrade() {
        this.httpsUpgrade = !this.httpsUpgrade;
        this.saveSecuritySettings();
        this.browser.updateStatus(`🔒 Upgrade HTTPS: ${this.httpsUpgrade ? 'ON' : 'OFF'}`);
    }

    openSecurityCenter() {
        const securityPage = this.generateSecurityCenterPage();
        this.browser.createNewTab('data:text/html,' + encodeURIComponent(securityPage));
    }

    generateSecurityCenterPage() {
        const stats = this.getSecurityStats();
        
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Centro de Seguridad</title>
                <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #1a1a1a; color: #fff; }
                    .security-header { text-align: center; margin-bottom: 40px; }
                    .security-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 40px; }
                    .stat-card { background: #2d2d2d; border-radius: 8px; padding: 20px; text-align: center; border: 1px solid #555; }
                    .stat-value { font-size: 32px; font-weight: bold; color: #51cf66; margin-bottom: 8px; }
                    .stat-label { color: #ccc; font-size: 14px; }
                    .security-controls { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; }
                    .control-card { background: #2d2d2d; border-radius: 8px; padding: 20px; border: 1px solid #555; }
                    .control-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
                    .control-title { font-size: 16px; font-weight: 500; }
                    .toggle-switch { position: relative; width: 48px; height: 24px; background: #555; border-radius: 12px; cursor: pointer; }
                    .toggle-switch.active { background: #007acc; }
                    .toggle-switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 20px; height: 20px; background: white; border-radius: 50%; transition: transform 0.2s; }
                    .toggle-switch.active::after { transform: translateX(24px); }
                    .control-description { color: #ccc; font-size: 13px; line-height: 1.4; }
                    .btn { padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer; font-size: 14px; }
                    .btn-primary { background: #007acc; color: white; }
                    .btn-danger { background: #ff6b6b; color: white; }
                    .incognito-section { background: #2d2d2d; border-radius: 8px; padding: 20px; margin-top: 20px; border: 1px solid #555; text-align: center; }
                </style>
            </head>
            <body>
                <div class="security-header">
                    <h1>🛡️ Centro de Seguridad</h1>
                    <p>Gestiona la seguridad y privacidad de tu navegación</p>
                </div>
                
                <div class="security-stats">
                    <div class="stat-card">
                        <div class="stat-value">${stats.trackersBlocked}</div>
                        <div class="stat-label">Rastreadores bloqueados</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${stats.adsBlocked}</div>
                        <div class="stat-label">Anuncios bloqueados</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${stats.httpsUpgrades}</div>
                        <div class="stat-label">Upgrades HTTPS</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${stats.malwareBlocked}</div>
                        <div class="stat-label">Malware bloqueado</div>
                    </div>
                </div>
                
                <div class="security-controls">
                    <div class="control-card">
                        <div class="control-header">
                            <div class="control-title">🛡️ Bloqueo de Rastreadores</div>
                            <div class="toggle-switch ${stats.trackerBlocking ? 'active' : ''}" onclick="toggleTrackerBlocking()"></div>
                        </div>
                        <div class="control-description">
                            Bloquea automáticamente rastreadores y scripts de análisis que recopilan tu información personal.
                        </div>
                    </div>
                    
                    <div class="control-card">
                        <div class="control-header">
                            <div class="control-title">🚫 Bloqueo de Anuncios</div>
                            <div class="toggle-switch ${stats.adBlocking ? 'active' : ''}" onclick="toggleAdBlocking()"></div>
                        </div>
                        <div class="control-description">
                            Bloquea anuncios intrusivos y mejora la velocidad de carga de las páginas web.
                        </div>
                    </div>
                    
                    <div class="control-card">
                        <div class="control-header">
                            <div class="control-title">🔒 Upgrade HTTPS</div>
                            <div class="toggle-switch ${stats.httpsUpgrade ? 'active' : ''}" onclick="toggleHttpsUpgrade()"></div>
                        </div>
                        <div class="control-description">
                            Actualiza automáticamente las conexiones HTTP a HTTPS para mayor seguridad.
                        </div>
                    </div>
                    
                    <div class="control-card">
                        <div class="control-header">
                            <div class="control-title">🔐 Gestión de Certificados</div>
                        </div>
                        <div class="control-description">
                            Gestiona certificados SSL y verifica la autenticidad de los sitios web.
                        </div>
                        <button class="btn btn-primary" onclick="manageCertificates()" style="margin-top: 12px;">Ver Certificados</button>
                    </div>
                </div>
                
                <div class="incognito-section">
                    <h3>🕵️ Modo Incógnito</h3>
                    <p>Navega sin dejar rastro en tu dispositivo</p>
                    <button class="btn ${stats.incognitoMode ? 'btn-danger' : 'btn-primary'}" onclick="toggleIncognito()">
                        ${stats.incognitoMode ? '🔓 Desactivar Incógnito' : '🕵️ Activar Incógnito'}
                    </button>
                </div>
                
                <script>
                    function toggleTrackerBlocking() {
                        if (window.parent && window.parent.nativeBrowser) {
                            window.parent.nativeBrowser.securityManager.toggleTrackerBlocking();
                            setTimeout(() => location.reload(), 500);
                        }
                    }
                    
                    function toggleAdBlocking() {
                        if (window.parent && window.parent.nativeBrowser) {
                            window.parent.nativeBrowser.securityManager.toggleAdBlocking();
                            setTimeout(() => location.reload(), 500);
                        }
                    }
                    
                    function toggleHttpsUpgrade() {
                        if (window.parent && window.parent.nativeBrowser) {
                            window.parent.nativeBrowser.securityManager.toggleHttpsUpgrade();
                            setTimeout(() => location.reload(), 500);
                        }
                    }
                    
                    function toggleIncognito() {
                        if (window.parent && window.parent.nativeBrowser) {
                            const securityManager = window.parent.nativeBrowser.securityManager;
                            if (securityManager.incognitoMode) {
                                securityManager.disableIncognitoMode();
                            } else {
                                securityManager.enableIncognitoMode();
                            }
                            setTimeout(() => location.reload(), 500);
                        }
                    }
                    
                    function manageCertificates() {
                        alert('Gestión de certificados en desarrollo');
                    }
                </script>
            </body>
            </html>
        `;
    }
}

// Exportar para uso global
window.SecurityManager = SecurityManager;
