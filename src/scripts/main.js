/**
 * Script principal del Navegador de Pruebas Locales
 * Coordina la funcionalidad general de la aplicación
 */

// Variables globales
let currentUrl = '';
let isLoading = false;

// Inicialización cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    console.log('Navegador de Pruebas Locales iniciado');
    
    // Inicializar componentes
    initializeEventListeners();
    initializeNavigationControls();
    
    // Mostrar mensaje de bienvenida
    showWelcomeMessage();
});

function initializeEventListeners() {
    // Botón de abrir archivo
    const openFileBtn = document.getElementById('open-file-btn');
    if (openFileBtn) {
        openFileBtn.addEventListener('click', openFileDialog);
    }

    // Botón de panel de base de datos
    const databasePanelBtn = document.getElementById('database-panel-btn');
    if (databasePanelBtn) {
        databasePanelBtn.addEventListener('click', toggleDatabasePanel);
    }

    // Botón de editor SQL
    const sqlEditorBtn = document.getElementById('sql-editor-btn');
    if (sqlEditorBtn) {
        sqlEditorBtn.addEventListener('click', openSQLEditor);
    }

    // Botón de gestor de perfiles
    const profileManagerBtn = document.getElementById('profile-manager-btn');
    if (profileManagerBtn) {
        profileManagerBtn.addEventListener('click', openProfileManager);
    }

    // Botón de visor de logs
    const logViewerBtn = document.getElementById('log-viewer-btn');
    if (logViewerBtn) {
        logViewerBtn.addEventListener('click', openLogViewer);
    }

    // Botón del navegador
    const browserBtn = document.getElementById('browser-btn');
    if (browserBtn) {
        browserBtn.addEventListener('click', openBrowser);
    }

    // Botón del panel de seguridad
    const securityPanelBtn = document.getElementById('security-panel-btn');
    if (securityPanelBtn) {
        securityPanelBtn.addEventListener('click', openSecurityPanel);
    }

    // Botón del administrador de base de datos
    const databaseAdminBtn = document.getElementById('database-admin-btn');
    if (databaseAdminBtn) {
        databaseAdminBtn.addEventListener('click', openDatabaseAdmin);
    }

    // Botón del gestor de perfiles
    const profilesManagerBtn = document.getElementById('profiles-manager-btn');
    if (profilesManagerBtn) {
        profilesManagerBtn.addEventListener('click', openProfilesManager);
    }

    // Botón de logs
    const logsPanelBtn = document.getElementById('logs-panel-btn');
    if (logsPanelBtn) {
        logsPanelBtn.addEventListener('click', toggleLogsPanel);
    }

    // Barra de direcciones
    const addressBar = document.getElementById('address-bar');
    const goBtn = document.getElementById('go-btn');
    
    if (addressBar) {
        addressBar.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                navigateToUrl(this.value);
            }
        });
    }

    if (goBtn) {
        goBtn.addEventListener('click', function() {
            const url = addressBar ? addressBar.value : '';
            navigateToUrl(url);
        });
    }

    // Botón nueva pestaña inline
    const newTabInline = document.getElementById('new-tab-inline');
    if (newTabInline) {
        newTabInline.addEventListener('click', function() {
            if (window.tabsManager) {
                window.tabsManager.createNewTab();
            }
        });
    }
}

function initializeNavigationControls() {
    const backBtn = document.getElementById('back-btn');
    const forwardBtn = document.getElementById('forward-btn');
    const reloadBtn = document.getElementById('reload-btn');

    if (backBtn) {
        backBtn.addEventListener('click', function() {
            if (window.tabsManager) {
                window.tabsManager.goBack();
            }
        });
    }

    if (forwardBtn) {
        forwardBtn.addEventListener('click', function() {
            if (window.tabsManager) {
                window.tabsManager.goForward();
            }
        });
    }

    if (reloadBtn) {
        reloadBtn.addEventListener('click', function() {
            if (window.tabsManager) {
                window.tabsManager.reload();
            }
        });
    }
}

