/**
 * Gestor de Perfiles - Navegador de Pruebas Locales
 * Gestión completa de perfiles de usuario
 */

// Importar funciones de Tauri
import { invoke } from '@tauri-apps/api/core';

// Estado global
let profiles = new Map();
let currentProfile = null;

// Plantillas de perfiles
const profileTemplates = {
    developer: {
        name: 'Desarrollador',
        description: 'Perfil optimizado para desarrollo web local',
        settings: {
            security: {
                block_internet: true,
                localhost_only: true,
                strict_mode: false,
                allow_file_access: true,
                allow_clipboard: true,
                allow_web_workers: true
            },
            ui: {
                show_dev_tools: true,
                show_console: true,
                theme: 'dark',
                show_url_bar: true
            },
            navigation: {
                max_tabs: 10,
                enable_history: true,
                auto_reload: false
            }
        }
    },
    secure: {
        name: 'Seguro',
        description: 'Máxima seguridad para navegación restringida',
        settings: {
            security: {
                block_internet: true,
                localhost_only: true,
                strict_mode: true,
                allow_file_access: false,
                allow_clipboard: false,
                block_all_permissions: true
            },
            ui: {
                show_dev_tools: false,
                show_console: false,
                theme: 'dark',
                show_url_bar: false
            },
            navigation: {
                max_tabs: 3,
                enable_history: false,
                auto_reload: false
            }
        }
    },
    testing: {
        name: 'Testing',
        description: 'Para pruebas de aplicaciones web',
        settings: {
            security: {
                block_internet: true,
                localhost_only: true,
                strict_mode: false,
                allow_file_access: true,
                allow_clipboard: true,
                allow_web_workers: true
            },
            ui: {
                show_dev_tools: true,
                show_console: true,
                theme: 'dark',
                show_url_bar: true
            },
            navigation: {
                max_tabs: 8,
                enable_history: true,
                auto_reload: true
            }
        }
    },
    presentation: {
        name: 'Presentación',
        description: 'Para demos y presentaciones',
        settings: {
            security: {
                block_internet: true,
                localhost_only: true,
                strict_mode: false,
                allow_file_access: true,
                allow_clipboard: false,
                allow_fullscreen: true
            },
            ui: {
                show_dev_tools: false,
                show_console: false,
                theme: 'dark',
                show_url_bar: false,
                fullscreen_mode: true
            },
            navigation: {
                max_tabs: 1,
                enable_history: false,
                auto_reload: false
            }
        }
    }
};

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
        console.log('Inicializando Gestor de Perfiles');
        
        // Cargar perfiles existentes
        await loadProfiles();
        
        // Configurar event listeners
        setupEventListeners();
        
        console.log('Gestor de Perfiles inicializado');
        notificationManager.show('Gestor de perfiles cargado', 'success');
        
    } catch (error) {
        console.error('Error inicializando gestor:', error);
        notificationManager.show('Error cargando gestor de perfiles', 'error');
    }
});

// =============================================================================
// CARGA DE DATOS
// =============================================================================

async function loadProfiles() {
    try {
        const profilesList = await invoke('get_all_profiles');
        
        profiles.clear();
        
        for (const profile of profilesList) {
            profiles.set(profile.id, profile);
        }
        
        // Si no hay perfiles, crear uno por defecto
        if (profiles.size === 0) {
            await createDefaultProfile();
        }
        
        updateProfilesList();
        
        console.log('Perfiles cargados:', profiles);
    } catch (error) {
        console.error('Error cargando perfiles:', error);
        
        // Crear perfil por defecto si hay error
        await createDefaultProfile();
    }
}

