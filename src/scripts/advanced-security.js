/**
 * Sistema de Seguridad Avanzado
 * Funcionalidades de seguridad como Chrome/Opera/Brave
 */

class AdvancedSecuritySystem {
    constructor(browser) {
        this.browser = browser;
        this.securityLevel = 'strict';
        this.blockedDomains = new Set();
        this.allowedDomains = new Set();
        this.certificates = new Map();
        this.securityHeaders = new Map();
        this.trackingProtection = true;
        this.adBlocker = true;
        this.httpsUpgrade = true;
        this.incognitoMode = false;
        this.securityLog = [];
        
        this.initializeSecurityRules();
    }

    async init() {
        console.log('🔒 Inicializando Sistema de Seguridad Avanzado...');
        
        await this.loadSecuritySettings();
        this.setupSecurityInterception();
        this.setupHTTPSUpgrade();
        this.setupTrackingProtection();
        this.setupContentSecurityPolicy();
        this.setupSecurityHeaders();
        
        console.log('✅ Sistema de Seguridad Avanzado iniciado');
    }

    initializeSecurityRules() {
        // Dominios bloqueados por defecto (tracking, ads, malware)
        const defaultBlockedDomains = [
            'doubleclick.net',
            'googleadservices.com',
            'googlesyndication.com',
            'facebook.com/tr',
            'google-analytics.com',
            'googletagmanager.com',
            'hotjar.com',
            'crazyegg.com',
            'mouseflow.com'
        ];
        
        defaultBlockedDomains.forEach(domain => {
            this.blockedDomains.add(domain);
        });
        
        // Dominios locales siempre permitidos
        const localDomains = [
            'localhost',
            '127.0.0.1',
            '192.168.',
            '10.',
            'file://'
        ];
        
        localDomains.forEach(domain => {
            this.allowedDomains.add(domain);
        });
    }

    async loadSecuritySettings() {
        try {
            if (window.__TAURI__) {
                const settings = await window.__TAURI__.invoke('load_security_settings');
                if (settings) {
                    this.securityLevel = settings.securityLevel || 'strict';
                    this.trackingProtection = settings.trackingProtection !== false;
                    this.adBlocker = settings.adBlocker !== false;
                    this.httpsUpgrade = settings.httpsUpgrade !== false;
                }
            } else {
                const stored = localStorage.getItem('securitySettings');
                if (stored) {
                    const settings = JSON.parse(stored);
                    Object.assign(this, settings);
                }
            }
        } catch (error) {
            console.warn('Error al cargar configuración de seguridad:', error);
        }
    }

    setupSecurityInterception() {
        // Interceptar todas las requests para validación de seguridad
        const originalFetch = window.fetch;
        window.fetch = async (url, options = {}) => {
            const securityCheck = await this.validateRequest(url, options);
            
            if (!securityCheck.allowed) {
                this.logSecurityEvent('blocked', url, securityCheck.reason);
                throw new Error(`Blocked by security policy: ${securityCheck.reason}`);
            }
            
            // Agregar headers de seguridad
            const secureOptions = this.addSecurityHeaders(options);
            
            try {
                const response = await originalFetch(url, secureOptions);
                this.analyzeResponse(url, response);
                return response;
            } catch (error) {
                this.logSecurityEvent('error', url, error.message);
                throw error;
            }
        };
    }

    async validateRequest(url, options) {
        try {
            const urlObj = new URL(url);
            const domain = urlObj.hostname;
            
            // Verificar dominios bloqueados
            if (this.isDomainBlocked(domain)) {
                return { allowed: false, reason: 'Domain blocked by security policy' };
            }
            
            // Verificar protocolo seguro para dominios externos
            if (!this.isLocalDomain(domain) && urlObj.protocol !== 'https:') {
                if (this.httpsUpgrade) {
                    // Intentar upgrade a HTTPS
                    return { allowed: true, upgrade: true, newUrl: url.replace('http:', 'https:') };
                } else if (this.securityLevel === 'strict') {
                    return { allowed: false, reason: 'HTTP not allowed for external domains' };
                }
            }
            
            // Verificar Content Security Policy
            if (!this.validateCSP(url, options)) {
                return { allowed: false, reason: 'Content Security Policy violation' };
            }
            
            return { allowed: true };
            
        } catch (error) {
            return { allowed: false, reason: 'Invalid URL' };
        }
    }

    isDomainBlocked(domain) {
        return Array.from(this.blockedDomains).some(blocked => 
            domain.includes(blocked) || blocked.includes(domain)
        );
    }

    isLocalDomain(domain) {
        return Array.from(this.allowedDomains).some(allowed => 
            domain.startsWith(allowed) || domain.includes(allowed)
        );
    }

