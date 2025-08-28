/**
 * Administrador de Base de Datos - Navegador de Pruebas Locales
 * Gestión completa de SQLite y esquemas
 */

// Importar funciones de Tauri
import { invoke } from '@tauri-apps/api/core';

// Estado global
let connections = new Map();
let currentConnection = null;
let currentTab = 'overview';

// Sistema de notificaciones
const notificationManager = {
    show: function(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 5000);
        
        notification.addEventListener('click', () => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        });
    }
};

// Inicialización
document.addEventListener('DOMContentLoaded', async function() {
    try {
        console.log('Inicializando Administrador de Base de Datos');
        
        // Crear conexión por defecto
        await createDefaultConnection();
        
        // Cargar datos iniciales
        await loadConnections();
        await loadCurrentConnectionData();
        
        // Configurar event listeners
        setupEventListeners();
        
        console.log('Administrador de Base de Datos inicializado');
        notificationManager.show('Administrador de BD cargado', 'success');
        
    } catch (error) {
        console.error('Error inicializando administrador:', error);
        notificationManager.show('Error cargando administrador de BD', 'error');
    }
});

// =============================================================================
// GESTIÓN DE CONEXIONES
// =============================================================================

async function createDefaultConnection() {
    try {
        const defaultConfig = await invoke('create_default_sqlite_config');
        defaultConfig.database_path = 'navegador_local.db';
        
        const connectionInfo = await invoke('create_sqlite_connection', {
            connectionId: 'default',
            config: defaultConfig
        });
        
        connections.set('default', {
            id: 'default',
            name: 'Base de Datos Principal',
            config: defaultConfig,
            info: connectionInfo,
            status: 'connected'
        });
        
        currentConnection = 'default';
        
        // Inicializar schema manager
        await invoke('initialize_schema_manager', {
            connectionId: 'default',
            config: defaultConfig
        });
        
        console.log('Conexión por defecto creada:', connectionInfo);
    } catch (error) {
        console.error('Error creando conexión por defecto:', error);
        throw error;
    }
}

async function loadConnections() {
    try {
        const connectionsList = await invoke('list_sqlite_connections');
        console.log('Conexiones SQLite:', connectionsList);
        
        updateConnectionsList();
    } catch (error) {
        console.error('Error cargando conexiones:', error);
    }
}

