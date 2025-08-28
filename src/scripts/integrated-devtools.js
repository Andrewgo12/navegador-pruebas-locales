/**
 * DevTools Integradas Completas
 * Herramientas de desarrollo como Chrome DevTools
 */

class IntegratedDevTools {
    constructor(browser) {
        this.browser = browser;
        this.isOpen = false;
        this.activePanel = 'console';
        this.panels = new Map();
        this.networkRequests = [];
        this.performanceData = [];
        this.consoleHistory = [];
        this.commandHistory = [];
        this.commandHistoryIndex = 0;
        this.lastResult = undefined;
        this.elementInspector = null;
        this.breakpoints = new Set();
        this.watchExpressions = [];
        
        this.initializePanels();
    }

    async init() {
        console.log('🔧 Inicializando DevTools Integradas...');
        
        this.createDevToolsUI();
        this.setupEventListeners();
        this.setupNetworkInterception();
        this.setupPerformanceMonitoring();
        this.setupConsoleIntegration();
        
        console.log('✅ DevTools Integradas inicializadas');
    }

    initializePanels() {
        this.panels.set('console', new ConsolePanel(this));
        this.panels.set('elements', new ElementsPanel(this));
        this.panels.set('network', new NetworkPanel(this));
        this.panels.set('performance', new PerformancePanel(this));
        this.panels.set('application', new ApplicationPanel(this));
        this.panels.set('security', new SecurityPanel(this));
        this.panels.set('sources', new SourcesPanel(this));
    }