    addSecurityHeaders(options) {
        const headers = new Headers(options.headers || {});
        
        // Agregar headers de seguridad
        headers.set('X-Requested-With', 'LocalTestBrowser');
        headers.set('DNT', '1'); // Do Not Track
        
        if (this.trackingProtection) {
            headers.set('Sec-GPC', '1'); // Global Privacy Control
        }
        
        return {
            ...options,
            headers: headers
        };
    }

    analyzeResponse(url, response) {
        // Analizar headers de seguridad de la respuesta
        const securityHeaders = {
            'strict-transport-security': response.headers.get('strict-transport-security'),
            'content-security-policy': response.headers.get('content-security-policy'),
            'x-frame-options': response.headers.get('x-frame-options'),
            'x-content-type-options': response.headers.get('x-content-type-options'),
            'referrer-policy': response.headers.get('referrer-policy')
        };
        
        this.securityHeaders.set(url, securityHeaders);
        
        // Verificar certificado SSL (simulado para desarrollo local)
        if (url.startsWith('https://')) {
            this.validateCertificate(url);
        }
    }

    validateCertificate(url) {
        // Simulación de validación de certificado
        const domain = new URL(url).hostname;
        
        if (this.isLocalDomain(domain)) {
            // Certificados locales son válidos por definición
            this.certificates.set(domain, {
                valid: true,
                issuer: 'Local Development',
                expires: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
                type: 'self-signed'
            });
        } else {
            // Para dominios externos, asumir válido (en una implementación real se verificaría)
            this.certificates.set(domain, {
                valid: true,
                issuer: 'Unknown',
                expires: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
                type: 'unknown'
            });
        }
    }

    setupHTTPSUpgrade() {
        if (!this.httpsUpgrade) return;
        
        // Interceptar navegación para upgrade automático a HTTPS
        const originalNavigate = this.browser.navigateToUrl;
        this.browser.navigateToUrl = async (url) => {
            if (url.startsWith('http://') && !this.isLocalDomain(new URL(url).hostname)) {
                const httpsUrl = url.replace('http://', 'https://');
                this.logSecurityEvent('https-upgrade', url, `Upgraded to ${httpsUrl}`);
                url = httpsUrl;
            }
            
            return originalNavigate.call(this.browser, url);
        };
    }

    setupTrackingProtection() {
        if (!this.trackingProtection) return;
        
        // Lista de dominios de tracking conocidos
        const trackingDomains = [
            'google-analytics.com',
            'googletagmanager.com',
            'facebook.com/tr',
            'twitter.com/i/adsct',
            'linkedin.com/px',
            'bing.com/tr',
            'pinterest.com/tr'
        ];
        
        trackingDomains.forEach(domain => {
            this.blockedDomains.add(domain);
        });
    }

    setupContentSecurityPolicy() {
        // CSP básico para páginas locales
        const defaultCSP = {
            'default-src': "'self' 'unsafe-inline' 'unsafe-eval' data: blob:",
            'script-src': "'self' 'unsafe-inline' 'unsafe-eval' localhost: 127.0.0.1: 192.168.*: 10.*:",
            'style-src': "'self' 'unsafe-inline' localhost: 127.0.0.1: 192.168.*: 10.*:",
            'img-src': "'self' data: blob: localhost: 127.0.0.1: 192.168.*: 10.*:",
            'connect-src': "'self' localhost: 127.0.0.1: 192.168.*: 10.*:",
            'font-src': "'self' data: localhost: 127.0.0.1: 192.168.*: 10.*:",
            'media-src': "'self' blob: localhost: 127.0.0.1: 192.168.*: 10.*:"
        };
        
        this.defaultCSP = defaultCSP;
    }

    validateCSP(url, options) {
        // Validación básica de CSP
        try {
            const urlObj = new URL(url);
            
            // Permitir siempre dominios locales
            if (this.isLocalDomain(urlObj.hostname)) {
                return true;
            }
            
            // Para dominios externos, aplicar políticas más estrictas
            if (this.securityLevel === 'strict') {
                return false;
            }
            
            return true;
        } catch {
            return false;
        }
    }

    setupSecurityHeaders() {
        // Headers de seguridad por defecto
        this.defaultSecurityHeaders = {
            'X-Frame-Options': 'SAMEORIGIN',
            'X-Content-Type-Options': 'nosniff',
            'X-XSS-Protection': '1; mode=block',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
            'Permissions-Policy': 'geolocation=(), microphone=(), camera=()'
        };
    }

