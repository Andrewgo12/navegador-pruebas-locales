/**
 * Panel de Seguridad - Navegador de Pruebas Locales
 * Gestión completa de configuración de seguridad
 */

// Importar funciones de Tauri
import { invoke } from '@tauri-apps/api/core';

// Estado global del panel
let securityConfig = {
    network: {},
    permissions: {},
    sandbox: {}
};

let securityStats = {
    network: {},
    permissions: {},
    sandbox: {}
};

// Sistema de notificaciones
const notificationManager = {
    show: function(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Auto-remove después de 5 segundos
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 5000);
        
        // Permitir cerrar haciendo clic
        notification.addEventListener('click', () => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        });
    }
};

// Inicialización del panel
document.addEventListener('DOMContentLoaded', async function() {
    try {
        console.log('Inicializando Panel de Seguridad');
        
        // Cargar configuración inicial
        await loadSecurityConfig();
        
        // Cargar estadísticas
        await loadSecurityStats();
        
        // Configurar event listeners
        setupEventListeners();
        
        // Actualizar UI
        updateUI();
        
        // Iniciar actualizaciones periódicas
        startPeriodicUpdates();
        
        console.log('Panel de Seguridad inicializado correctamente');
        notificationManager.show('Panel de seguridad cargado', 'success');
        
    } catch (error) {
        console.error('Error inicializando panel:', error);
        notificationManager.show('Error cargando panel de seguridad', 'error');
    }
});

// =============================================================================
// CARGA DE DATOS
// =============================================================================

async function loadSecurityConfig() {
    try {
        // Cargar configuración de red
        securityConfig.network = await invoke('get_network_config');
        
        // Cargar configuración de permisos
        securityConfig.permissions = await invoke('get_permissions_config');
        
        console.log('Configuración de seguridad cargada:', securityConfig);
    } catch (error) {
        console.error('Error cargando configuración:', error);
        throw error;
    }
}

async function loadSecurityStats() {
    try {
        // Cargar estadísticas de red
        securityStats.network = await invoke('get_network_stats');
        
        // Cargar estadísticas de permisos
        securityStats.permissions = await invoke('get_permission_stats');
        
        // Cargar estadísticas de sandbox
        securityStats.sandbox = await invoke('get_sandbox_stats');
        
        console.log('Estadísticas de seguridad cargadas:', securityStats);
    } catch (error) {
        console.error('Error cargando estadísticas:', error);
        throw error;
    }
}

// =============================================================================
// CONFIGURACIÓN DE EVENT LISTENERS
// =============================================================================

function setupEventListeners() {
    // Toggle switches
    setupToggleSwitch('network-security-toggle', toggleNetworkSecurity);
    setupToggleSwitch('block-internet-toggle', toggleInternetBlocking);
    setupToggleSwitch('localhost-only-toggle', toggleLocalhostOnly);
    setupToggleSwitch('strict-mode-toggle', toggleStrictMode);
    setupToggleSwitch('sandbox-toggle', toggleSandbox);
    
    console.log('Event listeners configurados');
}

function setupToggleSwitch(elementId, callback) {
    const element = document.getElementById(elementId);
    if (element) {
        element.addEventListener('click', callback);
    }
}

// =============================================================================
// ACTUALIZACIÓN DE UI
// =============================================================================

function updateUI() {
    updateSecurityLevel();
    updateNetworkSection();
    updatePermissionsSection();
    updateSandboxSection();
    updateStatsSection();
}

async function updateSecurityLevel() {
    try {
        const level = await invoke('get_security_level');
        const levelElement = document.getElementById('security-level');
        
        if (levelElement) {
            levelElement.className = `security-level ${level}`;
            
            const levelText = {
                'maximum': 'Máxima Seguridad',
                'high': 'Alta Seguridad',
                'medium': 'Seguridad Media',
                'low': 'Baja Seguridad',
                'minimal': 'Seguridad Mínima'
            };
            
            levelElement.querySelector('.level-text').textContent = levelText[level] || 'Desconocido';
        }
    } catch (error) {
        console.error('Error actualizando nivel de seguridad:', error);
    }
}

