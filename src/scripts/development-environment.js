/**
 * Development Environment Integration
 * Local server manager, hot reload, testing tools, and development utilities
 */

class DevelopmentEnvironment {
    constructor(browser) {
        this.browser = browser;
        this.localServers = new Map();
        this.hotReloadEnabled = false;
        this.testingTools = null;
        this.responsiveDesignTester = null;
        this.accessibilityChecker = null;
        this.seoAnalyzer = null;
        this.codeMinifier = null;
        this.isOpen = false;
    }

    async init() {
        console.log('🏗️ Inicializando Entorno de Desarrollo...');
        
        this.createDevelopmentUI();
        this.initializeComponents();
        this.setupEventListeners();
        this.setupHotReload();
        
        console.log('✅ Entorno de Desarrollo iniciado');
    }

    createDevelopmentUI() {
        const devEnvContainer = document.createElement('div');
        devEnvContainer.id = 'developmentEnvironment';
        devEnvContainer.className = 'development-environment';
        devEnvContainer.innerHTML = `
            <div class="dev-env-header">
                <div class="dev-env-tabs">
                    <div class="dev-env-tab active" data-panel="servers">
                        <span class="tab-icon">🖥️</span>
                        <span class="tab-name">Local Servers</span>
                    </div>
                    <div class="dev-env-tab" data-panel="testing">
                        <span class="tab-icon">🧪</span>
                        <span class="tab-name">Testing</span>
                    </div>
                    <div class="dev-env-tab" data-panel="responsive">
                        <span class="tab-icon">📱</span>
                        <span class="tab-name">Responsive</span>
                    </div>
                    <div class="dev-env-tab" data-panel="accessibility">
                        <span class="tab-icon">♿</span>
                        <span class="tab-name">A11y</span>
                    </div>
                    <div class="dev-env-tab" data-panel="seo">
                        <span class="tab-icon">🔍</span>
                        <span class="tab-name">SEO</span>
                    </div>
                    <div class="dev-env-tab" data-panel="optimization">
                        <span class="tab-icon">⚡</span>
                        <span class="tab-name">Optimization</span>
                    </div>
                </div>
                <div class="dev-env-controls">
                    <button class="dev-env-btn" id="hotReloadToggle" title="Hot Reload">🔥</button>
                    <button class="dev-env-btn" id="refreshDevEnv" title="Refresh">🔄</button>
                    <button class="dev-env-btn" id="closeDevEnv" title="Close">✖️</button>
                </div>
            </div>
            <div class="dev-env-content">
                <!-- Local Servers Panel -->
                <div class="dev-env-panel active" id="serversPanel">
                    <div class="servers-toolbar">
                        <button class="server-btn" id="addServer">➕ Add Server</button>
                        <button class="server-btn" id="startAllServers">▶️ Start All</button>
                        <button class="server-btn" id="stopAllServers">⏹️ Stop All</button>
                        <button class="server-btn" id="refreshServers">🔄 Refresh</button>
                    </div>
                    <div class="servers-content">
                        <div class="servers-list" id="serversList">
                            <div class="server-item template" style="display: none;">
                                <div class="server-info">
                                    <div class="server-name">Server Name</div>
                                    <div class="server-details">
                                        <span class="server-port">Port: 3000</span>
                                        <span class="server-status">Status: Stopped</span>
                                    </div>
                                </div>
                                <div class="server-controls">
                                    <button class="server-control-btn start">▶️</button>
                                    <button class="server-control-btn stop">⏹️</button>
                                    <button class="server-control-btn open">🌐</button>
                                    <button class="server-control-btn edit">✏️</button>
                                    <button class="server-control-btn delete">🗑️</button>
                                </div>
                            </div>
                        </div>
                        <div class="server-logs" id="serverLogs">
                            <div class="logs-header">
                                <h4>Server Logs</h4>
                                <button class="clear-logs">🗑️ Clear</button>
                            </div>
                            <div class="logs-content" id="logsContent"></div>
                        </div>
                    </div>
                </div>

                <!-- Testing Panel -->
                <div class="dev-env-panel" id="testingPanel">
                    <div class="testing-toolbar">
                        <select id="testFramework">
                            <option value="jest">Jest</option>
                            <option value="mocha">Mocha</option>
                            <option value="jasmine">Jasmine</option>
                            <option value="cypress">Cypress</option>
                            <option value="playwright">Playwright</option>
                        </select>
                        <button class="test-btn" id="runTests">▶️ Run Tests</button>
                        <button class="test-btn" id="runE2ETests">🎭 E2E Tests</button>
                        <button class="test-btn" id="generateTestReport">📊 Report</button>
                    </div>
                    <div class="testing-content">
                        <div class="test-suites">
                            <h4>Test Suites</h4>
                            <div class="test-suite-list" id="testSuiteList"></div>
                        </div>
                        <div class="test-results">
                            <h4>Test Results</h4>
                            <div class="test-results-summary" id="testResultsSummary"></div>
                            <div class="test-results-details" id="testResultsDetails"></div>
                        </div>
                    </div>
                </div>

                <!-- Responsive Design Panel -->
                <div class="dev-env-panel" id="responsivePanel">
                    <div class="responsive-toolbar">
                        <select id="devicePreset">
                            <option value="custom">Custom</option>
                            <option value="mobile">Mobile (375x667)</option>
                            <option value="tablet">Tablet (768x1024)</option>
                            <option value="desktop">Desktop (1920x1080)</option>
                            <option value="iphone12">iPhone 12 (390x844)</option>
                            <option value="ipadpro">iPad Pro (1024x1366)</option>
                        </select>
                        <input type="number" id="customWidth" placeholder="Width" value="1200">
                        <input type="number" id="customHeight" placeholder="Height" value="800">
                        <button class="responsive-btn" id="applyDimensions">📐 Apply</button>
                        <button class="responsive-btn" id="rotateDevice">🔄 Rotate</button>
                        <button class="responsive-btn" id="takeScreenshot">📸 Screenshot</button>
                    </div>
                    <div class="responsive-content">
                        <div class="device-frames">
                            <div class="device-frame" id="deviceFrame">
                                <div class="device-screen" id="deviceScreen">
                                    <iframe id="responsivePreview" src="about:blank"></iframe>
                                </div>
                            </div>
                        </div>
                        <div class="responsive-info">
                            <div class="viewport-info">
                                <h4>Viewport Info</h4>
                                <div id="viewportDetails"></div>
                            </div>
                            <div class="breakpoints-info">
                                <h4>CSS Breakpoints</h4>
                                <div id="breakpointsDetails"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Accessibility Panel -->
                <div class="dev-env-panel" id="accessibilityPanel">
                    <div class="a11y-toolbar">
                        <button class="a11y-btn" id="runA11yAudit">🔍 Run Audit</button>
                        <button class="a11y-btn" id="checkContrast">🎨 Contrast</button>
                        <button class="a11y-btn" id="checkKeyboard">⌨️ Keyboard</button>
                        <button class="a11y-btn" id="checkScreenReader">🔊 Screen Reader</button>
                        <button class="a11y-btn" id="generateA11yReport">📋 Report</button>
                    </div>
                    <div class="a11y-content">
                        <div class="a11y-summary">
                            <h4>Accessibility Summary</h4>
                            <div class="a11y-score" id="a11yScore">
                                <div class="score-circle">
                                    <span class="score-value">--</span>
                                </div>
                                <div class="score-details">
                                    <div class="score-label">Accessibility Score</div>
                                    <div class="score-issues" id="scoreIssues">Run audit to see results</div>
                                </div>
                            </div>
                        </div>
                        <div class="a11y-issues">
                            <h4>Issues Found</h4>
                            <div class="issues-list" id="a11yIssuesList"></div>
                        </div>
                        <div class="a11y-recommendations">
                            <h4>Recommendations</h4>
                            <div class="recommendations-list" id="a11yRecommendations"></div>
                        </div>
                    </div>
                </div>

                <!-- SEO Panel -->
                <div class="dev-env-panel" id="seoPanel">
                    <div class="seo-toolbar">
                        <button class="seo-btn" id="runSEOAudit">🔍 SEO Audit</button>
                        <button class="seo-btn" id="checkMetaTags">🏷️ Meta Tags</button>
                        <button class="seo-btn" id="checkStructuredData">📊 Schema</button>
                        <button class="seo-btn" id="checkPerformance">⚡ Performance</button>
                        <button class="seo-btn" id="generateSEOReport">📋 Report</button>
                    </div>
                    <div class="seo-content">
                        <div class="seo-summary">
                            <h4>SEO Summary</h4>
                            <div class="seo-score" id="seoScore">
                                <div class="score-circle">
                                    <span class="score-value">--</span>
                                </div>
                                <div class="score-details">
                                    <div class="score-label">SEO Score</div>
                                    <div class="score-issues" id="seoScoreIssues">Run audit to see results</div>
                                </div>
                            </div>
                        </div>
                        <div class="seo-checks">
                            <h4>SEO Checks</h4>
                            <div class="checks-list" id="seoChecksList"></div>
                        </div>
                        <div class="seo-suggestions">
                            <h4>Suggestions</h4>
                            <div class="suggestions-list" id="seoSuggestions"></div>
                        </div>
                    </div>
                </div>

                <!-- Optimization Panel -->
                <div class="dev-env-panel" id="optimizationPanel">
                    <div class="optimization-toolbar">
                        <select id="optimizationType">
                            <option value="css">CSS Minification</option>
                            <option value="js">JavaScript Minification</option>
                            <option value="html">HTML Minification</option>
                            <option value="images">Image Optimization</option>
                        </select>
                        <button class="opt-btn" id="optimizeCode">⚡ Optimize</button>
                        <button class="opt-btn" id="bundleAssets">📦 Bundle</button>
                        <button class="opt-btn" id="analyzeBundle">📊 Analyze</button>
                    </div>
                    <div class="optimization-content">
                        <div class="optimization-input">
                            <h4>Input Code</h4>
                            <textarea id="optimizationInput" placeholder="Paste your code here..."></textarea>
                        </div>
                        <div class="optimization-output">
                            <h4>Optimized Output</h4>
                            <textarea id="optimizationOutput" readonly></textarea>
                            <div class="optimization-stats" id="optimizationStats"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Insert after programming utilities
        const programmingUtilities = document.getElementById('programmingUtilities');
        if (programmingUtilities) {
            programmingUtilities.parentNode.insertBefore(devEnvContainer, programmingUtilities.nextSibling);
        } else {
            document.body.appendChild(devEnvContainer);
        }
    }

    initializeComponents() {
        this.testingTools = new TestingTools(this);
        this.responsiveDesignTester = new ResponsiveDesignTester(this);
        this.accessibilityChecker = new AccessibilityChecker(this);
        this.seoAnalyzer = new SEOAnalyzer(this);
        this.codeMinifier = new CodeMinifier(this);
        
        // Initialize sample servers
        this.addSampleServers();
    }

    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.dev-env-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.switchPanel(tab.dataset.panel);
            });
        });
        
        // Control buttons
        document.getElementById('closeDevEnv').addEventListener('click', () => {
            this.close();
        });
        
        document.getElementById('hotReloadToggle').addEventListener('click', () => {
            this.toggleHotReload();
        });
        
        // Server management
        document.getElementById('addServer').addEventListener('click', () => {
            this.showAddServerDialog();
        });
        
        document.getElementById('startAllServers').addEventListener('click', () => {
            this.startAllServers();
        });
        
        document.getElementById('stopAllServers').addEventListener('click', () => {
            this.stopAllServers();
        });
    }

    setupHotReload() {
        if (this.hotReloadEnabled) {
            // Setup file watching for hot reload
            this.setupFileWatcher();
        }
    }

    setupFileWatcher() {
        // In a real implementation, this would use file system APIs
        // For now, we'll simulate with periodic checks
        if (this.fileWatcherInterval) {
            clearInterval(this.fileWatcherInterval);
        }
        
        this.fileWatcherInterval = setInterval(() => {
            this.checkForFileChanges();
        }, 1000);
    }

    checkForFileChanges() {
        // Simulate file change detection
        // In a real implementation, this would check file modification times
        if (Math.random() < 0.01) { // 1% chance to simulate a change
            this.triggerHotReload();
        }
    }

    triggerHotReload() {
        console.log('🔥 Hot reload triggered - reloading page...');
        this.browser.refresh();
        this.browser.updateStatus('Hot reload: Page reloaded');
    }

    addSampleServers() {
        const sampleServers = [
            {
                id: 'dev-server',
                name: 'Development Server',
                port: 3000,
                command: 'npm run dev',
                directory: './project',
                status: 'stopped'
            },
            {
                id: 'api-server',
                name: 'API Server',
                port: 8080,
                command: 'node server.js',
                directory: './api',
                status: 'stopped'
            },
            {
                id: 'static-server',
                name: 'Static Files',
                port: 8000,
                command: 'python -m http.server 8000',
                directory: './dist',
                status: 'stopped'
            }
        ];
        
        sampleServers.forEach(server => {
            this.localServers.set(server.id, server);
        });
        
        this.renderServersList();
    }

    renderServersList() {
        const serversList = document.getElementById('serversList');
        const template = serversList.querySelector('.template');
        
        // Clear existing servers (except template)
        serversList.querySelectorAll('.server-item:not(.template)').forEach(item => {
            item.remove();
        });
        
        // Render servers
        this.localServers.forEach(server => {
            const serverItem = template.cloneNode(true);
            serverItem.classList.remove('template');
            serverItem.style.display = 'flex';
            serverItem.dataset.serverId = server.id;
            
            serverItem.querySelector('.server-name').textContent = server.name;
            serverItem.querySelector('.server-port').textContent = `Port: ${server.port}`;
            serverItem.querySelector('.server-status').textContent = `Status: ${server.status}`;
            serverItem.querySelector('.server-status').className = `server-status ${server.status}`;
            
            // Setup server controls
            this.setupServerControls(serverItem, server);
            
            serversList.appendChild(serverItem);
        });
    }

    setupServerControls(serverItem, server) {
        const startBtn = serverItem.querySelector('.start');
        const stopBtn = serverItem.querySelector('.stop');
        const openBtn = serverItem.querySelector('.open');
        const editBtn = serverItem.querySelector('.edit');
        const deleteBtn = serverItem.querySelector('.delete');
        
        startBtn.addEventListener('click', () => this.startServer(server.id));
        stopBtn.addEventListener('click', () => this.stopServer(server.id));
        openBtn.addEventListener('click', () => this.openServer(server.id));
        editBtn.addEventListener('click', () => this.editServer(server.id));
        deleteBtn.addEventListener('click', () => this.deleteServer(server.id));
    }

    async startServer(serverId) {
        const server = this.localServers.get(serverId);
        if (!server) return;
        
        try {
            // Simulate server start
            server.status = 'starting';
            this.renderServersList();
            this.logServerMessage(serverId, `Starting ${server.name}...`);
            
            // Simulate startup time
            setTimeout(() => {
                server.status = 'running';
                server.pid = Math.floor(Math.random() * 10000) + 1000;
                this.renderServersList();
                this.logServerMessage(serverId, `${server.name} started on port ${server.port}`);
                this.browser.updateStatus(`Server started: ${server.name}`);
            }, 2000);
            
        } catch (error) {
            server.status = 'error';
            this.renderServersList();
            this.logServerMessage(serverId, `Error starting ${server.name}: ${error.message}`);
        }
    }

    async stopServer(serverId) {
        const server = this.localServers.get(serverId);
        if (!server) return;
        
        server.status = 'stopped';
        delete server.pid;
        this.renderServersList();
        this.logServerMessage(serverId, `${server.name} stopped`);
        this.browser.updateStatus(`Server stopped: ${server.name}`);
    }

    openServer(serverId) {
        const server = this.localServers.get(serverId);
        if (!server || server.status !== 'running') return;
        
        const url = `http://localhost:${server.port}`;
        this.browser.createNewTab(url);
    }