function updateConnectionsList() {
    const container = document.getElementById('connections-list');
    
    if (connections.size === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🗄️</div>
                <p>No hay conexiones</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = Array.from(connections.values()).map(conn => `
        <div class="connection-item ${conn.id === currentConnection ? 'active' : ''}" 
             onclick="selectConnection('${conn.id}')">
            <div class="connection-info">
                <div class="connection-name">${conn.name}</div>
                <div class="connection-path">${conn.config.database_path}</div>
            </div>
            <div class="connection-status ${conn.status === 'connected' ? '' : 'disconnected'}"></div>
        </div>
    `).join('');
}

async function selectConnection(connectionId) {
    if (currentConnection === connectionId) return;
    
    currentConnection = connectionId;
    updateConnectionsList();
    
    await loadCurrentConnectionData();
    
    const connection = connections.get(connectionId);
    document.getElementById('content-title').textContent = 
        `BD: ${connection ? connection.name : 'Desconocida'}`;
}

// =============================================================================
// CARGA DE DATOS
// =============================================================================

async function loadCurrentConnectionData() {
    if (!currentConnection) return;
    
    try {
        await Promise.all([
            loadOverviewData(),
            loadTablesData(),
            loadMigrationsData()
        ]);
        
        updateUI();
    } catch (error) {
        console.error('Error cargando datos de conexión:', error);
    }
}

async function loadOverviewData() {
    try {
        const stats = await invoke('get_schema_statistics', {
            connectionId: currentConnection
        });
        
        const connectionInfo = await invoke('get_sqlite_connection_info', {
            connectionId: currentConnection
        });
        
        // Actualizar estadísticas
        document.getElementById('total-tables').textContent = stats.total_tables || 0;
        document.getElementById('total-columns').textContent = stats.total_columns || 0;
        document.getElementById('total-indexes').textContent = stats.total_indexes || 0;
        document.getElementById('schema-version').textContent = stats.schema_version || 0;
        
        // Actualizar información de conexión
        const infoContainer = document.getElementById('connection-info');
        infoContainer.innerHTML = `
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px;">
                <div>
                    <strong>Ruta:</strong><br>
                    <code>${connectionInfo.database_path}</code>
                </div>
                <div>
                    <strong>Versión SQLite:</strong><br>
                    <code>${connectionInfo.sqlite_version}</code>
                </div>
                <div>
                    <strong>Tamaño:</strong><br>
                    <code>${formatBytes(connectionInfo.database_size_bytes)}</code>
                </div>
                <div>
                    <strong>Conexiones Activas:</strong><br>
                    <code>${connectionInfo.active_connections}</code>
                </div>
                <div>
                    <strong>WAL Mode:</strong><br>
                    <code>${connectionInfo.wal_mode_enabled ? 'Habilitado' : 'Deshabilitado'}</code>
                </div>
                <div>
                    <strong>Foreign Keys:</strong><br>
                    <code>${connectionInfo.foreign_keys_enabled ? 'Habilitado' : 'Deshabilitado'}</code>
                </div>
            </div>
        `;
        
    } catch (error) {
        console.error('Error cargando datos de resumen:', error);
    }
}

async function loadTablesData() {
    try {
        const tables = await invoke('list_database_tables', {
            connectionId: currentConnection
        });
        
        const tablesGrid = document.getElementById('tables-grid');
        
        if (tables.length === 0) {
            tablesGrid.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📋</div>
                    <p>No hay tablas en la base de datos</p>
                </div>
            `;
            return;
        }
        
        tablesGrid.innerHTML = tables.map(tableName => `
            <div class="table-card">
                <div class="table-header">
                    <span class="table-name">${tableName}</span>
                    <div class="table-actions">
                        <button class="btn action-btn" onclick="viewTable('${tableName}')">
                            👁️ Ver
                        </button>
                        <button class="btn action-btn" onclick="queryTable('${tableName}')">
                            ⚡ Query
                        </button>
                    </div>
                </div>
                <div class="table-stats">
                    <div class="table-stat">
                        <div class="table-stat-value" id="cols-${tableName}">-</div>
                        <div class="table-stat-label">Columnas</div>
                    </div>
                    <div class="table-stat">
                        <div class="table-stat-value" id="rows-${tableName}">-</div>
                        <div class="table-stat-label">Filas</div>
                    </div>
                    <div class="table-stat">
                        <div class="table-stat-value" id="indexes-${tableName}">-</div>
                        <div class="table-stat-label">Índices</div>
                    </div>
                </div>
            </div>
        `).join('');
        
        // Cargar información detallada de cada tabla
        for (const tableName of tables) {
            loadTableDetails(tableName);
        }
        
    } catch (error) {
        console.error('Error cargando datos de tablas:', error);
    }
}

async function loadTableDetails(tableName) {
    try {
        const tableInfo = await invoke('get_table_info', {
            connectionId: currentConnection,
            tableName: tableName
        });
        
        // Actualizar estadísticas de la tabla
        const colsElement = document.getElementById(`cols-${tableName}`);
        const indexesElement = document.getElementById(`indexes-${tableName}`);
        
        if (colsElement) colsElement.textContent = tableInfo.columns.length;
        if (indexesElement) indexesElement.textContent = tableInfo.indexes.length;
        
        // Obtener número de filas
        try {
            const countResult = await invoke('execute_sqlite_query', {
                connectionId: currentConnection,
                query: `SELECT COUNT(*) as count FROM ${tableName}`,
                params: []
            });
            
            const rowsElement = document.getElementById(`rows-${tableName}`);
            if (rowsElement && countResult.rows.length > 0) {
                rowsElement.textContent = countResult.rows[0].count || 0;
            }
        } catch (error) {
            console.error(`Error contando filas de ${tableName}:`, error);
        }
        
    } catch (error) {
        console.error(`Error cargando detalles de tabla ${tableName}:`, error);
    }
}

async function loadMigrationsData() {
    try {
        const migrationStatus = await invoke('get_migration_status', {
            connectionId: currentConnection
        });
        
        const applied = migrationStatus.filter(([version, name, isApplied]) => isApplied).length;
        const pending = migrationStatus.filter(([version, name, isApplied]) => !isApplied).length;
        const currentVersion = Math.max(...migrationStatus.filter(([v, n, applied]) => applied).map(([v]) => v), 0);
        const latestVersion = Math.max(...migrationStatus.map(([v]) => v));
        
        document.getElementById('applied-migrations').textContent = applied;
        document.getElementById('pending-migrations').textContent = pending;
        document.getElementById('current-version').textContent = currentVersion;
        document.getElementById('latest-version').textContent = latestVersion;
        
        // Actualizar lista de migraciones
        const migrationsList = document.getElementById('migrations-list');
        migrationsList.innerHTML = migrationStatus.map(([version, name, isApplied]) => `
            <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #3e3e42;">
                <div>
                    <strong>v${version}</strong> - ${name}
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span style="color: ${isApplied ? '#4caf50' : '#ff9800'};">
                        ${isApplied ? '✅ Aplicada' : '⏳ Pendiente'}
                    </span>
                </div>
            </div>
        `).join('');
        
    } catch (error) {
        console.error('Error cargando datos de migraciones:', error);
    }
}

// =============================================================================
// FUNCIONES DE UI
// =============================================================================

function setupEventListeners() {
    // Configurar tabs
    document.querySelectorAll('.tab-button').forEach(button => {
        button.addEventListener('click', (e) => {
            const tabName = e.target.textContent.split(' ')[1].toLowerCase();
            showTab(tabName);
        });
    });
}

function showTab(tabName) {
    // Actualizar botones
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
    });
    
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    // Activar tab seleccionado
    const activeButton = Array.from(document.querySelectorAll('.tab-button'))
        .find(btn => btn.textContent.toLowerCase().includes(tabName));
    
    if (activeButton) {
        activeButton.classList.add('active');
    }
    
    const activeContent = document.getElementById(`${tabName}-tab`);
    if (activeContent) {
        activeContent.classList.add('active');
    }
    
    currentTab = tabName;
}

function updateUI() {
    // Actualizar según el tab activo
    switch (currentTab) {
        case 'overview':
            // Ya se actualiza en loadOverviewData
            break;
        case 'tables':
            // Ya se actualiza en loadTablesData
            break;
        case 'migrations':
            // Ya se actualiza en loadMigrationsData
            break;
    }
}

// =============================================================================
// FUNCIONES DE ACCIÓN
// =============================================================================

async function createNewConnection() {
    const name = prompt('Nombre de la conexión:');
    if (!name) return;
    
    const path = prompt('Ruta de la base de datos:', 'nueva_bd.db');
    if (!path) return;
    
    try {
        const config = await invoke('create_default_sqlite_config');
        config.database_path = path;
        
        const connectionId = `conn_${Date.now()}`;
        
        const connectionInfo = await invoke('create_sqlite_connection', {
            connectionId: connectionId,
            config: config
        });
        
        connections.set(connectionId, {
            id: connectionId,
            name: name,
            config: config,
            info: connectionInfo,
            status: 'connected'
        });
        
        await invoke('initialize_schema_manager', {
            connectionId: connectionId,
            config: config
        });
        
        updateConnectionsList();
        notificationManager.show(`Conexión '${name}' creada exitosamente`, 'success');
        
    } catch (error) {
        console.error('Error creando conexión:', error);
        notificationManager.show('Error creando conexión', 'error');
    }
}

async function refreshData() {
    try {
        await loadCurrentConnectionData();
        notificationManager.show('Datos actualizados', 'success');
    } catch (error) {
        console.error('Error actualizando datos:', error);
        notificationManager.show('Error actualizando datos', 'error');
    }
}

async function runMigrations() {
    if (!currentConnection) {
        notificationManager.show('Selecciona una conexión primero', 'error');
        return;
    }
    
    try {
        const appliedMigrations = await invoke('migrate_database', {
            connectionId: currentConnection
        });
        
        await loadMigrationsData();
        await loadOverviewData();
        
        notificationManager.show(
            `${appliedMigrations.length} migraciones aplicadas exitosamente`, 
            'success'
        );
        
    } catch (error) {
        console.error('Error aplicando migraciones:', error);
        notificationManager.show('Error aplicando migraciones', 'error');
    }
}

async function executeQuery() {
    if (!currentConnection) {
        notificationManager.show('Selecciona una conexión primero', 'error');
        return;
    }
    
    const queryEditor = document.getElementById('query-editor');
    const query = queryEditor.value.trim();
    
    if (!query) {
        notificationManager.show('Escribe una consulta SQL', 'error');
        return;
    }
    
    try {
        const result = await invoke('execute_sqlite_query', {
            connectionId: currentConnection,
            query: query,
            params: []
        });
        
        displayQueryResults(result);
        notificationManager.show('Consulta ejecutada exitosamente', 'success');
        
    } catch (error) {
        console.error('Error ejecutando consulta:', error);
        notificationManager.show('Error ejecutando consulta', 'error');
    }
}

function displayQueryResults(result) {
    const resultsContainer = document.getElementById('query-results');
    const resultsTable = document.getElementById('results-table');
    
    resultsContainer.style.display = 'block';
    
    if (result.rows.length === 0) {
        resultsTable.innerHTML = `
            <div class="empty-state">
                <p>La consulta no devolvió resultados</p>
                <p><small>Filas afectadas: ${result.rows_affected}</small></p>
                <p><small>Tiempo: ${result.execution_time_ms.toFixed(2)}ms</small></p>
            </div>
        `;
        return;
    }
    
    const columns = result.columns;
    const rows = result.rows;
    
    let tableHTML = '<table><thead><tr>';
    columns.forEach(col => {
        tableHTML += `<th>${col}</th>`;
    });
    tableHTML += '</tr></thead><tbody>';
    
    rows.forEach(row => {
        tableHTML += '<tr>';
        columns.forEach(col => {
            const value = row[col];
            const displayValue = value === null ? '<em>NULL</em>' : String(value);
            tableHTML += `<td>${displayValue}</td>`;
        });
        tableHTML += '</tr>';
    });
    
    tableHTML += '</tbody></table>';
    tableHTML += `<div style="padding: 12px; border-top: 1px solid #3e3e42; font-size: 12px; color: #888;">
        ${rows.length} filas devueltas en ${result.execution_time_ms.toFixed(2)}ms
    </div>`;
    
    resultsTable.innerHTML = tableHTML;
}

function clearQuery() {
    document.getElementById('query-editor').value = '';
    document.getElementById('query-results').style.display = 'none';
}

function viewTable(tableName) {
    showTab('query');
    document.getElementById('query-editor').value = `SELECT * FROM ${tableName} LIMIT 100;`;
}

function queryTable(tableName) {
    showTab('query');
    document.getElementById('query-editor').value = `-- Consulta para tabla ${tableName}\nSELECT * FROM ${tableName} WHERE `;
    document.getElementById('query-editor').focus();
}

async function applyMigrations() {
    await runMigrations();
}

async function rollbackMigrations() {
    if (!currentConnection) {
        notificationManager.show('Selecciona una conexión primero', 'error');
        return;
    }
    
    const targetVersion = prompt('¿A qué versión quieres hacer rollback?', '0');
    if (targetVersion === null) return;
    
    try {
        const revertedMigrations = await invoke('rollback_database', {
            connectionId: currentConnection,
            targetVersion: parseInt(targetVersion)
        });
        
        await loadMigrationsData();
        await loadOverviewData();
        
        notificationManager.show(
            `${revertedMigrations.length} migraciones revertidas exitosamente`, 
            'success'
        );
        
    } catch (error) {
        console.error('Error revirtiendo migraciones:', error);
        notificationManager.show('Error revirtiendo migraciones', 'error');
    }
}

function goBack() {
    window.history.back();
}

// =============================================================================
// FUNCIONES DE UTILIDAD
// =============================================================================

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Exponer funciones globalmente
window.selectConnection = selectConnection;
window.createNewConnection = createNewConnection;
window.refreshData = refreshData;
window.runMigrations = runMigrations;
window.executeQuery = executeQuery;
window.clearQuery = clearQuery;
window.viewTable = viewTable;
window.queryTable = queryTable;
window.applyMigrations = applyMigrations;
window.rollbackMigrations = rollbackMigrations;
window.showTab = showTab;
window.goBack = goBack;
