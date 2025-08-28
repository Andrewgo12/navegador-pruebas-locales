/**
 * Visor de Logs y Sistema de Debugging
 * Proporciona una interfaz avanzada para visualizar, filtrar y gestionar logs del sistema
 */

class LogViewer {
    constructor(containerId, options = {}) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.options = {
            autoRefresh: true,
            refreshInterval: 5000,
            maxEntries: 1000,
            showTimestamps: true,
            showLevels: true,
            showCategories: true,
            showModules: true,
            ...options
        };
        
        this.logs = [];
        this.filteredLogs = [];
        this.currentFilters = {};
        this.isAutoRefreshing = false;
        this.refreshTimer = null;
        this.selectedEntry = null;
        
        this.init();
    }
    
    async init() {
        if (!this.container) {
            console.error(`Container with id '${this.containerId}' not found`);
            return;
        }
        
        this.createViewerHTML();
        this.setupEventListeners();
        await this.loadLogs();
        
        if (this.options.autoRefresh) {
            this.startAutoRefresh();
        }
        
        console.log('LogViewer inicializado correctamente');
    }
    
    createViewerHTML() {
        this.container.innerHTML = `
            <div class="log-viewer-container">
                <div class="log-viewer-header">
                    <div class="header-left">
                        <h2 class="viewer-title">
                            <span class="icon">📋</span>
                            Sistema de Logs
                        </h2>
                        <div class="status-indicators">
                            <span id="log-count" class="status-badge">0 entradas</span>
                            <span id="auto-refresh-status" class="status-badge ${this.options.autoRefresh ? 'active' : ''}">
                                <span class="icon">🔄</span>
                                Auto-refresh
                            </span>
                        </div>
                    </div>
                    <div class="header-right">
                        <div class="search-controls">
                            <input type="text" id="log-search" placeholder="Buscar en logs..." class="search-input">
                            <button id="search-btn" class="btn btn-icon" title="Buscar">
                                <span class="icon">🔍</span>
                            </button>
                            <label class="checkbox-label">
                                <input type="checkbox" id="regex-search">
                                <span class="checkmark"></span>
                                Regex
                            </label>
                        </div>
                        <div class="action-controls">
                            <button id="refresh-btn" class="btn btn-secondary">
                                <span class="icon">🔄</span>
                                Actualizar
                            </button>
                            <button id="clear-btn" class="btn btn-warning">
                                <span class="icon">🗑️</span>
                                Limpiar
                            </button>
                            <div class="dropdown">
                                <button id="export-menu-btn" class="btn btn-secondary dropdown-toggle">
                                    <span class="icon">📤</span>
                                    Exportar
                                </button>
                                <div id="export-menu" class="dropdown-menu">
                                    <a href="#" id="export-json">📄 JSON</a>
                                    <a href="#" id="export-csv">📊 CSV</a>
                                    <a href="#" id="export-txt">📝 Texto</a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="log-viewer-content">
                    <div class="filters-panel">
                        <div class="filter-section">
                            <h3>Filtros</h3>
                            
                            <div class="filter-group">
                                <label>Nivel</label>
                                <select id="level-filter" class="filter-select">
                                    <option value="">Todos los niveles</option>
                                    <option value="TRACE">🔍 Trace</option>
                                    <option value="DEBUG">🐛 Debug</option>
                                    <option value="INFO">ℹ️ Info</option>
                                    <option value="WARN">⚠️ Warning</option>
                                    <option value="ERROR">❌ Error</option>
                                    <option value="FATAL">💀 Fatal</option>
                                </select>
                            </div>
                            
                            <div class="filter-group">
                                <label>Categoría</label>
                                <select id="category-filter" class="filter-select">
                                    <option value="">Todas las categorías</option>
                                    <option value="SYSTEM">⚙️ Sistema</option>
                                    <option value="DATABASE">🗄️ Base de Datos</option>
                                    <option value="SECURITY">🔒 Seguridad</option>
                                    <option value="NETWORK">🌐 Red</option>
                                    <option value="UI">🎨 Interfaz</option>
                                    <option value="PERFORMANCE">⚡ Rendimiento</option>
                                    <option value="USER">👤 Usuario</option>
                                </select>
                            </div>
                            
                            <div class="filter-group">
                                <label>Módulo</label>
                                <input type="text" id="module-filter" class="filter-input" placeholder="Filtrar por módulo">
                            </div>
                            
                            <div class="filter-group">
                                <label>Tiempo</label>
                                <select id="time-filter" class="filter-select">
                                    <option value="">Todo el tiempo</option>
                                    <option value="5m">Últimos 5 minutos</option>
                                    <option value="15m">Últimos 15 minutos</option>
                                    <option value="1h">Última hora</option>
                                    <option value="6h">Últimas 6 horas</option>
                                    <option value="24h">Últimas 24 horas</option>
                                    <option value="custom">Personalizado...</option>
                                </select>
                            </div>
                            
                            <div id="custom-time-range" class="filter-group hidden">
                                <label>Desde</label>
                                <input type="datetime-local" id="start-time" class="filter-input">
                                <label>Hasta</label>
                                <input type="datetime-local" id="end-time" class="filter-input">
                            </div>
                            
                            <div class="filter-actions">
                                <button id="apply-filters-btn" class="btn btn-primary btn-sm">Aplicar</button>
                                <button id="clear-filters-btn" class="btn btn-secondary btn-sm">Limpiar</button>
                            </div>
                        </div>
                        
                        <div class="stats-section">
                            <h3>Estadísticas</h3>
                            <div id="log-stats" class="stats-content">
                                <div class="loading">Cargando estadísticas...</div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="logs-main">
                        <div class="logs-toolbar">
                            <div class="toolbar-left">
                                <div class="view-controls">
                                    <button id="table-view-btn" class="btn btn-icon active" title="Vista de tabla">
                                        <span class="icon">📋</span>
                                    </button>
                                    <button id="raw-view-btn" class="btn btn-icon" title="Vista raw">
                                        <span class="icon">📄</span>
                                    </button>
                                </div>
                                <div class="display-options">
                                    <label class="checkbox-label">
                                        <input type="checkbox" id="show-details" checked>
                                        <span class="checkmark"></span>
                                        Detalles
                                    </label>
                                    <label class="checkbox-label">
                                        <input type="checkbox" id="show-location">
                                        <span class="checkmark"></span>
                                        Ubicación
                                    </label>
                                    <label class="checkbox-label">
                                        <input type="checkbox" id="auto-scroll" checked>
                                        <span class="checkmark"></span>
                                        Auto-scroll
                                    </label>
                                </div>
                            </div>
                            <div class="toolbar-right">
                                <select id="entries-per-page" class="entries-select">
                                    <option value="50">50 entradas</option>
                                    <option value="100" selected>100 entradas</option>
                                    <option value="250">250 entradas</option>
                                    <option value="500">500 entradas</option>
                                    <option value="1000">1000 entradas</option>
                                </select>
                            </div>
                        </div>
                        
                        <div id="logs-container" class="logs-table-view">
                            <div class="loading-state">
                                <div class="loading-spinner"></div>
                                <p>Cargando logs...</p>
                            </div>
                        </div>
                        
                        <div class="pagination-controls">
                            <button id="prev-page-btn" class="btn btn-secondary btn-sm" disabled>
                                <span class="icon">◀</span>
                                Anterior
                            </button>
                            <span id="page-info" class="page-info">Página 1 de 1</span>
                            <button id="next-page-btn" class="btn btn-secondary btn-sm" disabled>
                                Siguiente
                                <span class="icon">▶</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Modal de detalles de log -->
            <div id="log-details-modal" class="modal hidden">
                <div class="modal-content large">
                    <div class="modal-header">
                        <h3>Detalles del Log</h3>
                        <button class="close-btn" onclick="closeLogDetailsModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div id="log-details-content">
                            <!-- Contenido dinámico -->
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="closeLogDetailsModal()">
                            Cerrar
                        </button>
                        <button type="button" id="copy-log-btn" class="btn btn-primary">
                            <span class="icon">📋</span>
                            Copiar
                        </button>
                    </div>
                </div>
            </div>
            
            <!-- Modal de configuración -->
            <div id="log-config-modal" class="modal hidden">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Configuración de Logs</h3>
                        <button class="close-btn" onclick="closeLogConfigModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="log-config-form">
                            <div class="form-group">
                                <label for="config-enabled">Logging Habilitado</label>
                                <input type="checkbox" id="config-enabled" checked>
                            </div>
                            
                            <div class="form-group">
                                <label for="config-min-level">Nivel Mínimo</label>
                                <select id="config-min-level">
                                    <option value="TRACE">Trace</option>
                                    <option value="DEBUG">Debug</option>
                                    <option value="INFO" selected>Info</option>
                                    <option value="WARN">Warning</option>
                                    <option value="ERROR">Error</option>
                                    <option value="FATAL">Fatal</option>
                                </select>
                            </div>
                            
                            <div class="form-group">
                                <label for="config-max-entries">Máximo de Entradas</label>
                                <input type="number" id="config-max-entries" value="10000" min="100" max="100000">
                            </div>
                            
                            <div class="form-group">
                                <label for="config-file-logging">Logging a Archivo</label>
                                <input type="checkbox" id="config-file-logging" checked>
                            </div>
                            
                            <div class="form-group">
                                <label for="config-console-logging">Logging a Consola</label>
                                <input type="checkbox" id="config-console-logging" checked>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="closeLogConfigModal()">
                            Cancelar
                        </button>
                        <button type="submit" form="log-config-form" class="btn btn-primary">
                            <span class="icon">💾</span>
                            Guardar
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
    
    setupEventListeners() {
        // Búsqueda
        document.getElementById('log-search').addEventListener('input', (e) => {
            this.searchLogs(e.target.value);
        });
        
        document.getElementById('search-btn').addEventListener('click', () => {
            const query = document.getElementById('log-search').value;
            this.searchLogs(query);
        });
        
        // Controles principales
        document.getElementById('refresh-btn').addEventListener('click', () => this.refreshLogs());
        document.getElementById('clear-btn').addEventListener('click', () => this.clearLogs());
        
        // Auto-refresh toggle
        document.getElementById('auto-refresh-status').addEventListener('click', () => {
            this.toggleAutoRefresh();
        });
        
        // Filtros
        document.getElementById('apply-filters-btn').addEventListener('click', () => this.applyFilters());
        document.getElementById('clear-filters-btn').addEventListener('click', () => this.clearFilters());
        
        // Filtro de tiempo personalizado
        document.getElementById('time-filter').addEventListener('change', (e) => {
            const customRange = document.getElementById('custom-time-range');
            if (e.target.value === 'custom') {
                customRange.classList.remove('hidden');
            } else {
                customRange.classList.add('hidden');
            }
        });
        
        // Vistas
        document.getElementById('table-view-btn').addEventListener('click', () => this.setView('table'));
        document.getElementById('raw-view-btn').addEventListener('click', () => this.setView('raw'));
        
        // Opciones de display
        document.getElementById('show-details').addEventListener('change', () => this.updateDisplay());
        document.getElementById('show-location').addEventListener('change', () => this.updateDisplay());
        document.getElementById('auto-scroll').addEventListener('change', () => this.updateAutoScroll());
        
        // Paginación
        document.getElementById('prev-page-btn').addEventListener('click', () => this.previousPage());
        document.getElementById('next-page-btn').addEventListener('click', () => this.nextPage());
        document.getElementById('entries-per-page').addEventListener('change', () => this.updateEntriesPerPage());
        
        // Exportación
        document.getElementById('export-menu-btn').addEventListener('click', () => this.toggleExportMenu());
        document.getElementById('export-json').addEventListener('click', () => this.exportLogs('json'));
        document.getElementById('export-csv').addEventListener('click', () => this.exportLogs('csv'));
        document.getElementById('export-txt').addEventListener('click', () => this.exportLogs('text'));
        
        // Configuración
        document.getElementById('log-config-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveConfiguration();
        });
        
        // Atajos de teclado
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'f') {
                e.preventDefault();
                document.getElementById('log-search').focus();
            }
            if (e.key === 'F5') {
                e.preventDefault();
                this.refreshLogs();
            }
        });
    }
    
    async loadLogs() {
        try {
            const { invoke } = await import('@tauri-apps/api/core');
            
            // Obtener logs con filtros actuales
            const logs = await invoke('get_log_entries', {
                level: this.currentFilters.level || null,
                category: this.currentFilters.category || null,
                module: this.currentFilters.module || null,
                startTime: this.currentFilters.startTime || null,
                endTime: this.currentFilters.endTime || null,
                search: this.currentFilters.search || null,
                limit: parseInt(document.getElementById('entries-per-page').value) || 100,
                offset: 0
            });
            
            this.logs = logs;
            this.filteredLogs = [...logs];
            
            this.renderLogs();
            this.updateStats();
            this.updateUI();
            
            console.log('Logs cargados:', logs.length);
            
        } catch (error) {
            console.error('Error cargando logs:', error);
            this.showNotification('Error cargando logs', 'error');
        }
    }
    
    renderLogs() {
        const container = document.getElementById('logs-container');
        const isTableView = container.classList.contains('logs-table-view');
        
        if (this.filteredLogs.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📋</div>
                    <h3>No hay logs disponibles</h3>
                    <p>No se encontraron entradas de log con los filtros actuales</p>
                    <button class="btn btn-primary" onclick="logViewer.clearFilters()">
                        <span class="icon">🔄</span>
                        Limpiar Filtros
                    </button>
                </div>
            `;
            return;
        }
        
        if (isTableView) {
            this.renderTableView(container);
        } else {
            this.renderRawView(container);
        }
        
        // Auto-scroll si está habilitado
        if (document.getElementById('auto-scroll').checked) {
            container.scrollTop = container.scrollHeight;
        }
    }
    
    renderTableView(container) {
        const showDetails = document.getElementById('show-details').checked;
        const showLocation = document.getElementById('show-location').checked;
        
        const tableHTML = `
            <table class="logs-table">
                <thead>
                    <tr>
                        <th class="timestamp-col">Timestamp</th>
                        <th class="level-col">Nivel</th>
                        <th class="category-col">Categoría</th>
                        <th class="module-col">Módulo</th>
                        <th class="message-col">Mensaje</th>
                        ${showLocation ? '<th class="location-col">Ubicación</th>' : ''}
                        <th class="actions-col">Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    ${this.filteredLogs.map(log => this.createLogRow(log, showDetails, showLocation)).join('')}
                </tbody>
            </table>
        `;
        
        container.innerHTML = tableHTML;
    }
    
    createLogRow(log, showDetails, showLocation) {
        const levelClass = `level-${log.level.toLowerCase()}`;
        const timestamp = new Date(log.timestamp).toLocaleString();
        
        return `
            <tr class="log-row ${levelClass}" data-log-id="${log.id}">
                <td class="timestamp-cell" title="${timestamp}">
                    ${this.formatTimestamp(log.timestamp)}
                </td>
                <td class="level-cell">
                    <span class="level-badge ${levelClass}">
                        ${this.getLevelIcon(log.level)} ${log.level}
                    </span>
                </td>
                <td class="category-cell">
                    <span class="category-badge">
                        ${this.getCategoryIcon(log.category)} ${log.category}
                    </span>
                </td>
                <td class="module-cell" title="${log.module}">
                    ${this.truncateText(log.module, 20)}
                </td>
                <td class="message-cell">
                    <div class="message-content">
                        ${this.escapeHtml(log.message)}
                        ${showDetails && log.details ? `
                            <div class="message-details">
                                ${this.escapeHtml(log.details)}
                            </div>
                        ` : ''}
                    </div>
                </td>
                ${showLocation ? `
                    <td class="location-cell">
                        ${log.file ? `${log.file}:${log.line}` : '-'}
                    </td>
                ` : ''}
                <td class="actions-cell">
                    <button class="btn btn-icon btn-sm" onclick="logViewer.showLogDetails('${log.id}')" title="Ver detalles">
                        <span class="icon">👁️</span>
                    </button>
                    <button class="btn btn-icon btn-sm" onclick="logViewer.copyLog('${log.id}')" title="Copiar">
                        <span class="icon">📋</span>
                    </button>
                </td>
            </tr>
        `;
    }
    
    renderRawView(container) {
        const rawHTML = this.filteredLogs.map(log => {
            const timestamp = new Date(log.timestamp).toISOString();
            const levelIcon = this.getLevelIcon(log.level);
            
            let output = `[${timestamp}] ${levelIcon} ${log.level} ${log.category} ${log.module}: ${log.message}`;
            
            if (log.details) {
                output += `\n  Details: ${log.details}`;
            }
            
            if (log.file && log.line) {
                output += `\n  Location: ${log.file}:${log.line}`;
            }
            
            return `<div class="raw-log-entry level-${log.level.toLowerCase()}" data-log-id="${log.id}">${this.escapeHtml(output)}</div>`;
        }).join('\n');
        
        container.innerHTML = `<div class="raw-logs-container">${rawHTML}</div>`;
    }
    
    // Métodos de utilidad
    getLevelIcon(level) {
        const icons = {
            'TRACE': '🔍',
            'DEBUG': '🐛',
            'INFO': 'ℹ️',
            'WARN': '⚠️',
            'ERROR': '❌',
            'FATAL': '💀'
        };
        return icons[level] || '📝';
    }
    
    getCategoryIcon(category) {
        const icons = {
            'SYSTEM': '⚙️',
            'DATABASE': '🗄️',
            'SECURITY': '🔒',
            'NETWORK': '🌐',
            'UI': '🎨',
            'PERFORMANCE': '⚡',
            'USER': '👤'
        };
        return icons[category] || '📝';
    }
    
    formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now - date;
        const diffMinutes = Math.floor(diffMs / (1000 * 60));
        
        if (diffMinutes < 1) return 'Ahora';
        if (diffMinutes < 60) return `${diffMinutes}m`;
        if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}h`;
        
        return date.toLocaleDateString();
    }
    
    truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    showNotification(message, type = 'info') {
        if (window.notificationManager) {
            window.notificationManager.show(message, type);
        } else {
            console.log(`[${type.toUpperCase()}] ${message}`);
        }
    }
    
    updateUI() {
        // Actualizar contador
        document.getElementById('log-count').textContent = `${this.filteredLogs.length} entradas`;

        // Actualizar estado de auto-refresh
        const autoRefreshStatus = document.getElementById('auto-refresh-status');
        autoRefreshStatus.classList.toggle('active', this.isAutoRefreshing);
    }

    // Métodos de funcionalidad

    async refreshLogs() {
        this.showNotification('Actualizando logs...', 'info');
        await this.loadLogs();
        this.showNotification('Logs actualizados', 'success');
    }

    async clearLogs() {
        if (!confirm('¿Estás seguro de que quieres limpiar todos los logs?')) {
            return;
        }

        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const removedCount = await invoke('cleanup_logs');

            this.logs = [];
            this.filteredLogs = [];
            this.renderLogs();
            this.updateUI();

            this.showNotification(`${removedCount} logs eliminados`, 'success');

        } catch (error) {
            console.error('Error limpiando logs:', error);
            this.showNotification('Error limpiando logs', 'error');
        }
    }

    async searchLogs(query) {
        if (!query.trim()) {
            this.filteredLogs = [...this.logs];
            this.renderLogs();
            return;
        }

        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const isRegex = document.getElementById('regex-search').checked;

            const results = await invoke('search_logs', {
                query,
                caseSensitive: false,
                regex: isRegex,
                limit: 1000
            });

            this.filteredLogs = results;
            this.renderLogs();
            this.updateUI();

        } catch (error) {
            console.error('Error buscando logs:', error);
            this.showNotification('Error en búsqueda', 'error');
        }
    }

    applyFilters() {
        const filters = {
            level: document.getElementById('level-filter').value || null,
            category: document.getElementById('category-filter').value || null,
            module: document.getElementById('module-filter').value || null,
        };

        // Filtro de tiempo
        const timeFilter = document.getElementById('time-filter').value;
        if (timeFilter && timeFilter !== 'custom') {
            const now = new Date();
            let startTime;

            switch (timeFilter) {
                case '5m':
                    startTime = new Date(now.getTime() - 5 * 60 * 1000);
                    break;
                case '15m':
                    startTime = new Date(now.getTime() - 15 * 60 * 1000);
                    break;
                case '1h':
                    startTime = new Date(now.getTime() - 60 * 60 * 1000);
                    break;
                case '6h':
                    startTime = new Date(now.getTime() - 6 * 60 * 60 * 1000);
                    break;
                case '24h':
                    startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
                    break;
            }

            if (startTime) {
                filters.startTime = startTime.toISOString();
            }
        } else if (timeFilter === 'custom') {
            const startTime = document.getElementById('start-time').value;
            const endTime = document.getElementById('end-time').value;

            if (startTime) filters.startTime = new Date(startTime).toISOString();
            if (endTime) filters.endTime = new Date(endTime).toISOString();
        }

        this.currentFilters = filters;
        this.loadLogs();
    }

    clearFilters() {
        document.getElementById('level-filter').value = '';
        document.getElementById('category-filter').value = '';
        document.getElementById('module-filter').value = '';
        document.getElementById('time-filter').value = '';
        document.getElementById('log-search').value = '';
        document.getElementById('custom-time-range').classList.add('hidden');

        this.currentFilters = {};
        this.loadLogs();
    }

    toggleAutoRefresh() {
        this.isAutoRefreshing = !this.isAutoRefreshing;

        if (this.isAutoRefreshing) {
            this.startAutoRefresh();
        } else {
            this.stopAutoRefresh();
        }

        this.updateUI();
    }

    startAutoRefresh() {
        if (this.refreshTimer) {
            clearInterval(this.refreshTimer);
        }

        this.refreshTimer = setInterval(() => {
            this.loadLogs();
        }, this.options.refreshInterval);

        this.isAutoRefreshing = true;
    }

    stopAutoRefresh() {
        if (this.refreshTimer) {
            clearInterval(this.refreshTimer);
            this.refreshTimer = null;
        }

        this.isAutoRefreshing = false;
    }

    setView(viewType) {
        const container = document.getElementById('logs-container');
        const tableBtn = document.getElementById('table-view-btn');
        const rawBtn = document.getElementById('raw-view-btn');

        if (viewType === 'table') {
            container.className = 'logs-table-view';
            tableBtn.classList.add('active');
            rawBtn.classList.remove('active');
        } else {
            container.className = 'logs-raw-view';
            rawBtn.classList.add('active');
            tableBtn.classList.remove('active');
        }

        this.renderLogs();
    }

    updateDisplay() {
        this.renderLogs();
    }

    updateAutoScroll() {
        // El auto-scroll se maneja en renderLogs()
    }

    showLogDetails(logId) {
        const log = this.logs.find(l => l.id === logId);
        if (!log) return;

        const modal = document.getElementById('log-details-modal');
        const content = document.getElementById('log-details-content');

        content.innerHTML = `
            <div class="log-details">
                <div class="detail-section">
                    <h4>Información General</h4>
                    <div class="detail-grid">
                        <div class="detail-item">
                            <label>ID:</label>
                            <span>${log.id}</span>
                        </div>
                        <div class="detail-item">
                            <label>Timestamp:</label>
                            <span>${new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                        <div class="detail-item">
                            <label>Nivel:</label>
                            <span class="level-badge level-${log.level.toLowerCase()}">
                                ${this.getLevelIcon(log.level)} ${log.level}
                            </span>
                        </div>
                        <div class="detail-item">
                            <label>Categoría:</label>
                            <span class="category-badge">
                                ${this.getCategoryIcon(log.category)} ${log.category}
                            </span>
                        </div>
                        <div class="detail-item">
                            <label>Módulo:</label>
                            <span>${log.module}</span>
                        </div>
                        ${log.thread_id ? `
                            <div class="detail-item">
                                <label>Thread:</label>
                                <span>${log.thread_id}</span>
                            </div>
                        ` : ''}
                    </div>
                </div>

                <div class="detail-section">
                    <h4>Mensaje</h4>
                    <div class="message-content">
                        <pre>${this.escapeHtml(log.message)}</pre>
                    </div>
                </div>

                ${log.details ? `
                    <div class="detail-section">
                        <h4>Detalles</h4>
                        <div class="details-content">
                            <pre>${this.escapeHtml(log.details)}</pre>
                        </div>
                    </div>
                ` : ''}

                ${log.file ? `
                    <div class="detail-section">
                        <h4>Ubicación en Código</h4>
                        <div class="location-content">
                            <div class="detail-item">
                                <label>Archivo:</label>
                                <span>${log.file}</span>
                            </div>
                            <div class="detail-item">
                                <label>Línea:</label>
                                <span>${log.line}</span>
                            </div>
                            ${log.function ? `
                                <div class="detail-item">
                                    <label>Función:</label>
                                    <span>${log.function}</span>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                ` : ''}

                ${Object.keys(log.metadata || {}).length > 0 ? `
                    <div class="detail-section">
                        <h4>Metadata</h4>
                        <div class="metadata-content">
                            <pre>${JSON.stringify(log.metadata, null, 2)}</pre>
                        </div>
                    </div>
                ` : ''}
            </div>
        `;

        this.selectedEntry = log;
        modal.classList.remove('hidden');
    }

    copyLog(logId) {
        const log = this.logs.find(l => l.id === logId);
        if (!log) return;

        const logText = `[${new Date(log.timestamp).toISOString()}] ${log.level} ${log.category} ${log.module}: ${log.message}`;

        navigator.clipboard.writeText(logText).then(() => {
            this.showNotification('Log copiado al portapapeles', 'success');
        }).catch(() => {
            this.showNotification('Error copiando log', 'error');
        });
    }

    async exportLogs(format) {
        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const { save } = await import('@tauri-apps/plugin-dialog');

            const fileName = `logs-${new Date().toISOString().split('T')[0]}.${format}`;
            const filePath = await save({
                defaultPath: fileName,
                filters: [{
                    name: `${format.toUpperCase()} files`,
                    extensions: [format === 'text' ? 'txt' : format]
                }]
            });

            if (!filePath) return;

            const count = await invoke('export_logs', {
                filePath,
                format,
                level: this.currentFilters.level,
                category: this.currentFilters.category,
                startTime: this.currentFilters.startTime,
                endTime: this.currentFilters.endTime
            });

            this.showNotification(`${count} logs exportados a ${filePath}`, 'success');

        } catch (error) {
            console.error('Error exportando logs:', error);
            this.showNotification('Error exportando logs', 'error');
        }
    }

    async updateStats() {
        try {
            const { invoke } = await import('@tauri-apps/api/core');
            const stats = await invoke('get_log_stats');

            const statsContainer = document.getElementById('log-stats');
            statsContainer.innerHTML = `
                <div class="stat-item">
                    <span class="stat-label">Total:</span>
                    <span class="stat-value">${stats.total_entries}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Errores:</span>
                    <span class="stat-value error">${stats.entries_by_level?.ERROR || 0}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Warnings:</span>
                    <span class="stat-value warning">${stats.entries_by_level?.WARN || 0}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Info:</span>
                    <span class="stat-value info">${stats.entries_by_level?.INFO || 0}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Memoria:</span>
                    <span class="stat-value">${this.formatBytes(stats.memory_usage_bytes)}</span>
                </div>
            `;

        } catch (error) {
            console.error('Error cargando estadísticas:', error);
        }
    }

    formatBytes(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    toggleExportMenu() {
        const menu = document.getElementById('export-menu');
        menu.classList.toggle('show');
    }

    // Paginación (para implementación futura)
    previousPage() {
        // TODO: Implementar paginación
    }

    nextPage() {
        // TODO: Implementar paginación
    }

    updateEntriesPerPage() {
        this.loadLogs();
    }

    async saveConfiguration() {
        try {
            const { invoke } = await import('@tauri-apps/api/core');

            const config = {
                enabled: document.getElementById('config-enabled').checked,
                min_level: document.getElementById('config-min-level').value,
                max_entries: parseInt(document.getElementById('config-max-entries').value),
                file_logging: document.getElementById('config-file-logging').checked,
                console_logging: document.getElementById('config-console-logging').checked,
                // Otros campos con valores por defecto
                auto_cleanup: true,
                cleanup_interval_hours: 24,
                file_path: "logs/app.log",
                file_max_size_mb: 100,
                file_rotation: true,
                buffer_size: 1000,
                flush_interval_ms: 5000,
                categories_enabled: ["SYSTEM", "DATABASE", "SECURITY", "NETWORK", "UI", "PERFORMANCE", "USER"],
                modules_enabled: ["*"],
                performance_logging: true,
                debug_mode: false
            };

            await invoke('update_log_config', { config });

            this.showNotification('Configuración guardada', 'success');
            document.getElementById('log-config-modal').classList.add('hidden');

        } catch (error) {
            console.error('Error guardando configuración:', error);
            this.showNotification('Error guardando configuración', 'error');
        }
    }
}

// Exponer para uso global
window.LogViewer = LogViewer;
window.closeLogDetailsModal = function() {
    document.getElementById('log-details-modal').classList.add('hidden');
};
window.closeLogConfigModal = function() {
    document.getElementById('log-config-modal').classList.add('hidden');
};
