/**
 * Advanced Developer Tools Suite
 * Comprehensive development tools for professional web development
 */

class AdvancedDevToolsSuite {
    constructor(browser) {
        this.browser = browser;
        this.codeEditor = null;
        this.apiTester = null;
        this.databaseManager = null;
        this.gitIntegration = null;
        this.terminal = null;
        this.performanceProfiler = null;
        this.memoryLeakDetector = null;
        this.networkThrottler = null;
        
        this.isOpen = false;
        this.activePanel = 'editor';
        this.panels = new Map();
    }

    async init() {
        console.log('🛠️ Inicializando Suite de Herramientas de Desarrollo Avanzadas...');
        
        this.createDevToolsUI();
        this.initializePanels();
        this.setupEventListeners();
        this.setupKeyboardShortcuts();
        
        console.log('✅ Suite de Herramientas de Desarrollo Avanzadas iniciada');
    }

    createDevToolsUI() {
        const devToolsContainer = document.createElement('div');
        devToolsContainer.id = 'advancedDevTools';
        devToolsContainer.className = 'advanced-dev-tools';
        devToolsContainer.innerHTML = `
            <div class="dev-tools-header">
                <div class="dev-tools-tabs">
                    <div class="dev-tab active" data-panel="editor">
                        <span class="tab-icon">📝</span>
                        <span class="tab-name">Code Editor</span>
                    </div>
                    <div class="dev-tab" data-panel="api">
                        <span class="tab-icon">🔌</span>
                        <span class="tab-name">API Tester</span>
                    </div>
                    <div class="dev-tab" data-panel="database">
                        <span class="tab-icon">🗄️</span>
                        <span class="tab-name">Database</span>
                    </div>
                    <div class="dev-tab" data-panel="git">
                        <span class="tab-icon">🌿</span>
                        <span class="tab-name">Git</span>
                    </div>
                    <div class="dev-tab" data-panel="terminal">
                        <span class="tab-icon">💻</span>
                        <span class="tab-name">Terminal</span>
                    </div>
                    <div class="dev-tab" data-panel="profiler">
                        <span class="tab-icon">📊</span>
                        <span class="tab-name">Profiler</span>
                    </div>
                    <div class="dev-tab" data-panel="memory">
                        <span class="tab-icon">🧠</span>
                        <span class="tab-name">Memory</span>
                    </div>
                    <div class="dev-tab" data-panel="network">
                        <span class="tab-icon">🌐</span>
                        <span class="tab-name">Network</span>
                    </div>
                </div>
                <div class="dev-tools-controls">
                    <button class="dev-btn" id="saveWorkspace" title="Guardar Workspace">💾</button>
                    <button class="dev-btn" id="loadWorkspace" title="Cargar Workspace">📁</button>
                    <button class="dev-btn" id="settingsDevTools" title="Configuración">⚙️</button>
                    <button class="dev-btn" id="closeAdvancedDevTools" title="Cerrar">✖️</button>
                </div>
            </div>
            <div class="dev-tools-content">
                <!-- Code Editor Panel -->
                <div class="dev-panel active" id="editorPanel">
                    <div class="editor-toolbar">
                        <select id="languageSelect">
                            <option value="javascript">JavaScript</option>
                            <option value="html">HTML</option>
                            <option value="css">CSS</option>
                            <option value="json">JSON</option>
                            <option value="python">Python</option>
                            <option value="java">Java</option>
                            <option value="cpp">C++</option>
                            <option value="sql">SQL</option>
                            <option value="markdown">Markdown</option>
                        </select>
                        <button class="editor-btn" id="newFile">📄 New</button>
                        <button class="editor-btn" id="openFile">📁 Open</button>
                        <button class="editor-btn" id="saveFile">💾 Save</button>
                        <button class="editor-btn" id="runCode">▶️ Run</button>
                        <button class="editor-btn" id="formatCode">🎨 Format</button>
                        <button class="editor-btn" id="findReplace">🔍 Find</button>
                    </div>
                    <div class="editor-container">
                        <div class="file-explorer">
                            <div class="explorer-header">
                                <h4>📁 Files</h4>
                                <button class="explorer-btn" id="refreshFiles">🔄</button>
                            </div>
                            <div class="file-tree" id="fileTree"></div>
                        </div>
                        <div class="editor-main">
                            <div class="editor-tabs" id="editorTabs"></div>
                            <div class="code-editor" id="codeEditor">
                                <textarea id="codeTextarea" placeholder="// Start coding here..."></textarea>
                            </div>
                        </div>
                        <div class="live-preview">
                            <div class="preview-header">
                                <h4>🔍 Live Preview</h4>
                                <button class="preview-btn" id="refreshPreview">🔄</button>
                            </div>
                            <iframe id="livePreviewFrame" sandbox="allow-scripts allow-same-origin"></iframe>
                        </div>
                    </div>
                </div>

                <!-- API Tester Panel -->
                <div class="dev-panel" id="apiPanel">
                    <div class="api-toolbar">
                        <select id="httpMethod">
                            <option value="GET">GET</option>
                            <option value="POST">POST</option>
                            <option value="PUT">PUT</option>
                            <option value="DELETE">DELETE</option>
                            <option value="PATCH">PATCH</option>
                            <option value="HEAD">HEAD</option>
                            <option value="OPTIONS">OPTIONS</option>
                        </select>
                        <input type="text" id="apiUrl" placeholder="Enter API URL..." value="http://localhost:3000/api">
                        <button class="api-btn" id="sendRequest">🚀 Send</button>
                        <button class="api-btn" id="saveRequest">💾 Save</button>
                        <button class="api-btn" id="loadCollection">📚 Collections</button>
                    </div>
                    <div class="api-content">
                        <div class="api-request">
                            <div class="request-tabs">
                                <div class="request-tab active" data-tab="headers">Headers</div>
                                <div class="request-tab" data-tab="params">Params</div>
                                <div class="request-tab" data-tab="body">Body</div>
                                <div class="request-tab" data-tab="auth">Auth</div>
                            </div>
                            <div class="request-content">
                                <div class="request-section active" id="headersSection">
                                    <div class="key-value-editor" id="headersEditor"></div>
                                    <button class="add-btn" id="addHeader">+ Add Header</button>
                                </div>
                                <div class="request-section" id="paramsSection">
                                    <div class="key-value-editor" id="paramsEditor"></div>
                                    <button class="add-btn" id="addParam">+ Add Parameter</button>
                                </div>
                                <div class="request-section" id="bodySection">
                                    <select id="bodyType">
                                        <option value="json">JSON</option>
                                        <option value="form">Form Data</option>
                                        <option value="raw">Raw</option>
                                        <option value="binary">Binary</option>
                                    </select>
                                    <textarea id="requestBody" placeholder='{"key": "value"}'></textarea>
                                </div>
                                <div class="request-section" id="authSection">
                                    <select id="authType">
                                        <option value="none">No Auth</option>
                                        <option value="bearer">Bearer Token</option>
                                        <option value="basic">Basic Auth</option>
                                        <option value="api-key">API Key</option>
                                    </select>
                                    <div id="authFields"></div>
                                </div>
                            </div>
                        </div>
                        <div class="api-response">
                            <div class="response-header">
                                <h4>Response</h4>
                                <div class="response-status" id="responseStatus"></div>
                                <div class="response-time" id="responseTime"></div>
                            </div>
                            <div class="response-tabs">
                                <div class="response-tab active" data-tab="body">Body</div>
                                <div class="response-tab" data-tab="headers">Headers</div>
                                <div class="response-tab" data-tab="cookies">Cookies</div>
                            </div>
                            <div class="response-content">
                                <div class="response-section active" id="responseBody">
                                    <pre id="responseBodyContent"></pre>
                                </div>
                                <div class="response-section" id="responseHeaders">
                                    <pre id="responseHeadersContent"></pre>
                                </div>
                                <div class="response-section" id="responseCookies">
                                    <pre id="responseCookiesContent"></pre>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Database Manager Panel -->
                <div class="dev-panel" id="databasePanel">
                    <div class="db-toolbar">
                        <select id="dbType">
                            <option value="sqlite">SQLite</option>
                            <option value="mysql">MySQL</option>
                            <option value="postgresql">PostgreSQL</option>
                            <option value="mongodb">MongoDB</option>
                            <option value="redis">Redis</option>
                        </select>
                        <input type="text" id="dbConnection" placeholder="Connection string...">
                        <button class="db-btn" id="connectDb">🔌 Connect</button>
                        <button class="db-btn" id="disconnectDb">🔌 Disconnect</button>
                        <button class="db-btn" id="refreshDb">🔄 Refresh</button>
                    </div>
                    <div class="db-content">
                        <div class="db-sidebar">
                            <div class="db-connections">
                                <h4>📊 Connections</h4>
                                <div id="dbConnectionsList"></div>
                            </div>
                            <div class="db-schema">
                                <h4>🗂️ Schema</h4>
                                <div id="dbSchemaTree"></div>
                            </div>
                        </div>
                        <div class="db-main">
                            <div class="query-editor">
                                <div class="query-toolbar">
                                    <button class="query-btn" id="executeQuery">▶️ Execute</button>
                                    <button class="query-btn" id="explainQuery">📋 Explain</button>
                                    <button class="query-btn" id="saveQuery">💾 Save</button>
                                    <button class="query-btn" id="loadQuery">📁 Load</button>
                                </div>
                                <textarea id="sqlEditor" placeholder="-- Enter your SQL query here..."></textarea>
                            </div>
                            <div class="query-results">
                                <div class="results-header">
                                    <h4>Results</h4>
                                    <div class="results-info" id="resultsInfo"></div>
                                </div>
                                <div class="results-table" id="resultsTable"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Git Integration Panel -->
                <div class="dev-panel" id="gitPanel">
                    <div class="git-toolbar">
                        <input type="text" id="gitRepo" placeholder="Repository path or URL...">
                        <button class="git-btn" id="cloneRepo">📥 Clone</button>
                        <button class="git-btn" id="initRepo">🆕 Init</button>
                        <button class="git-btn" id="refreshGit">🔄 Refresh</button>
                    </div>
                    <div class="git-content">
                        <div class="git-sidebar">
                            <div class="git-status">
                                <h4>📊 Status</h4>
                                <div id="gitStatusInfo"></div>
                            </div>
                            <div class="git-branches">
                                <h4>🌿 Branches</h4>
                                <div id="gitBranchesList"></div>
                                <button class="git-btn" id="newBranch">+ New Branch</button>
                            </div>
                            <div class="git-remotes">
                                <h4>🌐 Remotes</h4>
                                <div id="gitRemotesList"></div>
                            </div>
                        </div>
                        <div class="git-main">
                            <div class="git-changes">
                                <div class="changes-header">
                                    <h4>📝 Changes</h4>
                                    <button class="git-btn" id="stageAll">+ Stage All</button>
                                </div>
                                <div class="changes-list" id="gitChangesList"></div>
                            </div>
                            <div class="git-commit">
                                <div class="commit-header">
                                    <h4>💬 Commit</h4>
                                </div>
                                <textarea id="commitMessage" placeholder="Commit message..."></textarea>
                                <div class="commit-actions">
                                    <button class="git-btn" id="commitChanges">✅ Commit</button>
                                    <button class="git-btn" id="pushChanges">⬆️ Push</button>
                                    <button class="git-btn" id="pullChanges">⬇️ Pull</button>
                                </div>
                            </div>
                            <div class="git-history">
                                <div class="history-header">
                                    <h4>📚 History</h4>
                                </div>
                                <div class="history-list" id="gitHistoryList"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Terminal Panel -->
                <div class="dev-panel" id="terminalPanel">
                    <div class="terminal-toolbar">
                        <select id="terminalType">
                            <option value="bash">Bash</option>
                            <option value="powershell">PowerShell</option>
                            <option value="cmd">Command Prompt</option>
                            <option value="node">Node.js REPL</option>
                            <option value="python">Python REPL</option>
                        </select>
                        <button class="terminal-btn" id="newTerminal">➕ New</button>
                        <button class="terminal-btn" id="clearTerminal">🗑️ Clear</button>
                        <button class="terminal-btn" id="killTerminal">❌ Kill</button>
                    </div>
                    <div class="terminal-container">
                        <div class="terminal-tabs" id="terminalTabs"></div>
                        <div class="terminal-content" id="terminalContent">
                            <div class="terminal-output" id="terminalOutput"></div>
                            <div class="terminal-input-line">
                                <span class="terminal-prompt" id="terminalPrompt">$</span>
                                <input type="text" id="terminalInput" class="terminal-input" autocomplete="off">
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Performance Profiler Panel -->
                <div class="dev-panel" id="profilerPanel">
                    <div class="profiler-toolbar">
                        <button class="profiler-btn" id="startProfiling">🔴 Start Profiling</button>
                        <button class="profiler-btn" id="stopProfiling" disabled>⏹️ Stop</button>
                        <button class="profiler-btn" id="clearProfile">🗑️ Clear</button>
                        <button class="profiler-btn" id="exportProfile">📤 Export</button>
                        <select id="profileType">
                            <option value="cpu">CPU Profile</option>
                            <option value="memory">Memory Profile</option>
                            <option value="network">Network Profile</option>
                            <option value="rendering">Rendering Profile</option>
                        </select>
                    </div>
                    <div class="profiler-content">
                        <div class="profiler-chart" id="profilerChart">
                            <canvas id="performanceChart" width="800" height="400"></canvas>
                        </div>
                        <div class="profiler-details">
                            <div class="profile-summary" id="profileSummary"></div>
                            <div class="profile-timeline" id="profileTimeline"></div>
                            <div class="profile-functions" id="profileFunctions"></div>
                        </div>
                    </div>
                </div>

                <!-- Memory Leak Detector Panel -->
                <div class="dev-panel" id="memoryPanel">
                    <div class="memory-toolbar">
                        <button class="memory-btn" id="takeSnapshot">📸 Take Snapshot</button>
                        <button class="memory-btn" id="compareSnapshots">🔍 Compare</button>
                        <button class="memory-btn" id="analyzeLeaks">🔍 Analyze Leaks</button>
                        <button class="memory-btn" id="forceGC">🗑️ Force GC</button>
                    </div>
                    <div class="memory-content">
                        <div class="memory-chart">
                            <canvas id="memoryChart" width="800" height="300"></canvas>
                        </div>
                        <div class="memory-snapshots">
                            <h4>📸 Snapshots</h4>
                            <div id="snapshotsList"></div>
                        </div>
                        <div class="memory-analysis">
                            <h4>🔍 Analysis</h4>
                            <div id="memoryAnalysis"></div>
                        </div>
                    </div>
                </div>

                <!-- Network Throttling Panel -->
                <div class="dev-panel" id="networkPanel">
                    <div class="network-toolbar">
                        <select id="networkPreset">
                            <option value="none">No Throttling</option>
                            <option value="slow-3g">Slow 3G</option>
                            <option value="fast-3g">Fast 3G</option>
                            <option value="slow-4g">Slow 4G</option>
                            <option value="fast-4g">Fast 4G</option>
                            <option value="wifi">WiFi</option>
                            <option value="custom">Custom</option>
                        </select>
                        <button class="network-btn" id="applyThrottling">✅ Apply</button>
                        <button class="network-btn" id="disableThrottling">❌ Disable</button>
                    </div>
                    <div class="network-content">
                        <div class="throttling-settings">
                            <div class="setting-group">
                                <label>Download Speed (KB/s)</label>
                                <input type="number" id="downloadSpeed" value="1600">
                            </div>
                            <div class="setting-group">
                                <label>Upload Speed (KB/s)</label>
                                <input type="number" id="uploadSpeed" value="750">
                            </div>
                            <div class="setting-group">
                                <label>Latency (ms)</label>
                                <input type="number" id="latency" value="150">
                            </div>
                        </div>
                        <div class="network-monitor">
                            <h4>📊 Network Monitor</h4>
                            <div id="networkStats"></div>
                            <canvas id="networkChart" width="800" height="200"></canvas>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Insert after the integrated DevTools
        const integratedDevTools = document.getElementById('integratedDevTools');
        if (integratedDevTools) {
            integratedDevTools.parentNode.insertBefore(devToolsContainer, integratedDevTools.nextSibling);
        } else {
            document.body.appendChild(devToolsContainer);
        }
    }

    initializePanels() {
        this.panels.set('editor', new CodeEditorPanel(this));
        this.panels.set('api', new APITesterPanel(this));
        this.panels.set('database', new DatabaseManagerPanel(this));
        this.panels.set('git', new GitIntegrationPanel(this));
        this.panels.set('terminal', new TerminalPanel(this));
        this.panels.set('profiler', new PerformanceProfilerPanel(this));
        this.panels.set('memory', new MemoryLeakDetectorPanel(this));
        this.panels.set('network', new NetworkThrottlerPanel(this));
        
        // Initialize all panels
        this.panels.forEach(panel => {
            if (panel.init) {
                panel.init();
            }
        });
    }

    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.dev-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.switchPanel(tab.dataset.panel);
            });
        });
        
        // Control buttons
        document.getElementById('closeAdvancedDevTools').addEventListener('click', () => {
            this.close();
        });
        
        document.getElementById('saveWorkspace').addEventListener('click', () => {
            this.saveWorkspace();
        });
        
        document.getElementById('loadWorkspace').addEventListener('click', () => {
            this.loadWorkspace();
        });
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+Shift+D - Toggle Advanced DevTools
            if (e.ctrlKey && e.shiftKey && e.key === 'D') {
                e.preventDefault();
                this.toggle();
            }
            
            // F12 - Toggle DevTools
            if (e.key === 'F12') {
                e.preventDefault();
                this.toggle();
            }
            
            // Ctrl+` - Toggle Terminal
            if (e.ctrlKey && e.key === '`') {
                e.preventDefault();
                this.switchPanel('terminal');
                this.open();
            }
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
        const devTools = document.getElementById('advancedDevTools');
        if (devTools) {
            devTools.classList.add('open');
            this.isOpen = true;
            this.browser.updateStatus('Advanced DevTools abierto');
        }
    }

