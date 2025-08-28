class FilePermissionManager {
    constructor(browser) {
        this.browser = browser;
        this.permissions = new Map();
        this.pendingRequests = new Map();
        
        this.init();
    }

    async init() {
        await this.loadPermissions();
        this.setupEventListeners();
    }

    async loadPermissions() {
        try {
            if (this.browser.isNativeApp) {
                // Cargar permisos desde backend
                const permissions = await window.__TAURI__.core.invoke('get_file_permissions');
                this.permissions = new Map(permissions.map(p => [p.path, p]));
            } else {
                // Cargar desde localStorage
                const stored = localStorage.getItem('filePermissions');
                if (stored) {
                    const permissionsArray = JSON.parse(stored);
                    this.permissions = new Map(permissionsArray.map(p => [p.path, p]));
                }
            }
        } catch (error) {
            console.error('Error cargando permisos de archivos:', error);
        }
    }

    async savePermissions() {
        try {
            const permissionsArray = Array.from(this.permissions.values());
            
            if (this.browser.isNativeApp) {
                await window.__TAURI__.core.invoke('save_file_permissions', { permissions: permissionsArray });
            } else {
                localStorage.setItem('filePermissions', JSON.stringify(permissionsArray));
            }
        } catch (error) {
            console.error('Error guardando permisos de archivos:', error);
        }
    }

    setupEventListeners() {
        // Interceptar eventos de archivos
        document.addEventListener('file-access-requested', (e) => {
            this.handleFileAccessRequest(e.detail);
        });
    }

    async requestFilePermission(path, operation, reason = '') {
        // Verificar si ya tenemos permiso
        const existingPermission = this.permissions.get(path);
        if (existingPermission && existingPermission.operations.includes(operation)) {
            return { granted: true, permission: existingPermission };
        }

        // Crear solicitud de permiso
        const requestId = this.generateRequestId();
        const request = {
            id: requestId,
            path,
            operation,
            reason,
            timestamp: Date.now()
        };

        this.pendingRequests.set(requestId, request);

        try {
            if (this.browser.isNativeApp) {
                // Usar diálogo nativo del sistema
                const result = await window.__TAURI__.core.invoke('request_file_permission', {
                    permissionType: operation,
                    path,
                    reason
                });

                if (result.granted) {
                    await this.grantPermission(path, operation, result.timestamp);
                }

                return result;
            } else {
                // Mostrar diálogo web personalizado
                return await this.showPermissionDialog(request);
            }
        } catch (error) {
            console.error('Error solicitando permiso:', error);
            return { granted: false, error: error.message };
        } finally {
            this.pendingRequests.delete(requestId);
        }
    }

    async showPermissionDialog(request) {
        return new Promise((resolve) => {
            const modal = this.createPermissionModal(request, resolve);
            document.body.appendChild(modal);
        });
    }

    createPermissionModal(request, resolve) {
        const modal = document.createElement('div');
        modal.className = 'permission-modal';
        modal.innerHTML = `
            <div class="permission-dialog">
                <div class="permission-header">
                    <div class="permission-icon">🔐</div>
                    <h3>Solicitud de Permiso de Archivo</h3>
                </div>
                <div class="permission-content">
                    <div class="permission-details">
                        <div class="detail-row">
                            <span class="detail-label">Operación:</span>
                            <span class="detail-value">${this.getOperationText(request.operation)}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Archivo/Carpeta:</span>
                            <span class="detail-value" title="${request.path}">${this.truncatePath(request.path)}</span>
                        </div>
                        ${request.reason ? `
                            <div class="detail-row">
                                <span class="detail-label">Razón:</span>
                                <span class="detail-value">${request.reason}</span>
                            </div>
                        ` : ''}
                    </div>
                    <div class="permission-warning">
                        <div class="warning-icon">⚠️</div>
                        <div class="warning-text">
                            Esta aplicación solicita acceso a archivos en tu sistema. 
                            Solo concede permisos a aplicaciones de confianza.
                        </div>
                    </div>
                    <div class="permission-options">
                        <label class="permission-option">
                            <input type="radio" name="permissionScope" value="once" checked>
                            <span>Solo esta vez</span>
                        </label>
                        <label class="permission-option">
                            <input type="radio" name="permissionScope" value="session">
                            <span>Durante esta sesión</span>
                        </label>
                        <label class="permission-option">
                            <input type="radio" name="permissionScope" value="always">
                            <span>Siempre para este archivo/carpeta</span>
                        </label>
                    </div>
                </div>
                <div class="permission-actions">
                    <button class="btn-secondary" onclick="this.closest('.permission-modal').remove(); resolve({ granted: false })">
                        Denegar
                    </button>
                    <button class="btn-primary" onclick="handlePermissionGrant(this, '${request.id}')">
                        Permitir
                    </button>
                </div>
            </div>
        `;

        // Agregar estilos si no existen
        if (!document.getElementById('permissionStyles')) {
            const style = document.createElement('style');
            style.id = 'permissionStyles';
            style.textContent = `
                .permission-modal {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.7);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 10000;
                    animation: fadeIn 0.3s ease;
                }

                .permission-dialog {
                    background: var(--bg-secondary, #2d2d2d);
                    border-radius: 12px;
                    width: 90%;
                    max-width: 500px;
                    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
                    animation: slideIn 0.3s ease;
                }

                .permission-header {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 24px 24px 16px;
                    border-bottom: 1px solid var(--border-color, #555);
                }

                .permission-icon {
                    font-size: 24px;
                }

                .permission-header h3 {
                    margin: 0;
                    color: var(--text-primary, #fff);
                    font-size: 18px;
                }

                .permission-content {
                    padding: 24px;
                }

                .permission-details {
                    margin-bottom: 20px;
                }

                .detail-row {
                    display: flex;
                    margin-bottom: 12px;
                    align-items: flex-start;
                }

                .detail-label {
                    font-weight: 500;
                    color: var(--text-primary, #fff);
                    min-width: 100px;
                    font-size: 13px;
                }

                .detail-value {
                    color: var(--text-secondary, #ccc);
                    font-size: 13px;
                    word-break: break-all;
                }

                .permission-warning {
                    display: flex;
                    gap: 12px;
                    padding: 16px;
                    background: rgba(255, 193, 7, 0.1);
                    border: 1px solid rgba(255, 193, 7, 0.3);
                    border-radius: 6px;
                    margin-bottom: 20px;
                }

                .warning-icon {
                    font-size: 20px;
                    flex-shrink: 0;
                }

                .warning-text {
                    font-size: 13px;
                    color: var(--text-primary, #fff);
                    line-height: 1.4;
                }

                .permission-options {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                .permission-option {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    cursor: pointer;
                    padding: 8px;
                    border-radius: 4px;
                    transition: background-color 0.2s ease;
                }

                .permission-option:hover {
                    background: var(--bg-hover, #4d4d4d);
                }

                .permission-option input[type="radio"] {
                    margin: 0;
                }

                .permission-option span {
                    font-size: 13px;
                    color: var(--text-primary, #fff);
                }

                .permission-actions {
                    display: flex;
                    gap: 12px;
                    justify-content: flex-end;
                    padding: 16px 24px 24px;
                    border-top: 1px solid var(--border-color, #555);
                }

                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }

                @keyframes slideIn {
                    from { transform: translateY(-20px) scale(0.95); opacity: 0; }
                    to { transform: translateY(0) scale(1); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }

        // Función global para manejar la concesión de permisos
        window.handlePermissionGrant = (button, requestId) => {
            const modal = button.closest('.permission-modal');
            const scope = modal.querySelector('input[name="permissionScope"]:checked').value;
            const request = this.pendingRequests.get(requestId);
            
            if (request) {
                this.grantPermission(request.path, request.operation, Date.now(), scope);
                resolve({ 
                    granted: true, 
                    scope,
                    timestamp: Date.now()
                });
            }
            
            modal.remove();
        };

        // Cerrar con Escape
        const handleEscape = (e) => {
            if (e.key === 'Escape') {
                modal.remove();
                resolve({ granted: false });
                document.removeEventListener('keydown', handleEscape);
            }
        };
        document.addEventListener('keydown', handleEscape);

        return modal;
    }

    async grantPermission(path, operation, timestamp, scope = 'once') {
        if (scope === 'once') {
            // No guardar permiso permanente
            return;
        }

        const permission = this.permissions.get(path) || {
            path,
            operations: [],
            granted: timestamp,
            scope,
            usageCount: 0
        };

        if (!permission.operations.includes(operation)) {
            permission.operations.push(operation);
        }

        permission.lastUsed = timestamp;
        permission.usageCount++;
        permission.scope = scope;

        this.permissions.set(path, permission);
        await this.savePermissions();

        this.browser.updateStatus(`Permiso concedido: ${operation} en ${this.truncatePath(path)}`);
    }

    async revokePermission(path, operation = null) {
        const permission = this.permissions.get(path);
        if (!permission) return false;

        if (operation) {
            // Revocar operación específica
            const index = permission.operations.indexOf(operation);
            if (index !== -1) {
                permission.operations.splice(index, 1);
                
                if (permission.operations.length === 0) {
                    this.permissions.delete(path);
                } else {
                    this.permissions.set(path, permission);
                }
            }
        } else {
            // Revocar todos los permisos para este path
            this.permissions.delete(path);
        }

        await this.savePermissions();
        this.browser.updateStatus(`Permiso revocado: ${path}`);
        return true;
    }

    hasPermission(path, operation) {
        const permission = this.permissions.get(path);
        return permission && permission.operations.includes(operation);
    }

    async openFileDialog(options = {}) {
        const { filters = [], multiple = false, directory = false } = options;

        try {
            // Solicitar permiso para abrir archivos
            const permissionResult = await this.requestFilePermission(
                'user-selected-files',
                'read',
                'Abrir archivos seleccionados por el usuario'
            );

            if (!permissionResult.granted) {
                throw new Error('Permiso denegado para abrir archivos');
            }

            if (this.browser.isNativeApp) {
                // Usar diálogo nativo
                return await window.__TAURI__.core.invoke('open_file_dialog_with_permissions', {
                    filters,
                    multiple
                });
            } else {
                // Usar diálogo web
                return await this.showWebFileDialog(options);
            }
        } catch (error) {
            console.error('Error abriendo diálogo de archivos:', error);
            throw error;
        }
    }

    async showWebFileDialog(options) {
        return new Promise((resolve, reject) => {
            const input = document.createElement('input');
            input.type = 'file';
            input.multiple = options.multiple || false;
            
            if (options.filters && options.filters.length > 0) {
                input.accept = options.filters.join(',');
            }

            input.onchange = async (e) => {
                const files = Array.from(e.target.files);
                const fileInfos = [];

                for (const file of files) {
                    fileInfos.push({
                        path: file.name, // En web no tenemos path real
                        name: file.name,
                        size: file.size,
                        modified: file.lastModified,
                        is_directory: false,
                        extension: file.name.split('.').pop(),
                        mime_type: file.type,
                        file: file // Objeto File para lectura
                    });
                }

                resolve(fileInfos);
            };

            input.onerror = () => {
                reject(new Error('Error al seleccionar archivos'));
            };

            input.click();
        });
    }

    async saveFileDialog(defaultName = '', content = '') {
        try {
            // Solicitar permiso para guardar archivos
            const permissionResult = await this.requestFilePermission(
                'user-selected-save-location',
                'write',
                'Guardar archivo en ubicación seleccionada por el usuario'
            );

            if (!permissionResult.granted) {
                throw new Error('Permiso denegado para guardar archivos');
            }

            if (this.browser.isNativeApp) {
                // Usar diálogo nativo
                return await window.__TAURI__.core.invoke('save_file_dialog_with_permissions', {
                    defaultName,
                    content
                });
            } else {
                // Usar descarga web
                const blob = new Blob([content], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = defaultName || 'archivo.txt';
                a.click();
                URL.revokeObjectURL(url);
                
                return a.download;
            }
        } catch (error) {
            console.error('Error guardando archivo:', error);
            throw error;
        }
    }

    getOperationText(operation) {
        const operationMap = {
            'read': 'Leer archivo',
            'write': 'Escribir archivo',
            'execute': 'Ejecutar archivo',
            'delete': 'Eliminar archivo',
            'create': 'Crear archivo'
        };
        return operationMap[operation] || operation;
    }

    truncatePath(path, maxLength = 50) {
        if (path.length <= maxLength) return path;
        return '...' + path.slice(-(maxLength - 3));
    }

    generateRequestId() {
        return `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    getPermissionStats() {
        const stats = {
            totalPermissions: this.permissions.size,
            readPermissions: 0,
            writePermissions: 0,
            executePermissions: 0,
            sessionPermissions: 0,
            permanentPermissions: 0
        };

        for (const permission of this.permissions.values()) {
            if (permission.operations.includes('read')) stats.readPermissions++;
            if (permission.operations.includes('write')) stats.writePermissions++;
            if (permission.operations.includes('execute')) stats.executePermissions++;
            
            if (permission.scope === 'session') stats.sessionPermissions++;
            if (permission.scope === 'always') stats.permanentPermissions++;
        }

        return stats;
    }

    async cleanupSessionPermissions() {
        let cleaned = 0;
        for (const [path, permission] of this.permissions.entries()) {
            if (permission.scope === 'session') {
                this.permissions.delete(path);
                cleaned++;
            }
        }

        if (cleaned > 0) {
            await this.savePermissions();
            this.browser.updateStatus(`${cleaned} permisos de sesión limpiados`);
        }

        return cleaned;
    }
}

// Exportar para uso global
window.FilePermissionManager = FilePermissionManager;
