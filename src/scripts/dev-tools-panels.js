/**
 * Advanced Developer Tools Panels
 * Individual panel implementations for the dev tools suite
 */

// Code Editor Panel with syntax highlighting and live preview
class CodeEditorPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.openFiles = new Map();
        this.activeFile = null;
        this.syntaxHighlighter = null;
        this.livePreviewEnabled = true;
    }

    init() {
        this.setupSyntaxHighlighting();
        this.setupFileExplorer();
        this.setupLivePreview();
        this.setupEventListeners();
    }

    setupSyntaxHighlighting() {
        // Initialize syntax highlighting for multiple languages
        this.syntaxHighlighter = {
            javascript: this.createJavaScriptHighlighter(),
            html: this.createHTMLHighlighter(),
            css: this.createCSSHighlighter(),
            json: this.createJSONHighlighter(),
            python: this.createPythonHighlighter(),
            sql: this.createSQLHighlighter()
        };
    }

    createJavaScriptHighlighter() {
        return {
            keywords: ['function', 'var', 'let', 'const', 'if', 'else', 'for', 'while', 'return', 'class', 'extends', 'import', 'export', 'async', 'await'],
            highlight: (code) => {
                return code
                    .replace(/\/\*[\s\S]*?\*\//g, '<span class="comment">$&</span>')
                    .replace(/\/\/.*$/gm, '<span class="comment">$&</span>')
                    .replace(/"([^"\\]|\\.)*"/g, '<span class="string">$&</span>')
                    .replace(/'([^'\\]|\\.)*'/g, '<span class="string">$&</span>')
                    .replace(/\b(\d+\.?\d*)\b/g, '<span class="number">$&</span>')
                    .replace(new RegExp(`\\b(${this.keywords.join('|')})\\b`, 'g'), '<span class="keyword">$1</span>');
            }
        };
    }

    createHTMLHighlighter() {
        return {
            highlight: (code) => {
                return code
                    .replace(/<!--[\s\S]*?-->/g, '<span class="comment">$&</span>')
                    .replace(/<\/?[^>]+>/g, '<span class="tag">$&</span>')
                    .replace(/(\w+)=/g, '<span class="attribute">$1</span>=')
                    .replace(/"([^"]*)"/g, '"<span class="string">$1</span>"');
            }
        };
    }

    createCSSHighlighter() {
        return {
            highlight: (code) => {
                return code
                    .replace(/\/\*[\s\S]*?\*\//g, '<span class="comment">$&</span>')
                    .replace(/([.#]?[\w-]+)\s*{/g, '<span class="selector">$1</span> {')
                    .replace(/([\w-]+)\s*:/g, '<span class="property">$1</span>:')
                    .replace(/:\s*([^;]+);/g, ': <span class="value">$1</span>;');
            }
        };
    }

    createJSONHighlighter() {
        return {
            highlight: (code) => {
                return code
                    .replace(/"([^"\\]|\\.)*":/g, '<span class="json-key">$&</span>')
                    .replace(/:\s*"([^"\\]|\\.)*"/g, ': <span class="json-string">$&</span>')
                    .replace(/:\s*(\d+\.?\d*)/g, ': <span class="json-number">$1</span>')
                    .replace(/:\s*(true|false|null)/g, ': <span class="json-literal">$1</span>');
            }
        };
    }

    createPythonHighlighter() {
        return {
            keywords: ['def', 'class', 'if', 'elif', 'else', 'for', 'while', 'try', 'except', 'finally', 'import', 'from', 'return', 'yield', 'lambda', 'with', 'as'],
            highlight: (code) => {
                return code
                    .replace(/#.*$/gm, '<span class="comment">$&</span>')
                    .replace(/"""[\s\S]*?"""/g, '<span class="string">$&</span>')
                    .replace(/"([^"\\]|\\.)*"/g, '<span class="string">$&</span>')
                    .replace(/'([^'\\]|\\.)*'/g, '<span class="string">$&</span>')
                    .replace(/\b(\d+\.?\d*)\b/g, '<span class="number">$&</span>')
                    .replace(new RegExp(`\\b(${this.keywords.join('|')})\\b`, 'g'), '<span class="keyword">$1</span>');
            }
        };
    }

    createSQLHighlighter() {
        return {
            keywords: ['SELECT', 'FROM', 'WHERE', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'DROP', 'ALTER', 'TABLE', 'INDEX', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'OUTER', 'ON', 'GROUP', 'ORDER', 'BY', 'HAVING', 'LIMIT'],
            highlight: (code) => {
                return code
                    .replace(/--.*$/gm, '<span class="comment">$&</span>')
                    .replace(/\/\*[\s\S]*?\*\//g, '<span class="comment">$&</span>')
                    .replace(/'([^'\\]|\\.)*'/g, '<span class="string">$&</span>')
                    .replace(/\b(\d+\.?\d*)\b/g, '<span class="number">$&</span>')
                    .replace(new RegExp(`\\b(${this.keywords.join('|')})\\b`, 'gi'), '<span class="keyword">$1</span>');
            }
        };
    }

    setupFileExplorer() {
        const fileTree = document.getElementById('fileTree');
        if (!fileTree) return;

        // Create sample file structure
        const sampleFiles = [
            { name: 'index.html', type: 'file', language: 'html' },
            { name: 'style.css', type: 'file', language: 'css' },
            { name: 'script.js', type: 'file', language: 'javascript' },
            { name: 'api.json', type: 'file', language: 'json' },
            { name: 'components', type: 'folder', children: [
                { name: 'header.js', type: 'file', language: 'javascript' },
                { name: 'footer.js', type: 'file', language: 'javascript' }
            ]},
            { name: 'utils', type: 'folder', children: [
                { name: 'helpers.js', type: 'file', language: 'javascript' },
                { name: 'constants.py', type: 'file', language: 'python' }
            ]}
        ];

        this.renderFileTree(fileTree, sampleFiles);
    }

    renderFileTree(container, files) {
        container.innerHTML = '';
        
        files.forEach(file => {
            const fileElement = document.createElement('div');
            fileElement.className = `file-item ${file.type}`;
            
            if (file.type === 'folder') {
                fileElement.innerHTML = `
                    <div class="file-header">
                        <span class="file-icon">📁</span>
                        <span class="file-name">${file.name}</span>
                        <span class="folder-toggle">▼</span>
                    </div>
                    <div class="file-children"></div>
                `;
                
                const toggle = fileElement.querySelector('.folder-toggle');
                const children = fileElement.querySelector('.file-children');
                
                toggle.addEventListener('click', () => {
                    children.style.display = children.style.display === 'none' ? 'block' : 'none';
                    toggle.textContent = children.style.display === 'none' ? '▶' : '▼';
                });
                
                if (file.children) {
                    this.renderFileTree(children, file.children);
                }
            } else {
                fileElement.innerHTML = `
                    <div class="file-header">
                        <span class="file-icon">${this.getFileIcon(file.language)}</span>
                        <span class="file-name">${file.name}</span>
                    </div>
                `;
                
                fileElement.addEventListener('click', () => {
                    this.openFile(file);
                });
            }
            
            container.appendChild(fileElement);
        });
    }

    getFileIcon(language) {
        const icons = {
            html: '🌐',
            css: '🎨',
            javascript: '📜',
            json: '📋',
            python: '🐍',
            sql: '🗄️',
            markdown: '📝'
        };
        return icons[language] || '📄';
    }

    openFile(file) {
        if (this.openFiles.has(file.name)) {
            this.switchToFile(file.name);
            return;
        }

        // Create new file tab
        const tab = document.createElement('div');
        tab.className = 'editor-tab';
        tab.innerHTML = `
            <span class="tab-icon">${this.getFileIcon(file.language)}</span>
            <span class="tab-name">${file.name}</span>
            <button class="tab-close">×</button>
        `;

        const tabsContainer = document.getElementById('editorTabs');
        tabsContainer.appendChild(tab);

        // Store file data
        this.openFiles.set(file.name, {
            ...file,
            content: this.getDefaultContent(file.language),
            modified: false
        });

        // Setup tab events
        tab.addEventListener('click', (e) => {
            if (!e.target.classList.contains('tab-close')) {
                this.switchToFile(file.name);
            }
        });

        tab.querySelector('.tab-close').addEventListener('click', (e) => {
            e.stopPropagation();
            this.closeFile(file.name);
        });

        this.switchToFile(file.name);
    }

    getDefaultContent(language) {
        const templates = {
            html: `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Document</title>
</head>
<body>
    <h1>Hello World!</h1>
</body>
</html>`,
            css: `/* CSS Styles */
body {
    font-family: Arial, sans-serif;
    margin: 0;
    padding: 20px;
    background-color: #f5f5f5;
}

h1 {
    color: #333;
    text-align: center;
}`,
            javascript: `// JavaScript Code
console.log('Hello World!');

function greet(name) {
    return \`Hello, \${name}!\`;
}

// Example usage
const message = greet('Developer');
console.log(message);`,
            json: `{
    "name": "example-project",
    "version": "1.0.0",
    "description": "An example project",
    "main": "index.js",
    "scripts": {
        "start": "node index.js",
        "test": "echo \\"Error: no test specified\\" && exit 1"
    }
}`,
            python: `# Python Code
def greet(name):
    return f"Hello, {name}!"

def main():
    message = greet("Developer")
    print(message)

if __name__ == "__main__":
    main()`,
            sql: `-- SQL Query
SELECT 
    id,
    name,
    email,
    created_at
FROM users
WHERE active = 1
ORDER BY created_at DESC
LIMIT 10;`
        };
        
        return templates[language] || '// Start coding here...';
    }

    switchToFile(fileName) {
        // Update active tab
        document.querySelectorAll('.editor-tab').forEach(tab => {
            tab.classList.remove('active');
            if (tab.querySelector('.tab-name').textContent === fileName) {
                tab.classList.add('active');
            }
        });

        this.activeFile = fileName;
        const file = this.openFiles.get(fileName);
        
        if (file) {
            const textarea = document.getElementById('codeTextarea');
            textarea.value = file.content;
            
            // Update language selector
            document.getElementById('languageSelect').value = file.language;
            
            // Apply syntax highlighting
            this.applySyntaxHighlighting();
            
            // Update live preview if enabled
            if (this.livePreviewEnabled) {
                this.updateLivePreview();
            }
        }
    }

    closeFile(fileName) {
        const file = this.openFiles.get(fileName);
        if (file && file.modified) {
            if (!confirm(`File "${fileName}" has unsaved changes. Close anyway?`)) {
                return;
            }
        }

        // Remove tab
        document.querySelectorAll('.editor-tab').forEach(tab => {
            if (tab.querySelector('.tab-name').textContent === fileName) {
                tab.remove();
            }
        });

        this.openFiles.delete(fileName);

        // Switch to another file if this was active
        if (this.activeFile === fileName) {
            const remainingFiles = Array.from(this.openFiles.keys());
            if (remainingFiles.length > 0) {
                this.switchToFile(remainingFiles[0]);
            } else {
                this.activeFile = null;
                document.getElementById('codeTextarea').value = '';
            }
        }
    }

    applySyntaxHighlighting() {
        if (!this.activeFile) return;
        
        const file = this.openFiles.get(this.activeFile);
        const textarea = document.getElementById('codeTextarea');
        
        if (file && this.syntaxHighlighter[file.language]) {
            // Create highlighted overlay
            const highlightedCode = this.syntaxHighlighter[file.language].highlight(textarea.value);
            
            // Update syntax highlighting display
            let highlightOverlay = document.querySelector('.syntax-highlight-overlay');
            if (!highlightOverlay) {
                highlightOverlay = document.createElement('div');
                highlightOverlay.className = 'syntax-highlight-overlay';
                textarea.parentNode.appendChild(highlightOverlay);
            }
            
            highlightOverlay.innerHTML = highlightedCode;
        }
    }

    setupLivePreview() {
        const textarea = document.getElementById('codeTextarea');
        if (!textarea) return;

        textarea.addEventListener('input', () => {
            if (this.activeFile) {
                const file = this.openFiles.get(this.activeFile);
                if (file) {
                    file.content = textarea.value;
                    file.modified = true;
                    this.updateTabModifiedState(this.activeFile);
                }
            }
            
            this.applySyntaxHighlighting();
            
            if (this.livePreviewEnabled) {
                this.updateLivePreview();
            }
        });
    }

    updateLivePreview() {
        if (!this.activeFile) return;
        
        const file = this.openFiles.get(this.activeFile);
        const previewFrame = document.getElementById('livePreviewFrame');
        
        if (!file || !previewFrame) return;
        
        if (file.language === 'html') {
            // For HTML files, show direct preview
            const blob = new Blob([file.content], { type: 'text/html' });
            const url = URL.createObjectURL(blob);
            previewFrame.src = url;
        } else if (file.language === 'css') {
            // For CSS files, create a simple HTML wrapper
            const htmlContent = `
                <!DOCTYPE html>
                <html>
                <head>
                    <style>${file.content}</style>
                </head>
                <body>
                    <h1>CSS Preview</h1>
                    <p>This is a sample paragraph to show CSS styles.</p>
                    <button>Sample Button</button>
                </body>
                </html>
            `;
            const blob = new Blob([htmlContent], { type: 'text/html' });
            const url = URL.createObjectURL(blob);
            previewFrame.src = url;
        } else if (file.language === 'javascript') {
            // For JavaScript files, create a console output preview
            const htmlContent = `
                <!DOCTYPE html>
                <html>
                <head>
                    <style>
                        body { font-family: monospace; padding: 20px; }
                        .console { background: #000; color: #0f0; padding: 10px; }
                    </style>
                </head>
                <body>
                    <h3>JavaScript Console Output:</h3>
                    <div class="console" id="console"></div>
                    <script>
                        const originalLog = console.log;
                        console.log = function(...args) {
                            document.getElementById('console').innerHTML += args.join(' ') + '<br>';
                            originalLog.apply(console, args);
                        };
                        try {
                            ${file.content}
                        } catch (error) {
                            document.getElementById('console').innerHTML += 'Error: ' + error.message;
                        }
                    </script>
                </body>
                </html>
            `;
            const blob = new Blob([htmlContent], { type: 'text/html' });
            const url = URL.createObjectURL(blob);
            previewFrame.src = url;
        }
    }

    updateTabModifiedState(fileName) {
        document.querySelectorAll('.editor-tab').forEach(tab => {
            if (tab.querySelector('.tab-name').textContent === fileName) {
                const file = this.openFiles.get(fileName);
                if (file && file.modified) {
                    tab.classList.add('modified');
                } else {
                    tab.classList.remove('modified');
                }
            }
        });
    }

    setupEventListeners() {
        // File operations
        document.getElementById('newFile').addEventListener('click', () => {
            this.createNewFile();
        });
        
        document.getElementById('saveFile').addEventListener('click', () => {
            this.saveCurrentFile();
        });
        
        document.getElementById('runCode').addEventListener('click', () => {
            this.runCurrentCode();
        });
        
        document.getElementById('formatCode').addEventListener('click', () => {
            this.formatCurrentCode();
        });
        
        // Language selector
        document.getElementById('languageSelect').addEventListener('change', (e) => {
            if (this.activeFile) {
                const file = this.openFiles.get(this.activeFile);
                if (file) {
                    file.language = e.target.value;
                    this.applySyntaxHighlighting();
                    this.updateLivePreview();
                }
            }
        });
    }

    createNewFile() {
        const fileName = prompt('Enter file name:');
        if (!fileName) return;
        
        const extension = fileName.split('.').pop();
        const language = this.getLanguageFromExtension(extension);
        
        const newFile = {
            name: fileName,
            type: 'file',
            language: language
        };
        
        this.openFile(newFile);
    }

    getLanguageFromExtension(extension) {
        const extensionMap = {
            'html': 'html',
            'htm': 'html',
            'css': 'css',
            'js': 'javascript',
            'json': 'json',
            'py': 'python',
            'sql': 'sql',
            'md': 'markdown'
        };
        
        return extensionMap[extension] || 'javascript';
    }

    async saveCurrentFile() {
        if (!this.activeFile) return;
        
        const file = this.openFiles.get(this.activeFile);
        if (!file) return;
        
        if (window.__TAURI__) {
            try {
                const filePath = await window.__TAURI__.dialog.save({
                    defaultPath: file.name,
                    filters: [{
                        name: 'All Files',
                        extensions: ['*']
                    }]
                });
                
                if (filePath) {
                    await window.__TAURI__.fs.writeTextFile(filePath, file.content);
                    file.modified = false;
                    this.updateTabModifiedState(this.activeFile);
                    this.devTools.browser.updateStatus(`File saved: ${file.name}`);
                }
            } catch (error) {
                console.error('Error saving file:', error);
            }
        } else {
            // Fallback for web version
            const blob = new Blob([file.content], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = file.name;
            a.click();
            URL.revokeObjectURL(url);
            
            file.modified = false;
            this.updateTabModifiedState(this.activeFile);
        }
    }

    runCurrentCode() {
        if (!this.activeFile) return;
        
        const file = this.openFiles.get(this.activeFile);
        if (!file) return;
        
        if (file.language === 'javascript') {
            try {
                // Execute JavaScript code
                eval(file.content);
                this.devTools.browser.updateStatus('Code executed successfully');
            } catch (error) {
                console.error('Code execution error:', error);
                this.devTools.browser.updateStatus(`Code execution error: ${error.message}`);
            }
        } else if (file.language === 'html') {
            // Open HTML in new tab
            this.devTools.browser.createNewTab('data:text/html,' + encodeURIComponent(file.content));
        }
    }

    formatCurrentCode() {
        if (!this.activeFile) return;
        
        const file = this.openFiles.get(this.activeFile);
        const textarea = document.getElementById('codeTextarea');
        
        if (!file || !textarea) return;
        
        try {
            let formattedCode = file.content;
            
            if (file.language === 'json') {
                const parsed = JSON.parse(file.content);
                formattedCode = JSON.stringify(parsed, null, 2);
            } else if (file.language === 'javascript') {
                // Basic JavaScript formatting
                formattedCode = this.formatJavaScript(file.content);
            }
            
            textarea.value = formattedCode;
            file.content = formattedCode;
            file.modified = true;
            this.updateTabModifiedState(this.activeFile);
            this.applySyntaxHighlighting();
            
        } catch (error) {
            console.error('Formatting error:', error);
            this.devTools.browser.updateStatus(`Formatting error: ${error.message}`);
        }
    }

    formatJavaScript(code) {
        // Basic JavaScript formatting
        return code
            .replace(/;/g, ';\n')
            .replace(/{/g, '{\n')
            .replace(/}/g, '\n}')
            .replace(/,/g, ',\n')
            .split('\n')
            .map(line => line.trim())
            .filter(line => line.length > 0)
            .join('\n');
    }

    getState() {
        return {
            openFiles: Array.from(this.openFiles.entries()),
            activeFile: this.activeFile,
            livePreviewEnabled: this.livePreviewEnabled
        };
    }

    setState(state) {
        if (state.openFiles) {
            this.openFiles = new Map(state.openFiles);
        }
        if (state.activeFile) {
            this.activeFile = state.activeFile;
        }
        if (typeof state.livePreviewEnabled === 'boolean') {
            this.livePreviewEnabled = state.livePreviewEnabled;
        }
    }

    getStats() {
        return {
            openFiles: this.openFiles.size,
            activeFile: this.activeFile,
            livePreviewEnabled: this.livePreviewEnabled,
            supportedLanguages: Object.keys(this.syntaxHighlighter).length
        };
    }
}

// API Tester Panel for REST/GraphQL testing
class APITesterPanel {
    constructor(devTools) {
        this.devTools = devTools;
        this.requestHistory = [];
        this.collections = new Map();
        this.environments = new Map();
        this.activeEnvironment = 'default';
    }

    init() {
        this.setupEventListeners();
        this.setupRequestTabs();
        this.setupResponseTabs();
        this.loadCollections();
        this.setupEnvironments();
    }

    setupEventListeners() {
        // Send request button
        document.getElementById('sendRequest').addEventListener('click', () => {
            this.sendRequest();
        });

        // Save request button
        document.getElementById('saveRequest').addEventListener('click', () => {
            this.saveRequest();
        });

        // Load collections button
        document.getElementById('loadCollection').addEventListener('click', () => {
            this.showCollectionsDialog();
        });

        // Add header/param buttons
        document.getElementById('addHeader').addEventListener('click', () => {
            this.addKeyValuePair('headersEditor');
        });

        document.getElementById('addParam').addEventListener('click', () => {
            this.addKeyValuePair('paramsEditor');
        });

        // Auth type change
        document.getElementById('authType').addEventListener('change', (e) => {
            this.updateAuthFields(e.target.value);
        });

        // Body type change
        document.getElementById('bodyType').addEventListener('change', (e) => {
            this.updateBodyEditor(e.target.value);
        });
    }

    setupRequestTabs() {
        document.querySelectorAll('.request-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                // Remove active class from all tabs and sections
                document.querySelectorAll('.request-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.request-section').forEach(s => s.classList.remove('active'));

                // Add active class to clicked tab and corresponding section
                tab.classList.add('active');
                document.getElementById(`${tab.dataset.tab}Section`).classList.add('active');
            });
        });
    }

    setupResponseTabs() {
        document.querySelectorAll('.response-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                // Remove active class from all tabs and sections
                document.querySelectorAll('.response-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.response-section').forEach(s => s.classList.remove('active'));

                // Add active class to clicked tab and corresponding section
                tab.classList.add('active');
                document.getElementById(`response${tab.dataset.tab.charAt(0).toUpperCase() + tab.dataset.tab.slice(1)}`).classList.add('active');
            });
        });
    }

    addKeyValuePair(editorId) {
        const editor = document.getElementById(editorId);
        if (!editor) return;

        const pair = document.createElement('div');
        pair.className = 'key-value-pair';
        pair.innerHTML = `
            <input type="text" class="key-input" placeholder="Key">
            <input type="text" class="value-input" placeholder="Value">
            <button class="remove-pair">×</button>
        `;

        pair.querySelector('.remove-pair').addEventListener('click', () => {
            pair.remove();
        });

        editor.appendChild(pair);
    }

    updateAuthFields(authType) {
        const authFields = document.getElementById('authFields');
        if (!authFields) return;

        authFields.innerHTML = '';

        switch (authType) {
            case 'bearer':
                authFields.innerHTML = `
                    <input type="text" id="bearerToken" placeholder="Bearer Token">
                `;
                break;
            case 'basic':
                authFields.innerHTML = `
                    <input type="text" id="basicUsername" placeholder="Username">
                    <input type="password" id="basicPassword" placeholder="Password">
                `;
                break;
            case 'api-key':
                authFields.innerHTML = `
                    <input type="text" id="apiKeyName" placeholder="Key Name">
                    <input type="text" id="apiKeyValue" placeholder="Key Value">
                    <select id="apiKeyLocation">
                        <option value="header">Header</option>
                        <option value="query">Query Parameter</option>
                    </select>
                `;
                break;
        }
    }

    updateBodyEditor(bodyType) {
        const bodyTextarea = document.getElementById('requestBody');
        if (!bodyTextarea) return;

        switch (bodyType) {
            case 'json':
                bodyTextarea.placeholder = '{"key": "value"}';
                bodyTextarea.value = bodyTextarea.value || '{\n  \n}';
                break;
            case 'form':
                bodyTextarea.placeholder = 'key1=value1&key2=value2';
                break;
            case 'raw':
                bodyTextarea.placeholder = 'Raw text content';
                break;
            case 'binary':
                bodyTextarea.placeholder = 'Binary data (base64 encoded)';
                break;
        }
    }

    async sendRequest() {
        const method = document.getElementById('httpMethod').value;
        const url = document.getElementById('apiUrl').value;

        if (!url) {
            alert('Please enter a URL');
            return;
        }

        // Collect headers
        const headers = {};
        document.querySelectorAll('#headersEditor .key-value-pair').forEach(pair => {
            const key = pair.querySelector('.key-input').value;
            const value = pair.querySelector('.value-input').value;
            if (key && value) {
                headers[key] = value;
            }
        });

        // Collect query parameters
        const params = new URLSearchParams();
        document.querySelectorAll('#paramsEditor .key-value-pair').forEach(pair => {
            const key = pair.querySelector('.key-input').value;
            const value = pair.querySelector('.value-input').value;
            if (key && value) {
                params.append(key, value);
            }
        });

        // Build final URL with parameters
        const finalUrl = params.toString() ? `${url}?${params.toString()}` : url;

        // Prepare request options
        const options = {
            method,
            headers
        };

        // Add authentication
        this.addAuthentication(options);

        // Add body for non-GET requests
        if (method !== 'GET' && method !== 'HEAD') {
            const bodyType = document.getElementById('bodyType').value;
            const bodyContent = document.getElementById('requestBody').value;

            if (bodyContent) {
                switch (bodyType) {
                    case 'json':
                        options.headers['Content-Type'] = 'application/json';
                        options.body = bodyContent;
                        break;
                    case 'form':
                        options.headers['Content-Type'] = 'application/x-www-form-urlencoded';
                        options.body = bodyContent;
                        break;
                    case 'raw':
                        options.body = bodyContent;
                        break;
                }
            }
        }

        // Show loading state
        const sendButton = document.getElementById('sendRequest');
        const originalText = sendButton.textContent;
        sendButton.textContent = '⏳ Sending...';
        sendButton.disabled = true;

        try {
            const startTime = performance.now();
            const response = await fetch(finalUrl, options);
            const endTime = performance.now();
            const responseTime = Math.round(endTime - startTime);

            // Update response status
            document.getElementById('responseStatus').textContent = `${response.status} ${response.statusText}`;
            document.getElementById('responseTime').textContent = `${responseTime}ms`;

            // Get response body
            const responseText = await response.text();
            let formattedResponse = responseText;

            // Try to format JSON
            try {
                const jsonData = JSON.parse(responseText);
                formattedResponse = JSON.stringify(jsonData, null, 2);
            } catch (e) {
                // Not JSON, keep as is
            }

            // Update response body
            document.getElementById('responseBodyContent').textContent = formattedResponse;

            // Update response headers
            const responseHeaders = {};
            response.headers.forEach((value, key) => {
                responseHeaders[key] = value;
            });
            document.getElementById('responseHeadersContent').textContent = JSON.stringify(responseHeaders, null, 2);

            // Save to history
            this.requestHistory.push({
                id: Date.now(),
                method,
                url: finalUrl,
                headers,
                body: options.body,
                response: {
                    status: response.status,
                    statusText: response.statusText,
                    headers: responseHeaders,
                    body: formattedResponse,
                    time: responseTime
                },
                timestamp: new Date()
            });

            // Update status color
            const statusElement = document.getElementById('responseStatus');
            if (response.status >= 200 && response.status < 300) {
                statusElement.className = 'response-status success';
            } else if (response.status >= 400) {
                statusElement.className = 'response-status error';
            } else {
                statusElement.className = 'response-status warning';
            }

        } catch (error) {
            console.error('Request failed:', error);
            document.getElementById('responseStatus').textContent = 'Request Failed';
            document.getElementById('responseStatus').className = 'response-status error';
            document.getElementById('responseBodyContent').textContent = `Error: ${error.message}`;
        } finally {
            // Restore button state
            sendButton.textContent = originalText;
            sendButton.disabled = false;
        }
    }

    addAuthentication(options) {
        const authType = document.getElementById('authType').value;

        switch (authType) {
            case 'bearer':
                const bearerToken = document.getElementById('bearerToken')?.value;
                if (bearerToken) {
                    options.headers['Authorization'] = `Bearer ${bearerToken}`;
                }
                break;
            case 'basic':
                const username = document.getElementById('basicUsername')?.value;
                const password = document.getElementById('basicPassword')?.value;
                if (username && password) {
                    const credentials = btoa(`${username}:${password}`);
                    options.headers['Authorization'] = `Basic ${credentials}`;
                }
                break;
            case 'api-key':
                const keyName = document.getElementById('apiKeyName')?.value;
                const keyValue = document.getElementById('apiKeyValue')?.value;
                const keyLocation = document.getElementById('apiKeyLocation')?.value;
                if (keyName && keyValue) {
                    if (keyLocation === 'header') {
                        options.headers[keyName] = keyValue;
                    }
                    // Query parameter handling would need URL modification
                }
                break;
        }
    }

    saveRequest() {
        const name = prompt('Enter request name:');
        if (!name) return;

        const request = {
            id: Date.now(),
            name,
            method: document.getElementById('httpMethod').value,
            url: document.getElementById('apiUrl').value,
            headers: this.collectKeyValuePairs('headersEditor'),
            params: this.collectKeyValuePairs('paramsEditor'),
            body: document.getElementById('requestBody').value,
            bodyType: document.getElementById('bodyType').value,
            authType: document.getElementById('authType').value,
            created: new Date()
        };

        // Add to default collection
        if (!this.collections.has('default')) {
            this.collections.set('default', {
                name: 'Default Collection',
                requests: []
            });
        }

        this.collections.get('default').requests.push(request);
        this.saveCollections();
        this.devTools.browser.updateStatus(`Request saved: ${name}`);
    }

    collectKeyValuePairs(editorId) {
        const pairs = {};
        document.querySelectorAll(`#${editorId} .key-value-pair`).forEach(pair => {
            const key = pair.querySelector('.key-input').value;
            const value = pair.querySelector('.value-input').value;
            if (key && value) {
                pairs[key] = value;
            }
        });
        return pairs;
    }

    showCollectionsDialog() {
        const dialog = document.createElement('div');
        dialog.className = 'collections-dialog';
        dialog.innerHTML = `
            <div class="dialog-overlay">
                <div class="dialog-content">
                    <div class="dialog-header">
                        <h3>📚 Request Collections</h3>
                        <button class="dialog-close">×</button>
                    </div>
                    <div class="collections-content">
                        <div class="collections-list">
                            ${Array.from(this.collections.entries()).map(([id, collection]) => `
                                <div class="collection-item">
                                    <h4>${collection.name}</h4>
                                    <div class="requests-list">
                                        ${collection.requests.map(request => `
                                            <div class="request-item" data-request-id="${request.id}">
                                                <span class="method-badge ${request.method.toLowerCase()}">${request.method}</span>
                                                <span class="request-name">${request.name}</span>
                                                <button class="load-request">Load</button>
                                            </div>
                                        `).join('')}
                                    </div>
                                </div>
                            `).join('')}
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

        dialog.querySelectorAll('.load-request').forEach(button => {
            button.addEventListener('click', (e) => {
                const requestId = parseInt(e.target.closest('.request-item').dataset.requestId);
                this.loadRequest(requestId);
                document.body.removeChild(dialog);
            });
        });
    }

    loadRequest(requestId) {
        let targetRequest = null;

        // Find request in collections
        for (const collection of this.collections.values()) {
            targetRequest = collection.requests.find(r => r.id === requestId);
            if (targetRequest) break;
        }

        if (!targetRequest) return;

        // Load request data into form
        document.getElementById('httpMethod').value = targetRequest.method;
        document.getElementById('apiUrl').value = targetRequest.url;
        document.getElementById('requestBody').value = targetRequest.body || '';
        document.getElementById('bodyType').value = targetRequest.bodyType || 'json';
        document.getElementById('authType').value = targetRequest.authType || 'none';

        // Load headers
        this.loadKeyValuePairs('headersEditor', targetRequest.headers);

        // Load parameters
        this.loadKeyValuePairs('paramsEditor', targetRequest.params);

        // Update UI
        this.updateBodyEditor(targetRequest.bodyType);
        this.updateAuthFields(targetRequest.authType);

        this.devTools.browser.updateStatus(`Request loaded: ${targetRequest.name}`);
    }

    loadKeyValuePairs(editorId, pairs) {
        const editor = document.getElementById(editorId);
        if (!editor || !pairs) return;

        // Clear existing pairs
        editor.innerHTML = '';

        // Add pairs
        Object.entries(pairs).forEach(([key, value]) => {
            this.addKeyValuePair(editorId);
            const lastPair = editor.lastElementChild;
            lastPair.querySelector('.key-input').value = key;
            lastPair.querySelector('.value-input').value = value;
        });
    }

    setupEnvironments() {
        // Default environment
        this.environments.set('default', {
            name: 'Default',
            variables: {
                baseUrl: 'http://localhost:3000',
                apiKey: 'your-api-key-here'
            }
        });
    }

    async saveCollections() {
        const collectionsData = Array.from(this.collections.entries());

        if (window.__TAURI__) {
            try {
                await window.__TAURI__.invoke('save_api_collections', { collectionsData });
            } catch (error) {
                console.error('Error saving collections:', error);
            }
        } else {
            localStorage.setItem('apiCollections', JSON.stringify(collectionsData));
        }
    }

    async loadCollections() {
        try {
            let collectionsData = [];

            if (window.__TAURI__) {
                collectionsData = await window.__TAURI__.invoke('load_api_collections');
            } else {
                const stored = localStorage.getItem('apiCollections');
                if (stored) {
                    collectionsData = JSON.parse(stored);
                }
            }

            if (collectionsData.length > 0) {
                this.collections = new Map(collectionsData);
            }
        } catch (error) {
            console.warn('Error loading collections:', error);
        }
    }

    getState() {
        return {
            requestHistory: this.requestHistory,
            collections: Array.from(this.collections.entries()),
            environments: Array.from(this.environments.entries()),
            activeEnvironment: this.activeEnvironment
        };
    }

    setState(state) {
        if (state.requestHistory) {
            this.requestHistory = state.requestHistory;
        }
        if (state.collections) {
            this.collections = new Map(state.collections);
        }
        if (state.environments) {
            this.environments = new Map(state.environments);
        }
        if (state.activeEnvironment) {
            this.activeEnvironment = state.activeEnvironment;
        }
    }

    getStats() {
        return {
            requestHistory: this.requestHistory.length,
            collections: this.collections.size,
            totalRequests: Array.from(this.collections.values()).reduce((sum, col) => sum + col.requests.length, 0),
            environments: this.environments.size
        };
    }
}

// Export for use in other modules
window.CodeEditorPanel = CodeEditorPanel;
window.APITesterPanel = APITesterPanel;