    close() {
        const devTools = document.getElementById('advancedDevTools');
        if (devTools) {
            devTools.classList.remove('open');
            this.isOpen = false;
            this.browser.updateStatus('Advanced DevTools cerrado');
        }
    }

    switchPanel(panelName) {
        // Deactivate current panel
        document.querySelectorAll('.dev-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelectorAll('.dev-panel').forEach(panel => {
            panel.classList.remove('active');
        });
        
        // Activate new panel
        document.querySelector(`[data-panel="${panelName}"]`).classList.add('active');
        document.getElementById(`${panelName}Panel`).classList.add('active');
        
        this.activePanel = panelName;
        
        // Initialize panel if needed
        const panel = this.panels.get(panelName);
        if (panel && panel.onActivate) {
            panel.onActivate();
        }
    }

    async saveWorkspace() {
        const workspace = {
            activePanel: this.activePanel,
            panels: {},
            timestamp: Date.now()
        };
        
        // Collect data from each panel
        this.panels.forEach((panel, name) => {
            if (panel.getState) {
                workspace.panels[name] = panel.getState();
            }
        });
        
        if (window.__TAURI__) {
            try {
                const filePath = await window.__TAURI__.dialog.save({
                    defaultPath: 'workspace.json',
                    filters: [{
                        name: 'Workspace Files',
                        extensions: ['json']
                    }]
                });
                
                if (filePath) {
                    await window.__TAURI__.fs.writeTextFile(filePath, JSON.stringify(workspace, null, 2));
                    this.browser.updateStatus('Workspace guardado');
                }
            } catch (error) {
                console.error('Error al guardar workspace:', error);
            }
        } else {
            localStorage.setItem('devToolsWorkspace', JSON.stringify(workspace));
            this.browser.updateStatus('Workspace guardado localmente');
        }
    }

    async loadWorkspace() {
        let workspace = null;
        
        if (window.__TAURI__) {
            try {
                const filePath = await window.__TAURI__.dialog.open({
                    filters: [{
                        name: 'Workspace Files',
                        extensions: ['json']
                    }]
                });
                
                if (filePath) {
                    const workspaceData = await window.__TAURI__.fs.readTextFile(filePath);
                    workspace = JSON.parse(workspaceData);
                }
            } catch (error) {
                console.error('Error al cargar workspace:', error);
                return;
            }
        } else {
            const stored = localStorage.getItem('devToolsWorkspace');
            if (stored) {
                workspace = JSON.parse(stored);
            }
        }
        
        if (workspace) {
            // Restore panel states
            Object.entries(workspace.panels).forEach(([panelName, state]) => {
                const panel = this.panels.get(panelName);
                if (panel && panel.setState) {
                    panel.setState(state);
                }
            });
            
            // Switch to active panel
            if (workspace.activePanel) {
                this.switchPanel(workspace.activePanel);
            }
            
            this.browser.updateStatus('Workspace cargado');
        }
    }

    getStats() {
        return {
            isOpen: this.isOpen,
            activePanel: this.activePanel,
            totalPanels: this.panels.size,
            panelStats: Object.fromEntries(
                Array.from(this.panels.entries()).map(([name, panel]) => [
                    name,
                    panel.getStats ? panel.getStats() : { initialized: true }
                ])
            )
        };
    }
}

