// Integración completa Frontend-Backend para Navegador de Pruebas Locales
// Conecta la interfaz web con los comandos de Tauri

// Importar API de Tauri
const { invoke } = window.__TAURI__.tauri;
const { listen } = window.__TAURI__.event;
const { open } = window.__TAURI__.dialog;
const { writeText, readText } = window.__TAURI__.clipboard;

// =============================================================================
// Clase principal de integración
// =============================================================================

class AppIntegration {
    constructor() {
        this.isInitialized = false;
        this.activeConnections = new Map();
        this.eventListeners = new Map();
        this.securityManager = null;
        this.databaseManager = null;
        this.profileManager = null;
    }

    // Inicializar la aplicación
    async initialize() {
        if (this.isInitialized) return;

        try {
            console.log('🚀 Inicializando integración de la aplicación...');

            // 1. Inicializar managers
            await this.initializeManagers();

            // 2. Configurar listeners de eventos
            await this.setupEventListeners();

            // 3. Cargar configuración inicial
            await this.loadInitialConfiguration();

            // 4. Verificar estado de seguridad
            await this.checkSecurityStatus();

            // 5. Cargar perfiles guardados
            await this.loadSavedProfiles();

            this.isInitialized = true;
            console.log('✅ Aplicación inicializada exitosamente');

            // Emitir evento de inicialización completa
            this.emitEvent('app:initialized', { timestamp: new Date().toISOString() });

        } catch (error) {
            console.error('❌ Error inicializando aplicación:', error);
            this.showErrorNotification('Error de inicialización', error.message);
        }
    }

    // Inicializar managers del backend
    async initializeManagers() {
        try {
            // Inicializar Security Manager
            this.securityManager = await invoke('initialize_security_manager');
            console.log('🔒 Security Manager inicializado');

            // Inicializar Database Manager
            this.databaseManager = await invoke('initialize_database_manager');
            console.log('🗄️ Database Manager inicializado');

            // Inicializar Profile Manager
            this.profileManager = await invoke('initialize_profile_manager');
            console.log('👤 Profile Manager inicializado');

        } catch (error) {
            console.error('Error inicializando managers:', error);
            throw error;
        }
    }

    // Configurar listeners de eventos de Tauri
    async setupEventListeners() {
        try {
            // Listener para eventos de conexión de base de datos
            await listen('database:connection_status', (event) => {
                this.handleDatabaseConnectionEvent(event.payload);
            });

            // Listener para eventos de seguridad
            await listen('security:validation_result', (event) => {
                this.handleSecurityEvent(event.payload);
            });

            // Listener para eventos de navegación
            await listen('navigation:url_changed', (event) => {
                this.handleNavigationEvent(event.payload);
            });

            // Listener para eventos de error
            await listen('app:error', (event) => {
                this.handleErrorEvent(event.payload);
            });

            console.log('📡 Event listeners configurados');

        } catch (error) {
            console.error('Error configurando event listeners:', error);
            throw error;
        }
    }

    // =============================================================================
    // Métodos de Database Management
    // =============================================================================

    async createDatabaseConnection(connectionId, databaseType, connectionParams) {
        try {
            console.log(`🔌 Creando conexión: ${connectionId}`);

            const result = await invoke('create_database_connection', {
                connectionId,
                databaseType,
                connectionParams
            });

            if (result.success) {
                this.activeConnections.set(connectionId, {
                    type: databaseType,
                    params: connectionParams,
                    createdAt: new Date(),
                    status: 'connected'
                });

                this.updateConnectionUI(connectionId, 'connected');
                this.showSuccessNotification('Conexión exitosa', `Conectado a ${databaseType}`);
            }

            return result;

        } catch (error) {
            console.error('Error creando conexión:', error);
            this.showErrorNotification('Error de conexión', error.message);
            throw error;
        }
    }

    async executeDatabaseQuery(connectionId, query, params = []) {
        try {
            console.log(`📊 Ejecutando query en ${connectionId}:`, query);

            const startTime = performance.now();

            const result = await invoke('execute_database_query', {
                connectionId,
                query,
                params
            });

            const executionTime = performance.now() - startTime;
            console.log(`⏱️ Query ejecutada en ${executionTime.toFixed(2)}ms`);

            // Actualizar UI con resultados
            this.updateQueryResultsUI(result, executionTime);

            return result;

        } catch (error) {
            console.error('Error ejecutando query:', error);
            this.showErrorNotification('Error en consulta', error.message);
            throw error;
        }
    }