async function openFileDialog() {
    try {
        console.log('Abriendo diálogo de archivo...');
        
        if (window.tauriAPI && window.tauriAPI.openFileDialog) {
            const filePath = await window.tauriAPI.openFileDialog();
            if (filePath) {
                const fileUrl = `file://${filePath}`;
                navigateToUrl(fileUrl);
                showNotification('Archivo cargado correctamente', 'success');
            }
        } else {
            showNotification('API de Tauri no disponible', 'error');
        }
    } catch (error) {
        console.error('Error abriendo archivo:', error);
        showNotification('Error al abrir archivo: ' + error.message, 'error');
    }
}

async function navigateToUrl(url) {
    if (!url || url.trim() === '') {
        showNotification('Por favor ingresa una URL válida', 'warning');
        return;
    }

    // Validar URL usando el sistema de seguridad
    if (window.securityManager) {
        const validation = await window.securityManager.validateUrl(url);

        if (!validation.success) {
            showNotification(`🚫 URL bloqueada: ${validation.error}`, 'error');
            return;
        }

        // Usar la URL validada
        url = validation.url;
        console.log('✅ URL validada por sistema de seguridad:', url);
    } else {
        // Fallback a validación local básica si el sistema de seguridad no está disponible
        if (!isLocalUrl(url)) {
            showNotification('Solo se permiten URLs locales (file:// o localhost)', 'error');
            return;
        }
        console.log('⚠️ Usando validación básica (sistema de seguridad no disponible)');
    }

    console.log('🌐 Navegando a:', url);

    // Actualizar pestaña actual
    if (window.tabsManager && window.tabsManager.activeTabId) {
        window.tabsManager.navigateTab(window.tabsManager.activeTabId, url);

        // Actualizar título de la pestaña
        const title = getPageTitle(url);
        window.tabsManager.updateTabTitle(window.tabsManager.activeTabId, title);
    }

    currentUrl = url;
    hideWelcomeScreen();
    loadContent(url);

    // Mostrar información de seguridad en consola
    if (window.securityManager) {
        try {
            const securityInfo = await window.securityManager.getUrlSecurityInfo(url);
            console.log('🔒 Información de seguridad:', securityInfo);
        } catch (error) {
            console.warn('No se pudo obtener información de seguridad:', error);
        }
    }
}

function isLocalUrl(url) {
    const localPatterns = [
        /^file:\/\//i,
        /^http:\/\/localhost/i,
        /^http:\/\/127\.0\.0\.1/i,
        /^http:\/\/0\.0\.0\.0/i,
        /^https:\/\/localhost/i,
        /^https:\/\/127\.0\.0\.1/i
    ];

    return localPatterns.some(pattern => pattern.test(url));
}

function getPageTitle(url) {
    if (url.startsWith('file://')) {
        const fileName = url.split('/').pop() || 'Archivo local';
        return fileName.replace(/\.[^/.]+$/, ""); // Remover extensión
    } else if (url.includes('localhost')) {
        return 'Servidor local';
    }
    return 'Nueva pestaña';
}

function loadContent(url) {
    isLoading = true;
    updateLoadingState(true);

    // Simular carga de contenido
    // En una implementación real, aquí se cargaría el WebView
    setTimeout(() => {
        isLoading = false;
        updateLoadingState(false);
        showNotification(`Navegando a: ${url}`, 'info');
    }, 1000);
}

function updateLoadingState(loading) {
    const reloadBtn = document.getElementById('reload-btn');
    if (reloadBtn) {
        reloadBtn.disabled = loading;
        const icon = reloadBtn.querySelector('.icon');
        if (icon) {
            icon.textContent = loading ? '⟳' : '⟳';
            if (loading) {
                icon.style.animation = 'spin 1s linear infinite';
            } else {
                icon.style.animation = 'none';
            }
        }
    }
}

function toggleDatabasePanel() {
    const panel = document.getElementById('database-panel');
    if (panel) {
        panel.classList.toggle('hidden');
        console.log('Panel de base de datos toggled');
    }
}

function toggleLogsPanel() {
    // Implementar panel de logs
    showNotification('Panel de logs en desarrollo', 'info');
}