function updateNetworkSection() {
    const config = securityConfig.network;
    const stats = securityStats.network;
    
    // Actualizar toggles
    updateToggleState('block-internet-toggle', config.block_internet);
    updateToggleState('localhost-only-toggle', config.localhost_only);
    updateToggleState('strict-mode-toggle', config.strict_mode);
    
    // Actualizar estadísticas
    updateStatValue('blocked-attempts', stats.blocked_connections || 0);
    updateStatValue('allowed-connections', stats.allowed_connections || 0);
}

function updatePermissionsSection() {
    const config = securityConfig.permissions;
    const permissionsContainer = document.getElementById('system-permissions');
    
    if (!permissionsContainer) return;
    
    const permissions = [
        { key: 'block_camera', name: 'Cámara', icon: '📷', description: 'Acceso a la cámara del dispositivo' },
        { key: 'block_microphone', name: 'Micrófono', icon: '🎤', description: 'Acceso al micrófono del dispositivo' },
        { key: 'block_geolocation', name: 'Geolocalización', icon: '📍', description: 'Acceso a la ubicación del dispositivo' },
        { key: 'block_notifications', name: 'Notificaciones', icon: '🔔', description: 'Mostrar notificaciones del sistema' },
        { key: 'block_clipboard', name: 'Portapapeles', icon: '📋', description: 'Acceso al portapapeles del sistema' },
        { key: 'block_webrtc', name: 'WebRTC', icon: '📡', description: 'Comunicación en tiempo real' },
        { key: 'block_device_apis', name: 'APIs de Dispositivo', icon: '🔌', description: 'USB, Bluetooth y otros dispositivos' },
        { key: 'block_sensors', name: 'Sensores', icon: '📱', description: 'Acelerómetro, giroscopio, etc.' }
    ];
    
    permissionsContainer.innerHTML = permissions.map(permission => `
        <div class="permission-item">
            <div class="permission-info">
                <span class="permission-icon">${permission.icon}</span>
                <div class="permission-details">
                    <span class="permission-name">${permission.name}</span>
                    <span class="permission-description">${permission.description}</span>
                </div>
            </div>
            <div class="toggle-switch ${config[permission.key] ? 'active' : ''}" 
                 onclick="togglePermission('${permission.key}')">
            </div>
        </div>
    `).join('');
}

function updateSandboxSection() {
    const stats = securityStats.sandbox;
    
    updateStatValue('active-processes', stats.active_processes || 0);
    updateStatValue('memory-usage', stats.total_memory_usage_mb || 0);
    updateStatValue('cpu-usage', Math.round(stats.average_cpu_usage || 0));
}

function updateStatsSection() {
    const permissionStats = securityStats.permissions;
    
    updateStatValue('total-violations', permissionStats.total_blocked_attempts || 0);
    updateStatValue('security-score', calculateSecurityScore());
}

function updateToggleState(elementId, isActive) {
    const element = document.getElementById(elementId);
    if (element) {
        if (isActive) {
            element.classList.add('active');
        } else {
            element.classList.remove('active');
        }
    }
}

function updateStatValue(elementId, value) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = value;
    }
}

function calculateSecurityScore() {
    const networkConfig = securityConfig.network;
    const permissionsConfig = securityConfig.permissions;
    
    let score = 0;
    
    // Puntuación por configuración de red
    if (networkConfig.block_internet) score += 20;
    if (networkConfig.localhost_only) score += 15;
    if (networkConfig.strict_mode) score += 10;
    
    // Puntuación por permisos bloqueados
    if (permissionsConfig.block_camera) score += 10;
    if (permissionsConfig.block_microphone) score += 10;
    if (permissionsConfig.block_geolocation) score += 8;
    if (permissionsConfig.block_webrtc) score += 8;
    if (permissionsConfig.block_device_apis) score += 12;
    if (permissionsConfig.block_sensors) score += 7;
    
    return Math.min(100, score);
}