async function createDefaultProfile() {
    try {
        const defaultProfile = {
            id: 'default',
            name: 'Perfil Por Defecto',
            description: 'Perfil por defecto del navegador',
            is_default: true,
            settings: profileTemplates.developer.settings,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        
        await invoke('create_profile', { profile: defaultProfile });
        profiles.set('default', defaultProfile);
        
        console.log('Perfil por defecto creado');
    } catch (error) {
        console.error('Error creando perfil por defecto:', error);
        
        // Crear perfil local si falla la llamada a Tauri
        const defaultProfile = {
            id: 'default',
            name: 'Perfil Por Defecto',
            description: 'Perfil por defecto del navegador',
            is_default: true,
            settings: profileTemplates.developer.settings,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        
        profiles.set('default', defaultProfile);
    }
}

function updateProfilesList() {
    const container = document.getElementById('profiles-list');
    
    if (profiles.size === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">👤</div>
                <p>No hay perfiles</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = Array.from(profiles.values()).map(profile => `
        <div class="profile-item ${profile.id === currentProfile ? 'active' : ''} ${profile.is_default ? 'default' : ''}" 
             onclick="selectProfile('${profile.id}')">
            <div class="profile-info">
                <div class="profile-name">
                    ${profile.name}
                    ${profile.is_default ? '<span class="profile-badge badge-default">Por Defecto</span>' : '<span class="profile-badge badge-custom">Personalizado</span>'}
                </div>
                <div class="profile-description">${profile.description}</div>
                <div class="profile-meta">
                    <span>Creado: ${formatDate(profile.created_at)}</span>
                    <span>Actualizado: ${formatDate(profile.updated_at)}</span>
                </div>
            </div>
            <div class="profile-actions">
                <button class="btn action-btn btn-primary" onclick="event.stopPropagation(); editProfile('${profile.id}')">
                    ✏️
                </button>
                ${!profile.is_default ? `
                <button class="btn action-btn btn-danger" onclick="event.stopPropagation(); deleteProfile('${profile.id}')">
                    🗑️
                </button>
                ` : ''}
            </div>
        </div>
    `).join('');
}

// =============================================================================
// GESTIÓN DE PERFILES
// =============================================================================

async function selectProfile(profileId) {
    if (currentProfile === profileId) return;
    
    currentProfile = profileId;
    updateProfilesList();
    
    const profile = profiles.get(profileId);
    if (profile) {
        document.getElementById('content-title').textContent = `Perfil: ${profile.name}`;
        showProfileEditor(profile);
    }
}

function showProfileEditor(profile) {
    const contentBody = document.getElementById('content-body');
    
    contentBody.innerHTML = `
        <div class="profile-editor">
            <div class="form-group">
                <label class="form-label">Nombre del Perfil</label>
                <input type="text" class="form-input" id="profile-name" value="${profile.name}">
            </div>
            
            <div class="form-group">
                <label class="form-label">Descripción</label>
                <textarea class="form-input form-textarea" id="profile-description">${profile.description}</textarea>
            </div>
            
            <div class="settings-grid">
                <!-- Configuración de Seguridad -->
                <div class="settings-section">
                    <div class="settings-title">
                        <span>🛡️</span>
                        Seguridad
                    </div>
                    ${generateSecuritySettings(profile.settings.security)}
                </div>
                
                <!-- Configuración de Interfaz -->
                <div class="settings-section">
                    <div class="settings-title">
                        <span>🎨</span>
                        Interfaz
                    </div>
                    ${generateUISettings(profile.settings.ui)}
                </div>
                
                <!-- Configuración de Navegación -->
                <div class="settings-section">
                    <div class="settings-title">
                        <span>🧭</span>
                        Navegación
                    </div>
                    ${generateNavigationSettings(profile.settings.navigation)}
                </div>
                
                <!-- Configuración Avanzada -->
                <div class="settings-section">
                    <div class="settings-title">
                        <span>⚙️</span>
                        Avanzado
                    </div>
                    <div class="setting-item">
                        <div class="setting-info">
                            <div class="setting-name">Perfil por Defecto</div>
                            <div class="setting-description">Usar como perfil predeterminado</div>
                        </div>
                        <div class="toggle-switch ${profile.is_default ? 'active' : ''}" 
                             onclick="toggleSetting('is_default', this)">
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function generateSecuritySettings(security) {
    return `
        <div class="setting-item">
            <div class="setting-info">
                <div class="setting-name">Bloquear Internet</div>
                <div class="setting-description">Solo permitir localhost</div>
            </div>
            <div class="toggle-switch ${security.block_internet ? 'active' : ''}" 
                 onclick="toggleSetting('security.block_internet', this)">
            </div>
        </div>
        <div class="setting-item">
            <div class="setting-info">
                <div class="setting-name">Modo Estricto</div>
                <div class="setting-description">Validación estricta de seguridad</div>
            </div>
            <div class="toggle-switch ${security.strict_mode ? 'active' : ''}" 
                 onclick="toggleSetting('security.strict_mode', this)">
            </div>
        </div>
        <div class="setting-item">
            <div class="setting-info">
                <div class="setting-name">Acceso a Archivos</div>
                <div class="setting-description">Permitir abrir archivos locales</div>
            </div>
            <div class="toggle-switch ${security.allow_file_access ? 'active' : ''}" 
                 onclick="toggleSetting('security.allow_file_access', this)">
            </div>
        </div>
        <div class="setting-item">
            <div class="setting-info">
                <div class="setting-name">Portapapeles</div>
                <div class="setting-description">Permitir acceso al portapapeles</div>
            </div>
            <div class="toggle-switch ${security.allow_clipboard ? 'active' : ''}" 
                 onclick="toggleSetting('security.allow_clipboard', this)">
            </div>
        </div>
    `;
}

function generateUISettings(ui) {
    return `
        <div class="setting-item">
            <div class="setting-info">
                <div class="setting-name">Herramientas de Desarrollo</div>
                <div class="setting-description">Mostrar DevTools</div>
            </div>
            <div class="toggle-switch ${ui.show_dev_tools ? 'active' : ''}" 
                 onclick="toggleSetting('ui.show_dev_tools', this)">
            </div>
        </div>
        <div class="setting-item">
            <div class="setting-info">
                <div class="setting-name">Consola</div>
                <div class="setting-description">Mostrar consola de JavaScript</div>
            </div>
            <div class="toggle-switch ${ui.show_console ? 'active' : ''}" 
                 onclick="toggleSetting('ui.show_console', this)">
            </div>
        </div>
        <div class="setting-item">
            <div class="setting-info">
                <div class="setting-name">Barra de Direcciones</div>
                <div class="setting-description">Mostrar barra de navegación</div>
            </div>
            <div class="toggle-switch ${ui.show_url_bar ? 'active' : ''}" 
                 onclick="toggleSetting('ui.show_url_bar', this)">
            </div>
        </div>
        <div class="setting-item">
            <div class="setting-info">
                <div class="setting-name">Modo Pantalla Completa</div>
                <div class="setting-description">Iniciar en pantalla completa</div>
            </div>
            <div class="toggle-switch ${ui.fullscreen_mode ? 'active' : ''}" 
                 onclick="toggleSetting('ui.fullscreen_mode', this)">
            </div>
        </div>
    `;
}

function generateNavigationSettings(navigation) {
    return `
        <div class="setting-item">
            <div class="setting-info">
                <div class="setting-name">Máximo de Pestañas</div>
                <div class="setting-description">Número máximo de pestañas abiertas</div>
            </div>
            <input type="number" class="form-input" style="width: 80px;" 
                   value="${navigation.max_tabs}" min="1" max="20"
                   onchange="updateSetting('navigation.max_tabs', parseInt(this.value))">
        </div>
        <div class="setting-item">
            <div class="setting-info">
                <div class="setting-name">Historial</div>
                <div class="setting-description">Guardar historial de navegación</div>
            </div>
            <div class="toggle-switch ${navigation.enable_history ? 'active' : ''}" 
                 onclick="toggleSetting('navigation.enable_history', this)">
            </div>
        </div>
        <div class="setting-item">
            <div class="setting-info">
                <div class="setting-name">Auto-recarga</div>
                <div class="setting-description">Recargar automáticamente en cambios</div>
            </div>
            <div class="toggle-switch ${navigation.auto_reload ? 'active' : ''}" 
                 onclick="toggleSetting('navigation.auto_reload', this)">
            </div>
        </div>
    `;
}

// =============================================================================
// FUNCIONES DE CONFIGURACIÓN
// =============================================================================

function toggleSetting(settingPath, toggleElement) {
    if (!currentProfile) return;
    
    const profile = profiles.get(currentProfile);
    if (!profile) return;
    
    // Navegar por el path de configuración
    const pathParts = settingPath.split('.');
    let current = profile.settings;
    
    for (let i = 0; i < pathParts.length - 1; i++) {
        if (!current[pathParts[i]]) {
            current[pathParts[i]] = {};
        }
        current = current[pathParts[i]];
    }
    
    const finalKey = pathParts[pathParts.length - 1];
    
    // Caso especial para is_default
    if (settingPath === 'is_default') {
        profile.is_default = !profile.is_default;
        toggleElement.classList.toggle('active');
        
        // Si se marca como por defecto, desmarcar otros
        if (profile.is_default) {
            for (const [id, otherProfile] of profiles) {
                if (id !== currentProfile) {
                    otherProfile.is_default = false;
                }
            }
            updateProfilesList();
        }
        return;
    }
    
    // Toggle del valor
    current[finalKey] = !current[finalKey];
    toggleElement.classList.toggle('active');
    
    // Actualizar timestamp
    profile.updated_at = new Date().toISOString();
    
    console.log(`Setting ${settingPath} cambiado a:`, current[finalKey]);
}

function updateSetting(settingPath, value) {
    if (!currentProfile) return;
    
    const profile = profiles.get(currentProfile);
    if (!profile) return;
    
    // Navegar por el path de configuración
    const pathParts = settingPath.split('.');
    let current = profile.settings;
    
    for (let i = 0; i < pathParts.length - 1; i++) {
        if (!current[pathParts[i]]) {
            current[pathParts[i]] = {};
        }
        current = current[pathParts[i]];
    }
    
    const finalKey = pathParts[pathParts.length - 1];
    current[finalKey] = value;
    
    // Actualizar timestamp
    profile.updated_at = new Date().toISOString();
    
    console.log(`Setting ${settingPath} actualizado a:`, value);
}

// =============================================================================
// FUNCIONES DE ACCIÓN
// =============================================================================

async function createNewProfile() {
    const name = prompt('Nombre del nuevo perfil:');
    if (!name) return;
    
    const description = prompt('Descripción del perfil:', '');
    
    try {
        const newProfile = {
            id: `profile_${Date.now()}`,
            name: name,
            description: description || '',
            is_default: false,
            settings: JSON.parse(JSON.stringify(profileTemplates.developer.settings)), // Deep copy
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        
        await invoke('create_profile', { profile: newProfile });
        profiles.set(newProfile.id, newProfile);
        
        updateProfilesList();
        selectProfile(newProfile.id);
        
        notificationManager.show(`Perfil '${name}' creado exitosamente`, 'success');
        
    } catch (error) {
        console.error('Error creando perfil:', error);
        notificationManager.show('Error creando perfil', 'error');
    }
}

async function createProfileFromTemplate(templateKey) {
    const template = profileTemplates[templateKey];
    if (!template) return;
    
    const name = prompt(`Nombre para el perfil ${template.name}:`, template.name);
    if (!name) return;
    
    try {
        const newProfile = {
            id: `profile_${Date.now()}`,
            name: name,
            description: template.description,
            is_default: false,
            settings: JSON.parse(JSON.stringify(template.settings)), // Deep copy
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        
        await invoke('create_profile', { profile: newProfile });
        profiles.set(newProfile.id, newProfile);
        
        updateProfilesList();
        selectProfile(newProfile.id);
        
        notificationManager.show(`Perfil '${name}' creado desde plantilla`, 'success');
        
    } catch (error) {
        console.error('Error creando perfil desde plantilla:', error);
        notificationManager.show('Error creando perfil', 'error');
    }
}

async function editProfile(profileId) {
    selectProfile(profileId);
}

async function deleteProfile(profileId) {
    const profile = profiles.get(profileId);
    if (!profile) return;
    
    if (profile.is_default) {
        notificationManager.show('No se puede eliminar el perfil por defecto', 'error');
        return;
    }
    
    if (!confirm(`¿Estás seguro de que quieres eliminar el perfil '${profile.name}'?`)) {
        return;
    }
    
    try {
        await invoke('delete_profile', { profileId: profileId });
        profiles.delete(profileId);
        
        if (currentProfile === profileId) {
            currentProfile = null;
            document.getElementById('content-body').innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">👤</div>
                    <h3>Perfil eliminado</h3>
                    <p>Selecciona otro perfil para configurar</p>
                </div>
            `;
        }
        
        updateProfilesList();
        notificationManager.show(`Perfil '${profile.name}' eliminado`, 'success');
        
    } catch (error) {
        console.error('Error eliminando perfil:', error);
        notificationManager.show('Error eliminando perfil', 'error');
    }
}

async function saveCurrentProfile() {
    if (!currentProfile) {
        notificationManager.show('Selecciona un perfil primero', 'error');
        return;
    }
    
    const profile = profiles.get(currentProfile);
    if (!profile) return;
    
    // Actualizar datos del formulario
    const nameInput = document.getElementById('profile-name');
    const descriptionInput = document.getElementById('profile-description');
    
    if (nameInput) profile.name = nameInput.value;
    if (descriptionInput) profile.description = descriptionInput.value;
    
    profile.updated_at = new Date().toISOString();
    
    try {
        await invoke('update_profile', { profile: profile });
        
        updateProfilesList();
        notificationManager.show(`Perfil '${profile.name}' guardado exitosamente`, 'success');
        
    } catch (error) {
        console.error('Error guardando perfil:', error);
        notificationManager.show('Error guardando perfil', 'error');
    }
}

async function exportCurrentProfile() {
    if (!currentProfile) {
        notificationManager.show('Selecciona un perfil primero', 'error');
        return;
    }
    
    const profile = profiles.get(currentProfile);
    if (!profile) return;
    
    try {
        const exportData = {
            profile: profile,
            exported_at: new Date().toISOString(),
            version: '1.0'
        };
        
        const dataStr = JSON.stringify(exportData, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `perfil-${profile.name.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
        
        notificationManager.show(`Perfil '${profile.name}' exportado`, 'success');
        
    } catch (error) {
        console.error('Error exportando perfil:', error);
        notificationManager.show('Error exportando perfil', 'error');
    }
}

function importProfile() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = async function(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        try {
            const text = await file.text();
            const importData = JSON.parse(text);
            
            if (!importData.profile) {
                throw new Error('Archivo de perfil inválido');
            }
            
            const profile = importData.profile;
            profile.id = `profile_${Date.now()}`; // Nuevo ID
            profile.is_default = false; // No importar como por defecto
            profile.created_at = new Date().toISOString();
            profile.updated_at = new Date().toISOString();
            
            await invoke('create_profile', { profile: profile });
            profiles.set(profile.id, profile);
            
            updateProfilesList();
            selectProfile(profile.id);
            
            notificationManager.show(`Perfil '${profile.name}' importado exitosamente`, 'success');
            
        } catch (error) {
            console.error('Error importando perfil:', error);
            notificationManager.show('Error importando perfil', 'error');
        }
    };
    
    input.click();
}

async function refreshProfiles() {
    try {
        await loadProfiles();
        notificationManager.show('Perfiles actualizados', 'success');
    } catch (error) {
        console.error('Error actualizando perfiles:', error);
        notificationManager.show('Error actualizando perfiles', 'error');
    }
}

function setupEventListeners() {
    // Event listeners ya configurados en el HTML
}

function goBack() {
    window.history.back();
}

// =============================================================================
// FUNCIONES DE UTILIDAD
// =============================================================================

function formatDate(dateString) {
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString();
    } catch {
        return 'N/A';
    }
}

// Exponer funciones globalmente
window.selectProfile = selectProfile;
window.createNewProfile = createNewProfile;
window.createProfileFromTemplate = createProfileFromTemplate;
window.editProfile = editProfile;
window.deleteProfile = deleteProfile;
window.saveCurrentProfile = saveCurrentProfile;
window.exportCurrentProfile = exportCurrentProfile;
window.importProfile = importProfile;
window.refreshProfiles = refreshProfiles;
window.toggleSetting = toggleSetting;
window.updateSetting = updateSetting;
window.goBack = goBack;