function showWelcomeMessage() {
    console.log('🌐 Bienvenido al Navegador de Pruebas Locales');
    console.log('✨ Características:');
    console.log('  • Navegación segura solo en localhost y archivos locales');
    console.log('  • Soporte para múltiples bases de datos');
    console.log('  • Pestañas múltiples con navegación');
    console.log('  • Interfaz optimizada para desarrollo');
}

function hideWelcomeScreen() {
    const welcomeScreen = document.querySelector('.welcome-screen');
    if (welcomeScreen) {
        welcomeScreen.style.display = 'none';
    }
}

function showWelcomeScreen() {
    const welcomeScreen = document.querySelector('.welcome-screen');
    if (welcomeScreen) {
        welcomeScreen.style.display = 'flex';
    }
}

// Funciones para las acciones rápidas de la pantalla de bienvenida
function navigateToLocalhost() {
    navigateToUrl('http://localhost:3000');
}

function showDatabasePanel() {
    const panel = document.getElementById('database-panel');
    if (panel) {
        panel.classList.remove('hidden');
    }
}

function showNotification(message, type = 'info') {
    console.log(`[${type.toUpperCase()}] ${message}`);
    
    // Crear notificación visual simple
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    // Estilos inline para la notificación
    Object.assign(notification.style, {
        position: 'fixed',
        top: '20px',
        right: '20px',
        padding: '12px 16px',
        borderRadius: '6px',
        color: 'white',
        fontWeight: '500',
        zIndex: '9999',
        maxWidth: '300px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
        transform: 'translateX(100%)',
        transition: 'transform 0.3s ease'
    });

    // Colores según el tipo
    const colors = {
        info: '#2563eb',
        success: '#10b981',
        warning: '#f59e0b',
        error: '#ef4444'
    };
    
    notification.style.backgroundColor = colors[type] || colors.info;
    
    document.body.appendChild(notification);
    
    // Animar entrada
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Remover después de 3 segundos
    setTimeout(() => {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Atajos de teclado globales
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + L para enfocar barra de direcciones
    if ((e.ctrlKey || e.metaKey) && e.key === 'l') {
        e.preventDefault();
        const addressBar = document.getElementById('address-bar');
        if (addressBar) {
            addressBar.focus();
            addressBar.select();
        }
    }
    
    // F5 para recargar
    if (e.key === 'F5') {
        e.preventDefault();
        if (window.tabsManager) {
            window.tabsManager.reload();
        }
    }
    
    // Alt + Left para atrás
    if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        if (window.tabsManager) {
            window.tabsManager.goBack();
        }
    }
    
    // Alt + Right para adelante
    if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        if (window.tabsManager) {
            window.tabsManager.goForward();
        }
    }
});

// =============================================================================
// SISTEMA DE SEGURIDAD
// =============================================================================

class SecurityManager {
    constructor() {
        this.isEnabled = true;
        this.init();
    }

    async init() {
        try {
            // Importar invoke dinámicamente
            const { invoke } = await import('@tauri-apps/api/core');
            this.invoke = invoke;

            this.isEnabled = await this.invoke('is_security_enabled');
            this.updateSecurityUI();
            console.log('Sistema de seguridad inicializado:', this.isEnabled ? 'HABILITADO' : 'DESHABILITADO');
        } catch (error) {
            console.error('Error inicializando sistema de seguridad:', error);
        }
    }

    async validateUrl(url) {
        try {
            const validatedUrl = await this.invoke('validate_navigation_url', { url });
            console.log('✅ URL validada:', validatedUrl);
            return { success: true, url: validatedUrl };
        } catch (error) {
            console.error('❌ URL bloqueada:', error);
            return { success: false, error: error.toString() };
        }
    }

    async toggleSecurity() {
        try {
            this.isEnabled = !this.isEnabled;
            await this.invoke('set_security_enabled', { enabled: this.isEnabled });
            this.updateSecurityUI();

            const status = this.isEnabled ? 'HABILITADO' : 'DESHABILITADO';
            this.showNotification(`Sistema de seguridad ${status}`, this.isEnabled ? 'success' : 'warning');
        } catch (error) {
            console.error('Error cambiando estado de seguridad:', error);
            this.showNotification('Error cambiando seguridad', 'error');
        }
    }

