class SmartHomepage {
    constructor(browser) {
        this.browser = browser;
        this.services = new Map();
        this.serviceChecks = new Map();
        this.checkInterval = null;
        this.splitViewActive = false;
        
        this.defaultServices = [
            {
                id: 'react-dev',
                name: 'React/Vue/Angular',
                port: 3000,
                url: 'http://localhost:3000',
                icon: '🚀',
                description: 'Servidor de desarrollo frontend',
                color: '#61dafb',
                commands: {
                    start: 'npm start',
                    check: 'curl -f http://localhost:3000'
                }
            },
            {
                id: 'spring-boot',
                name: 'Java/Spring',
                port: 8080,
                url: 'http://localhost:8080',
                icon: '☕',
                description: 'Aplicación Spring Boot',
                color: '#6db33f',
                commands: {
                    start: 'mvn spring-boot:run',
                    check: 'curl -f http://localhost:8080/actuator/health'
                }
            },
            {
                id: 'python-flask',
                name: 'Python/Flask',
                port: 5000,
                url: 'http://localhost:5000',
                icon: '🐍',
                description: 'Aplicación Flask/Django',
                color: '#3776ab',
                commands: {
                    start: 'python app.py',
                    check: 'curl -f http://localhost:5000'
                }
            },
            {
                id: 'angular-cli',
                name: 'Angular',
                port: 4200,
                url: 'http://localhost:4200',
                icon: '🅰️',
                description: 'Angular CLI Dev Server',
                color: '#dd0031',
                commands: {
                    start: 'ng serve',
                    check: 'curl -f http://localhost:4200'
                }
            },
            {
                id: 'django-laravel',
                name: 'Django/Laravel',
                port: 8000,
                url: 'http://localhost:8000',
                icon: '🌐',
                description: 'Framework web backend',
                color: '#092e20',
                commands: {
                    start: 'python manage.py runserver',
                    check: 'curl -f http://localhost:8000'
                }
            }
        ];
        
        this.init();
    }

    async init() {
        await this.loadServices();
        this.setupEventListeners();
        this.startServiceMonitoring();
        this.renderHomepage();
    }

    async loadServices() {
        try {
            // Cargar servicios personalizados del usuario
            const customServices = JSON.parse(localStorage.getItem('customServices') || '[]');
            
            // Combinar servicios por defecto con personalizados
            const allServices = [...this.defaultServices, ...customServices];
            
            for (const service of allServices) {
                this.services.set(service.id, {
                    ...service,
                    status: 'unknown',
                    lastCheck: null,
                    responseTime: null,
                    error: null
                });
            }
            
            console.log(`📋 Cargados ${this.services.size} servicios de desarrollo`);
        } catch (error) {
            console.error('Error cargando servicios:', error);
        }
    }

    setupEventListeners() {
        // Escuchar eventos de la página de inicio
        document.addEventListener('service-card-clicked', (e) => {
            this.handleServiceCardClick(e.detail);
        });
        
        document.addEventListener('service-action', (e) => {
            this.handleServiceAction(e.detail);
        });
        
        // Escuchar cambios de tamaño de ventana para vista dividida
        window.addEventListener('resize', () => {
            if (this.splitViewActive) {
                this.adjustSplitView();
            }
        });
    }

    startServiceMonitoring() {
        // Verificar servicios cada 30 segundos
        this.checkInterval = setInterval(() => {
            this.checkAllServices();
        }, 30000);
        
        // Verificación inicial
        this.checkAllServices();
    }