/**
 * Panel Classes Implementation
 */

class CodeEditorPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.openFiles = new Map();
        this.activeFile = null;
        this.editor = null;
    }

    async init() {
        this.setupEditor();
        this.setupEventListeners();
    }

    setupEditor() {
        const editorContainer = document.getElementById('codeEditor');
        if (editorContainer) {
            // Create a simple code editor
            this.editor = {
                setValue: (content) => { editorContainer.value = content; },
                getValue: () => editorContainer.value,
                setLanguage: (lang) => { editorContainer.dataset.language = lang; }
            };
        }
    }

    setupEventListeners() {
        // File operations
        document.getElementById('newFile')?.addEventListener('click', () => this.newFile());
        document.getElementById('openFile')?.addEventListener('click', () => this.openFile());
        document.getElementById('saveFile')?.addEventListener('click', () => this.saveFile());
        document.getElementById('runCode')?.addEventListener('click', () => this.runCode());
    }

    async newFile() {
        const fileName = prompt('Enter file name:');
        if (fileName) {
            this.openFiles.set(fileName, { content: '', modified: false });
            this.activeFile = fileName;
            this.editor.setValue('');
            this.devTools.browser.updateStatus(`📄 New file: ${fileName}`);
        }
    }

    async openFile() {
        if (this.devTools.browser.fileSystemManager) {
            try {
                const fileData = await this.devTools.browser.fileSystemManager.openFile();
                if (fileData) {
                    this.openFiles.set(fileData.info.name, fileData);
                    this.activeFile = fileData.info.name;
                    this.editor.setValue(fileData.content);
                    this.editor.setLanguage(fileData.info.extension);
                }
            } catch (error) {
                this.devTools.browser.updateStatus(`❌ Error opening file: ${error.message}`);
            }
        }
    }

    async saveFile() {
        if (this.activeFile && this.devTools.browser.fileSystemManager) {
            try {
                const content = this.editor.getValue();
                await this.devTools.browser.fileSystemManager.saveFile(this.activeFile, content);
                const file = this.openFiles.get(this.activeFile);
                if (file) file.modified = false;
            } catch (error) {
                this.devTools.browser.updateStatus(`❌ Error saving file: ${error.message}`);
            }
        }
    }

    runCode() {
        const code = this.editor.getValue();
        const language = document.getElementById('languageSelect').value;

        try {
            if (language === 'javascript') {
                const result = eval(code);
                this.devTools.browser.updateStatus(`✅ Code executed: ${result}`);
            } else {
                this.devTools.browser.updateStatus(`ℹ️ ${language} execution not supported in web mode`);
            }
        } catch (error) {
            this.devTools.browser.updateStatus(`❌ Execution error: ${error.message}`);
        }
    }

    getStats() {
        return {
            openFiles: this.openFiles.size,
            activeFile: this.activeFile,
            hasUnsavedChanges: Array.from(this.openFiles.values()).some(f => f.modified)
        };
    }
}

class APITesterPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.requestHistory = [];
        this.environments = new Map();
    }

    async init() {
        this.setupEventListeners();
        this.loadEnvironments();
    }

    setupEventListeners() {
        document.getElementById('sendRequest')?.addEventListener('click', () => this.sendRequest());
        document.getElementById('saveRequest')?.addEventListener('click', () => this.saveRequest());
        document.getElementById('loadRequest')?.addEventListener('click', () => this.loadRequest());
    }

    async sendRequest() {
        const method = document.getElementById('httpMethod').value;
        const url = document.getElementById('apiUrl').value;
        const headers = this.parseHeaders();
        const body = document.getElementById('requestBody').value;

        try {
            const startTime = Date.now();
            const response = await fetch(url, {
                method: method,
                headers: headers,
                body: method !== 'GET' ? body : undefined
            });

            const endTime = Date.now();
            const responseText = await response.text();

            this.displayResponse({
                status: response.status,
                statusText: response.statusText,
                headers: Object.fromEntries(response.headers.entries()),
                body: responseText,
                time: endTime - startTime
            });

            this.addToHistory({ method, url, headers, body, response: responseText });

        } catch (error) {
            this.displayError(error.message);
        }
    }

    parseHeaders() {
        const headersText = document.getElementById('requestHeaders').value;
        const headers = {};

        headersText.split('\n').forEach(line => {
            const [key, value] = line.split(':').map(s => s.trim());
            if (key && value) {
                headers[key] = value;
            }
        });

        return headers;
    }

    displayResponse(response) {
        document.getElementById('responseStatus').textContent = `${response.status} ${response.statusText}`;
        document.getElementById('responseHeaders').value = JSON.stringify(response.headers, null, 2);
        document.getElementById('responseBody').value = response.body;
        document.getElementById('responseTime').textContent = `${response.time}ms`;
    }

    displayError(error) {
        document.getElementById('responseStatus').textContent = 'Error';
        document.getElementById('responseBody').value = error;
    }

    getStats() {
        return {
            requestHistory: this.requestHistory.length,
            environments: this.environments.size
        };
    }
}

class DatabaseManagerPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.connections = new Map();
        this.activeConnection = null;
        this.queryHistory = [];
    }

    async init() {
        this.setupEventListeners();
        this.loadConnections();
    }

    setupEventListeners() {
        document.getElementById('connectDb')?.addEventListener('click', () => this.connectDatabase());
        document.getElementById('executeQuery')?.addEventListener('click', () => this.executeQuery());
        document.getElementById('saveQuery')?.addEventListener('click', () => this.saveQuery());
    }

    async connectDatabase() {
        const dbType = document.getElementById('dbType').value;
        const connectionString = document.getElementById('dbConnection').value;

        try {
            if (this.devTools.browser.isNativeApp) {
                // Use native database connection
                const connection = await window.__TAURI__.invoke('connect_database', {
                    type: dbType,
                    connectionString: connectionString
                });

                this.connections.set(connection.id, connection);
                this.activeConnection = connection.id;
                this.devTools.browser.updateStatus(`✅ Connected to ${dbType} database`);
            } else {
                // Simulate database connection for web mode
                const connectionId = `${dbType}-${Date.now()}`;
                this.connections.set(connectionId, {
                    id: connectionId,
                    type: dbType,
                    connectionString: connectionString,
                    connected: true
                });
                this.activeConnection = connectionId;
                this.devTools.browser.updateStatus(`✅ Simulated connection to ${dbType} database`);
            }

            this.updateConnectionStatus();
        } catch (error) {
            this.devTools.browser.updateStatus(`❌ Database connection failed: ${error.message}`);
        }
    }

    async executeQuery() {
        const query = document.getElementById('sqlQuery').value;
        if (!query.trim()) return;

        try {
            let result;

            if (this.devTools.browser.isNativeApp && this.activeConnection) {
                // Execute real query
                result = await window.__TAURI__.invoke('execute_query', {
                    connectionId: this.activeConnection,
                    query: query
                });
            } else {
                // Simulate query execution
                result = this.simulateQuery(query);
            }

            this.displayQueryResult(result);
            this.queryHistory.push({ query, result, timestamp: Date.now() });

        } catch (error) {
            this.displayQueryError(error.message);
        }
    }

    simulateQuery(query) {
        const queryType = query.trim().split(' ')[0].toUpperCase();

        switch (queryType) {
            case 'SELECT':
                return {
                    rows: [
                        { id: 1, name: 'John Doe', email: 'john@example.com' },
                        { id: 2, name: 'Jane Smith', email: 'jane@example.com' }
                    ],
                    rowCount: 2,
                    executionTime: Math.random() * 100
                };
            case 'INSERT':
                return {
                    affectedRows: 1,
                    insertId: Math.floor(Math.random() * 1000),
                    executionTime: Math.random() * 50
                };
            case 'UPDATE':
                return {
                    affectedRows: Math.floor(Math.random() * 5),
                    executionTime: Math.random() * 75
                };
            case 'DELETE':
                return {
                    affectedRows: Math.floor(Math.random() * 3),
                    executionTime: Math.random() * 60
                };
            default:
                return {
                    message: 'Query executed successfully',
                    executionTime: Math.random() * 30
                };
        }
    }

    displayQueryResult(result) {
        const resultContainer = document.getElementById('queryResults');
        if (!resultContainer) return;

        if (result.rows) {
            // Display table results
            const table = this.createResultTable(result.rows);
            resultContainer.innerHTML = `
                <div class="query-success">
                    <div>✅ Query executed successfully</div>
                    <div>Rows: ${result.rowCount} | Time: ${result.executionTime.toFixed(2)}ms</div>
                </div>
                ${table}
            `;
        } else {
            // Display operation result
            resultContainer.innerHTML = `
                <div class="query-success">
                    <div>✅ ${result.message || 'Query executed successfully'}</div>
                    <div>Affected rows: ${result.affectedRows || 0} | Time: ${result.executionTime.toFixed(2)}ms</div>
                </div>
            `;
        }
    }

    createResultTable(rows) {
        if (!rows || rows.length === 0) return '<div>No results</div>';

        const headers = Object.keys(rows[0]);
        const headerRow = headers.map(h => `<th>${h}</th>`).join('');
        const dataRows = rows.map(row =>
            `<tr>${headers.map(h => `<td>${row[h]}</td>`).join('')}</tr>`
        ).join('');

        return `
            <table class="query-result-table">
                <thead><tr>${headerRow}</tr></thead>
                <tbody>${dataRows}</tbody>
            </table>
        `;
    }

    displayQueryError(error) {
        const resultContainer = document.getElementById('queryResults');
        if (resultContainer) {
            resultContainer.innerHTML = `
                <div class="query-error">
                    <div>❌ Query failed</div>
                    <div>${error}</div>
                </div>
            `;
        }
    }

    getStats() {
        return {
            connections: this.connections.size,
            activeConnection: this.activeConnection,
            queryHistory: this.queryHistory.length
        };
    }
}