    logServerMessage(serverId, message) {
        const logsContent = document.getElementById('logsContent');
        const logEntry = document.createElement('div');
        logEntry.className = 'log-entry';
        logEntry.innerHTML = `
            <span class="log-timestamp">${new Date().toLocaleTimeString()}</span>
            <span class="log-server">[${serverId}]</span>
            <span class="log-message">${message}</span>
        `;
        logsContent.appendChild(logEntry);
        logsContent.scrollTop = logsContent.scrollHeight;
    }

    showAddServerDialog() {
        const dialog = document.createElement('div');
        dialog.className = 'add-server-dialog';
        dialog.innerHTML = `
            <div class="dialog-overlay">
                <div class="dialog-content">
                    <div class="dialog-header">
                        <h3>➕ Add Local Server</h3>
                        <button class="dialog-close">×</button>
                    </div>
                    <div class="server-form">
                        <div class="form-group">
                            <label>Server Name:</label>
                            <input type="text" id="serverName" placeholder="My Server">
                        </div>
                        <div class="form-group">
                            <label>Port:</label>
                            <input type="number" id="serverPort" placeholder="3000" min="1" max="65535">
                        </div>
                        <div class="form-group">
                            <label>Command:</label>
                            <input type="text" id="serverCommand" placeholder="npm start">
                        </div>
                        <div class="form-group">
                            <label>Directory:</label>
                            <input type="text" id="serverDirectory" placeholder="./project">
                        </div>
                        <div class="form-actions">
                            <button class="btn-cancel" id="cancelServer">Cancel</button>
                            <button class="btn-add" id="addServerConfirm">Add Server</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(dialog);
        
        // Event listeners
        dialog.querySelector('.dialog-close').addEventListener('click', () => {
            document.body.removeChild(dialog);
        });
        
        dialog.querySelector('#cancelServer').addEventListener('click', () => {
            document.body.removeChild(dialog);
        });
        
        dialog.querySelector('#addServerConfirm').addEventListener('click', () => {
            const name = dialog.querySelector('#serverName').value.trim();
            const port = parseInt(dialog.querySelector('#serverPort').value);
            const command = dialog.querySelector('#serverCommand').value.trim();
            const directory = dialog.querySelector('#serverDirectory').value.trim();
            
            if (name && port && command) {
                const serverId = name.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now();
                this.localServers.set(serverId, {
                    id: serverId,
                    name,
                    port,
                    command,
                    directory: directory || './',
                    status: 'stopped'
                });
                
                this.renderServersList();
                this.browser.updateStatus(`Server added: ${name}`);
                document.body.removeChild(dialog);
            } else {
                alert('Please fill in all required fields');
            }
        });
    }

    switchPanel(panelName) {
        // Deactivate current panel
        document.querySelectorAll('.dev-env-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelectorAll('.dev-env-panel').forEach(panel => {
            panel.classList.remove('active');
        });
        
        // Activate new panel
        document.querySelector(`[data-panel="${panelName}"]`).classList.add('active');
        document.getElementById(`${panelName}Panel`).classList.add('active');
        
        this.activePanel = panelName;
    }

    toggleHotReload() {
        this.hotReloadEnabled = !this.hotReloadEnabled;
        const button = document.getElementById('hotReloadToggle');
        
        if (this.hotReloadEnabled) {
            button.classList.add('active');
            button.title = 'Hot Reload: ON';
            this.setupFileWatcher();
            this.browser.updateStatus('Hot reload enabled');
        } else {
            button.classList.remove('active');
            button.title = 'Hot Reload: OFF';
            if (this.fileWatcherInterval) {
                clearInterval(this.fileWatcherInterval);
            }
            this.browser.updateStatus('Hot reload disabled');
        }
    }

    toggle() {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    }

    open() {
        const devEnv = document.getElementById('developmentEnvironment');
        if (devEnv) {
            devEnv.classList.add('open');
            this.isOpen = true;
            this.browser.updateStatus('Development Environment opened');
        }
    }

    close() {
        const devEnv = document.getElementById('developmentEnvironment');
        if (devEnv) {
            devEnv.classList.remove('open');
            this.isOpen = false;
            this.browser.updateStatus('Development Environment closed');
        }
    }

    startAllServers() {
        this.localServers.forEach((server, serverId) => {
            if (server.status === 'stopped') {
                this.startServer(serverId);
            }
        });
    }

    stopAllServers() {
        this.localServers.forEach((server, serverId) => {
            if (server.status === 'running') {
                this.stopServer(serverId);
            }
        });
    }

    getStats() {
        return {
            isOpen: this.isOpen,
            hotReloadEnabled: this.hotReloadEnabled,
            totalServers: this.localServers.size,
            runningServers: Array.from(this.localServers.values()).filter(s => s.status === 'running').length,
            activePanel: this.activePanel
        };
    }
}

// Export for global use
window.DevelopmentEnvironment = DevelopmentEnvironment;
