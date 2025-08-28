/**
 * API de Tauri para el Navegador de Pruebas Locales
 * Proporciona una interfaz JavaScript para comunicarse con el backend Rust
 */

// Verificar si estamos en un entorno Tauri
const isTauri = window.__TAURI__ !== undefined;

// API mock para desarrollo sin Tauri
const mockAPI = {
    invoke: async (command, args = {}) => {
        console.log(`[MOCK] Tauri command: ${command}`, args);
        
        switch (command) {
            case 'connect_database':
                return { connection_id: 'mock-connection-' + Date.now() };
            
            case 'execute_query':
                return {
                    columns: ['id', 'name', 'email'],
                    rows: [
                        [1, 'Juan Pérez', 'juan@example.com'],
                        [2, 'María García', 'maria@example.com'],
                        [3, 'Carlos López', 'carlos@example.com']
                    ],
                    affected_rows: 3,
                    execution_time_ms: 45
                };
            
            case 'get_database_info':
                return {
                    name: 'test_database',
                    version: '3.36.0',
                    db_type: 'SQLite',
                    size_bytes: 1024000,
                    connection_count: 1,
                    uptime_seconds: 3600
                };
            
            case 'get_collections_or_tables':
                return [
                    { name: 'users', container_type: 'Table', row_count: 150, size_bytes: 8192 },
                    { name: 'products', container_type: 'Table', row_count: 75, size_bytes: 4096 },
                    { name: 'orders', container_type: 'Table', row_count: 300, size_bytes: 16384 }
                ];
            
            case 'open_file_dialog':
                return '/path/to/selected/file.html';
            
            case 'validate_local_url':
                return { is_valid: true, normalized_url: args.url };
            
            default:
                throw new Error(`Unknown command: ${command}`);
        }
    },
    
    dialog: {
        open: async (options = {}) => {
            console.log('[MOCK] Dialog open:', options);
            return '/mock/path/to/file.html';
        },
        
        message: async (message, options = {}) => {
            console.log('[MOCK] Dialog message:', message, options);
            alert(message);
        }
    },
    
    fs: {
        readTextFile: async (path) => {
            console.log('[MOCK] Reading file:', path);
            return '<html><body><h1>Mock HTML Content</h1></body></html>';
        }
    }
};