// =============================================================================
// FUNCIONES DE TOGGLE
// =============================================================================

async function toggleNetworkSecurity() {
    try {
        const currentState = securityConfig.network.enabled || true;
        // Implementar toggle de seguridad de red general
        notificationManager.show('Configuración de red actualizada', 'success');
    } catch (error) {
        console.error('Error toggling network security:', error);
        notificationManager.show('Error actualizando configuración de red', 'error');
    }
}

async function toggleInternetBlocking() {
    try {
        const newState = !securityConfig.network.block_internet;
        await invoke('toggle_internet_blocking', { enabled: newState });
        
        securityConfig.network.block_internet = newState;
        updateToggleState('block-internet-toggle', newState);
        
        notificationManager.show(
            `Bloqueo de Internet ${newState ? 'habilitado' : 'deshabilitado'}`,
            'success'
        );
        
        await updateSecurityLevel();
    } catch (error) {
        console.error('Error toggling internet blocking:', error);
        notificationManager.show('Error cambiando bloqueo de Internet', 'error');
    }
}

async function toggleLocalhostOnly() {
    try {
        const newState = !securityConfig.network.localhost_only;
        await invoke('toggle_localhost_only', { enabled: newState });
        
        securityConfig.network.localhost_only = newState;
        updateToggleState('localhost-only-toggle', newState);
        
        notificationManager.show(
            `Modo solo localhost ${newState ? 'habilitado' : 'deshabilitado'}`,
            'success'
        );
        
        await updateSecurityLevel();
    } catch (error) {
        console.error('Error toggling localhost only:', error);
        notificationManager.show('Error cambiando modo localhost', 'error');
    }
}

async function toggleStrictMode() {
    try {
        const newState = !securityConfig.permissions.strict_mode;
        await invoke('toggle_strict_mode', { enabled: newState });
        
        securityConfig.permissions.strict_mode = newState;
        updateToggleState('strict-mode-toggle', newState);
        
        notificationManager.show(
            `Modo estricto ${newState ? 'habilitado' : 'deshabilitado'}`,
            'success'
        );
        
        await updateSecurityLevel();
    } catch (error) {
        console.error('Error toggling strict mode:', error);
        notificationManager.show('Error cambiando modo estricto', 'error');
    }
}

async function toggleSandbox() {
    try {
        // El sandbox está siempre habilitado por seguridad
        notificationManager.show('El sandbox está siempre habilitado por seguridad', 'info');
    } catch (error) {
        console.error('Error toggling sandbox:', error);
    }
}

async function togglePermission(permissionKey) {
    try {
        const currentState = securityConfig.permissions[permissionKey];
        const newState = !currentState;
        
        // Extraer nombre del permiso (remover 'block_')
        const permissionName = permissionKey.replace('block_', '');
        
        await invoke('toggle_permission_globally', {
            permission: permissionName,
            enabled: !newState // Invertir porque el config usa 'block_'
        });
        
        securityConfig.permissions[permissionKey] = newState;
        
        // Actualizar UI
        updatePermissionsSection();
        await updateSecurityLevel();
        
        notificationManager.show(
            `Permiso ${permissionName} ${newState ? 'bloqueado' : 'permitido'}`,
            'success'
        );
        
    } catch (error) {
        console.error('Error toggling permission:', error);
        notificationManager.show('Error cambiando permiso', 'error');
    }
}

// =============================================================================
// FUNCIONES DE ACCIÓN
// =============================================================================