    async getDatabaseTables(connectionId) {
        try {
            const tables = await invoke('get_database_tables', { connectionId });
            this.updateTablesUI(tables);
            return tables;

        } catch (error) {
            console.error('Error obteniendo tablas:', error);
            throw error;
        }
    }

    async closeDatabaseConnection(connectionId) {
        try {
            await invoke('close_database_connection', { connectionId });
            
            this.activeConnections.delete(connectionId);
            this.updateConnectionUI(connectionId, 'disconnected');
            
            console.log(`🔌 Conexión cerrada: ${connectionId}`);

        } catch (error) {
            console.error('Error cerrando conexión:', error);
            throw error;
        }
    }

    // =============================================================================
    // Métodos de Security Management
    // =============================================================================

    async validateNavigationUrl(url) {
        try {
            console.log(`🔍 Validando URL: ${url}`);

            const result = await invoke('validate_navigation_url', { url });

            if (result.is_valid) {
                this.updateSecurityIndicator('safe', result.normalized_url);
            } else {
                this.updateSecurityIndicator('blocked', url);
                this.showWarningNotification('URL bloqueada', result.reason || 'URL no permitida por políticas de seguridad');
            }

            return result;

        } catch (error) {
            console.error('Error validando URL:', error);
            this.updateSecurityIndicator('error', url);
            throw error;
        }
    }

    async getSecurityStatus() {
        try {
            const status = await invoke('get_security_status');
            this.updateSecurityStatusUI(status);
            return status;

        } catch (error) {
            console.error('Error obteniendo estado de seguridad:', error);
            throw error;
        }
    }

    async updateSecuritySettings(settings) {
        try {
            await invoke('update_security_settings', { settings });
            this.showSuccessNotification('Configuración actualizada', 'Configuración de seguridad guardada');

        } catch (error) {
            console.error('Error actualizando configuración de seguridad:', error);
            throw error;
        }
    }

    // =============================================================================
    // Métodos de Profile Management
    // =============================================================================

    async loadSavedProfiles() {
        try {
            const profiles = await invoke('get_all_profiles');
            this.updateProfilesUI(profiles);
            return profiles;

        } catch (error) {
            console.error('Error cargando perfiles:', error);
            throw error;
        }
    }

    async createProfile(profile) {
        try {
            const result = await invoke('create_profile', { profile });
            
            if (result.success) {
                this.showSuccessNotification('Perfil creado', `Perfil "${profile.name}" creado exitosamente`);
                await this.loadSavedProfiles(); // Recargar lista
            }

            return result;

        } catch (error) {
            console.error('Error creando perfil:', error);
            throw error;
        }
    }

    async connectToProfile(profileId) {
        try {
            const profile = await invoke('get_profile', { profileId });
            
            if (profile) {
                return await this.createDatabaseConnection(
                    profileId,
                    profile.database_type,
                    profile.connection_params
                );
            }

        } catch (error) {
            console.error('Error conectando a perfil:', error);
            throw error;
        }
    }

    // =============================================================================
    // Métodos de UI Update
    // =============================================================================

    updateConnectionUI(connectionId, status) {
        const connectionElement = document.querySelector(`[data-connection-id="${connectionId}"]`);
        if (connectionElement) {
            connectionElement.classList.remove('connected', 'disconnected', 'error');
            connectionElement.classList.add(status);
            
            const statusIndicator = connectionElement.querySelector('.connection-status');
            if (statusIndicator) {
                statusIndicator.textContent = status === 'connected' ? '🟢 Conectado' : '🔴 Desconectado';
            }
        }
    }

    updateQueryResultsUI(result, executionTime) {
        const resultsContainer = document.getElementById('query-results');
        if (!resultsContainer) return;

        // Limpiar resultados anteriores
        resultsContainer.innerHTML = '';

        // Crear tabla de resultados
        if (result.rows && result.rows.length > 0) {
            const table = this.createResultsTable(result.columns, result.rows);
            resultsContainer.appendChild(table);
        }

        // Mostrar información de la consulta
        const infoDiv = document.createElement('div');
        infoDiv.className = 'query-info';
        infoDiv.innerHTML = `
            <p><strong>Filas afectadas:</strong> ${result.affected_rows}</p>
            <p><strong>Tiempo de ejecución:</strong> ${executionTime.toFixed(2)}ms</p>
            <p><strong>Tipo de consulta:</strong> ${result.query_type}</p>
        `;
        resultsContainer.appendChild(infoDiv);
    }