    toggleIncognitoMode() {
        this.incognitoMode = !this.incognitoMode;
        
        if (this.incognitoMode) {
            // Activar modo incógnito
            this.browser.updateSecurityStatus('🕵️ Modo Incógnito');
            this.browser.updateStatus('Modo incógnito activado - No se guardará historial');
            
            // Deshabilitar guardado de historial
            this.disableHistorySaving();
        } else {
            // Desactivar modo incógnito
            this.browser.updateSecurityStatus('🔒 Modo Normal');
            this.browser.updateStatus('Modo incógnito desactivado');
            
            // Reactivar guardado de historial
            this.enableHistorySaving();
        }
        
        this.saveSecuritySettings();
    }

    disableHistorySaving() {
        // Interceptar métodos de guardado de historial
        if (this.browser.navigationSystem && this.browser.navigationSystem.history) {
            this.browser.navigationSystem.history._originalAddEntry = this.browser.navigationSystem.history.addEntry;
            this.browser.navigationSystem.history.addEntry = () => {
                // No hacer nada en modo incógnito
            };
        }
    }

    enableHistorySaving() {
        // Restaurar métodos de guardado de historial
        if (this.browser.navigationSystem && this.browser.navigationSystem.history && this.browser.navigationSystem.history._originalAddEntry) {
            this.browser.navigationSystem.history.addEntry = this.browser.navigationSystem.history._originalAddEntry;
            delete this.browser.navigationSystem.history._originalAddEntry;
        }
    }

    logSecurityEvent(type, url, details) {
        const event = {
            id: Date.now() + Math.random(),
            type, // 'blocked', 'allowed', 'upgraded', 'warning', 'error'
            url,
            details,
            timestamp: Date.now(),
            userAgent: navigator.userAgent
        };
        
        this.securityLog.push(event);
        
        // Mantener solo los últimos 1000 eventos
        if (this.securityLog.length > 1000) {
            this.securityLog = this.securityLog.slice(-1000);
        }
        
        console.log(`🔒 Security Event [${type}]: ${url} - ${details}`);
    }

    async blockDomain(domain) {
        this.blockedDomains.add(domain);
        await this.saveSecuritySettings();
        this.logSecurityEvent('domain-blocked', domain, 'Domain added to blocklist');
    }

    async unblockDomain(domain) {
        this.blockedDomains.delete(domain);
        await this.saveSecuritySettings();
        this.logSecurityEvent('domain-unblocked', domain, 'Domain removed from blocklist');
    }

    async allowDomain(domain) {
        this.allowedDomains.add(domain);
        await this.saveSecuritySettings();
        this.logSecurityEvent('domain-allowed', domain, 'Domain added to allowlist');
    }

    getSecurityStatus(url) {
        try {
            const urlObj = new URL(url);
            const domain = urlObj.hostname;
            const protocol = urlObj.protocol;
            
            let status = {
                level: 'secure',
                protocol: protocol,
                domain: domain,
                certificate: null,
                warnings: [],
                blocked: false
            };
            
            // Verificar si está bloqueado
            if (this.isDomainBlocked(domain)) {
                status.level = 'blocked';
                status.blocked = true;
                status.warnings.push('Domain is blocked by security policy');
                return status;
            }
            
            // Verificar protocolo
            if (protocol === 'http:' && !this.isLocalDomain(domain)) {
                status.level = 'warning';
                status.warnings.push('Connection is not secure (HTTP)');
            }
            
            // Verificar certificado
            const cert = this.certificates.get(domain);
            if (cert) {
                status.certificate = cert;
                if (!cert.valid || cert.expires < Date.now()) {
                    status.level = 'warning';
                    status.warnings.push('Certificate is invalid or expired');
                }
            }
            
            // Verificar headers de seguridad
            const headers = this.securityHeaders.get(url);
            if (headers) {
                if (!headers['strict-transport-security'] && protocol === 'https:') {
                    status.warnings.push('Missing HSTS header');
                }
                if (!headers['content-security-policy']) {
                    status.warnings.push('Missing Content Security Policy');
                }
            }
            
            return status;
            
        } catch (error) {
            return {
                level: 'error',
                error: 'Invalid URL',
                warnings: ['URL format is invalid']
            };
        }
    }