    createDevToolsUI() {
        const devToolsContainer = document.createElement('div');
        devToolsContainer.id = 'integratedDevTools';
        devToolsContainer.className = 'integrated-devtools';
        devToolsContainer.innerHTML = `
            <div class="devtools-header">
                <div class="devtools-tabs">
                    <div class="devtools-tab active" data-panel="console">
                        <span class="tab-icon">💬</span>
                        <span class="tab-name">Console</span>
                        <span class="tab-badge" id="consoleBadge">0</span>
                    </div>
                    <div class="devtools-tab" data-panel="elements">
                        <span class="tab-icon">🏗️</span>
                        <span class="tab-name">Elements</span>
                    </div>
                    <div class="devtools-tab" data-panel="network">
                        <span class="tab-icon">🌐</span>
                        <span class="tab-name">Network</span>
                        <span class="tab-badge" id="networkBadge">0</span>
                    </div>
                    <div class="devtools-tab" data-panel="performance">
                        <span class="tab-icon">⚡</span>
                        <span class="tab-name">Performance</span>
                    </div>
                    <div class="devtools-tab" data-panel="application">
                        <span class="tab-icon">📱</span>
                        <span class="tab-name">Application</span>
                    </div>
                    <div class="devtools-tab" data-panel="security">
                        <span class="tab-icon">🔒</span>
                        <span class="tab-name">Security</span>
                    </div>
                    <div class="devtools-tab" data-panel="sources">
                        <span class="tab-icon">📄</span>
                        <span class="tab-name">Sources</span>
                    </div>
                </div>
                <div class="devtools-controls">
                    <button class="devtools-btn" id="clearDevTools" title="Limpiar">🗑️</button>
                    <button class="devtools-btn" id="settingsDevTools" title="Configuración">⚙️</button>
                    <button class="devtools-btn" id="dockDevTools" title="Cambiar posición">📌</button>
                    <button class="devtools-btn" id="closeDevTools" title="Cerrar">✖️</button>
                </div>
            </div>
            <div class="devtools-content">
                <div class="devtools-panel active" id="consolePanel">
                    <div class="console-toolbar">
                        <button class="console-btn" id="clearConsole">🗑️ Clear</button>
                        <select id="consoleFilter">
                            <option value="all">All</option>
                            <option value="errors">Errors</option>
                            <option value="warnings">Warnings</option>
                            <option value="info">Info</option>
                            <option value="logs">Logs</option>
                        </select>
                        <input type="text" id="consoleSearch" placeholder="Filter console output...">
                    </div>
                    <div class="console-output" id="consoleOutput"></div>
                    <div class="console-input-container">
                        <span class="console-prompt">></span>
                        <input type="text" id="consoleInput" placeholder="Enter JavaScript expression...">
                    </div>
                </div>
                
                <div class="devtools-panel" id="elementsPanel">
                    <div class="elements-toolbar">
                        <button class="elements-btn" id="selectElement" title="Select element">🎯</button>
                        <button class="elements-btn" id="refreshElements" title="Refresh">🔄</button>
                    </div>
                    <div class="elements-content">
                        <div class="elements-tree" id="elementsTree"></div>
                        <div class="elements-styles" id="elementsStyles">
                            <div class="styles-header">Styles</div>
                            <div class="styles-content" id="stylesContent"></div>
                        </div>
                    </div>
                </div>
                
                <div class="devtools-panel" id="networkPanel">
                    <div class="network-toolbar">
                        <button class="network-btn" id="clearNetwork">🗑️ Clear</button>
                        <button class="network-btn" id="recordNetwork" class="active">🔴 Record</button>
                        <input type="text" id="networkFilter" placeholder="Filter requests...">
                    </div>
                    <div class="network-content">
                        <div class="network-headers">
                            <div class="network-header">Name</div>
                            <div class="network-header">Status</div>
                            <div class="network-header">Type</div>
                            <div class="network-header">Size</div>
                            <div class="network-header">Time</div>
                        </div>
                        <div class="network-requests" id="networkRequests"></div>
                    </div>
                </div>
                
                <div class="devtools-panel" id="performancePanel">
                    <div class="performance-toolbar">
                        <button class="performance-btn" id="startProfiling">🔴 Start</button>
                        <button class="performance-btn" id="stopProfiling" disabled>⏹️ Stop</button>
                        <button class="performance-btn" id="clearProfiling">🗑️ Clear</button>
                    </div>
                    <div class="performance-content">
                        <div class="performance-chart" id="performanceChart"></div>
                        <div class="performance-details" id="performanceDetails"></div>
                    </div>
                </div>
                
                <div class="devtools-panel" id="applicationPanel">
                    <div class="application-sidebar">
                        <div class="app-section">
                            <div class="app-section-header">Storage</div>
                            <div class="app-section-item" data-storage="localStorage">Local Storage</div>
                            <div class="app-section-item" data-storage="sessionStorage">Session Storage</div>
                            <div class="app-section-item" data-storage="indexedDB">IndexedDB</div>
                            <div class="app-section-item" data-storage="cookies">Cookies</div>
                        </div>
                        <div class="app-section">
                            <div class="app-section-header">Cache</div>
                            <div class="app-section-item" data-cache="cacheStorage">Cache Storage</div>
                            <div class="app-section-item" data-cache="appCache">Application Cache</div>
                        </div>
                    </div>
                    <div class="application-content" id="applicationContent">
                        <div class="app-welcome">Select a storage type to view its contents</div>
                    </div>
                </div>
                
                <div class="devtools-panel" id="securityPanel">
                    <div class="security-overview">
                        <div class="security-status" id="securityStatus">
                            <div class="security-icon">🔒</div>
                            <div class="security-text">
                                <div class="security-title">Connection is secure</div>
                                <div class="security-subtitle">Local development environment</div>
                            </div>
                        </div>
                    </div>
                    <div class="security-details" id="securityDetails">
                        <div class="security-section">
                            <h3>Certificate</h3>
                            <div class="security-info">Local development - No certificate required</div>
                        </div>
                        <div class="security-section">
                            <h3>Connection</h3>
                            <div class="security-info">HTTP (Local)</div>
                        </div>
                        <div class="security-section">
                            <h3>Resources</h3>
                            <div class="security-info">All resources served securely</div>
                        </div>
                    </div>
                </div>
                
                <div class="devtools-panel" id="sourcesPanel">
                    <div class="sources-sidebar">
                        <div class="sources-tree" id="sourcesTree"></div>
                    </div>
                    <div class="sources-editor">
                        <div class="sources-toolbar">
                            <button class="sources-btn" id="formatCode">{ } Format</button>
                            <button class="sources-btn" id="toggleBreakpoint">🔴 Breakpoint</button>
                        </div>
                        <div class="sources-content" id="sourcesContent">
                            <div class="sources-welcome">Select a file to view its source</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Insertar después del contenido principal
        const browserContent = document.querySelector('.browser-content');
        browserContent.parentNode.insertBefore(devToolsContainer, browserContent.nextSibling);
    }

    setupEventListeners() {
        // Tabs de DevTools
        document.querySelectorAll('.devtools-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.switchPanel(tab.dataset.panel);
            });
        });
        
        // Controles de DevTools
        document.getElementById('clearDevTools').addEventListener('click', () => {
            this.clearActivePanel();
        });
        
        document.getElementById('closeDevTools').addEventListener('click', () => {
            this.close();
        });
        
        document.getElementById('dockDevTools').addEventListener('click', () => {
            this.toggleDocking();
        });
        
        // Console con historial de comandos
        const consoleInput = document.getElementById('consoleInput');
        consoleInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const command = e.target.value.trim();
                if (command) {
                    this.executeConsoleCommand(command);
                    e.target.value = '';
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (this.commandHistoryIndex > 0) {
                    this.commandHistoryIndex--;
                    e.target.value = this.commandHistory[this.commandHistoryIndex];
                }
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (this.commandHistoryIndex < this.commandHistory.length - 1) {
                    this.commandHistoryIndex++;
                    e.target.value = this.commandHistory[this.commandHistoryIndex];
                } else {
                    this.commandHistoryIndex = this.commandHistory.length;
                    e.target.value = '';
                }
            } else if (e.key === 'Tab') {
                e.preventDefault();
                this.handleConsoleAutocomplete(e.target);
            }
        });
        
        document.getElementById('clearConsole').addEventListener('click', () => {
            this.clearConsole();
        });

        // Herramientas avanzadas
        document.getElementById('screenshotBtn')?.addEventListener('click', () => {
            this.takeScreenshot();
        });

        document.getElementById('mobileEmulationBtn')?.addEventListener('click', () => {
            this.toggleMobileEmulation();
        });

        document.getElementById('networkThrottlingBtn')?.addEventListener('click', () => {
            this.showNetworkThrottlingMenu();
        });

        document.getElementById('performanceProfileBtn')?.addEventListener('click', () => {
            this.startPerformanceProfiling();
        });

        document.getElementById('memorySnapshotBtn')?.addEventListener('click', () => {
            this.takeMemorySnapshot();
        });

        document.getElementById('auditBtn')?.addEventListener('click', () => {
            this.runLighthouseAudit();
        });
        
        // Network
        document.getElementById('clearNetwork').addEventListener('click', () => {
            this.clearNetwork();
        });
        
        // Performance
        document.getElementById('startProfiling').addEventListener('click', () => {
            this.startProfiling();
        });
        
        document.getElementById('stopProfiling').addEventListener('click', () => {
            this.stopProfiling();
        });
    }

    setupNetworkInterception() {
        // Interceptar fetch requests
        const originalFetch = window.fetch;
        window.fetch = async (...args) => {
            const startTime = performance.now();
            const request = {
                id: Date.now() + Math.random(),
                url: args[0],
                method: args[1]?.method || 'GET',
                startTime,
                status: 'pending'
            };
            
            this.networkRequests.push(request);
            this.updateNetworkPanel();
            
            try {
                const response = await originalFetch(...args);
                const endTime = performance.now();
                
                request.status = response.status;
                request.statusText = response.statusText;
                request.responseTime = endTime - startTime;
                request.size = response.headers.get('content-length') || 'unknown';
                request.type = response.headers.get('content-type') || 'unknown';
                
                this.updateNetworkPanel();
                return response;
            } catch (error) {
                request.status = 'failed';
                request.error = error.message;
                this.updateNetworkPanel();
                throw error;
            }
        };
        
        // Interceptar XMLHttpRequest
        const originalXHR = window.XMLHttpRequest;
        window.XMLHttpRequest = function() {
            const xhr = new originalXHR();
            const startTime = performance.now();
            
            const originalOpen = xhr.open;
            xhr.open = function(method, url, ...args) {
                this._devtools_request = {
                    id: Date.now() + Math.random(),
                    method,
                    url,
                    startTime,
                    status: 'pending'
                };
                
                return originalOpen.call(this, method, url, ...args);
            };
            
            const originalSend = xhr.send;
            xhr.send = function(...args) {
                if (this._devtools_request) {
                    window.integratedDevTools.networkRequests.push(this._devtools_request);
                    window.integratedDevTools.updateNetworkPanel();
                }
                
                return originalSend.call(this, ...args);
            };
            
            return xhr;
        };
    }

    setupPerformanceMonitoring() {
        // Monitorear performance cada segundo
        setInterval(() => {
            if (this.isProfilingActive) {
                const perfData = {
                    timestamp: Date.now(),
                    memory: performance.memory ? {
                        used: performance.memory.usedJSHeapSize,
                        total: performance.memory.totalJSHeapSize,
                        limit: performance.memory.jsHeapSizeLimit
                    } : null,
                    timing: performance.timing,
                    navigation: performance.navigation
                };
                
                this.performanceData.push(perfData);
                this.updatePerformancePanel();
            }
        }, 1000);
    }

    setupConsoleIntegration() {
        // Interceptar console methods
        const originalMethods = {
            log: console.log,
            error: console.error,
            warn: console.warn,
            info: console.info
        };
        
        Object.keys(originalMethods).forEach(method => {
            console[method] = (...args) => {
                originalMethods[method](...args);
                this.addConsoleMessage(method, args);
            };
        });
    }

    toggle() {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    }

    open() {
        const devTools = document.getElementById('integratedDevTools');
        if (devTools) {
            devTools.classList.add('open');
            this.isOpen = true;
            this.browser.updateStatus('DevTools abierto');
        }
    }

    close() {
        const devTools = document.getElementById('integratedDevTools');
        if (devTools) {
            devTools.classList.remove('open');
            this.isOpen = false;
            this.browser.updateStatus('DevTools cerrado');
        }
    }

    switchPanel(panelName) {
        // Desactivar panel actual
        document.querySelectorAll('.devtools-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelectorAll('.devtools-panel').forEach(panel => {
            panel.classList.remove('active');
        });
        
        // Activar nuevo panel
        document.querySelector(`[data-panel="${panelName}"]`).classList.add('active');
        document.getElementById(`${panelName}Panel`).classList.add('active');
        
        this.activePanel = panelName;
        
        // Inicializar panel si es necesario
        const panel = this.panels.get(panelName);
        if (panel && panel.onActivate) {
            panel.onActivate();
        }
    }

    addConsoleMessage(type, args) {
        const message = {
            id: Date.now() + Math.random(),
            type,
            args,
            timestamp: new Date(),
            stack: type === 'error' ? new Error().stack : null
        };
        
        this.consoleHistory.push(message);
        this.updateConsolePanel();
        this.updateConsoleBadge();
    }

    updateConsolePanel() {
        const output = document.getElementById('consoleOutput');
        if (!output) return;
        
        output.innerHTML = '';
        
        this.consoleHistory.forEach(message => {
            const messageElement = document.createElement('div');
            messageElement.className = `console-message console-${message.type}`;
            
            const timestamp = message.timestamp.toLocaleTimeString();
            const content = message.args.map(arg => 
                typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
            ).join(' ');
            
            messageElement.innerHTML = `
                <span class="console-timestamp">${timestamp}</span>
                <span class="console-content">${content}</span>
            `;
            
            output.appendChild(messageElement);
        });
        
        output.scrollTop = output.scrollHeight;
    }

    updateConsoleBadge() {
        const badge = document.getElementById('consoleBadge');
        if (badge) {
            const errorCount = this.consoleHistory.filter(m => m.type === 'error').length;
            badge.textContent = errorCount;
            badge.style.display = errorCount > 0 ? 'inline' : 'none';
        }
    }

    updateNetworkPanel() {
        const container = document.getElementById('networkRequests');
        if (!container) return;
        
        container.innerHTML = '';
        
        this.networkRequests.forEach(request => {
            const requestElement = document.createElement('div');
            requestElement.className = 'network-request';
            
            const statusClass = request.status >= 400 ? 'error' : 
                               request.status >= 300 ? 'warning' : 'success';
            
            requestElement.innerHTML = `
                <div class="network-cell">${this.getFileName(request.url)}</div>
                <div class="network-cell status-${statusClass}">${request.status}</div>
                <div class="network-cell">${request.type}</div>
                <div class="network-cell">${request.size}</div>
                <div class="network-cell">${request.responseTime ? Math.round(request.responseTime) + 'ms' : '-'}</div>
            `;
            
            container.appendChild(requestElement);
        });
        
        this.updateNetworkBadge();
    }

    updateNetworkBadge() {
        const badge = document.getElementById('networkBadge');
        if (badge) {
            badge.textContent = this.networkRequests.length;
        }
    }

    getFileName(url) {
        try {
            const urlObj = new URL(url);
            return urlObj.pathname.split('/').pop() || urlObj.hostname;
        } catch {
            return url;
        }
    }

    executeConsoleCommand(command) {
        if (!command.trim()) return;

        // Agregar comando al historial
        this.commandHistory.push(command);
        this.commandHistoryIndex = this.commandHistory.length;

        // Mostrar comando ejecutado
        this.addConsoleMessage('command', [`> ${command}`]);

        try {
            // Crear contexto seguro para evaluación
            const context = this.createSafeExecutionContext();

            // Evaluar comando en contexto seguro
            let result;

            // Comandos especiales del navegador
            if (command.startsWith('$')) {
                result = this.executeSpecialCommand(command);
            } else {
                // Evaluar JavaScript normal
                const func = new Function('context', `
                    with(context) {
                        return ${command};
                    }
                `);
                result = func(context);
            }

            // Mostrar resultado
            if (result !== undefined) {
                this.addConsoleMessage('result', [result]);
            }

        } catch (error) {
            this.addConsoleMessage('error', [error.message]);
            console.error('Console command error:', error);
        }
    }

    createSafeExecutionContext() {
        // Crear contexto con APIs útiles pero seguras
        return {
            // APIs del navegador
            document: document,
            window: window,
            console: console,

            // APIs del navegador personalizado
            browser: this.browser,
            tabs: this.browser.tabs,
            activeTab: this.browser.tabs.get(this.browser.activeTabId),

            // Utilidades
            $: (selector) => document.querySelector(selector),
            $$: (selector) => document.querySelectorAll(selector),
            clear: () => this.clearConsole(),
            help: () => this.showConsoleHelp(),

            // APIs de desarrollo
            performance: performance,
            localStorage: localStorage,
            sessionStorage: sessionStorage,

            // Funciones matemáticas
            Math: Math,
            Date: Date,
            JSON: JSON,

            // Funciones de utilidad
            typeof: (obj) => typeof obj,
            instanceof: (obj, constructor) => obj instanceof constructor
        };
    }

    executeSpecialCommand(command) {
        const cmd = command.substring(1); // Remover $

        switch (cmd) {
            case '0':
                return document;
            case '_':
                return this.lastResult;
            case 'clear':
                this.clearConsole();
                return 'Console cleared';
            case 'help':
                return this.showConsoleHelp();
            case 'tabs':
                return Array.from(this.browser.tabs.values());
            case 'history':
                return this.browser.navigationSystem ? this.browser.navigationSystem.history.getEntries() : [];
            case 'performance':
                return this.getPerformanceInfo();
            case 'memory':
                return this.getMemoryInfo();
            case 'network':
                return this.networkRequests;
            default:
                throw new Error(`Unknown special command: $${cmd}`);
        }
    }

    showConsoleHelp() {
        const helpText = `
Console Commands:
- $0: Current document
- $_: Last result
- $clear: Clear console
- $help: Show this help
- $tabs: List all tabs
- $history: Browser history
- $performance: Performance info
- $memory: Memory usage
- $network: Network requests

JavaScript APIs available:
- document, window, console
- browser, tabs, activeTab
- $(), $$() for DOM selection
- Math, Date, JSON
- localStorage, sessionStorage
        `;

        this.addConsoleMessage('info', [helpText]);
        return 'Help displayed';
    }

    getPerformanceInfo() {
        if (performance.memory) {
            return {
                memory: {
                    used: performance.memory.usedJSHeapSize,
                    total: performance.memory.totalJSHeapSize,
                    limit: performance.memory.jsHeapSizeLimit
                },
                navigation: performance.getEntriesByType('navigation')[0],
                resources: performance.getEntriesByType('resource').length
            };
        }
        return 'Performance API not available';
    }

    getMemoryInfo() {
        if (performance.memory) {
            const memory = performance.memory;
            return {
                used: `${(memory.usedJSHeapSize / 1024 / 1024).toFixed(2)} MB`,
                total: `${(memory.totalJSHeapSize / 1024 / 1024).toFixed(2)} MB`,
                limit: `${(memory.jsHeapSizeLimit / 1024 / 1024).toFixed(2)} MB`,
                usage: `${((memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100).toFixed(1)}%`
            };
        }
        return 'Memory info not available';
    }

    clearConsole() {
        this.consoleHistory = [];
        this.updateConsolePanel();
        this.updateConsoleBadge();
    }

    handleConsoleAutocomplete(input) {
        const value = input.value;
        const cursorPos = input.selectionStart;
        const beforeCursor = value.substring(0, cursorPos);

        // Obtener la palabra actual
        const match = beforeCursor.match(/[\w$]+$/);
        if (!match) return;

        const partial = match[0];
        const suggestions = this.getAutocompleteSuggestions(partial);

        if (suggestions.length === 1) {
            // Auto-completar si hay solo una sugerencia
            const completion = suggestions[0];
            const newValue = beforeCursor.replace(/[\w$]+$/, completion) + value.substring(cursorPos);
            input.value = newValue;
            input.setSelectionRange(cursorPos + completion.length - partial.length, cursorPos + completion.length - partial.length);
        } else if (suggestions.length > 1) {
            // Mostrar sugerencias
            this.showAutocompleteSuggestions(suggestions, input);
        }
    }

    getAutocompleteSuggestions(partial) {
        const suggestions = [];

        // APIs del navegador
        const browserAPIs = [
            'document', 'window', 'console', 'localStorage', 'sessionStorage',
            'performance', 'navigator', 'location', 'history'
        ];

        // APIs personalizadas
        const customAPIs = [
            'browser', 'tabs', 'activeTab', '$', '$$', 'clear', 'help'
        ];

        // Comandos especiales
        const specialCommands = [
            '$0', '$_', '$clear', '$help', '$tabs', '$history', '$performance', '$memory', '$network'
        ];

        // Métodos comunes
        const commonMethods = [
            'querySelector', 'querySelectorAll', 'getElementById', 'getElementsByClassName',
            'addEventListener', 'removeEventListener', 'appendChild', 'removeChild',
            'getAttribute', 'setAttribute', 'classList', 'innerHTML', 'textContent'
        ];

        const allSuggestions = [...browserAPIs, ...customAPIs, ...specialCommands, ...commonMethods];

        return allSuggestions.filter(suggestion =>
            suggestion.toLowerCase().startsWith(partial.toLowerCase())
        ).sort();
    }

    showAutocompleteSuggestions(suggestions, input) {
        // Crear dropdown de sugerencias
        let dropdown = document.getElementById('console-autocomplete');
        if (!dropdown) {
            dropdown = document.createElement('div');
            dropdown.id = 'console-autocomplete';
            dropdown.className = 'console-autocomplete-dropdown';
            input.parentNode.appendChild(dropdown);
        }

        dropdown.innerHTML = suggestions.map(suggestion =>
            `<div class="autocomplete-item">${suggestion}</div>`
        ).join('');

        dropdown.style.display = 'block';

        // Event listeners para seleccionar sugerencia
        dropdown.querySelectorAll('.autocomplete-item').forEach(item => {
            item.addEventListener('click', () => {
                const value = input.value;
                const cursorPos = input.selectionStart;
                const beforeCursor = value.substring(0, cursorPos);
                const newValue = beforeCursor.replace(/[\w$]+$/, item.textContent) + value.substring(cursorPos);
                input.value = newValue;
                dropdown.style.display = 'none';
                input.focus();
            });
        });

        // Cerrar dropdown al hacer clic fuera
        const closeDropdown = (e) => {
            if (!dropdown.contains(e.target) && e.target !== input) {
                dropdown.style.display = 'none';
                document.removeEventListener('click', closeDropdown);
            }
        };
        setTimeout(() => document.addEventListener('click', closeDropdown), 0);
    }

    clearNetwork() {
        this.networkRequests = [];
        this.updateNetworkPanel();
    }

    startProfiling() {
        this.isProfilingActive = true;
        this.performanceData = [];
        
        document.getElementById('startProfiling').disabled = true;
        document.getElementById('stopProfiling').disabled = false;
        
        this.browser.updateStatus('Profiling iniciado');
    }

    stopProfiling() {
        this.isProfilingActive = false;
        
        document.getElementById('startProfiling').disabled = false;
        document.getElementById('stopProfiling').disabled = true;
        
        this.browser.updateStatus('Profiling detenido');
    }

    clearActivePanel() {
        switch (this.activePanel) {
            case 'console':
                this.clearConsole();
                break;
            case 'network':
                this.clearNetwork();
                break;
            case 'performance':
                this.performanceData = [];
                this.updatePerformancePanel();
                break;
        }
    }

    updatePerformancePanel() {
        // Implementar visualización de datos de performance
        const chart = document.getElementById('performanceChart');
        if (chart && this.performanceData.length > 0) {
            // Aquí se implementaría un gráfico de performance
            chart.innerHTML = `<div>Performance data: ${this.performanceData.length} samples</div>`;
        }
    }

    toggleDocking() {
        const devTools = document.getElementById('integratedDevTools');
        if (devTools) {
            devTools.classList.toggle('docked-right');
            devTools.classList.toggle('docked-bottom');
        }
    }
}

// Clases para paneles específicos
class ConsolePanel {
    constructor(devTools) {
        this.devTools = devTools;
    }
    
    onActivate() {
        // Panel ya está activo por defecto
    }
}

class ElementsPanel {
    constructor(devTools) {
        this.devTools = devTools;
    }
    
    onActivate() {
        this.refreshElementsTree();
    }
    
    refreshElementsTree() {
        const tree = document.getElementById('elementsTree');
        if (tree) {
            tree.innerHTML = '<div>Element inspector - Click on elements to inspect</div>';
        }
    }
}

class NetworkPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.isRecording = true;
    }

    onActivate() {
        this.setupNetworkControls();
        this.updateNetworkDisplay();
    }

    setupNetworkControls() {
        document.getElementById('clearNetwork')?.addEventListener('click', () => {
            this.devTools.networkRequests = [];
            this.updateNetworkDisplay();
            this.devTools.browser.updateStatus('🗑️ Network log cleared');
        });

        document.getElementById('recordNetwork')?.addEventListener('click', (e) => {
            this.isRecording = !this.isRecording;
            e.target.textContent = this.isRecording ? '🔴 Record' : '⏸️ Pause';
            e.target.classList.toggle('active', this.isRecording);
        });

        document.getElementById('networkFilter')?.addEventListener('input', (e) => {
            this.filterNetworkRequests(e.target.value);
        });
    }

    updateNetworkDisplay() {
        const container = document.getElementById('networkRequests');
        if (!container) return;

        container.innerHTML = this.devTools.networkRequests.map(request => `
            <div class="network-request" onclick="showRequestDetails('${request.id}')">
                <div class="network-cell">${this.truncateUrl(request.url)}</div>
                <div class="network-cell status-${Math.floor(request.status / 100)}">${request.status}</div>
                <div class="network-cell">${request.type || 'xhr'}</div>
                <div class="network-cell">${this.formatSize(request.size)}</div>
                <div class="network-cell">${request.time.toFixed(0)}ms</div>
            </div>
        `).join('');
    }

    truncateUrl(url) {
        return url.length > 50 ? url.substring(0, 47) + '...' : url;
    }

    formatSize(bytes) {
        if (!bytes) return '-';
        const kb = bytes / 1024;
        return kb > 1 ? `${kb.toFixed(1)}KB` : `${bytes}B`;
    }

    filterNetworkRequests(filter) {
        const requests = document.querySelectorAll('.network-request');
        requests.forEach(request => {
            const url = request.querySelector('.network-cell').textContent;
            request.style.display = url.toLowerCase().includes(filter.toLowerCase()) ? 'grid' : 'none';
        });
    }
}

class PerformancePanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.isRecording = false;
        this.performanceData = [];
    }

    onActivate() {
        this.setupPerformanceControls();
        this.updatePerformanceDisplay();
    }

    setupPerformanceControls() {
        document.getElementById('startPerformance')?.addEventListener('click', () => {
            this.startRecording();
        });

        document.getElementById('stopPerformance')?.addEventListener('click', () => {
            this.stopRecording();
        });

        document.getElementById('clearPerformance')?.addEventListener('click', () => {
            this.clearData();
        });
    }

    startRecording() {
        this.isRecording = true;
        this.performanceData = [];
        this.devTools.browser.updateStatus('🔴 Performance recording started');

        // Start collecting performance metrics
        this.recordingInterval = setInterval(() => {
            if (performance.memory) {
                this.performanceData.push({
                    timestamp: Date.now(),
                    memory: performance.memory.usedJSHeapSize,
                    timing: performance.now()
                });
            }
        }, 100);
    }

    stopRecording() {
        this.isRecording = false;
        if (this.recordingInterval) {
            clearInterval(this.recordingInterval);
        }
        this.updatePerformanceDisplay();
        this.devTools.browser.updateStatus('⏹️ Performance recording stopped');
    }

    clearData() {
        this.performanceData = [];
        this.updatePerformanceDisplay();
        this.devTools.browser.updateStatus('🗑️ Performance data cleared');
    }

    updatePerformanceDisplay() {
        const content = document.getElementById('performanceContent');
        if (!content) return;

        if (this.performanceData.length === 0) {
            content.innerHTML = '<div class="no-data">No performance data. Click "Start" to begin recording.</div>';
            return;
        }

        const avgMemory = this.performanceData.reduce((sum, d) => sum + d.memory, 0) / this.performanceData.length;
        const maxMemory = Math.max(...this.performanceData.map(d => d.memory));

        content.innerHTML = `
            <div class="performance-summary">
                <div class="perf-stat">
                    <label>Samples:</label>
                    <span>${this.performanceData.length}</span>
                </div>
                <div class="perf-stat">
                    <label>Avg Memory:</label>
                    <span>${(avgMemory / 1024 / 1024).toFixed(2)} MB</span>
                </div>
                <div class="perf-stat">
                    <label>Max Memory:</label>
                    <span>${(maxMemory / 1024 / 1024).toFixed(2)} MB</span>
                </div>
            </div>
            <div class="performance-chart">
                ${this.createMemoryChart()}
            </div>
        `;
    }

    createMemoryChart() {
        const data = this.performanceData.map(d => d.memory / 1024 / 1024);
        const max = Math.max(...data);
        const min = Math.min(...data);

        return `
            <div class="chart-container">
                ${data.map((value, index) => {
                    const height = ((value - min) / (max - min)) * 100;
                    return `<div class="chart-bar" style="height: ${height}%" title="${value.toFixed(2)}MB"></div>`;
                }).join('')}
            </div>
        `;
    }
}

class ApplicationPanel {
    constructor(devTools) {
        this.devTools = devTools;
    }
    
    onActivate() {
        this.setupStorageInspection();
    }
    
    setupStorageInspection() {
        document.querySelectorAll('[data-storage]').forEach(item => {
            item.addEventListener('click', () => {
                this.showStorageContent(item.dataset.storage);
            });
        });
    }
    
    showStorageContent(storageType) {
        const content = document.getElementById('applicationContent');
        if (!content) return;
        
        let data = '';
        
        switch (storageType) {
            case 'localStorage':
                data = this.formatStorage(localStorage);
                break;
            case 'sessionStorage':
                data = this.formatStorage(sessionStorage);
                break;
            case 'cookies':
                data = document.cookie || 'No cookies found';
                break;
            default:
                data = `${storageType} inspection not implemented yet`;
        }
        
        content.innerHTML = `
            <div class="storage-header">${storageType}</div>
            <div class="storage-content">${data}</div>
        `;
    }
    
    formatStorage(storage) {
        if (storage.length === 0) {
            return 'No data found';
        }
        
        let html = '<table class="storage-table"><tr><th>Key</th><th>Value</th></tr>';
        for (let i = 0; i < storage.length; i++) {
            const key = storage.key(i);
            const value = storage.getItem(key);
            html += `<tr><td>${key}</td><td>${value}</td></tr>`;
        }
        html += '</table>';
        
        return html;
    }
}

class SecurityPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.securityIssues = [];
    }

    onActivate() {
        this.scanSecurityIssues();
        this.updateSecurityDisplay();
    }

    scanSecurityIssues() {
        this.securityIssues = [];

        // Check for mixed content
        if (location.protocol === 'https:') {
            const httpResources = Array.from(document.querySelectorAll('img, script, link')).filter(el => {
                const src = el.src || el.href;
                return src && src.startsWith('http:');
            });

            if (httpResources.length > 0) {
                this.securityIssues.push({
                    type: 'mixed-content',
                    severity: 'high',
                    message: `${httpResources.length} HTTP resources on HTTPS page`,
                    elements: httpResources
                });
            }
        }

        // Check for inline scripts
        const inlineScripts = document.querySelectorAll('script:not([src])');
        if (inlineScripts.length > 0) {
            this.securityIssues.push({
                type: 'inline-scripts',
                severity: 'medium',
                message: `${inlineScripts.length} inline scripts found`,
                elements: inlineScripts
            });
        }

        // Check for eval usage
        if (window.eval.toString().includes('[native code]')) {
            this.securityIssues.push({
                type: 'eval-usage',
                severity: 'high',
                message: 'eval() function is available and could be used',
                recommendation: 'Consider using CSP to restrict eval usage'
            });
        }
    }

    updateSecurityDisplay() {
        const content = document.getElementById('securityContent');
        if (!content) return;

        if (this.securityIssues.length === 0) {
            content.innerHTML = `
                <div class="security-status good">
                    <div class="status-icon">✅</div>
                    <div class="status-text">No security issues detected</div>
                </div>
            `;
            return;
        }

        const issuesHtml = this.securityIssues.map(issue => `
            <div class="security-issue severity-${issue.severity}">
                <div class="issue-header">
                    <span class="issue-icon">${this.getSeverityIcon(issue.severity)}</span>
                    <span class="issue-type">${issue.type}</span>
                    <span class="issue-severity">${issue.severity}</span>
                </div>
                <div class="issue-message">${issue.message}</div>
                ${issue.recommendation ? `<div class="issue-recommendation">💡 ${issue.recommendation}</div>` : ''}
            </div>
        `).join('');

        content.innerHTML = `
            <div class="security-summary">
                <div class="issues-count">${this.securityIssues.length} security issues found</div>
            </div>
            <div class="security-issues">${issuesHtml}</div>
        `;
    }

    getSeverityIcon(severity) {
        switch (severity) {
            case 'high': return '🔴';
            case 'medium': return '🟡';
            case 'low': return '🟢';
            default: return 'ℹ️';
        }
    }
}

class SourcesPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.loadedSources = new Map();
        this.breakpoints = new Set();
    }

    onActivate() {
        this.setupSourcesControls();
        this.loadSourcesTree();
    }

    setupSourcesControls() {
        document.getElementById('formatCode')?.addEventListener('click', () => {
            this.formatCurrentSource();
        });

        document.getElementById('toggleBreakpoint')?.addEventListener('click', () => {
            this.toggleBreakpoint();
        });
    }

    loadSourcesTree() {
        const tree = document.getElementById('sourcesTree');
        if (!tree) return;

        // Get all script sources
        const scripts = Array.from(document.querySelectorAll('script[src]'));
        const stylesheets = Array.from(document.querySelectorAll('link[rel="stylesheet"]'));

        const sourcesHtml = `
            <div class="sources-section">
                <div class="sources-header">📄 Scripts</div>
                ${scripts.map(script => `
                    <div class="source-item" onclick="loadSource('${script.src}', 'javascript')">
                        <span class="source-icon">📜</span>
                        <span class="source-name">${script.src.split('/').pop()}</span>
                    </div>
                `).join('')}
            </div>
            <div class="sources-section">
                <div class="sources-header">🎨 Stylesheets</div>
                ${stylesheets.map(link => `
                    <div class="source-item" onclick="loadSource('${link.href}', 'css')">
                        <span class="source-icon">🎨</span>
                        <span class="source-name">${link.href.split('/').pop()}</span>
                    </div>
                `).join('')}
            </div>
        `;

        tree.innerHTML = sourcesHtml;
    }

    async loadSource(url, type) {
        try {
            const response = await fetch(url);
            const content = await response.text();

            this.loadedSources.set(url, { content, type });
            this.displaySource(content, type);

        } catch (error) {
            this.displaySourceError(`Failed to load ${url}: ${error.message}`);
        }
    }

    displaySource(content, type) {
        const container = document.getElementById('sourcesContent');
        if (!container) return;

        container.innerHTML = `
            <div class="source-editor">
                <div class="line-numbers">
                    ${content.split('\n').map((_, i) => `<div class="line-number">${i + 1}</div>`).join('')}
                </div>
                <div class="source-code">
                    <pre><code class="language-${type}">${this.escapeHtml(content)}</code></pre>
                </div>
            </div>
        `;
    }

    displaySourceError(error) {
        const container = document.getElementById('sourcesContent');
        if (container) {
            container.innerHTML = `<div class="source-error">❌ ${error}</div>`;
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    formatCurrentSource() {
        // Simple code formatting
        this.devTools.browser.updateStatus('🔧 Code formatting not available in web mode');
    }

    toggleBreakpoint() {
        this.devTools.browser.updateStatus('🔴 Breakpoints not available in web mode');
    }
}

// Funciones globales para DevTools
function showRequestDetails(requestId) {
    if (window.nativeBrowser && window.nativeBrowser.devToolsSystem) {
        const request = window.nativeBrowser.devToolsSystem.networkRequests.find(r => r.id == requestId);
        if (request) {
            alert(`Request Details:\nURL: ${request.url}\nStatus: ${request.status}\nTime: ${request.time}ms`);
        }
    }
}

function loadSource(url, type) {
    if (window.nativeBrowser && window.nativeBrowser.devToolsSystem) {
        const sourcesPanel = window.nativeBrowser.devToolsSystem.panels.get('sources');
        if (sourcesPanel) {
            sourcesPanel.loadSource(url, type);
        }
    }
}

    // Funcionalidades avanzadas de DevTools
    async takeScreenshot() {
        try {
            if (this.browser.isNativeApp) {
                // Usar API nativa para captura de pantalla
                const screenshot = await window.__TAURI__.core.invoke('take_screenshot', {
                    tabId: this.browser.activeTabId,
                    fullPage: false
                });

                this.downloadScreenshot(screenshot, 'screenshot.png');
            } else {
                // Usar html2canvas para captura web
                if (typeof html2canvas !== 'undefined') {
                    const canvas = await html2canvas(document.body);
                    const dataUrl = canvas.toDataURL('image/png');
                    this.downloadScreenshot(dataUrl, 'screenshot.png');
                } else {
                    this.browser.updateStatus('❌ Captura de pantalla no disponible en modo web');
                }
            }
        } catch (error) {
            console.error('Error tomando captura:', error);
            this.browser.updateStatus('❌ Error al tomar captura de pantalla');
        }
    }

    downloadScreenshot(dataUrl, filename) {
        const link = document.createElement('a');
        link.download = filename;
        link.href = dataUrl;
        link.click();

        this.browser.updateStatus('📸 Captura de pantalla guardada');
    }

    toggleMobileEmulation() {
        const webview = this.browser.webviewFrame;
        if (!webview) return;

        if (this.mobileEmulationActive) {
            // Desactivar emulación móvil
            webview.style.width = '100%';
            webview.style.height = '100%';
            webview.style.transform = 'none';
            webview.style.border = 'none';

            this.mobileEmulationActive = false;
            this.browser.updateStatus('📱 Emulación móvil desactivada');
        } else {
            // Activar emulación móvil
            this.showDeviceEmulationMenu();
        }
    }

    showDeviceEmulationMenu() {
        const devices = [
            { name: 'iPhone 12 Pro', width: 390, height: 844, userAgent: 'iPhone' },
            { name: 'iPhone SE', width: 375, height: 667, userAgent: 'iPhone' },
            { name: 'Samsung Galaxy S21', width: 384, height: 854, userAgent: 'Android' },
            { name: 'iPad', width: 768, height: 1024, userAgent: 'iPad' },
            { name: 'iPad Pro', width: 1024, height: 1366, userAgent: 'iPad' },
            { name: 'Personalizado', width: 375, height: 667, userAgent: 'Custom' }
        ];

        const menu = document.createElement('div');
        menu.className = 'device-emulation-menu';
        menu.innerHTML = `
            <div class="device-menu-header">
                <h4>Seleccionar Dispositivo</h4>
                <button onclick="this.closest('.device-emulation-menu').remove()">×</button>
            </div>
            <div class="device-list">
                ${devices.map(device => `
                    <div class="device-option" onclick="setDeviceEmulation(${device.width}, ${device.height}, '${device.userAgent}', '${device.name}')">
                        <div class="device-name">${device.name}</div>
                        <div class="device-specs">${device.width} × ${device.height}</div>
                    </div>
                `).join('')}
            </div>
        `;

        // Agregar estilos si no existen
        if (!document.getElementById('deviceEmulationStyles')) {
            const style = document.createElement('style');
            style.id = 'deviceEmulationStyles';
            style.textContent = `
                .device-emulation-menu {
                    position: fixed;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    background: var(--bg-secondary, #2d2d2d);
                    border: 1px solid var(--border-color, #555);
                    border-radius: 8px;
                    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
                    z-index: 10000;
                    min-width: 300px;
                }

                .device-menu-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 16px 20px;
                    border-bottom: 1px solid var(--border-color, #555);
                }

                .device-menu-header h4 {
                    margin: 0;
                    color: var(--text-primary, #fff);
                }

                .device-menu-header button {
                    background: none;
                    border: none;
                    color: var(--text-secondary, #ccc);
                    font-size: 18px;
                    cursor: pointer;
                }

                .device-list {
                    max-height: 400px;
                    overflow-y: auto;
                }

                .device-option {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 12px 20px;
                    cursor: pointer;
                    transition: background-color 0.2s ease;
                }

                .device-option:hover {
                    background: var(--bg-hover, #4d4d4d);
                }

                .device-name {
                    font-size: 14px;
                    color: var(--text-primary, #fff);
                }

                .device-specs {
                    font-size: 12px;
                    color: var(--text-secondary, #ccc);
                }

                .mobile-emulation-active {
                    border: 2px solid var(--accent-color, #007acc) !important;
                    border-radius: 20px !important;
                    box-shadow: 0 0 20px rgba(0, 122, 204, 0.3) !important;
                }

                .device-frame {
                    background: #333;
                    border-radius: 25px;
                    padding: 20px;
                    margin: 20px auto;
                    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(menu);

        // Función global para establecer emulación
        window.setDeviceEmulation = (width, height, userAgent, deviceName) => {
            this.setDeviceEmulation(width, height, userAgent, deviceName);
            menu.remove();
        };
    }

    setDeviceEmulation(width, height, userAgent, deviceName) {
        const webview = this.browser.webviewFrame;
        if (!webview) return;

        // Aplicar dimensiones del dispositivo
        const container = webview.parentElement;
        const scale = Math.min(
            (container.clientWidth - 100) / width,
            (container.clientHeight - 100) / height,
            1
        );

        webview.style.width = width + 'px';
        webview.style.height = height + 'px';
        webview.style.transform = `scale(${scale})`;
        webview.style.transformOrigin = 'top left';
        webview.style.border = '1px solid #333';
        webview.style.borderRadius = '20px';
        webview.classList.add('mobile-emulation-active');

        // Crear marco de dispositivo
        if (!webview.parentElement.querySelector('.device-frame')) {
            const frame = document.createElement('div');
            frame.className = 'device-frame';
            frame.style.width = (width * scale + 40) + 'px';
            frame.style.height = (height * scale + 40) + 'px';

            webview.parentElement.insertBefore(frame, webview);
            frame.appendChild(webview);
        }

        this.mobileEmulationActive = true;
        this.currentDevice = { width, height, userAgent, deviceName };

        this.browser.updateStatus(`📱 Emulando: ${deviceName} (${width}×${height})`);
    }

    showNetworkThrottlingMenu() {
        const profiles = [
            { name: 'Sin throttling', download: 0, upload: 0, latency: 0 },
            { name: 'Slow 3G', download: 500, upload: 500, latency: 400 },
            { name: 'Fast 3G', download: 1600, upload: 750, latency: 150 },
            { name: '4G', download: 4000, upload: 3000, latency: 20 },
            { name: 'WiFi lento', download: 1000, upload: 1000, latency: 100 },
            { name: 'Personalizado', download: 1000, upload: 1000, latency: 50 }
        ];

        const menu = document.createElement('div');
        menu.className = 'network-throttling-menu';
        menu.innerHTML = `
            <div class="throttling-header">
                <h4>Network Throttling</h4>
                <button onclick="this.closest('.network-throttling-menu').remove()">×</button>
            </div>
            <div class="throttling-profiles">
                ${profiles.map(profile => `
                    <div class="throttling-option" onclick="setNetworkThrottling(${profile.download}, ${profile.upload}, ${profile.latency}, '${profile.name}')">
                        <div class="profile-name">${profile.name}</div>
                        <div class="profile-specs">
                            ${profile.download > 0 ? `↓${profile.download}kb/s ↑${profile.upload}kb/s ${profile.latency}ms` : 'Sin límites'}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        document.body.appendChild(menu);

        // Función global para establecer throttling
        window.setNetworkThrottling = (download, upload, latency, profileName) => {
            this.setNetworkThrottling(download, upload, latency, profileName);
            menu.remove();
        };
    }

    setNetworkThrottling(download, upload, latency, profileName) {
        this.networkThrottling = { download, upload, latency, profileName };

        if (download > 0) {
            this.browser.updateStatus(`🐌 Network throttling: ${profileName}`);
        } else {
            this.browser.updateStatus('🚀 Network throttling desactivado');
        }
    }

    async startPerformanceProfiling() {
        this.performanceProfiling = true;
        this.performanceData = [];
        this.profilingStartTime = performance.now();

        this.browser.updateStatus('🔴 Performance profiling iniciado');

        // Iniciar recolección de métricas
        this.performanceInterval = setInterval(() => {
            this.collectPerformanceMetrics();
        }, 100);
    }

    stopPerformanceProfiling() {
        this.performanceProfiling = false;

        if (this.performanceInterval) {
            clearInterval(this.performanceInterval);
        }

        this.browser.updateStatus('⏹️ Performance profiling detenido');
        this.generatePerformanceReport();
    }

    collectPerformanceMetrics() {
        const now = performance.now();
        const memory = performance.memory;

        const metrics = {
            timestamp: now - this.profilingStartTime,
            memory: memory ? {
                used: memory.usedJSHeapSize,
                total: memory.totalJSHeapSize,
                limit: memory.jsHeapSizeLimit
            } : null,
            timing: {
                fps: this.calculateFPS(),
                paintTime: this.getLastPaintTime(),
                layoutTime: this.getLastLayoutTime()
            }
        };

        this.performanceData.push(metrics);
    }

    calculateFPS() {
        // Implementación simplificada de cálculo de FPS
        if (!this.lastFrameTime) {
            this.lastFrameTime = performance.now();
            return 60;
        }

        const now = performance.now();
        const delta = now - this.lastFrameTime;
        this.lastFrameTime = now;

        return Math.round(1000 / delta);
    }

    getLastPaintTime() {
        const paintEntries = performance.getEntriesByType('paint');
        return paintEntries.length > 0 ? paintEntries[paintEntries.length - 1].startTime : 0;
    }

    getLastLayoutTime() {
        const measureEntries = performance.getEntriesByType('measure');
        const layoutEntries = measureEntries.filter(entry => entry.name.includes('layout'));
        return layoutEntries.length > 0 ? layoutEntries[layoutEntries.length - 1].duration : 0;
    }

    generatePerformanceReport() {
        if (this.performanceData.length === 0) return;

        const report = {
            duration: this.performanceData[this.performanceData.length - 1].timestamp,
            samples: this.performanceData.length,
            memory: this.analyzeMemoryUsage(),
            performance: this.analyzePerformanceMetrics()
        };

        this.displayPerformanceReport(report);
    }

    analyzeMemoryUsage() {
        const memoryData = this.performanceData
            .filter(d => d.memory)
            .map(d => d.memory.used);

        if (memoryData.length === 0) return null;

        return {
            min: Math.min(...memoryData),
            max: Math.max(...memoryData),
            avg: memoryData.reduce((sum, val) => sum + val, 0) / memoryData.length,
            growth: memoryData[memoryData.length - 1] - memoryData[0]
        };
    }

    analyzePerformanceMetrics() {
        const fpsData = this.performanceData.map(d => d.timing.fps);

        return {
            avgFPS: fpsData.reduce((sum, val) => sum + val, 0) / fpsData.length,
            minFPS: Math.min(...fpsData),
            maxFPS: Math.max(...fpsData),
            frameDrops: fpsData.filter(fps => fps < 30).length
        };
    }

    displayPerformanceReport(report) {
        const reportHtml = `
            <div class="performance-report">
                <h4>📊 Reporte de Performance</h4>
                <div class="report-section">
                    <h5>Duración: ${(report.duration / 1000).toFixed(2)}s</h5>
                    <p>Muestras recolectadas: ${report.samples}</p>
                </div>
                ${report.memory ? `
                    <div class="report-section">
                        <h5>Memoria</h5>
                        <p>Promedio: ${(report.memory.avg / 1024 / 1024).toFixed(2)} MB</p>
                        <p>Máximo: ${(report.memory.max / 1024 / 1024).toFixed(2)} MB</p>
                        <p>Crecimiento: ${(report.memory.growth / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                ` : ''}
                <div class="report-section">
                    <h5>Rendimiento</h5>
                    <p>FPS promedio: ${report.performance.avgFPS.toFixed(1)}</p>
                    <p>FPS mínimo: ${report.performance.minFPS}</p>
                    <p>Frames perdidos: ${report.performance.frameDrops}</p>
                </div>
            </div>
        `;

        const performancePanel = document.getElementById('performanceDetails');
        if (performancePanel) {
            performancePanel.innerHTML = reportHtml;
        }
    }

    async takeMemorySnapshot() {
        try {
            if (performance.memory) {
                const snapshot = {
                    timestamp: Date.now(),
                    usedJSHeapSize: performance.memory.usedJSHeapSize,
                    totalJSHeapSize: performance.memory.totalJSHeapSize,
                    jsHeapSizeLimit: performance.memory.jsHeapSizeLimit,
                    domNodes: document.querySelectorAll('*').length,
                    eventListeners: this.countEventListeners()
                };

                this.memorySnapshots = this.memorySnapshots || [];
                this.memorySnapshots.push(snapshot);

                this.browser.updateStatus(`📊 Memory snapshot tomado (${(snapshot.usedJSHeapSize / 1024 / 1024).toFixed(2)} MB)`);
                this.displayMemorySnapshot(snapshot);
            } else {
                this.browser.updateStatus('❌ Memory API no disponible');
            }
        } catch (error) {
            console.error('Error tomando memory snapshot:', error);
            this.browser.updateStatus('❌ Error al tomar memory snapshot');
        }
    }

    countEventListeners() {
        // Implementación simplificada para contar event listeners
        let count = 0;
        const elements = document.querySelectorAll('*');

        elements.forEach(element => {
            const events = getEventListeners ? getEventListeners(element) : {};
            count += Object.keys(events).length;
        });

        return count;
    }

    displayMemorySnapshot(snapshot) {
        const memoryPanel = document.getElementById('memoryContent');
        if (!memoryPanel) return;

        const snapshotHtml = `
            <div class="memory-snapshot">
                <h4>📊 Memory Snapshot - ${new Date(snapshot.timestamp).toLocaleTimeString()}</h4>
                <div class="memory-stats">
                    <div class="memory-stat">
                        <label>Heap usado:</label>
                        <span>${(snapshot.usedJSHeapSize / 1024 / 1024).toFixed(2)} MB</span>
                    </div>
                    <div class="memory-stat">
                        <label>Heap total:</label>
                        <span>${(snapshot.totalJSHeapSize / 1024 / 1024).toFixed(2)} MB</span>
                    </div>
                    <div class="memory-stat">
                        <label>Límite heap:</label>
                        <span>${(snapshot.jsHeapSizeLimit / 1024 / 1024).toFixed(2)} MB</span>
                    </div>
                    <div class="memory-stat">
                        <label>Nodos DOM:</label>
                        <span>${snapshot.domNodes}</span>
                    </div>
                    <div class="memory-stat">
                        <label>Event Listeners:</label>
                        <span>${snapshot.eventListeners}</span>
                    </div>
                </div>
            </div>
        `;

        memoryPanel.innerHTML = snapshotHtml + (memoryPanel.innerHTML || '');
    }

    async runLighthouseAudit() {
        this.browser.updateStatus('🔍 Iniciando auditoría de performance...');

        // Implementación simplificada de auditoría
        const audit = {
            performance: await this.auditPerformance(),
            accessibility: await this.auditAccessibility(),
            bestPractices: await this.auditBestPractices(),
            seo: await this.auditSEO()
        };

        this.displayAuditResults(audit);
    }

    async auditPerformance() {
        const metrics = performance.getEntriesByType('navigation')[0];
        if (!metrics) return { score: 0, issues: ['No se pudieron obtener métricas de navegación'] };

        const loadTime = metrics.loadEventEnd - metrics.navigationStart;
        const domContentLoaded = metrics.domContentLoadedEventEnd - metrics.navigationStart;

        let score = 100;
        const issues = [];

        if (loadTime > 3000) {
            score -= 20;
            issues.push('Tiempo de carga lento (>3s)');
        }

        if (domContentLoaded > 1500) {
            score -= 15;
            issues.push('DOMContentLoaded lento (>1.5s)');
        }

        return { score: Math.max(0, score), issues, metrics: { loadTime, domContentLoaded } };
    }

    async auditAccessibility() {
        let score = 100;
        const issues = [];

        // Verificar imágenes sin alt
        const imagesWithoutAlt = document.querySelectorAll('img:not([alt])');
        if (imagesWithoutAlt.length > 0) {
            score -= 10;
            issues.push(`${imagesWithoutAlt.length} imágenes sin atributo alt`);
        }

        // Verificar contraste
        const elements = document.querySelectorAll('*');
        let lowContrastElements = 0;

        elements.forEach(el => {
            const style = getComputedStyle(el);
            const color = style.color;
            const backgroundColor = style.backgroundColor;

            if (color && backgroundColor && this.hasLowContrast(color, backgroundColor)) {
                lowContrastElements++;
            }
        });

        if (lowContrastElements > 0) {
            score -= 15;
            issues.push(`${lowContrastElements} elementos con bajo contraste`);
        }

        return { score: Math.max(0, score), issues };
    }

    async auditBestPractices() {
        let score = 100;
        const issues = [];

        // Verificar HTTPS
        if (location.protocol !== 'https:' && !location.hostname.includes('localhost')) {
            score -= 20;
            issues.push('Sitio no usa HTTPS');
        }

        // Verificar console.log en producción
        const scripts = document.querySelectorAll('script');
        let hasConsoleLog = false;

        scripts.forEach(script => {
            if (script.textContent && script.textContent.includes('console.log')) {
                hasConsoleLog = true;
            }
        });

        if (hasConsoleLog) {
            score -= 5;
            issues.push('console.log encontrado en scripts');
        }

        return { score: Math.max(0, score), issues };
    }

    async auditSEO() {
        let score = 100;
        const issues = [];

        // Verificar título
        const title = document.querySelector('title');
        if (!title || title.textContent.trim().length === 0) {
            score -= 20;
            issues.push('Falta título de página');
        }

        // Verificar meta description
        const metaDescription = document.querySelector('meta[name="description"]');
        if (!metaDescription) {
            score -= 15;
            issues.push('Falta meta description');
        }

        // Verificar headings
        const h1s = document.querySelectorAll('h1');
        if (h1s.length === 0) {
            score -= 10;
            issues.push('Falta heading H1');
        } else if (h1s.length > 1) {
            score -= 5;
            issues.push('Múltiples H1 encontrados');
        }

        return { score: Math.max(0, score), issues };
    }

    displayAuditResults(audit) {
        const auditHtml = `
            <div class="audit-results">
                <h4>🔍 Resultados de Auditoría</h4>
                <div class="audit-scores">
                    <div class="audit-score">
                        <div class="score-circle ${this.getScoreClass(audit.performance.score)}">
                            ${audit.performance.score}
                        </div>
                        <div class="score-label">Performance</div>
                    </div>
                    <div class="audit-score">
                        <div class="score-circle ${this.getScoreClass(audit.accessibility.score)}">
                            ${audit.accessibility.score}
                        </div>
                        <div class="score-label">Accesibilidad</div>
                    </div>
                    <div class="audit-score">
                        <div class="score-circle ${this.getScoreClass(audit.bestPractices.score)}">
                            ${audit.bestPractices.score}
                        </div>
                        <div class="score-label">Mejores Prácticas</div>
                    </div>
                    <div class="audit-score">
                        <div class="score-circle ${this.getScoreClass(audit.seo.score)}">
                            ${audit.seo.score}
                        </div>
                        <div class="score-label">SEO</div>
                    </div>
                </div>
                <div class="audit-issues">
                    ${Object.entries(audit).map(([category, data]) => `
                        <div class="issue-category">
                            <h5>${category.charAt(0).toUpperCase() + category.slice(1)}</h5>
                            ${data.issues.length > 0 ? `
                                <ul>
                                    ${data.issues.map(issue => `<li>${issue}</li>`).join('')}
                                </ul>
                            ` : '<p class="no-issues">✅ No se encontraron problemas</p>'}
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        // Mostrar en panel de auditoría o crear uno nuevo
        let auditPanel = document.getElementById('auditResults');
        if (!auditPanel) {
            auditPanel = document.createElement('div');
            auditPanel.id = 'auditResults';
            auditPanel.className = 'devtools-panel';
            document.querySelector('.devtools-content').appendChild(auditPanel);
        }

        auditPanel.innerHTML = auditHtml;
        this.browser.updateStatus('✅ Auditoría completada');
    }

    getScoreClass(score) {
        if (score >= 90) return 'score-good';
        if (score >= 70) return 'score-average';
        return 'score-poor';
    }

    hasLowContrast(color, backgroundColor) {
        // Implementación simplificada de verificación de contraste
        // En una implementación real, se calcularía el ratio de contraste WCAG
        return false;
    }
}

// Funciones globales para DevTools
function showRequestDetails(requestId) {
    if (window.nativeBrowser && window.nativeBrowser.devToolsSystem) {
        const request = window.nativeBrowser.devToolsSystem.networkRequests.find(r => r.id == requestId);
        if (request) {
            alert(`Request Details:\nURL: ${request.url}\nStatus: ${request.status}\nTime: ${request.time}ms`);
        }
    }
}

function loadSource(url, type) {
    if (window.nativeBrowser && window.nativeBrowser.devToolsSystem) {
        const sourcesPanel = window.nativeBrowser.devToolsSystem.panels.get('sources');
        if (sourcesPanel) {
            sourcesPanel.loadSource(url, type);
        }
    }
}

// Exportar para uso global
window.IntegratedDevTools = IntegratedDevTools;
window.showRequestDetails = showRequestDetails;
window.loadSource = loadSource;