    async emergencyDisable() {
        try {
            await this.invoke('emergency_disable_security');
            this.isEnabled = false;
            this.updateSecurityUI();
            this.showNotification('🚨 SEGURIDAD DESHABILITADA (EMERGENCIA)', 'error');
        } catch (error) {
            console.error('Error en deshabilitación de emergencia:', error);
        }
    }

    async emergencyMaxSecurity() {
        try {
            await this.invoke('emergency_enable_max_security');
            this.isEnabled = true;
            this.updateSecurityUI();
            this.showNotification('🔒 SEGURIDAD MÁXIMA ACTIVADA', 'success');
        } catch (error) {
            console.error('Error activando seguridad máxima:', error);
        }
    }

    updateSecurityUI() {
        const securityIndicator = document.getElementById('security-indicator');
        const securityToggle = document.getElementById('security-toggle');

        if (securityIndicator) {
            securityIndicator.className = this.isEnabled ? 'security-enabled' : 'security-disabled';
            securityIndicator.textContent = this.isEnabled ? '🔒 SEGURO' : '⚠️ INSEGURO';
            securityIndicator.title = this.isEnabled ?
                'Sistema de seguridad activo - Solo URLs locales permitidas' :
                'Sistema de seguridad deshabilitado - PELIGRO';
        }

        if (securityToggle) {
            securityToggle.textContent = this.isEnabled ? 'Deshabilitar Seguridad' : 'Habilitar Seguridad';
            securityToggle.className = this.isEnabled ? 'btn btn-warning' : 'btn btn-success';
        }
    }

    showNotification(message, type = 'info') {
        if (window.notificationManager) {
            window.notificationManager.show(message, type);
        } else {
            console.log(`[${type.toUpperCase()}] ${message}`);
        }
    }
}

// Funciones globales para el sistema de seguridad
async function toggleSecurity() {
    if (window.securityManager) {
        await window.securityManager.toggleSecurity();
    }
}

async function emergencyDisableSecurity() {
    if (window.securityManager) {
        await window.securityManager.emergencyDisable();
    }
}

async function emergencyMaxSecurity() {
    if (window.securityManager) {
        await window.securityManager.emergencyMaxSecurity();
    }
}

// Inicializar sistema de seguridad cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
        window.securityManager = new SecurityManager();
    }, 1000); // Delay para asegurar que Tauri esté listo
});

// Función para abrir el editor SQL
function openSQLEditor() {
    const sqlEditorUrl = 'sql-editor.html';

    // Crear nueva pestaña para el editor SQL
    if (window.tabsManager) {
        const tabId = window.tabsManager.createTab('📝 Editor SQL', sqlEditorUrl);
        window.tabsManager.setActiveTab(tabId);

        // Navegar a la URL del editor
        navigateToUrl(sqlEditorUrl);

        showNotification('Editor SQL abierto en nueva pestaña', 'success');
    } else {
        // Fallback: navegar directamente
        navigateToUrl(sqlEditorUrl);
        showNotification('Editor SQL cargado', 'success');
    }
}

// Función para abrir el gestor de perfiles
function openProfileManager() {
    const profileManagerUrl = 'profile-manager.html';

    // Crear nueva pestaña para el gestor de perfiles
    if (window.tabsManager) {
        const tabId = window.tabsManager.createTab('🔗 Gestor de Perfiles', profileManagerUrl);
        window.tabsManager.setActiveTab(tabId);

        // Navegar a la URL del gestor
        navigateToUrl(profileManagerUrl);

        showNotification('Gestor de Perfiles abierto en nueva pestaña', 'success');
    } else {
        // Fallback: navegar directamente
        navigateToUrl(profileManagerUrl);
        showNotification('Gestor de Perfiles cargado', 'success');
    }
}