// API principal
const TauriAPI = {
    /**
     * Ejecuta un comando Tauri
     */
    invoke: async (command, args = {}) => {
        if (isTauri) {
            return await window.__TAURI__.invoke(command, args);
        } else {
            return await mockAPI.invoke(command, args);
        }
    },

    /**
     * Conexiones de base de datos
     */
    database: {
        /**
         * Conecta a una base de datos
         */
        connect: async (dbType, connectionParams) => {
            return await TauriAPI.invoke('connect_database', {
                db_type: dbType,
                connection_params: connectionParams
            });
        },

        /**
         * Ejecuta una consulta SQL
         */
        executeQuery: async (connectionId, query, params = []) => {
            return await TauriAPI.invoke('execute_query', {
                connection_id: connectionId,
                query: query,
                params: params
            });
        },

        /**
         * Ejecuta una operación NoSQL
         */
        executeNoSQLOperation: async (connectionId, operation) => {
            return await TauriAPI.invoke('execute_nosql_operation', {
                connection_id: connectionId,
                operation: operation
            });
        },

        /**
         * Obtiene información de la base de datos
         */
        getDatabaseInfo: async (connectionId) => {
            return await TauriAPI.invoke('get_database_info', {
                connection_id: connectionId
            });
        },

        /**
         * Obtiene lista de tablas o colecciones
         */
        getContainers: async (connectionId) => {
            return await TauriAPI.invoke('get_collections_or_tables', {
                connection_id: connectionId
            });
        },

        /**
         * Desconecta de una base de datos
         */
        disconnect: async (connectionId) => {
            return await TauriAPI.invoke('disconnect_database', {
                connection_id: connectionId
            });
        },

        /**
         * Prueba una conexión
         */
        testConnection: async (dbType, connectionParams) => {
            return await TauriAPI.invoke('test_connection', {
                db_type: dbType,
                connection_params: connectionParams
            });
        }
    },

    /**
     * Gestión de archivos
     */
    files: {
        /**
         * Abre un diálogo para seleccionar archivo
         */
        openDialog: async (options = {}) => {
            if (isTauri) {
                return await window.__TAURI__.dialog.open({
                    multiple: false,
                    directory: false,
                    filters: [
                        {
                            name: 'HTML Files',
                            extensions: ['html', 'htm']
                        },
                        {
                            name: 'All Files',
                            extensions: ['*']
                        }
                    ],
                    ...options
                });
            } else {
                return await mockAPI.dialog.open(options);
            }
        },

        /**
         * Lee un archivo de texto
         */
        readTextFile: async (path) => {
            if (isTauri) {
                return await window.__TAURI__.fs.readTextFile(path);
            } else {
                return await mockAPI.fs.readTextFile(path);
            }
        }
    },

    /**
     * Validación de URLs
     */
    validation: {
        /**
         * Valida si una URL es local y segura
         */
        validateLocalUrl: async (url) => {
            return await TauriAPI.invoke('validate_local_url', { url });
        }
    },

    /**
     * Gestión de ventanas
     */
    window: {
        /**
         * Crea una nueva ventana
         */
        createWindow: async (label, options = {}) => {
            if (isTauri) {
                return await window.__TAURI__.window.WebviewWindow.new(label, options);
            } else {
                console.log('[MOCK] Creating window:', label, options);
                return { label };
            }
        },

        /**
         * Obtiene la ventana actual
         */
        getCurrent: () => {
            if (isTauri) {
                return window.__TAURI__.window.getCurrent();
            } else {
                return { label: 'main' };
            }
        }
    },

    /**
     * Logging
     */
    log: {
        info: async (message) => {
            console.log('[INFO]', message);
            return await TauriAPI.invoke('log_info', { message });
        },

        warning: async (message) => {
            console.warn('[WARNING]', message);
            return await TauriAPI.invoke('log_warning', { message });
        },

        error: async (message) => {
            console.error('[ERROR]', message);
            return await TauriAPI.invoke('log_error', { message });
        }
    },

    /**
     * Configuración
     */
    config: {
        /**
         * Obtiene la configuración de la aplicación
         */
        get: async () => {
            return await TauriAPI.invoke('get_config');
        },

        /**
         * Guarda la configuración de la aplicación
         */
        save: async (config) => {
            return await TauriAPI.invoke('save_config', { config });
        }
    },

    /**
     * Utilidades
     */
    utils: {
        /**
         * Verifica si estamos en entorno Tauri
         */
        isTauri: () => isTauri,

        /**
         * Obtiene información del sistema
         */
        getSystemInfo: async () => {
            if (isTauri) {
                return await TauriAPI.invoke('get_system_info');
            } else {
                return {
                    platform: 'mock',
                    version: '1.0.0',
                    arch: 'x64'
                };
            }
        }
    }
};

// Eventos de Tauri
if (isTauri) {
    // Escuchar eventos del backend
    window.__TAURI__.event.listen('database-connection-changed', (event) => {
        console.log('Database connection changed:', event.payload);
        // Disparar evento personalizado para la UI
        window.dispatchEvent(new CustomEvent('database-connection-changed', {
            detail: event.payload
        }));
    });

    window.__TAURI__.event.listen('query-result', (event) => {
        console.log('Query result received:', event.payload);
        window.dispatchEvent(new CustomEvent('query-result', {
            detail: event.payload
        }));
    });

    window.__TAURI__.event.listen('log-message', (event) => {
        console.log('Log message:', event.payload);
        window.dispatchEvent(new CustomEvent('log-message', {
            detail: event.payload
        }));
    });
}

// Exportar API globalmente
window.TauriAPI = TauriAPI;

// Logging inicial
console.log('Tauri API initialized:', isTauri ? 'Native' : 'Mock mode');