    showSecurityDialog(url) {
        const status = this.getSecurityStatus(url);
        
        const dialog = document.createElement('div');
        dialog.className = 'security-dialog';
        dialog.innerHTML = `
            <div class="dialog-overlay">
                <div class="dialog-content security-info-dialog">
                    <div class="dialog-header">
                        <h3>🔒 Información de Seguridad</h3>
                        <button class="dialog-close">×</button>
                    </div>
                    <div class="security-details">
                        <div class="security-status ${status.level}">
                            <div class="status-icon">${this.getSecurityIcon(status.level)}</div>
                            <div class="status-text">
                                <div class="status-title">${this.getSecurityTitle(status.level)}</div>
                                <div class="status-url">${url}</div>
                            </div>
                        </div>
                        
                        ${status.certificate ? `
                            <div class="certificate-info">
                                <h4>Certificado</h4>
                                <div class="cert-details">
                                    <div>Emisor: ${status.certificate.issuer}</div>
                                    <div>Expira: ${new Date(status.certificate.expires).toLocaleDateString()}</div>
                                    <div>Tipo: ${status.certificate.type}</div>
                                </div>
                            </div>
                        ` : ''}
                        
                        ${status.warnings.length > 0 ? `
                            <div class="security-warnings">
                                <h4>Advertencias</h4>
                                <ul>
                                    ${status.warnings.map(warning => `<li>${warning}</li>`).join('')}
                                </ul>
                            </div>
                        ` : ''}
                        
                        <div class="security-actions">
                            ${!this.isLocalDomain(status.domain) ? `
                                <button class="btn-danger" onclick="advancedSecurity.blockDomain('${status.domain}')">
                                    🚫 Bloquear dominio
                                </button>
                            ` : ''}
                            <button class="btn-secondary" onclick="advancedSecurity.showSecurityLog()">
                                📋 Ver log de seguridad
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(dialog);
        
        dialog.querySelector('.dialog-close').addEventListener('click', () => {
            document.body.removeChild(dialog);
        });
    }

    getSecurityIcon(level) {
        const icons = {
            'secure': '🔒',
            'warning': '⚠️',
            'blocked': '🚫',
            'error': '❌'
        };
        return icons[level] || '🔒';
    }

    getSecurityTitle(level) {
        const titles = {
            'secure': 'Conexión segura',
            'warning': 'Conexión no segura',
            'blocked': 'Sitio bloqueado',
            'error': 'Error de seguridad'
        };
        return titles[level] || 'Estado desconocido';
    }

    showSecurityLog() {
        const dialog = document.createElement('div');
        dialog.className = 'security-log-dialog';
        dialog.innerHTML = `
            <div class="dialog-overlay">
                <div class="dialog-content security-log">
                    <div class="dialog-header">
                        <h3>📋 Log de Seguridad</h3>
                        <button class="dialog-close">×</button>
                    </div>
                    <div class="log-content">
                        <div class="log-toolbar">
                            <button class="log-btn" onclick="this.clearSecurityLog()">🗑️ Limpiar</button>
                            <select id="logFilter">
                                <option value="all">Todos</option>
                                <option value="blocked">Bloqueados</option>
                                <option value="warning">Advertencias</option>
                                <option value="error">Errores</option>
                            </select>
                        </div>
                        <div class="log-entries">
                            ${this.securityLog.slice(-50).reverse().map(event => `
                                <div class="log-entry log-${event.type}">
                                    <div class="log-timestamp">${new Date(event.timestamp).toLocaleString()}</div>
                                    <div class="log-type">${event.type}</div>
                                    <div class="log-url">${event.url}</div>
                                    <div class="log-details">${event.details}</div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(dialog);
        
        dialog.querySelector('.dialog-close').addEventListener('click', () => {
            document.body.removeChild(dialog);
        });
    }

    clearSecurityLog() {
        this.securityLog = [];
        this.browser.updateStatus('Log de seguridad limpiado');
    }

    async saveSecuritySettings() {
        const settings = {
            securityLevel: this.securityLevel,
            blockedDomains: Array.from(this.blockedDomains),
            allowedDomains: Array.from(this.allowedDomains),
            trackingProtection: this.trackingProtection,
            adBlocker: this.adBlocker,
            httpsUpgrade: this.httpsUpgrade,
            incognitoMode: this.incognitoMode
        };
        
        if (window.__TAURI__) {
            try {
                await window.__TAURI__.invoke('save_security_settings', { settings });
            } catch (error) {
                console.error('Error al guardar configuración de seguridad:', error);
            }
        } else {
            localStorage.setItem('securitySettings', JSON.stringify(settings));
        }
    }

    getSecurityReport() {
        const totalRequests = this.securityLog.length;
        const blockedRequests = this.securityLog.filter(e => e.type === 'blocked').length;
        const warnings = this.securityLog.filter(e => e.type === 'warning').length;
        const httpsUpgrades = this.securityLog.filter(e => e.type === 'https-upgrade').length;
        
        return {
            totalRequests,
            blockedRequests,
            warnings,
            httpsUpgrades,
            blockRate: totalRequests > 0 ? (blockedRequests / totalRequests) * 100 : 0,
            securityLevel: this.securityLevel,
            trackingProtection: this.trackingProtection,
            adBlocker: this.adBlocker,
            httpsUpgrade: this.httpsUpgrade,
            incognitoMode: this.incognitoMode
        };
    }
}

// Exportar para uso global
window.AdvancedSecuritySystem = AdvancedSecuritySystem;