    createResultsTable(columns, rows) {
        const table = document.createElement('table');
        table.className = 'results-table';

        // Crear header
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        
        columns.forEach(column => {
            const th = document.createElement('th');
            th.textContent = column;
            headerRow.appendChild(th);
        });
        
        thead.appendChild(headerRow);
        table.appendChild(thead);

        // Crear body
        const tbody = document.createElement('tbody');
        
        rows.forEach(row => {
            const tr = document.createElement('tr');
            
            row.forEach(cell => {
                const td = document.createElement('td');
                td.textContent = cell !== null ? cell.toString() : 'NULL';
                tr.appendChild(td);
            });
            
            tbody.appendChild(tr);
        });
        
        table.appendChild(tbody);
        return table;
    }

    updateSecurityIndicator(status, url) {
        const indicator = document.getElementById('security-indicator');
        if (!indicator) return;

        indicator.classList.remove('safe', 'blocked', 'error');
        indicator.classList.add(status);

        const statusText = {
            'safe': '🟢 Seguro',
            'blocked': '🔴 Bloqueado',
            'error': '🟡 Error'
        };

        indicator.textContent = statusText[status] || '🟡 Desconocido';
        indicator.title = `URL: ${url}`;
    }

    updateTablesUI(tables) {
        const tablesContainer = document.getElementById('database-tables');
        if (!tablesContainer) return;

        tablesContainer.innerHTML = '';

        tables.forEach(table => {
            const tableElement = document.createElement('div');
            tableElement.className = 'table-item';
            tableElement.innerHTML = `
                <span class="table-name">${table.name}</span>
                <span class="table-type">${table.container_type}</span>
                <button onclick="selectTable('${table.name}')">Seleccionar</button>
            `;
            tablesContainer.appendChild(tableElement);
        });
    }

    // =============================================================================
    // Métodos de Notificaciones
    // =============================================================================

    showSuccessNotification(title, message) {
        this.showNotification('success', title, message);
    }

    showErrorNotification(title, message) {
        this.showNotification('error', title, message);
    }

    showWarningNotification(title, message) {
        this.showNotification('warning', title, message);
    }

    showNotification(type, title, message) {
        // Crear elemento de notificación
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <h4>${title}</h4>
                <p>${message}</p>
            </div>
            <button class="notification-close" onclick="this.parentElement.remove()">×</button>
        `;

        // Agregar al contenedor de notificaciones
        let container = document.getElementById('notifications-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'notifications-container';
            document.body.appendChild(container);
        }

        container.appendChild(notification);

        // Auto-remover después de 5 segundos
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }

    // =============================================================================
    // Event Handlers
    // =============================================================================

    handleDatabaseConnectionEvent(payload) {
        console.log('Database connection event:', payload);
        this.updateConnectionUI(payload.connection_id, payload.status);
    }

    handleSecurityEvent(payload) {
        console.log('Security event:', payload);
        this.updateSecurityIndicator(payload.status, payload.url);
    }

    handleNavigationEvent(payload) {
        console.log('Navigation event:', payload);
        // Actualizar URL actual en la UI
        const urlInput = document.getElementById('url-input');
        if (urlInput) {
            urlInput.value = payload.url;
        }
    }

    handleErrorEvent(payload) {
        console.error('App error event:', payload);
        this.showErrorNotification('Error de aplicación', payload.message);
    }

    // =============================================================================
    // Utility Methods
    // =============================================================================

    emitEvent(eventName, data) {
        const event = new CustomEvent(eventName, { detail: data });
        document.dispatchEvent(event);
    }

    async loadInitialConfiguration() {
        try {
            const config = await invoke('get_app_configuration');
            console.log('📋 Configuración cargada:', config);
            return config;
        } catch (error) {
            console.warn('No se pudo cargar configuración inicial:', error);
        }
    }

    async checkSecurityStatus() {
        try {
            await this.getSecurityStatus();
        } catch (error) {
            console.warn('No se pudo verificar estado de seguridad:', error);
        }
    }
}

// =============================================================================
// Instancia global y inicialización
// =============================================================================

// Crear instancia global
window.appIntegration = new AppIntegration();

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await window.appIntegration.initialize();
    } catch (error) {
        console.error('Error en inicialización:', error);
    }
});

// Exportar para uso en otros módulos
export { AppIntegration };