// Función para abrir el visor de logs
function openLogViewer() {
    const logViewerUrl = 'log-viewer.html';

    // Crear nueva pestaña para el visor de logs
    if (window.tabsManager) {
        const tabId = window.tabsManager.createTab('📋 Visor de Logs', logViewerUrl);
        window.tabsManager.setActiveTab(tabId);

        // Navegar a la URL del visor
        navigateToUrl(logViewerUrl);

        showNotification('Visor de Logs abierto en nueva pestaña', 'success');
    } else {
        // Fallback: navegar directamente
        navigateToUrl(logViewerUrl);
        showNotification('Visor de Logs cargado', 'success');
    }
}

// Función para abrir el navegador local
function openBrowser() {
    const browserUrl = 'browser.html';

    // Crear nueva pestaña para el navegador
    if (window.tabsManager) {
        const tabId = window.tabsManager.createTab('🌐 Navegador Local', browserUrl);
        window.tabsManager.setActiveTab(tabId);

        // Navegar a la URL del navegador
        navigateToUrl(browserUrl);

        showNotification('Navegador Local abierto en nueva pestaña', 'success');
    } else {
        // Fallback: navegar directamente
        navigateToUrl(browserUrl);
        showNotification('Navegador Local cargado', 'success');
    }
}

// Función para abrir el panel de seguridad
function openSecurityPanel() {
    const securityPanelUrl = 'security-panel.html';

    // Crear nueva pestaña para el panel de seguridad
    if (window.tabsManager) {
        const tabId = window.tabsManager.createTab('🛡️ Panel de Seguridad', securityPanelUrl);
        window.tabsManager.setActiveTab(tabId);

        // Navegar a la URL del panel
        navigateToUrl(securityPanelUrl);

        showNotification('Panel de Seguridad abierto en nueva pestaña', 'success');
    } else {
        // Fallback: navegar directamente
        navigateToUrl(securityPanelUrl);
        showNotification('Panel de Seguridad cargado', 'success');
    }
}

// Función para abrir el administrador de base de datos
function openDatabaseAdmin() {
    const databaseAdminUrl = 'database-admin.html';

    // Crear nueva pestaña para el administrador de BD
    if (window.tabsManager) {
        const tabId = window.tabsManager.createTab('🗄️ Admin BD', databaseAdminUrl);
        window.tabsManager.setActiveTab(tabId);

        // Navegar a la URL del administrador
        navigateToUrl(databaseAdminUrl);

        showNotification('Administrador de BD abierto en nueva pestaña', 'success');
    } else {
        // Fallback: navegar directamente
        navigateToUrl(databaseAdminUrl);
        showNotification('Administrador de BD cargado', 'success');
    }
}

// Función para abrir el gestor de perfiles
function openProfilesManager() {
    const profilesManagerUrl = 'profiles-manager.html';

    // Crear nueva pestaña para el gestor de perfiles
    if (window.tabsManager) {
        const tabId = window.tabsManager.createTab('👤 Perfiles', profilesManagerUrl);
        window.tabsManager.setActiveTab(tabId);

        // Navegar a la URL del gestor
        navigateToUrl(profilesManagerUrl);

        showNotification('Gestor de Perfiles abierto en nueva pestaña', 'success');
    } else {
        // Fallback: navegar directamente
        navigateToUrl(profilesManagerUrl);
        showNotification('Gestor de Perfiles cargado', 'success');
    }
}

// Exponer funciones globales para uso desde HTML
window.openFileDialog = openFileDialog;
window.navigateToLocalhost = navigateToLocalhost;
window.showDatabasePanel = showDatabasePanel;
window.openSQLEditor = openSQLEditor;
window.openProfileManager = openProfileManager;
window.openLogViewer = openLogViewer;
window.openBrowser = openBrowser;
window.openSecurityPanel = openSecurityPanel;
window.openDatabaseAdmin = openDatabaseAdmin;
window.openProfilesManager = openProfilesManager;
window.toggleSecurity = toggleSecurity;
window.emergencyDisableSecurity = emergencyDisableSecurity;
window.emergencyMaxSecurity = emergencyMaxSecurity;