async function blockAllPermissions() {
    try {
        const permissions = ['camera', 'microphone', 'geolocation', 'notifications', 'webrtc', 'device_apis', 'sensors'];
        
        for (const permission of permissions) {
            await invoke('toggle_permission_globally', {
                permission: permission,
                enabled: false
            });
        }
        
        await loadSecurityConfig();
        updatePermissionsSection();
        await updateSecurityLevel();
        
        notificationManager.show('Todos los permisos bloqueados', 'success');
    } catch (error) {
        console.error('Error blocking all permissions:', error);
        notificationManager.show('Error bloqueando permisos', 'error');
    }
}

async function resetPermissions() {
    try {
        // Restaurar configuración por defecto
        const defaultConfig = {
            block_camera: true,
            block_microphone: true,
            block_geolocation: true,
            block_notifications: true,
            block_clipboard: false,
            block_persistent_storage: false,
            block_file_system_access: false,
            block_device_apis: true,
            block_webrtc: true,
            block_web_workers: false,
            block_service_workers: true,
            block_sensors: true,
            block_payment_apis: true,
            block_webauthn: true,
            strict_mode: true,
            log_blocked_attempts: true
        };
        
        await invoke('update_permissions_config', { config: defaultConfig });
        
        await loadSecurityConfig();
        updateUI();
        
        notificationManager.show('Permisos restaurados a valores por defecto', 'success');
    } catch (error) {
        console.error('Error resetting permissions:', error);
        notificationManager.show('Error restaurando permisos', 'error');
    }
}

async function cleanupProcesses() {
    try {
        const cleaned = await invoke('cleanup_inactive_processes');
        
        await loadSecurityStats();
        updateSandboxSection();
        
        notificationManager.show(`${cleaned} procesos inactivos limpiados`, 'success');
    } catch (error) {
        console.error('Error cleaning up processes:', error);
        notificationManager.show('Error limpiando procesos', 'error');
    }
}

function viewProcesses() {
    // Navegar al monitor de procesos
    window.location.href = 'process-monitor.html';
}

async function generateReport() {
    try {
        const report = await invoke('generate_security_report');
        
        // Crear y descargar reporte
        const reportData = JSON.stringify(report, null, 2);
        const blob = new Blob([reportData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `security-report-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
        
        notificationManager.show('Reporte de seguridad generado', 'success');
    } catch (error) {
        console.error('Error generating report:', error);
        notificationManager.show('Error generando reporte', 'error');
    }
}

function exportSettings() {
    try {
        const settings = {
            network: securityConfig.network,
            permissions: securityConfig.permissions,
            timestamp: new Date().toISOString()
        };
        
        const settingsData = JSON.stringify(settings, null, 2);
        const blob = new Blob([settingsData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `security-settings-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
        
        notificationManager.show('Configuración exportada', 'success');
    } catch (error) {
        console.error('Error exporting settings:', error);
        notificationManager.show('Error exportando configuración', 'error');
    }
}

async function clearStats() {
    try {
        await invoke('clear_network_stats');
        
        await loadSecurityStats();
        updateStatsSection();
        
        notificationManager.show('Estadísticas limpiadas', 'success');
    } catch (error) {
        console.error('Error clearing stats:', error);
        notificationManager.show('Error limpiando estadísticas', 'error');
    }
}

// =============================================================================
// ACTUALIZACIONES PERIÓDICAS
// =============================================================================

function startPeriodicUpdates() {
    // Actualizar estadísticas cada 30 segundos
    setInterval(async () => {
        try {
            await loadSecurityStats();
            updateSandboxSection();
            updateStatsSection();
        } catch (error) {
            console.error('Error en actualización periódica:', error);
        }
    }, 30000);
}

// Exponer funciones globalmente
window.togglePermission = togglePermission;
window.blockAllPermissions = blockAllPermissions;
window.resetPermissions = resetPermissions;
window.cleanupProcesses = cleanupProcesses;
window.viewProcesses = viewProcesses;
window.generateReport = generateReport;
window.exportSettings = exportSettings;
window.clearStats = clearStats;