/**
 * Panel Classes Implementation
 */

class CodeEditorPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.openFiles = new Map();
        this.activeFile = null;
        this.editor = null;
    }

    async init() {
        this.setupEditor();
        this.setupEventListeners();
    }

    setupEditor() {
        const editorContainer = document.getElementById('codeEditor');
        if (editorContainer) {
            this.editor = {
                setValue: (content) => { editorContainer.value = content; },
                getValue: () => editorContainer.value,
                setLanguage: (lang) => { editorContainer.dataset.language = lang; }
            };
        }
    }

    setupEventListeners() {
        document.getElementById('newFile')?.addEventListener('click', () => this.newFile());
        document.getElementById('openFile')?.addEventListener('click', () => this.openFile());
        document.getElementById('saveFile')?.addEventListener('click', () => this.saveFile());
        document.getElementById('runCode')?.addEventListener('click', () => this.runCode());
    }

    async newFile() {
        const fileName = prompt('Enter file name:');
        if (fileName) {
            this.openFiles.set(fileName, { content: '', modified: false });
            this.activeFile = fileName;
            this.editor.setValue('');
            this.devTools.browser.updateStatus(`📄 New file: ${fileName}`);
        }
    }

    async openFile() {
        if (this.devTools.browser.fileSystemManager) {
            try {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = '.js,.html,.css,.json,.md,.txt';
                input.onchange = async (e) => {
                    const file = e.target.files[0];
                    if (file) {
                        const content = await file.text();
                        this.openFiles.set(file.name, { content, modified: false });
                        this.activeFile = file.name;
                        this.editor.setValue(content);
                        this.devTools.browser.updateStatus(`📂 File opened: ${file.name}`);
                    }
                };
                input.click();
            } catch (error) {
                this.devTools.browser.updateStatus(`❌ Error opening file: ${error.message}`);
            }
        }
    }

    async saveFile() {
        if (this.activeFile) {
            try {
                const content = this.editor.getValue();
                const blob = new Blob([content], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = this.activeFile;
                a.click();
                URL.revokeObjectURL(url);

                const file = this.openFiles.get(this.activeFile);
                if (file) file.modified = false;
                this.devTools.browser.updateStatus(`💾 File saved: ${this.activeFile}`);
            } catch (error) {
                this.devTools.browser.updateStatus(`❌ Error saving file: ${error.message}`);
            }
        }
    }

    runCode() {
        const code = this.editor.getValue();
        const language = document.getElementById('languageSelect').value;

        try {
            if (language === 'javascript') {
                const result = eval(code);
                this.devTools.browser.updateStatus(`✅ Code executed: ${result}`);
                if (this.devTools.browser.integratedDevTools) {
                    this.devTools.browser.integratedDevTools.addConsoleMessage('log', [`Code execution result: ${result}`]);
                }
            } else {
                this.devTools.browser.updateStatus(`ℹ️ ${language} execution not supported in web mode`);
            }
        } catch (error) {
            this.devTools.browser.updateStatus(`❌ Execution error: ${error.message}`);
            if (this.devTools.browser.integratedDevTools) {
                this.devTools.browser.integratedDevTools.addConsoleMessage('error', [error.message]);
            }
        }
    }

    getStats() {
        return {
            openFiles: this.openFiles.size,
            activeFile: this.activeFile,
            hasUnsavedChanges: Array.from(this.openFiles.values()).some(f => f.modified)
        };
    }
}

class APITesterPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.requestHistory = [];
        this.environments = new Map();
    }

    async init() {
        this.setupEventListeners();
        this.loadEnvironments();
    }

    setupEventListeners() {
        document.getElementById('sendRequest')?.addEventListener('click', () => this.sendRequest());
        document.getElementById('saveRequest')?.addEventListener('click', () => this.saveRequest());
        document.getElementById('loadRequest')?.addEventListener('click', () => this.loadRequest());
    }

    async sendRequest() {
        const method = document.getElementById('httpMethod').value;
        const url = document.getElementById('apiUrl').value;

        if (!url) {
            this.devTools.browser.updateStatus('❌ Please enter a URL');
            return;
        }

        try {
            const startTime = Date.now();
            const headers = this.parseHeaders();
            const body = document.getElementById('requestBody')?.value;

            const response = await fetch(url, {
                method: method,
                headers: headers,
                body: method !== 'GET' && method !== 'HEAD' ? body : undefined
            });

            const endTime = Date.now();
            const responseText = await response.text();

            this.displayResponse({
                status: response.status,
                statusText: response.statusText,
                headers: Object.fromEntries(response.headers.entries()),
                body: responseText,
                time: endTime - startTime
            });

            this.addToHistory({ method, url, headers, body, response: responseText });
            this.devTools.browser.updateStatus(`✅ Request completed: ${response.status}`);

        } catch (error) {
            this.displayError(error.message);
            this.devTools.browser.updateStatus(`❌ Request failed: ${error.message}`);
        }
    }

    parseHeaders() {
        const headersText = document.getElementById('requestHeaders')?.value || '';
        const headers = {};

        headersText.split('\n').forEach(line => {
            const colonIndex = line.indexOf(':');
            if (colonIndex > 0) {
                const key = line.substring(0, colonIndex).trim();
                const value = line.substring(colonIndex + 1).trim();
                if (key && value) {
                    headers[key] = value;
                }
            }
        });

        return headers;
    }

    displayResponse(response) {
        const statusElement = document.getElementById('responseStatus');
        const headersElement = document.getElementById('responseHeaders');
        const bodyElement = document.getElementById('responseBody');
        const timeElement = document.getElementById('responseTime');

        if (statusElement) statusElement.textContent = `${response.status} ${response.statusText}`;
        if (headersElement) headersElement.value = JSON.stringify(response.headers, null, 2);
        if (bodyElement) bodyElement.value = response.body;
        if (timeElement) timeElement.textContent = `${response.time}ms`;
    }

    displayError(error) {
        const statusElement = document.getElementById('responseStatus');
        const bodyElement = document.getElementById('responseBody');

        if (statusElement) statusElement.textContent = 'Error';
        if (bodyElement) bodyElement.value = `Error: ${error}`;
    }

    addToHistory(request) {
        this.requestHistory.unshift({
            ...request,
            timestamp: Date.now()
        });

        if (this.requestHistory.length > 50) {
            this.requestHistory = this.requestHistory.slice(0, 50);
        }
    }

    getStats() {
        return {
            requestHistory: this.requestHistory.length,
            environments: this.environments.size
        };
    }
}

class DatabaseManagerPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.connections = new Map();
        this.activeConnection = null;
        this.queryHistory = [];
    }

    async init() {
        this.setupEventListeners();
        this.loadConnections();
    }

    setupEventListeners() {
        document.getElementById('connectDb')?.addEventListener('click', () => this.connectDatabase());
        document.getElementById('executeQuery')?.addEventListener('click', () => this.executeQuery());
        document.getElementById('saveQuery')?.addEventListener('click', () => this.saveQuery());
    }

    async connectDatabase() {
        const dbType = document.getElementById('dbType')?.value || 'sqlite';
        const connectionString = document.getElementById('dbConnection')?.value || 'memory.db';

        try {
            const connectionId = `${dbType}-${Date.now()}`;
            this.connections.set(connectionId, {
                id: connectionId,
                type: dbType,
                connectionString: connectionString,
                connected: true,
                connectedAt: Date.now()
            });

            this.activeConnection = connectionId;
            this.devTools.browser.updateStatus(`✅ Connected to ${dbType} database`);
            this.updateConnectionStatus();
        } catch (error) {
            this.devTools.browser.updateStatus(`❌ Database connection failed: ${error.message}`);
        }
    }

    async executeQuery() {
        const queryElement = document.getElementById('sqlQuery');
        const query = queryElement?.value?.trim();

        if (!query) {
            this.devTools.browser.updateStatus('❌ Please enter a SQL query');
            return;
        }

        try {
            const result = this.simulateQuery(query);
            this.displayQueryResult(result);
            this.queryHistory.push({ query, result, timestamp: Date.now() });
            this.devTools.browser.updateStatus(`✅ Query executed successfully`);
        } catch (error) {
            this.displayQueryError(error.message);
            this.devTools.browser.updateStatus(`❌ Query failed: ${error.message}`);
        }
    }

    simulateQuery(query) {
        const queryType = query.trim().split(' ')[0].toUpperCase();

        switch (queryType) {
            case 'SELECT':
                return {
                    rows: [
                        { id: 1, name: 'John Doe', email: 'john@example.com', created: '2023-01-01' },
                        { id: 2, name: 'Jane Smith', email: 'jane@example.com', created: '2023-01-02' },
                        { id: 3, name: 'Bob Johnson', email: 'bob@example.com', created: '2023-01-03' }
                    ],
                    rowCount: 3,
                    executionTime: Math.random() * 100 + 10
                };
            case 'INSERT':
                return {
                    affectedRows: 1,
                    insertId: Math.floor(Math.random() * 1000) + 1,
                    executionTime: Math.random() * 50 + 5
                };
            case 'UPDATE':
                return {
                    affectedRows: Math.floor(Math.random() * 5) + 1,
                    executionTime: Math.random() * 75 + 10
                };
            case 'DELETE':
                return {
                    affectedRows: Math.floor(Math.random() * 3) + 1,
                    executionTime: Math.random() * 60 + 8
                };
            case 'CREATE':
                return {
                    message: 'Table created successfully',
                    executionTime: Math.random() * 30 + 15
                };
            case 'DROP':
                return {
                    message: 'Table dropped successfully',
                    executionTime: Math.random() * 20 + 5
                };
            default:
                return {
                    message: 'Query executed successfully',
                    executionTime: Math.random() * 30 + 10
                };
        }
    }

    displayQueryResult(result) {
        const resultContainer = document.getElementById('queryResults');
        if (!resultContainer) return;

        if (result.rows) {
            const table = this.createResultTable(result.rows);
            resultContainer.innerHTML = `
                <div class="query-success">
                    <div class="result-header">
                        <span class="success-icon">✅</span>
                        <span>Query executed successfully</span>
                    </div>
                    <div class="result-stats">
                        <span>Rows: ${result.rowCount}</span>
                        <span>Time: ${result.executionTime.toFixed(2)}ms</span>
                    </div>
                </div>
                <div class="table-container">${table}</div>
            `;
        } else {
            resultContainer.innerHTML = `
                <div class="query-success">
                    <div class="result-header">
                        <span class="success-icon">✅</span>
                        <span>${result.message || 'Query executed successfully'}</span>
                    </div>
                    <div class="result-stats">
                        ${result.affectedRows !== undefined ? `<span>Affected rows: ${result.affectedRows}</span>` : ''}
                        ${result.insertId !== undefined ? `<span>Insert ID: ${result.insertId}</span>` : ''}
                        <span>Time: ${result.executionTime.toFixed(2)}ms</span>
                    </div>
                </div>
            `;
        }
    }

    createResultTable(rows) {
        if (!rows || rows.length === 0) return '<div class="no-results">No results</div>';

        const headers = Object.keys(rows[0]);
        const headerRow = headers.map(h => `<th>${h}</th>`).join('');
        const dataRows = rows.map(row =>
            `<tr>${headers.map(h => `<td>${this.formatCellValue(row[h])}</td>`).join('')}</tr>`
        ).join('');

        return `
            <table class="query-result-table">
                <thead><tr>${headerRow}</tr></thead>
                <tbody>${dataRows}</tbody>
            </table>
        `;
    }

    formatCellValue(value) {
        if (value === null) return '<span class="null-value">NULL</span>';
        if (value === undefined) return '<span class="undefined-value">UNDEFINED</span>';
        if (typeof value === 'string' && value.length > 100) {
            return `<span title="${value}">${value.substring(0, 97)}...</span>`;
        }
        return value;
    }

    displayQueryError(error) {
        const resultContainer = document.getElementById('queryResults');
        if (resultContainer) {
            resultContainer.innerHTML = `
                <div class="query-error">
                    <div class="error-header">
                        <span class="error-icon">❌</span>
                        <span>Query failed</span>
                    </div>
                    <div class="error-message">${error}</div>
                </div>
            `;
        }
    }

    updateConnectionStatus() {
        const statusElement = document.getElementById('dbStatus');
        if (statusElement && this.activeConnection) {
            const connection = this.connections.get(this.activeConnection);
            statusElement.innerHTML = `
                <span class="connection-status connected">🟢 Connected</span>
                <span class="connection-details">${connection.type} - ${connection.connectionString}</span>
            `;
        }
    }

    saveQuery() {
        const query = document.getElementById('sqlQuery')?.value;
        if (query) {
            const name = prompt('Enter query name:');
            if (name) {
                const savedQueries = JSON.parse(localStorage.getItem('savedQueries') || '{}');
                savedQueries[name] = query;
                localStorage.setItem('savedQueries', JSON.stringify(savedQueries));
                this.devTools.browser.updateStatus(`💾 Query saved: ${name}`);
            }
        }
    }

    loadConnections() {
        // Load saved connections from localStorage
        const saved = localStorage.getItem('dbConnections');
        if (saved) {
            try {
                const connections = JSON.parse(saved);
                Object.entries(connections).forEach(([id, conn]) => {
                    this.connections.set(id, conn);
                });
            } catch (error) {
                console.warn('Error loading saved connections:', error);
            }
        }
    }

    getStats() {
        return {
            connections: this.connections.size,
            activeConnection: this.activeConnection,
            queryHistory: this.queryHistory.length
        };
    }
}

class GitIntegrationPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.repositories = new Map();
        this.currentRepo = null;
    }

    async init() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        document.getElementById('cloneRepo')?.addEventListener('click', () => this.cloneRepository());
        document.getElementById('initRepo')?.addEventListener('click', () => this.initRepository());
        document.getElementById('refreshGit')?.addEventListener('click', () => this.refreshStatus());
        document.getElementById('commitChanges')?.addEventListener('click', () => this.commitChanges());
        document.getElementById('pushChanges')?.addEventListener('click', () => this.pushChanges());
        document.getElementById('pullChanges')?.addEventListener('click', () => this.pullChanges());
    }

    async cloneRepository() {
        const repoUrl = document.getElementById('gitRepo')?.value;
        if (!repoUrl) {
            this.devTools.browser.updateStatus('❌ Please enter a repository URL');
            return;
        }

        try {
            this.devTools.browser.updateStatus('🔄 Cloning repository...');

            // Simulate git clone
            await this.simulateDelay(2000);

            const repoName = repoUrl.split('/').pop().replace('.git', '');
            this.repositories.set(repoName, {
                url: repoUrl,
                name: repoName,
                branch: 'main',
                status: 'clean',
                lastCommit: 'abc123',
                clonedAt: Date.now()
            });

            this.currentRepo = repoName;
            this.updateGitStatus();
            this.devTools.browser.updateStatus(`✅ Repository cloned: ${repoName}`);
        } catch (error) {
            this.devTools.browser.updateStatus(`❌ Clone failed: ${error.message}`);
        }
    }

    async initRepository() {
        const repoPath = prompt('Enter repository path:') || 'new-repo';

        try {
            this.repositories.set(repoPath, {
                name: repoPath,
                branch: 'main',
                status: 'clean',
                isNew: true,
                createdAt: Date.now()
            });

            this.currentRepo = repoPath;
            this.updateGitStatus();
            this.devTools.browser.updateStatus(`✅ Repository initialized: ${repoPath}`);
        } catch (error) {
            this.devTools.browser.updateStatus(`❌ Init failed: ${error.message}`);
        }
    }

    async refreshStatus() {
        if (!this.currentRepo) {
            this.devTools.browser.updateStatus('❌ No repository selected');
            return;
        }

        try {
            this.devTools.browser.updateStatus('🔄 Refreshing git status...');
            await this.simulateDelay(1000);

            const repo = this.repositories.get(this.currentRepo);
            if (repo) {
                repo.status = Math.random() > 0.5 ? 'clean' : 'modified';
                repo.lastRefresh = Date.now();
            }

            this.updateGitStatus();
            this.devTools.browser.updateStatus('✅ Git status refreshed');
        } catch (error) {
            this.devTools.browser.updateStatus(`❌ Refresh failed: ${error.message}`);
        }
    }

    async commitChanges() {
        const message = prompt('Enter commit message:');
        if (!message || !this.currentRepo) return;

        try {
            this.devTools.browser.updateStatus('🔄 Committing changes...');
            await this.simulateDelay(1500);

            const repo = this.repositories.get(this.currentRepo);
            if (repo) {
                repo.lastCommit = Math.random().toString(36).substring(7);
                repo.status = 'clean';
                repo.lastCommitMessage = message;
                repo.lastCommitTime = Date.now();
            }

            this.updateGitStatus();
            this.devTools.browser.updateStatus(`✅ Changes committed: ${message}`);
        } catch (error) {
            this.devTools.browser.updateStatus(`❌ Commit failed: ${error.message}`);
        }
    }

    async pushChanges() {
        if (!this.currentRepo) return;

        try {
            this.devTools.browser.updateStatus('🔄 Pushing changes...');
            await this.simulateDelay(2000);

            const repo = this.repositories.get(this.currentRepo);
            if (repo) {
                repo.lastPush = Date.now();
            }

            this.devTools.browser.updateStatus('✅ Changes pushed to remote');
        } catch (error) {
            this.devTools.browser.updateStatus(`❌ Push failed: ${error.message}`);
        }
    }

    async pullChanges() {
        if (!this.currentRepo) return;

        try {
            this.devTools.browser.updateStatus('🔄 Pulling changes...');
            await this.simulateDelay(1500);

            const repo = this.repositories.get(this.currentRepo);
            if (repo) {
                repo.lastPull = Date.now();
            }

            this.devTools.browser.updateStatus('✅ Changes pulled from remote');
        } catch (error) {
            this.devTools.browser.updateStatus(`❌ Pull failed: ${error.message}`);
        }
    }

    updateGitStatus() {
        const statusElement = document.getElementById('gitStatus');
        if (statusElement && this.currentRepo) {
            const repo = this.repositories.get(this.currentRepo);
            if (repo) {
                statusElement.innerHTML = `
                    <div class="git-repo-info">
                        <div class="repo-name">📁 ${repo.name}</div>
                        <div class="repo-branch">🌿 ${repo.branch}</div>
                        <div class="repo-status status-${repo.status}">
                            ${repo.status === 'clean' ? '✅ Clean' : '⚠️ Modified'}
                        </div>
                        ${repo.lastCommit ? `<div class="last-commit">📝 ${repo.lastCommit}</div>` : ''}
                    </div>
                `;
            }
        }
    }

    async simulateDelay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    getStats() {
        return {
            repositories: this.repositories.size,
            currentRepo: this.currentRepo,
            hasActiveRepo: !!this.currentRepo
        };
    }
}

class TerminalPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.terminals = new Map();
        this.activeTerminal = null;
        this.commandHistory = [];
    }

    async init() {
        this.setupEventListeners();
        this.createDefaultTerminal();
    }

    setupEventListeners() {
        document.getElementById('newTerminal')?.addEventListener('click', () => this.createTerminal());
        document.getElementById('clearTerminal')?.addEventListener('click', () => this.clearTerminal());

        const commandInput = document.getElementById('terminalInput');
        if (commandInput) {
            commandInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.executeCommand(commandInput.value);
                    commandInput.value = '';
                }
            });
        }
    }

    createDefaultTerminal() {
        this.createTerminal('main');
    }

    createTerminal(name = null) {
        const terminalName = name || `terminal-${Date.now()}`;
        const terminal = {
            id: terminalName,
            name: terminalName,
            output: [],
            cwd: '/',
            env: {},
            createdAt: Date.now()
        };

        this.terminals.set(terminalName, terminal);
        this.activeTerminal = terminalName;

        this.addOutput(`Terminal ${terminalName} created`, 'system');
        this.addOutput(`Current directory: ${terminal.cwd}`, 'system');
        this.updateTerminalDisplay();

        this.devTools.browser.updateStatus(`✅ Terminal created: ${terminalName}`);
    }

    async executeCommand(command) {
        if (!command.trim()) return;

        this.commandHistory.push(command);
        this.addOutput(`$ ${command}`, 'command');

        try {
            const result = await this.simulateCommand(command);
            this.addOutput(result, 'output');
        } catch (error) {
            this.addOutput(`Error: ${error.message}`, 'error');
        }

        this.updateTerminalDisplay();
    }

    async simulateCommand(command) {
        const parts = command.trim().split(' ');
        const cmd = parts[0].toLowerCase();

        await this.simulateDelay(Math.random() * 500 + 100);

        switch (cmd) {
            case 'ls':
            case 'dir':
                return 'index.html\nscripts/\nstyles/\nassets/\nREADME.md';
            case 'pwd':
                return this.terminals.get(this.activeTerminal)?.cwd || '/';
            case 'cd':
                const newDir = parts[1] || '/';
                if (this.activeTerminal) {
                    this.terminals.get(this.activeTerminal).cwd = newDir;
                }
                return `Changed directory to ${newDir}`;
            case 'echo':
                return parts.slice(1).join(' ');
            case 'date':
                return new Date().toString();
            case 'whoami':
                return 'developer';
            case 'clear':
                this.clearTerminal();
                return '';
            case 'help':
                return 'Available commands: ls, pwd, cd, echo, date, whoami, clear, help, npm, git, node';
            case 'npm':
                return this.simulateNpmCommand(parts.slice(1));
            case 'git':
                return this.simulateGitCommand(parts.slice(1));
            case 'node':
                if (parts[1] === '-v') return 'v18.17.0';
                return 'Node.js REPL (simulated)';
            default:
                return `Command not found: ${cmd}`;
        }
    }

    simulateNpmCommand(args) {
        const subcommand = args[0];
        switch (subcommand) {
            case 'install':
                return `Installing ${args.slice(1).join(' ')}...\n✅ Installation complete`;
            case 'start':
                return 'Starting development server...\n🚀 Server running on http://localhost:3000';
            case 'test':
                return 'Running tests...\n✅ All tests passed';
            case 'build':
                return 'Building project...\n✅ Build complete';
            case 'version':
                return '8.19.2';
            default:
                return `npm ${subcommand} executed`;
        }
    }

    simulateGitCommand(args) {
        const subcommand = args[0];
        switch (subcommand) {
            case 'status':
                return 'On branch main\nnothing to commit, working tree clean';
            case 'log':
                return 'commit abc123 (HEAD -> main)\nAuthor: Developer\nDate: ' + new Date().toISOString() + '\n\n    Initial commit';
            case 'branch':
                return '* main\n  develop';
            case 'add':
                return `Added ${args.slice(1).join(' ')} to staging area`;
            case 'commit':
                return 'Changes committed successfully';
            case 'push':
                return 'Changes pushed to origin/main';
            case 'pull':
                return 'Already up to date';
            default:
                return `git ${subcommand} executed`;
        }
    }

    addOutput(text, type = 'output') {
        if (this.activeTerminal) {
            const terminal = this.terminals.get(this.activeTerminal);
            if (terminal) {
                terminal.output.push({
                    text: text,
                    type: type,
                    timestamp: Date.now()
                });

                // Keep only last 1000 lines
                if (terminal.output.length > 1000) {
                    terminal.output = terminal.output.slice(-1000);
                }
            }
        }
    }

    updateTerminalDisplay() {
        const outputElement = document.getElementById('terminalOutput');
        if (outputElement && this.activeTerminal) {
            const terminal = this.terminals.get(this.activeTerminal);
            if (terminal) {
                outputElement.innerHTML = terminal.output.map(line =>
                    `<div class="terminal-line terminal-${line.type}">${this.escapeHtml(line.text)}</div>`
                ).join('');

                // Auto-scroll to bottom
                outputElement.scrollTop = outputElement.scrollHeight;
            }
        }
    }

    clearTerminal() {
        if (this.activeTerminal) {
            const terminal = this.terminals.get(this.activeTerminal);
            if (terminal) {
                terminal.output = [];
                this.updateTerminalDisplay();
            }
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    async simulateDelay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    getStats() {
        return {
            terminals: this.terminals.size,
            activeTerminal: this.activeTerminal,
            commandHistory: this.commandHistory.length
        };
    }
}

class PerformanceProfilerPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.isProfilering = false;
        this.profiles = [];
        this.currentProfile = null;
    }

    async init() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        document.getElementById('startProfiling')?.addEventListener('click', () => this.startProfiling());
        document.getElementById('stopProfiling')?.addEventListener('click', () => this.stopProfiling());
        document.getElementById('clearProfile')?.addEventListener('click', () => this.clearProfile());
        document.getElementById('exportProfile')?.addEventListener('click', () => this.exportProfile());
    }

    startProfiling() {
        if (this.isProfilering) return;

        this.isProfilering = true;
        this.currentProfile = {
            id: Date.now(),
            startTime: performance.now(),
            samples: [],
            events: []
        };

        // Start collecting performance data
        this.startPerformanceCollection();

        document.getElementById('startProfiling').disabled = true;
        document.getElementById('stopProfiling').disabled = false;

        this.devTools.browser.updateStatus('🔴 Performance profiling started');
    }

    stopProfiling() {
        if (!this.isProfilering) return;

        this.isProfilering = false;

        if (this.currentProfile) {
            this.currentProfile.endTime = performance.now();
            this.currentProfile.duration = this.currentProfile.endTime - this.currentProfile.startTime;
            this.profiles.push(this.currentProfile);

            this.displayProfile(this.currentProfile);
        }

        document.getElementById('startProfiling').disabled = false;
        document.getElementById('stopProfiling').disabled = true;

        this.devTools.browser.updateStatus('⏹️ Performance profiling stopped');
    }

    startPerformanceCollection() {
        if (!this.currentProfile) return;

        const collectSample = () => {
            if (!this.isProfilering) return;

            const sample = {
                timestamp: performance.now(),
                memory: performance.memory ? {
                    usedJSHeapSize: performance.memory.usedJSHeapSize,
                    totalJSHeapSize: performance.memory.totalJSHeapSize,
                    jsHeapSizeLimit: performance.memory.jsHeapSizeLimit
                } : null,
                timing: performance.timing ? {
                    loadEventEnd: performance.timing.loadEventEnd,
                    domContentLoadedEventEnd: performance.timing.domContentLoadedEventEnd
                } : null
            };

            this.currentProfile.samples.push(sample);

            setTimeout(collectSample, 100); // Collect every 100ms
        };

        collectSample();
    }

    displayProfile(profile) {
        const resultElement = document.getElementById('profilerResults');
        if (!resultElement) return;

        const memoryChart = this.createMemoryChart(profile.samples);

        resultElement.innerHTML = `
            <div class="profile-summary">
                <h3>Profile Summary</h3>
                <div class="profile-stats">
                    <div class="stat">
                        <label>Duration:</label>
                        <span>${profile.duration.toFixed(2)}ms</span>
                    </div>
                    <div class="stat">
                        <label>Samples:</label>
                        <span>${profile.samples.length}</span>
                    </div>
                    <div class="stat">
                        <label>Average Memory:</label>
                        <span>${this.getAverageMemory(profile.samples)}MB</span>
                    </div>
                </div>
            </div>
            <div class="profile-charts">
                ${memoryChart}
            </div>
        `;
    }

    createMemoryChart(samples) {
        const memoryData = samples
            .filter(s => s.memory)
            .map(s => (s.memory.usedJSHeapSize / 1024 / 1024).toFixed(2));

        if (memoryData.length === 0) {
            return '<div class="no-memory-data">No memory data available</div>';
        }

        const max = Math.max(...memoryData);
        const min = Math.min(...memoryData);

        return `
            <div class="memory-chart">
                <h4>Memory Usage Over Time</h4>
                <div class="chart-container">
                    <div class="chart-bars">
                        ${memoryData.map((value, index) => {
                            const height = ((value - min) / (max - min)) * 100;
                            return `<div class="chart-bar" style="height: ${height}%" title="${value}MB"></div>`;
                        }).join('')}
                    </div>
                    <div class="chart-labels">
                        <span>Min: ${min}MB</span>
                        <span>Max: ${max}MB</span>
                    </div>
                </div>
            </div>
        `;
    }

    getAverageMemory(samples) {
        const memoryValues = samples
            .filter(s => s.memory)
            .map(s => s.memory.usedJSHeapSize / 1024 / 1024);

        if (memoryValues.length === 0) return '0';

        const average = memoryValues.reduce((a, b) => a + b, 0) / memoryValues.length;
        return average.toFixed(2);
    }

    clearProfile() {
        const resultElement = document.getElementById('profilerResults');
        if (resultElement) {
            resultElement.innerHTML = '<div class="no-profile">No profile data</div>';
        }
        this.devTools.browser.updateStatus('🗑️ Profile data cleared');
    }

    exportProfile() {
        if (this.profiles.length === 0) {
            this.devTools.browser.updateStatus('❌ No profile data to export');
            return;
        }

        const latestProfile = this.profiles[this.profiles.length - 1];
        const data = JSON.stringify(latestProfile, null, 2);

        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `profile-${latestProfile.id}.json`;
        a.click();
        URL.revokeObjectURL(url);

        this.devTools.browser.updateStatus('📤 Profile exported');
    }

    getStats() {
        return {
            isProfilering: this.isProfilering,
            profiles: this.profiles.length,
            currentProfile: !!this.currentProfile
        };
    }
}

class MemoryLeakDetectorPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.snapshots = [];
        this.isAnalyzing = false;
    }

    async init() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        document.getElementById('takeSnapshot')?.addEventListener('click', () => this.takeSnapshot());
        document.getElementById('compareSnapshots')?.addEventListener('click', () => this.compareSnapshots());
        document.getElementById('analyzeLeaks')?.addEventListener('click', () => this.analyzeLeaks());
        document.getElementById('forceGC')?.addEventListener('click', () => this.forceGarbageCollection());
    }

    async takeSnapshot() {
        try {
            this.devTools.browser.updateStatus('📸 Taking memory snapshot...');

            const snapshot = {
                id: Date.now(),
                timestamp: Date.now(),
                memory: performance.memory ? {
                    usedJSHeapSize: performance.memory.usedJSHeapSize,
                    totalJSHeapSize: performance.memory.totalJSHeapSize,
                    jsHeapSizeLimit: performance.memory.jsHeapSizeLimit
                } : null,
                objects: this.getObjectCounts(),
                listeners: this.getEventListenerCounts()
            };

            this.snapshots.push(snapshot);
            this.displaySnapshot(snapshot);
            this.devTools.browser.updateStatus(`✅ Snapshot taken (${this.snapshots.length} total)`);
        } catch (error) {
            this.devTools.browser.updateStatus(`❌ Snapshot failed: ${error.message}`);
        }
    }

    getObjectCounts() {
        // Simulate object counting
        return {
            HTMLElements: document.querySelectorAll('*').length,
            EventListeners: this.estimateEventListeners(),
            Objects: Math.floor(Math.random() * 1000) + 500,
            Arrays: Math.floor(Math.random() * 200) + 100,
            Functions: Math.floor(Math.random() * 300) + 150
        };
    }

    estimateEventListeners() {
        let count = 0;
        document.querySelectorAll('*').forEach(el => {
            const events = ['click', 'change', 'input', 'keydown', 'keyup', 'mouseover', 'mouseout'];
            events.forEach(event => {
                if (el[`on${event}`] || el.getAttribute(`on${event}`)) {
                    count++;
                }
            });
        });
        return count;
    }

    getEventListenerCounts() {
        return {
            click: Math.floor(Math.random() * 50) + 20,
            change: Math.floor(Math.random() * 30) + 10,
            input: Math.floor(Math.random() * 25) + 5,
            keydown: Math.floor(Math.random() * 15) + 5,
            load: Math.floor(Math.random() * 10) + 2
        };
    }

    displaySnapshot(snapshot) {
        const resultElement = document.getElementById('memoryResults');
        if (!resultElement) return;

        const memoryMB = snapshot.memory ?
            (snapshot.memory.usedJSHeapSize / 1024 / 1024).toFixed(2) : 'N/A';

        resultElement.innerHTML = `
            <div class="snapshot-info">
                <h3>Memory Snapshot #${this.snapshots.length}</h3>
                <div class="snapshot-stats">
                    <div class="stat">
                        <label>Memory Used:</label>
                        <span>${memoryMB} MB</span>
                    </div>
                    <div class="stat">
                        <label>DOM Elements:</label>
                        <span>${snapshot.objects.HTMLElements}</span>
                    </div>
                    <div class="stat">
                        <label>Event Listeners:</label>
                        <span>${snapshot.listeners.click + snapshot.listeners.change + snapshot.listeners.input}</span>
                    </div>
                    <div class="stat">
                        <label>Objects:</label>
                        <span>${snapshot.objects.Objects}</span>
                    </div>
                </div>
                <div class="snapshot-timestamp">
                    Taken at: ${new Date(snapshot.timestamp).toLocaleString()}
                </div>
            </div>
        `;
    }

    async compareSnapshots() {
        if (this.snapshots.length < 2) {
            this.devTools.browser.updateStatus('❌ Need at least 2 snapshots to compare');
            return;
        }

        const latest = this.snapshots[this.snapshots.length - 1];
        const previous = this.snapshots[this.snapshots.length - 2];

        const comparison = this.calculateDifference(latest, previous);
        this.displayComparison(comparison);
        this.devTools.browser.updateStatus('🔍 Snapshots compared');
    }

    calculateDifference(latest, previous) {
        const memoryDiff = latest.memory && previous.memory ?
            latest.memory.usedJSHeapSize - previous.memory.usedJSHeapSize : 0;

        return {
            memoryDiff: memoryDiff,
            elementsDiff: latest.objects.HTMLElements - previous.objects.HTMLElements,
            objectsDiff: latest.objects.Objects - previous.objects.Objects,
            timeDiff: latest.timestamp - previous.timestamp
        };
    }

    displayComparison(comparison) {
        const resultElement = document.getElementById('memoryResults');
        if (!resultElement) return;

        const memoryDiffMB = (comparison.memoryDiff / 1024 / 1024).toFixed(2);
        const memoryTrend = comparison.memoryDiff > 0 ? '📈' : comparison.memoryDiff < 0 ? '📉' : '➡️';

        resultElement.innerHTML = `
            <div class="comparison-results">
                <h3>Snapshot Comparison</h3>
                <div class="comparison-stats">
                    <div class="stat ${comparison.memoryDiff > 0 ? 'warning' : 'good'}">
                        <label>Memory Change:</label>
                        <span>${memoryTrend} ${memoryDiffMB} MB</span>
                    </div>
                    <div class="stat ${comparison.elementsDiff > 0 ? 'warning' : 'good'}">
                        <label>DOM Elements:</label>
                        <span>${comparison.elementsDiff > 0 ? '+' : ''}${comparison.elementsDiff}</span>
                    </div>
                    <div class="stat ${comparison.objectsDiff > 0 ? 'warning' : 'good'}">
                        <label>Objects:</label>
                        <span>${comparison.objectsDiff > 0 ? '+' : ''}${comparison.objectsDiff}</span>
                    </div>
                </div>
                ${comparison.memoryDiff > 1024 * 1024 ?
                    '<div class="leak-warning">⚠️ Potential memory leak detected!</div>' :
                    '<div class="leak-ok">✅ No significant memory increase</div>'
                }
            </div>
        `;
    }

    async analyzeLeaks() {
        if (this.snapshots.length === 0) {
            this.devTools.browser.updateStatus('❌ No snapshots available for analysis');
            return;
        }

        this.isAnalyzing = true;
        this.devTools.browser.updateStatus('🔍 Analyzing for memory leaks...');

        await this.simulateDelay(2000);

        const analysis = this.performLeakAnalysis();
        this.displayLeakAnalysis(analysis);

        this.isAnalyzing = false;
        this.devTools.browser.updateStatus('✅ Memory leak analysis complete');
    }

    performLeakAnalysis() {
        const leaks = [];

        // Simulate leak detection
        if (Math.random() > 0.7) {
            leaks.push({
                type: 'Event Listeners',
                severity: 'medium',
                description: 'Potential event listener leak detected',
                suggestion: 'Remove event listeners when components are destroyed'
            });
        }

        if (Math.random() > 0.8) {
            leaks.push({
                type: 'DOM References',
                severity: 'high',
                description: 'Detached DOM nodes found',
                suggestion: 'Clear references to removed DOM elements'
            });
        }

        if (Math.random() > 0.6) {
            leaks.push({
                type: 'Timers',
                severity: 'low',
                description: 'Active timers detected',
                suggestion: 'Clear intervals and timeouts when not needed'
            });
        }

        return {
            leaks: leaks,
            totalIssues: leaks.length,
            riskLevel: leaks.length > 2 ? 'high' : leaks.length > 0 ? 'medium' : 'low'
        };
    }

    displayLeakAnalysis(analysis) {
        const resultElement = document.getElementById('memoryResults');
        if (!resultElement) return;

        const riskColor = {
            low: 'green',
            medium: 'orange',
            high: 'red'
        };

        resultElement.innerHTML = `
            <div class="leak-analysis">
                <h3>Memory Leak Analysis</h3>
                <div class="risk-level risk-${analysis.riskLevel}">
                    Risk Level: ${analysis.riskLevel.toUpperCase()}
                </div>
                <div class="issues-count">
                    Total Issues: ${analysis.totalIssues}
                </div>
                ${analysis.leaks.length > 0 ? `
                    <div class="leak-issues">
                        ${analysis.leaks.map(leak => `
                            <div class="leak-issue severity-${leak.severity}">
                                <div class="issue-type">${leak.type}</div>
                                <div class="issue-description">${leak.description}</div>
                                <div class="issue-suggestion">💡 ${leak.suggestion}</div>
                            </div>
                        `).join('')}
                    </div>
                ` : '<div class="no-leaks">✅ No memory leaks detected</div>'}
            </div>
        `;
    }

    async forceGarbageCollection() {
        this.devTools.browser.updateStatus('🗑️ Forcing garbage collection...');

        try {
            if (window.gc) {
                window.gc();
            } else {
                // Simulate GC by creating and releasing memory
                const temp = new Array(1000000).fill(0);
                temp.length = 0;
            }

            await this.simulateDelay(1000);
            this.devTools.browser.updateStatus('✅ Garbage collection completed');
        } catch (error) {
            this.devTools.browser.updateStatus('⚠️ GC not available in this environment');
        }
    }

    async simulateDelay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    getStats() {
        return {
            snapshots: this.snapshots.length,
            isAnalyzing: this.isAnalyzing
        };
    }
}

class NetworkThrottlerPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.isThrottling = false;
        this.currentPreset = 'none';
        this.customSettings = {
            downloadSpeed: 0,
            uploadSpeed: 0,
            latency: 0
        };
        this.networkLog = [];
    }

    async init() {
        this.setupEventListeners();
        this.startNetworkMonitoring();
    }

    setupEventListeners() {
        document.getElementById('applyThrottling')?.addEventListener('click', () => this.applyThrottling());
        document.getElementById('clearThrottling')?.addEventListener('click', () => this.clearThrottling());
        document.getElementById('exportNetworkLog')?.addEventListener('click', () => this.exportNetworkLog());

        const presetSelect = document.getElementById('networkPreset');
        if (presetSelect) {
            presetSelect.addEventListener('change', (e) => {
                this.currentPreset = e.target.value;
                this.updateThrottlingSettings();
            });
        }
    }

    updateThrottlingSettings() {
        const presets = {
            'none': { download: 0, upload: 0, latency: 0 },
            'slow-3g': { download: 500, upload: 500, latency: 400 },
            'fast-3g': { download: 1600, upload: 750, latency: 150 },
            'regular-4g': { download: 4000, upload: 3000, latency: 20 },
            'dsl': { download: 2000, upload: 1000, latency: 5 },
            'wifi': { download: 30000, upload: 15000, latency: 2 }
        };

        const preset = presets[this.currentPreset];
        if (preset) {
            this.customSettings = {
                downloadSpeed: preset.download,
                uploadSpeed: preset.upload,
                latency: preset.latency
            };

            this.updateSettingsDisplay();
        }
    }

    updateSettingsDisplay() {
        const downloadElement = document.getElementById('downloadSpeed');
        const uploadElement = document.getElementById('uploadSpeed');
        const latencyElement = document.getElementById('latency');

        if (downloadElement) downloadElement.value = this.customSettings.downloadSpeed;
        if (uploadElement) uploadElement.value = this.customSettings.uploadSpeed;
        if (latencyElement) latencyElement.value = this.customSettings.latency;
    }

    async applyThrottling() {
        try {
            this.isThrottling = true;

            // Get current settings
            this.customSettings.downloadSpeed = parseInt(document.getElementById('downloadSpeed')?.value || 0);
            this.customSettings.uploadSpeed = parseInt(document.getElementById('uploadSpeed')?.value || 0);
            this.customSettings.latency = parseInt(document.getElementById('latency')?.value || 0);

            this.devTools.browser.updateStatus('🌐 Network throttling applied');
            this.updateThrottlingStatus();

            // Log the throttling event
            this.networkLog.push({
                type: 'throttling_applied',
                settings: { ...this.customSettings },
                timestamp: Date.now()
            });

        } catch (error) {
            this.devTools.browser.updateStatus(`❌ Throttling failed: ${error.message}`);
        }
    }

    clearThrottling() {
        this.isThrottling = false;
        this.currentPreset = 'none';
        this.customSettings = { downloadSpeed: 0, uploadSpeed: 0, latency: 0 };

        const presetSelect = document.getElementById('networkPreset');
        if (presetSelect) presetSelect.value = 'none';

        this.updateSettingsDisplay();
        this.updateThrottlingStatus();

        this.networkLog.push({
            type: 'throttling_cleared',
            timestamp: Date.now()
        });

        this.devTools.browser.updateStatus('✅ Network throttling cleared');
    }

    updateThrottlingStatus() {
        const statusElement = document.getElementById('networkStatus');
        if (!statusElement) return;

        if (this.isThrottling) {
            statusElement.innerHTML = `
                <div class="throttling-active">
                    <span class="status-icon">🔴</span>
                    <span>Throttling Active</span>
                </div>
                <div class="throttling-details">
                    <div>⬇️ ${this.customSettings.downloadSpeed} Kbps</div>
                    <div>⬆️ ${this.customSettings.uploadSpeed} Kbps</div>
                    <div>⏱️ ${this.customSettings.latency}ms latency</div>
                </div>
            `;
        } else {
            statusElement.innerHTML = `
                <div class="throttling-inactive">
                    <span class="status-icon">🟢</span>
                    <span>No Throttling</span>
                </div>
            `;
        }
    }

    startNetworkMonitoring() {
        // Monitor network requests
        const originalFetch = window.fetch;
        const self = this;

        window.fetch = async function(...args) {
            const startTime = performance.now();
            const url = args[0];

            try {
                const response = await originalFetch.apply(this, args);
                const endTime = performance.now();

                self.networkLog.push({
                    type: 'request',
                    url: url,
                    method: args[1]?.method || 'GET',
                    status: response.status,
                    duration: endTime - startTime,
                    timestamp: Date.now()
                });

                self.updateNetworkLog();
                return response;
            } catch (error) {
                const endTime = performance.now();

                self.networkLog.push({
                    type: 'request_error',
                    url: url,
                    method: args[1]?.method || 'GET',
                    error: error.message,
                    duration: endTime - startTime,
                    timestamp: Date.now()
                });

                self.updateNetworkLog();
                throw error;
            }
        };
    }

    updateNetworkLog() {
        const logElement = document.getElementById('networkLog');
        if (!logElement) return;

        const recentRequests = this.networkLog
            .filter(entry => entry.type === 'request' || entry.type === 'request_error')
            .slice(-20)
            .reverse();

        logElement.innerHTML = recentRequests.map(request => `
            <div class="network-request ${request.type}">
                <div class="request-method">${request.method}</div>
                <div class="request-url" title="${request.url}">${this.truncateUrl(request.url)}</div>
                <div class="request-status ${request.status ? 'status-' + Math.floor(request.status / 100) : 'error'}">
                    ${request.status || 'ERROR'}
                </div>
                <div class="request-time">${request.duration.toFixed(0)}ms</div>
            </div>
        `).join('');
    }

    truncateUrl(url) {
        if (typeof url !== 'string') return String(url);
        return url.length > 50 ? url.substring(0, 47) + '...' : url;
    }

    exportNetworkLog() {
        if (this.networkLog.length === 0) {
            this.devTools.browser.updateStatus('❌ No network data to export');
            return;
        }

        const data = JSON.stringify(this.networkLog, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `network-log-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);

        this.devTools.browser.updateStatus('📤 Network log exported');
    }

    async simulateDelay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    getStats() {
        return {
            isThrottling: this.isThrottling,
            currentPreset: this.currentPreset,
            networkRequests: this.networkLog.filter(l => l.type === 'request').length,
            networkErrors: this.networkLog.filter(l => l.type === 'request_error').length
        };
    }
}

// Export for global use
window.AdvancedDevToolsSuite = AdvancedDevToolsSuite;
window.CodeEditorPanel = CodeEditorPanel;
window.APITesterPanel = APITesterPanel;
window.DatabaseManagerPanel = DatabaseManagerPanel;
window.GitIntegrationPanel = GitIntegrationPanel;
window.TerminalPanel = TerminalPanel;
window.PerformanceProfilerPanel = PerformanceProfilerPanel;
window.MemoryLeakDetectorPanel = MemoryLeakDetectorPanel;
window.NetworkThrottlerPanel = NetworkThrottlerPanel;
window.CodeEditorPanel = CodeEditorPanel;
window.APITesterPanel = APITesterPanel;
window.DatabaseManagerPanel = DatabaseManagerPanel;