    stopServiceMonitoring() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
    }

    async checkAllServices() {
        const promises = Array.from(this.services.keys()).map(serviceId => 
            this.checkService(serviceId)
        );
        
        await Promise.allSettled(promises);
        this.updateServiceCards();
    }

    async checkService(serviceId) {
        const service = this.services.get(serviceId);
        if (!service) return;
        
        const startTime = Date.now();
        
        try {
            if (this.browser.isNativeApp) {
                // Usar comando nativo para verificar servicio
                const result = await window.__TAURI__.core.invoke('check_service_status', {
                    url: service.url,
                    timeout: 5000
                });
                
                service.status = result.available ? 'online' : 'offline';
                service.responseTime = result.responseTime;
                service.error = result.error;
            } else {
                // Usar fetch con timeout para verificar servicio
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 5000);
                
                try {
                    const response = await fetch(service.url, {
                        method: 'HEAD',
                        mode: 'no-cors',
                        signal: controller.signal
                    });
                    
                    clearTimeout(timeoutId);
                    service.status = 'online';
                    service.responseTime = Date.now() - startTime;
                    service.error = null;
                } catch (fetchError) {
                    clearTimeout(timeoutId);
                    service.status = 'offline';
                    service.responseTime = null;
                    service.error = fetchError.message;
                }
            }
        } catch (error) {
            service.status = 'offline';
            service.responseTime = null;
            service.error = error.message;
        }
        
        service.lastCheck = Date.now();
        this.serviceChecks.set(serviceId, service.status);
    }

    renderHomepage() {
        const homepageContainer = document.getElementById('homepageContent');
        if (!homepageContainer) return;
        
        const servicesArray = Array.from(this.services.values());
        
        homepageContainer.innerHTML = `
            <div class="homepage-header">
                <h1>🏠 Entorno de Desarrollo Local</h1>
                <p>Acceso rápido a tus servicios de desarrollo</p>
                <div class="homepage-actions">
                    <button class="action-btn btn-primary" onclick="smartHomepage.showAddServiceDialog()">
                        ➕ Agregar Servicio
                    </button>
                    <button class="action-btn btn-secondary" onclick="smartHomepage.refreshAllServices()">
                        🔄 Actualizar Todo
                    </button>
                    <button class="action-btn btn-secondary" onclick="smartHomepage.showServiceSettings()">
                        ⚙️ Configuración
                    </button>
                </div>
            </div>
            
            <div class="services-grid" id="servicesGrid">
                ${servicesArray.map(service => this.renderServiceCard(service)).join('')}
            </div>
            
            <div class="quick-actions">
                <h3>🔧 Acciones Rápidas</h3>
                <div class="quick-actions-grid">
                    <div class="quick-action-card" onclick="smartHomepage.openFileManager()">
                        <div class="quick-action-icon">📁</div>
                        <div class="quick-action-title">Explorador de Archivos</div>
                        <div class="quick-action-desc">Navegar archivos locales</div>
                    </div>
                    <div class="quick-action-card" onclick="smartHomepage.openTerminal()">
                        <div class="quick-action-icon">💻</div>
                        <div class="quick-action-title">Terminal</div>
                        <div class="quick-action-desc">Línea de comandos</div>
                    </div>
                    <div class="quick-action-card" onclick="smartHomepage.openCodeEditor()">
                        <div class="quick-action-icon">📝</div>
                        <div class="quick-action-title">Editor de Código</div>
                        <div class="quick-action-desc">Editar archivos</div>
                    </div>
                    <div class="quick-action-card" onclick="smartHomepage.openAPITester()">
                        <div class="quick-action-icon">🔌</div>
                        <div class="quick-action-title">API Tester</div>
                        <div class="quick-action-desc">Probar endpoints</div>
                    </div>
                </div>
            </div>
        `;
        
        // Agregar estilos si no existen
        this.addHomepageStyles();
    }

    renderServiceCard(service) {
        const statusClass = this.getStatusClass(service.status);
        const statusIcon = this.getStatusIcon(service.status);
        const responseTimeText = service.responseTime ? `${service.responseTime}ms` : '';
        
        return `
            <div class="service-card ${statusClass}" data-service-id="${service.id}">
                <div class="service-header">
                    <div class="service-icon" style="background: ${service.color}20; color: ${service.color}">
                        ${service.icon}
                    </div>
                    <div class="service-status">
                        <span class="status-indicator ${statusClass}">${statusIcon}</span>
                        ${responseTimeText ? `<span class="response-time">${responseTimeText}</span>` : ''}
                    </div>
                </div>
                
                <div class="service-content">
                    <h3 class="service-name">${service.name}</h3>
                    <p class="service-description">${service.description}</p>
                    <div class="service-url">
                        <span class="url-text">${service.url}</span>
                        <button class="copy-url-btn" onclick="smartHomepage.copyUrl('${service.url}')" title="Copiar URL">
                            📋
                        </button>
                    </div>
                </div>
                
                <div class="service-actions">
                    ${service.status === 'online' ? `
                        <button class="service-action-btn primary" onclick="smartHomepage.openService('${service.id}', 'current')">
                            🔗 Abrir
                        </button>
                        <button class="service-action-btn secondary" onclick="smartHomepage.openService('${service.id}', 'new-tab')">
                            📑 Nueva Pestaña
                        </button>
                        <button class="service-action-btn secondary" onclick="smartHomepage.openService('${service.id}', 'split-view')">
                            ⚡ Vista Dividida
                        </button>
                    ` : `
                        <button class="service-action-btn disabled" disabled>
                            ❌ No Disponible
                        </button>
                        <button class="service-action-btn secondary" onclick="smartHomepage.startService('${service.id}')">
                            ▶️ Iniciar
                        </button>
                        <button class="service-action-btn secondary" onclick="smartHomepage.checkService('${service.id}')">
                            🔄 Verificar
                        </button>
                    `}
                </div>
                
                ${service.error ? `
                    <div class="service-error">
                        <span class="error-icon">⚠️</span>
                        <span class="error-text">${service.error}</span>
                    </div>
                ` : ''}
                
                <div class="service-menu">
                    <button class="menu-btn" onclick="smartHomepage.showServiceMenu('${service.id}')">⋮</button>
                </div>
            </div>
        `;
    }

    getStatusClass(status) {
        switch (status) {
            case 'online': return 'status-online';
            case 'offline': return 'status-offline';
            default: return 'status-unknown';
        }
    }

    getStatusIcon(status) {
        switch (status) {
            case 'online': return '🟢';
            case 'offline': return '🔴';
            default: return '🟡';
        }
    }

    updateServiceCards() {
        const servicesGrid = document.getElementById('servicesGrid');
        if (!servicesGrid) return;
        
        // Actualizar solo las tarjetas que han cambiado
        for (const [serviceId, service] of this.services.entries()) {
            const card = servicesGrid.querySelector(`[data-service-id="${serviceId}"]`);
            if (card) {
                const newCardHtml = this.renderServiceCard(service);
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = newCardHtml;
                card.replaceWith(tempDiv.firstElementChild);
            }
        }
    }

    async openService(serviceId, mode = 'current') {
        const service = this.services.get(serviceId);
        if (!service || service.status !== 'online') return;
        
        switch (mode) {
            case 'current':
                this.browser.navigateToUrl(service.url);
                break;
                
            case 'new-tab':
                this.browser.createNewTab(service.url);
                break;
                
            case 'split-view':
                await this.openInSplitView(service);
                break;
        }
        
        // Aplicar regla de exclusión si es necesario
        if (mode !== 'split-view') {
            this.closeOtherServices(serviceId);
        }
    }

    async openInSplitView(service) {
        if (this.splitViewActive) {
            this.closeSplitView();
        }
        
        // Crear vista dividida
        const mainContent = document.querySelector('.main-content');
        if (!mainContent) return;
        
        mainContent.classList.add('split-view-active');
        
        // Crear contenedor de vista dividida
        const splitContainer = document.createElement('div');
        splitContainer.className = 'split-view-container';
        splitContainer.innerHTML = `
            <div class="split-pane split-pane-left">
                <div class="split-header">
                    <span class="split-title">🏠 Página de Inicio</span>
                    <button class="split-close" onclick="smartHomepage.closeSplitView()">×</button>
                </div>
                <div class="split-content" id="splitHomepage"></div>
            </div>
            <div class="split-divider"></div>
            <div class="split-pane split-pane-right">
                <div class="split-header">
                    <span class="split-title">${service.icon} ${service.name}</span>
                    <button class="split-close" onclick="smartHomepage.closeSplitView()">×</button>
                </div>
                <div class="split-content">
                    <iframe src="${service.url}" class="split-iframe"></iframe>
                </div>
            </div>
        `;
        
        mainContent.appendChild(splitContainer);
        
        // Mover contenido de homepage al panel izquierdo
        const homepageContent = document.getElementById('homepageContent');
        const splitHomepage = document.getElementById('splitHomepage');
        if (homepageContent && splitHomepage) {
            splitHomepage.appendChild(homepageContent);
        }
        
        this.splitViewActive = true;
        this.browser.updateStatus(`⚡ Vista dividida: ${service.name}`);
    }

    closeSplitView() {
        const mainContent = document.querySelector('.main-content');
        const splitContainer = document.querySelector('.split-view-container');
        
        if (mainContent && splitContainer) {
            // Restaurar contenido de homepage
            const splitHomepage = document.getElementById('splitHomepage');
            const homepageContent = splitHomepage?.querySelector('#homepageContent');
            
            if (homepageContent) {
                mainContent.appendChild(homepageContent);
            }
            
            splitContainer.remove();
            mainContent.classList.remove('split-view-active');
        }
        
        this.splitViewActive = false;
        this.browser.updateStatus('Vista dividida cerrada');
    }

    closeOtherServices(keepServiceId) {
        // Implementar regla de exclusión
        const otherCards = document.querySelectorAll(`.service-card:not([data-service-id="${keepServiceId}"])`);
        otherCards.forEach(card => {
            card.classList.add('service-minimized');
        });
        
        // Restaurar después de 3 segundos
        setTimeout(() => {
            otherCards.forEach(card => {
                card.classList.remove('service-minimized');
            });
        }, 3000);
    }

    async startService(serviceId) {
        const service = this.services.get(serviceId);
        if (!service || !service.commands?.start) return;
        
        try {
            this.browser.updateStatus(`▶️ Iniciando ${service.name}...`);
            
            if (this.browser.isNativeApp) {
                // Ejecutar comando nativo
                await window.__TAURI__.core.invoke('execute_command', {
                    command: service.commands.start,
                    workingDir: null
                });
            } else {
                // Mostrar instrucciones para modo web
                this.showStartInstructions(service);
            }
            
            // Verificar servicio después de 5 segundos
            setTimeout(() => {
                this.checkService(serviceId);
            }, 5000);
            
        } catch (error) {
            console.error('Error iniciando servicio:', error);
            this.browser.updateStatus(`❌ Error iniciando ${service.name}`);
        }
    }

    showStartInstructions(service) {
        const modal = document.createElement('div');
        modal.className = 'start-instructions-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Iniciar ${service.name}</h3>
                    <button onclick="this.closest('.start-instructions-modal').remove()">×</button>
                </div>
                <div class="modal-body">
                    <p>Para iniciar este servicio, ejecuta el siguiente comando en tu terminal:</p>
                    <div class="command-box">
                        <code>${service.commands.start}</code>
                        <button onclick="navigator.clipboard.writeText('${service.commands.start}')">📋</button>
                    </div>
                    <p>Una vez iniciado, haz clic en "Verificar" para actualizar el estado.</p>
                </div>
                <div class="modal-actions">
                    <button class="btn-primary" onclick="this.closest('.start-instructions-modal').remove()">Entendido</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
    }

    async refreshAllServices() {
        this.browser.updateStatus('🔄 Actualizando servicios...');
        await this.checkAllServices();
        this.browser.updateStatus('✅ Servicios actualizados');
    }

    copyUrl(url) {
        navigator.clipboard.writeText(url).then(() => {
            this.browser.updateStatus(`📋 URL copiada: ${url}`);
        });
    }

    addHomepageStyles() {
        if (document.getElementById('homepageStyles')) return;
        
        const style = document.createElement('style');
        style.id = 'homepageStyles';
        style.textContent = `
            .homepage-header {
                text-align: center;
                margin-bottom: 40px;
            }

            .homepage-header h1 {
                margin: 0 0 8px 0;
                color: var(--text-primary, #fff);
                font-size: 32px;
            }

            .homepage-header p {
                margin: 0 0 24px 0;
                color: var(--text-secondary, #ccc);
                font-size: 16px;
            }

            .homepage-actions {
                display: flex;
                gap: 12px;
                justify-content: center;
                flex-wrap: wrap;
            }

            .services-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
                gap: 24px;
                margin-bottom: 40px;
            }

            .service-card {
                background: var(--bg-secondary, #2d2d2d);
                border: 1px solid var(--border-color, #555);
                border-radius: 12px;
                padding: 20px;
                transition: all 0.3s ease;
                position: relative;
                overflow: hidden;
            }

            .service-card:hover {
                transform: translateY(-4px);
                box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
            }

            .service-card.service-minimized {
                transform: scale(0.8);
                opacity: 0.5;
            }

            .service-card.status-online {
                border-left: 4px solid var(--success-color, #51cf66);
            }

            .service-card.status-offline {
                border-left: 4px solid var(--error-color, #ff6b6b);
            }

            .service-card.status-unknown {
                border-left: 4px solid var(--warning-color, #feca57);
            }

            .service-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 16px;
            }

            .service-icon {
                width: 48px;
                height: 48px;
                border-radius: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 24px;
            }

            .service-status {
                display: flex;
                flex-direction: column;
                align-items: flex-end;
                gap: 4px;
            }

            .status-indicator {
                font-size: 12px;
            }

            .response-time {
                font-size: 10px;
                color: var(--text-secondary, #ccc);
                background: var(--bg-tertiary, #3d3d3d);
                padding: 2px 6px;
                border-radius: 10px;
            }

            .service-content h3 {
                margin: 0 0 8px 0;
                color: var(--text-primary, #fff);
                font-size: 18px;
            }

            .service-description {
                margin: 0 0 12px 0;
                color: var(--text-secondary, #ccc);
                font-size: 14px;
                line-height: 1.4;
            }

            .service-url {
                display: flex;
                align-items: center;
                gap: 8px;
                margin-bottom: 16px;
                padding: 8px 12px;
                background: var(--bg-tertiary, #3d3d3d);
                border-radius: 6px;
            }

            .url-text {
                flex: 1;
                font-family: monospace;
                font-size: 12px;
                color: var(--accent-color, #007acc);
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }

            .copy-url-btn {
                background: none;
                border: none;
                color: var(--text-secondary, #ccc);
                cursor: pointer;
                padding: 4px;
                border-radius: 3px;
                transition: all 0.2s ease;
            }

            .copy-url-btn:hover {
                background: var(--bg-hover, #4d4d4d);
            }

            .service-actions {
                display: flex;
                gap: 8px;
                flex-wrap: wrap;
                margin-bottom: 12px;
            }

            .service-action-btn {
                padding: 8px 12px;
                border: none;
                border-radius: 6px;
                cursor: pointer;
                font-size: 12px;
                font-weight: 500;
                transition: all 0.2s ease;
                flex: 1;
                min-width: 80px;
            }

            .service-action-btn.primary {
                background: var(--accent-color, #007acc);
                color: white;
            }

            .service-action-btn.primary:hover {
                background: var(--accent-hover, #0056b3);
            }

            .service-action-btn.secondary {
                background: var(--bg-tertiary, #3d3d3d);
                color: var(--text-primary, #fff);
                border: 1px solid var(--border-color, #555);
            }

            .service-action-btn.secondary:hover {
                background: var(--bg-hover, #4d4d4d);
            }

            .service-action-btn.disabled {
                background: var(--bg-tertiary, #3d3d3d);
                color: var(--text-secondary, #999);
                cursor: not-allowed;
                opacity: 0.6;
            }

            .service-error {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 8px 12px;
                background: rgba(255, 107, 107, 0.1);
                border: 1px solid rgba(255, 107, 107, 0.3);
                border-radius: 6px;
                margin-bottom: 12px;
            }

            .error-icon {
                font-size: 14px;
            }

            .error-text {
                font-size: 12px;
                color: var(--error-color, #ff6b6b);
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }

            .service-menu {
                position: absolute;
                top: 16px;
                right: 16px;
            }

            .menu-btn {
                background: none;
                border: none;
                color: var(--text-secondary, #ccc);
                cursor: pointer;
                padding: 4px;
                border-radius: 3px;
                font-size: 16px;
                transition: all 0.2s ease;
            }

            .menu-btn:hover {
                background: var(--bg-hover, #4d4d4d);
            }

            .quick-actions {
                margin-top: 40px;
            }

            .quick-actions h3 {
                margin: 0 0 24px 0;
                color: var(--text-primary, #fff);
                text-align: center;
            }

            .quick-actions-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 16px;
            }

            .quick-action-card {
                background: var(--bg-secondary, #2d2d2d);
                border: 1px solid var(--border-color, #555);
                border-radius: 8px;
                padding: 20px;
                text-align: center;
                cursor: pointer;
                transition: all 0.3s ease;
            }

            .quick-action-card:hover {
                transform: translateY(-2px);
                box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
            }

            .quick-action-icon {
                font-size: 32px;
                margin-bottom: 12px;
            }

            .quick-action-title {
                font-size: 16px;
                font-weight: 500;
                color: var(--text-primary, #fff);
                margin-bottom: 8px;
            }

            .quick-action-desc {
                font-size: 13px;
                color: var(--text-secondary, #ccc);
            }

            /* Vista dividida */
            .split-view-container {
                display: grid;
                grid-template-columns: 1fr 4px 1fr;
                height: 100vh;
                gap: 0;
            }

            .split-pane {
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }

            .split-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 8px 16px;
                background: var(--bg-tertiary, #3d3d3d);
                border-bottom: 1px solid var(--border-color, #555);
            }

            .split-title {
                font-size: 14px;
                color: var(--text-primary, #fff);
                font-weight: 500;
            }

            .split-close {
                background: none;
                border: none;
                color: var(--text-secondary, #ccc);
                cursor: pointer;
                font-size: 18px;
                padding: 4px;
                border-radius: 3px;
                transition: all 0.2s ease;
            }

            .split-close:hover {
                background: var(--bg-hover, #4d4d4d);
            }

            .split-content {
                flex: 1;
                overflow: auto;
            }

            .split-iframe {
                width: 100%;
                height: 100%;
                border: none;
            }

            .split-divider {
                background: var(--border-color, #555);
                cursor: col-resize;
            }

            .split-divider:hover {
                background: var(--accent-color, #007acc);
            }

            /* Modal de instrucciones */
            .start-instructions-modal {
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
            }

            .start-instructions-modal .modal-content {
                background: var(--bg-secondary, #2d2d2d);
                border-radius: 8px;
                width: 90%;
                max-width: 500px;
            }

            .start-instructions-modal .modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 20px;
                border-bottom: 1px solid var(--border-color, #555);
            }

            .start-instructions-modal .modal-header h3 {
                margin: 0;
                color: var(--text-primary, #fff);
            }

            .start-instructions-modal .modal-header button {
                background: none;
                border: none;
                color: var(--text-secondary, #ccc);
                font-size: 18px;
                cursor: pointer;
            }

            .start-instructions-modal .modal-body {
                padding: 20px;
            }

            .start-instructions-modal .modal-body p {
                margin: 0 0 16px 0;
                color: var(--text-primary, #fff);
                line-height: 1.5;
            }

            .command-box {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 12px;
                background: var(--bg-primary, #1a1a1a);
                border-radius: 6px;
                margin-bottom: 16px;
            }

            .command-box code {
                flex: 1;
                font-family: monospace;
                color: var(--accent-color, #007acc);
                font-size: 14px;
            }

            .command-box button {
                background: none;
                border: none;
                color: var(--text-secondary, #ccc);
                cursor: pointer;
                padding: 4px;
                border-radius: 3px;
                transition: all 0.2s ease;
            }

            .command-box button:hover {
                background: var(--bg-hover, #4d4d4d);
            }

            .start-instructions-modal .modal-actions {
                display: flex;
                justify-content: flex-end;
                padding: 20px;
                border-top: 1px solid var(--border-color, #555);
            }

            @media (max-width: 768px) {
                .services-grid {
                    grid-template-columns: 1fr;
                }
                
                .quick-actions-grid {
                    grid-template-columns: repeat(2, 1fr);
                }
                
                .split-view-container {
                    grid-template-columns: 1fr;
                    grid-template-rows: 1fr 4px 1fr;
                }
                
                .split-divider {
                    cursor: row-resize;
                }
            }
        `;
        
        document.head.appendChild(style);
    }

    // Métodos para acciones rápidas
    openFileManager() {
        if (this.browser.fileSystemManager) {
            this.browser.fileSystemManager.toggle();
        } else {
            this.browser.updateStatus('📁 Explorador de archivos no disponible');
        }
    }

    openTerminal() {
        if (this.browser.terminalManager) {
            this.browser.terminalManager.toggle();
        } else {
            this.browser.updateStatus('💻 Terminal no disponible');
        }
    }

    openCodeEditor() {
        this.browser.createNewTab('data:text/html,<html><head><title>Editor de Código</title></head><body><h1>Editor de Código</h1><p>Funcionalidad en desarrollo</p></body></html>');
    }

    openAPITester() {
        this.browser.createNewTab('data:text/html,<html><head><title>API Tester</title></head><body><h1>API Tester</h1><p>Funcionalidad en desarrollo</p></body></html>');
    }
}

// Exportar para uso global
window.SmartHomepage = SmartHomepage;
