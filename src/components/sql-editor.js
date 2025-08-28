/**
 * Editor de Consultas SQL con Syntax Highlighting
 * Proporciona un editor avanzado para escribir y ejecutar consultas SQL
 */

class SQLEditor {
    constructor(containerId, options = {}) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.options = {
            theme: 'dark',
            fontSize: 14,
            tabSize: 2,
            autoComplete: true,
            lineNumbers: true,
            wordWrap: true,
            ...options
        };
        
        this.history = [];
        this.historyIndex = -1;
        this.currentConnection = null;
        
        this.init();
    }
    
    init() {
        if (!this.container) {
            console.error(`Container with id '${this.containerId}' not found`);
            return;
        }
        
        this.createEditorHTML();
        this.setupEventListeners();
        this.loadSQLKeywords();
        this.setupAutoComplete();
        
        console.log('SQL Editor inicializado correctamente');
    }
    
    createEditorHTML() {
        this.container.innerHTML = `
            <div class="sql-editor-container">
                <div class="sql-editor-toolbar">
                    <div class="toolbar-left">
                        <button id="execute-btn" class="btn btn-primary" title="Ejecutar consulta (Ctrl+Enter)">
                            <span class="icon">▶️</span> Ejecutar
                        </button>
                        <button id="format-btn" class="btn btn-secondary" title="Formatear SQL">
                            <span class="icon">🎨</span> Formatear
                        </button>
                        <button id="clear-btn" class="btn btn-secondary" title="Limpiar editor">
                            <span class="icon">🗑️</span> Limpiar
                        </button>
                    </div>
                    <div class="toolbar-center">
                        <select id="connection-select" class="connection-select">
                            <option value="">Seleccionar conexión...</option>
                        </select>
                    </div>
                    <div class="toolbar-right">
                        <button id="history-btn" class="btn btn-secondary" title="Historial de consultas">
                            <span class="icon">📋</span> Historial
                        </button>
                        <button id="save-btn" class="btn btn-secondary" title="Guardar consulta">
                            <span class="icon">💾</span> Guardar
                        </button>
                    </div>
                </div>
                
                <div class="sql-editor-main">
                    <div class="editor-panel">
                        <div class="editor-header">
                            <span class="editor-title">📝 Editor SQL</span>
                            <div class="editor-info">
                                <span id="cursor-position">Línea 1, Columna 1</span>
                                <span id="selection-info"></span>
                            </div>
                        </div>
                        <div class="editor-wrapper">
                            <div class="line-numbers" id="line-numbers"></div>
                            <textarea 
                                id="sql-textarea" 
                                class="sql-textarea"
                                placeholder="-- Escribe tu consulta SQL aquí
SELECT * FROM usuarios WHERE activo = 1;

-- Ejemplos de consultas:
-- SELECT nombre, email FROM usuarios LIMIT 10;
-- INSERT INTO productos (nombre, precio) VALUES ('Producto', 99.99);
-- UPDATE usuarios SET activo = 0 WHERE id = 1;
-- DELETE FROM logs WHERE fecha < '2025-01-01';"
                                spellcheck="false"
                            ></textarea>
                            <div class="autocomplete-popup" id="autocomplete-popup"></div>
                        </div>
                    </div>
                    
                    <div class="results-panel">
                        <div class="results-header">
                            <span class="results-title">📊 Resultados</span>
                            <div class="results-actions">
                                <button id="export-btn" class="btn btn-sm btn-secondary" title="Exportar resultados">
                                    <span class="icon">📤</span> Exportar
                                </button>
                                <button id="clear-results-btn" class="btn btn-sm btn-secondary" title="Limpiar resultados">
                                    <span class="icon">🗑️</span> Limpiar
                                </button>
                            </div>
                        </div>
                        <div class="results-content" id="results-content">
                            <div class="no-results">
                                <div class="no-results-icon">🔍</div>
                                <div class="no-results-text">
                                    <h3>Sin resultados</h3>
                                    <p>Ejecuta una consulta SQL para ver los resultados aquí</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="sql-editor-status">
                    <div class="status-left">
                        <span id="connection-status" class="status-item">
                            <span class="status-dot disconnected"></span>
                            Sin conexión
                        </span>
                    </div>
                    <div class="status-center">
                        <span id="query-status" class="status-item"></span>
                    </div>
                    <div class="status-right">
                        <span id="execution-time" class="status-item"></span>
                        <span id="rows-count" class="status-item"></span>
                    </div>
                </div>
            </div>
        `;
    }
    
    setupEventListeners() {
        const textarea = document.getElementById('sql-textarea');
        const executeBtn = document.getElementById('execute-btn');
        const formatBtn = document.getElementById('format-btn');
        const clearBtn = document.getElementById('clear-btn');
        const historyBtn = document.getElementById('history-btn');
        const saveBtn = document.getElementById('save-btn');
        const connectionSelect = document.getElementById('connection-select');
        
        // Editor events
        if (textarea) {
            textarea.addEventListener('input', () => this.onTextChange());
            textarea.addEventListener('keydown', (e) => this.onKeyDown(e));
            textarea.addEventListener('scroll', () => this.syncLineNumbers());
            textarea.addEventListener('click', () => this.updateCursorPosition());
            textarea.addEventListener('keyup', () => this.updateCursorPosition());
        }
        
        // Toolbar events
        if (executeBtn) {
            executeBtn.addEventListener('click', () => this.executeQuery());
        }
        
        if (formatBtn) {
            formatBtn.addEventListener('click', () => this.formatSQL());
        }
        
        if (clearBtn) {
            clearBtn.addEventListener('click', () => this.clearEditor());
        }
        
        if (historyBtn) {
            historyBtn.addEventListener('click', () => this.showHistory());
        }
        
        if (saveBtn) {
            saveBtn.addEventListener('click', () => this.saveQuery());
        }
        
        if (connectionSelect) {
            connectionSelect.addEventListener('change', (e) => this.setConnection(e.target.value));
        }
        
        // Global shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') {
                e.preventDefault();
                this.executeQuery();
            }
        });
    }
    
    loadSQLKeywords() {
        this.sqlKeywords = {
            keywords: [
                'SELECT', 'FROM', 'WHERE', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'DROP', 'ALTER',
                'TABLE', 'INDEX', 'VIEW', 'DATABASE', 'SCHEMA', 'TRIGGER', 'PROCEDURE', 'FUNCTION',
                'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'UNION', 'INTERSECT',
                'EXCEPT', 'GROUP', 'BY', 'HAVING', 'ORDER', 'ASC', 'DESC', 'LIMIT', 'OFFSET',
                'DISTINCT', 'ALL', 'AS', 'ALIAS', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
                'IF', 'EXISTS', 'NOT', 'NULL', 'IS', 'IN', 'BETWEEN', 'LIKE', 'ILIKE',
                'AND', 'OR', 'XOR', 'TRUE', 'FALSE'
            ],
            functions: [
                'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'FLOOR', 'CEIL', 'ABS',
                'UPPER', 'LOWER', 'TRIM', 'LTRIM', 'RTRIM', 'LENGTH', 'SUBSTRING', 'REPLACE',
                'CONCAT', 'COALESCE', 'NULLIF', 'CAST', 'CONVERT', 'DATE', 'TIME', 'DATETIME',
                'NOW', 'CURRENT_DATE', 'CURRENT_TIME', 'CURRENT_TIMESTAMP'
            ],
            types: [
                'INTEGER', 'INT', 'BIGINT', 'SMALLINT', 'TINYINT', 'DECIMAL', 'NUMERIC',
                'FLOAT', 'DOUBLE', 'REAL', 'VARCHAR', 'CHAR', 'TEXT', 'BLOB', 'CLOB',
                'DATE', 'TIME', 'DATETIME', 'TIMESTAMP', 'BOOLEAN', 'BOOL', 'JSON', 'UUID'
            ]
        };
    }
    
    setupAutoComplete() {
        // Implementar autocompletado básico
        this.autoCompleteItems = [
            ...this.sqlKeywords.keywords,
            ...this.sqlKeywords.functions,
            ...this.sqlKeywords.types
        ];
    }
    
    onTextChange() {
        this.applySyntaxHighlighting();
        this.updateLineNumbers();
        this.checkAutoComplete();
    }
    
    onKeyDown(e) {
        // Tab para indentación
        if (e.key === 'Tab') {
            e.preventDefault();
            this.insertTab();
        }
        
        // Ctrl+Enter para ejecutar
        if (e.ctrlKey && e.key === 'Enter') {
            e.preventDefault();
            this.executeQuery();
        }
        
        // Historial con flechas
        if (e.ctrlKey && e.key === 'ArrowUp') {
            e.preventDefault();
            this.navigateHistory(-1);
        }
        
        if (e.ctrlKey && e.key === 'ArrowDown') {
            e.preventDefault();
            this.navigateHistory(1);
        }
    }
    
    applySyntaxHighlighting() {
        // Implementación básica de syntax highlighting
        // En una implementación real, usarías una librería como CodeMirror o Monaco Editor
        const textarea = document.getElementById('sql-textarea');
        if (!textarea) return;
        
        // Por ahora, solo actualizamos el estado
        this.updateCursorPosition();
    }
    
    updateLineNumbers() {
        const textarea = document.getElementById('sql-textarea');
        const lineNumbers = document.getElementById('line-numbers');
        
        if (!textarea || !lineNumbers) return;
        
        const lines = textarea.value.split('\n');
        const lineNumbersHTML = lines.map((_, index) => 
            `<div class="line-number">${index + 1}</div>`
        ).join('');
        
        lineNumbers.innerHTML = lineNumbersHTML;
    }
    
    syncLineNumbers() {
        const textarea = document.getElementById('sql-textarea');
        const lineNumbers = document.getElementById('line-numbers');
        
        if (!textarea || !lineNumbers) return;
        
        lineNumbers.scrollTop = textarea.scrollTop;
    }
    
    updateCursorPosition() {
        const textarea = document.getElementById('sql-textarea');
        const cursorPosition = document.getElementById('cursor-position');
        
        if (!textarea || !cursorPosition) return;
        
        const text = textarea.value;
        const cursorPos = textarea.selectionStart;
        const lines = text.substring(0, cursorPos).split('\n');
        const line = lines.length;
        const column = lines[lines.length - 1].length + 1;
        
        cursorPosition.textContent = `Línea ${line}, Columna ${column}`;
        
        // Actualizar información de selección
        const selectionInfo = document.getElementById('selection-info');
        if (selectionInfo) {
            const selectionLength = textarea.selectionEnd - textarea.selectionStart;
            if (selectionLength > 0) {
                selectionInfo.textContent = `(${selectionLength} caracteres seleccionados)`;
            } else {
                selectionInfo.textContent = '';
            }
        }
    }
    
    insertTab() {
        const textarea = document.getElementById('sql-textarea');
        if (!textarea) return;
        
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const spaces = ' '.repeat(this.options.tabSize);
        
        textarea.value = textarea.value.substring(0, start) + spaces + textarea.value.substring(end);
        textarea.selectionStart = textarea.selectionEnd = start + spaces.length;
        
        this.onTextChange();
    }
    
    async executeQuery() {
        const textarea = document.getElementById('sql-textarea');
        if (!textarea || !textarea.value.trim()) {
            this.showNotification('Por favor ingresa una consulta SQL', 'warning');
            return;
        }
        
        if (!this.currentConnection) {
            this.showNotification('Por favor selecciona una conexión de base de datos', 'warning');
            return;
        }
        
        const query = textarea.value.trim();
        this.addToHistory(query);
        
        try {
            this.setQueryStatus('Ejecutando consulta...', 'loading');
            const startTime = Date.now();
            
            // Ejecutar consulta usando la API de Tauri
            const result = await this.executeQueryAPI(query);
            
            const executionTime = Date.now() - startTime;
            this.displayResults(result, executionTime);
            this.setQueryStatus('Consulta ejecutada correctamente', 'success');
            
        } catch (error) {
            console.error('Error ejecutando consulta:', error);
            this.displayError(error);
            this.setQueryStatus('Error ejecutando consulta', 'error');
        }
    }
    
    async executeQueryAPI(query) {
        // Importar invoke dinámicamente
        const { invoke } = await import('@tauri-apps/api/core');
        
        return await invoke('execute_query', {
            connectionId: this.currentConnection,
            query: query,
            params: []
        });
    }
    
    displayResults(result, executionTime) {
        const resultsContent = document.getElementById('results-content');
        const executionTimeSpan = document.getElementById('execution-time');
        const rowsCountSpan = document.getElementById('rows-count');
        
        if (!resultsContent) return;
        
        // Actualizar estadísticas
        if (executionTimeSpan) {
            executionTimeSpan.textContent = `⏱️ ${executionTime}ms`;
        }
        
        if (rowsCountSpan) {
            const rowCount = result.rows ? result.rows.length : result.affected_rows || 0;
            rowsCountSpan.textContent = `📊 ${rowCount} filas`;
        }
        
        // Mostrar resultados
        if (result.rows && result.rows.length > 0) {
            resultsContent.innerHTML = this.createResultsTable(result);
        } else {
            resultsContent.innerHTML = `
                <div class="query-success">
                    <div class="success-icon">✅</div>
                    <div class="success-text">
                        <h3>Consulta ejecutada correctamente</h3>
                        <p>Filas afectadas: ${result.affected_rows || 0}</p>
                        <p>Tiempo de ejecución: ${executionTime}ms</p>
                    </div>
                </div>
            `;
        }
    }
    
    createResultsTable(result) {
        if (!result.columns || !result.rows) return '';
        
        const headers = result.columns.map(col => `<th>${col}</th>`).join('');
        const rows = result.rows.map(row => {
            const cells = row.map(cell => {
                const value = cell === null ? '<em>NULL</em>' : String(cell);
                return `<td>${value}</td>`;
            }).join('');
            return `<tr>${cells}</tr>`;
        }).join('');
        
        return `
            <div class="results-table-container">
                <table class="results-table">
                    <thead>
                        <tr>${headers}</tr>
                    </thead>
                    <tbody>
                        ${rows}
                    </tbody>
                </table>
            </div>
        `;
    }
    
    displayError(error) {
        const resultsContent = document.getElementById('results-content');
        if (!resultsContent) return;
        
        resultsContent.innerHTML = `
            <div class="query-error">
                <div class="error-icon">❌</div>
                <div class="error-text">
                    <h3>Error ejecutando consulta</h3>
                    <p class="error-message">${error.toString()}</p>
                </div>
            </div>
        `;
    }
    
    setQueryStatus(message, type = 'info') {
        const queryStatus = document.getElementById('query-status');
        if (!queryStatus) return;
        
        queryStatus.textContent = message;
        queryStatus.className = `status-item status-${type}`;
        
        // Limpiar después de 5 segundos
        setTimeout(() => {
            queryStatus.textContent = '';
            queryStatus.className = 'status-item';
        }, 5000);
    }
    
    addToHistory(query) {
        this.history.unshift(query);
        if (this.history.length > 50) {
            this.history = this.history.slice(0, 50);
        }
        this.historyIndex = -1;
    }
    
    navigateHistory(direction) {
        if (this.history.length === 0) return;
        
        this.historyIndex += direction;
        
        if (this.historyIndex < 0) {
            this.historyIndex = -1;
            return;
        }
        
        if (this.historyIndex >= this.history.length) {
            this.historyIndex = this.history.length - 1;
        }
        
        const textarea = document.getElementById('sql-textarea');
        if (textarea && this.history[this.historyIndex]) {
            textarea.value = this.history[this.historyIndex];
            this.onTextChange();
        }
    }
    
    formatSQL() {
        const textarea = document.getElementById('sql-textarea');
        if (!textarea || !textarea.value.trim()) return;
        
        // Formateo básico de SQL
        let formatted = textarea.value
            .replace(/\s+/g, ' ')
            .replace(/\s*,\s*/g, ',\n    ')
            .replace(/\s*(SELECT|FROM|WHERE|JOIN|INNER JOIN|LEFT JOIN|RIGHT JOIN|GROUP BY|ORDER BY|HAVING)\s+/gi, '\n$1 ')
            .replace(/\s*;\s*/g, ';\n\n')
            .trim();
        
        textarea.value = formatted;
        this.onTextChange();
        this.showNotification('SQL formateado correctamente', 'success');
    }
    
    clearEditor() {
        const textarea = document.getElementById('sql-textarea');
        if (textarea) {
            textarea.value = '';
            this.onTextChange();
        }
        
        const resultsContent = document.getElementById('results-content');
        if (resultsContent) {
            resultsContent.innerHTML = `
                <div class="no-results">
                    <div class="no-results-icon">🔍</div>
                    <div class="no-results-text">
                        <h3>Sin resultados</h3>
                        <p>Ejecuta una consulta SQL para ver los resultados aquí</p>
                    </div>
                </div>
            `;
        }
    }
    
    setConnection(connectionId) {
        this.currentConnection = connectionId;
        const connectionStatus = document.getElementById('connection-status');
        
        if (connectionStatus) {
            if (connectionId) {
                connectionStatus.innerHTML = `
                    <span class="status-dot connected"></span>
                    Conectado: ${connectionId}
                `;
            } else {
                connectionStatus.innerHTML = `
                    <span class="status-dot disconnected"></span>
                    Sin conexión
                `;
            }
        }
    }
    
    showNotification(message, type = 'info') {
        if (window.notificationManager) {
            window.notificationManager.show(message, type);
        } else {
            console.log(`[${type.toUpperCase()}] ${message}`);
        }
    }
    
    // Métodos públicos para integración
    setValue(value) {
        const textarea = document.getElementById('sql-textarea');
        if (textarea) {
            textarea.value = value;
            this.onTextChange();
        }
    }
    
    getValue() {
        const textarea = document.getElementById('sql-textarea');
        return textarea ? textarea.value : '';
    }
    
    focus() {
        const textarea = document.getElementById('sql-textarea');
        if (textarea) {
            textarea.focus();
        }
    }
    
    getSelectedText() {
        const textarea = document.getElementById('sql-textarea');
        if (!textarea) return '';
        
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        return textarea.value.substring(start, end);
    }
}

// Exportar para uso global
window.SQLEditor = SQLEditor;
