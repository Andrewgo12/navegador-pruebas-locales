/**
 * Gestor de Perfiles de Conexión
 * Proporciona una interfaz para gestionar múltiples perfiles de conexión de base de datos
 */

class ProfileManager {
    constructor(containerId, options = {}) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.options = {
            showGroups: true,
            allowEdit: true,
            allowDelete: true,
            showStats: true,
            ...options
        };
        
        this.profiles = [];
        this.groups = [];
        this.selectedProfile = null;
        this.currentFilter = {};
        
        this.init();
    }
    
    async init() {
        if (!this.container) {
            console.error(`Container with id '${this.containerId}' not found`);
            return;
        }
        
        this.createManagerHTML();
        this.setupEventListeners();
        await this.loadData();
        
        console.log('ProfileManager inicializado correctamente');
    }
    
    createManagerHTML() {
        this.container.innerHTML = `
            <div class="profile-manager-container">
                <div class="profile-manager-header">
                    <div class="header-left">
                        <h2 class="manager-title">
                            <span class="icon">🔗</span>
                            Perfiles de Conexión
                        </h2>
                    </div>
                    <div class="header-right">
                        <div class="search-box">
                            <input type="text" id="profile-search" placeholder="Buscar perfiles..." class="search-input">
                            <button id="search-btn" class="btn btn-icon" title="Buscar">
                                <span class="icon">🔍</span>
                            </button>
                        </div>
                        <button id="new-profile-btn" class="btn btn-primary">
                            <span class="icon">➕</span>
                            Nuevo Perfil
                        </button>
                        <button id="new-group-btn" class="btn btn-secondary">
                            <span class="icon">📁</span>
                            Nuevo Grupo
                        </button>
                        <div class="dropdown">
                            <button id="actions-menu-btn" class="btn btn-secondary dropdown-toggle">
                                <span class="icon">⚙️</span>
                                Acciones
                            </button>
                            <div id="actions-menu" class="dropdown-menu">
                                <a href="#" id="import-profiles">📥 Importar Perfiles</a>
                                <a href="#" id="export-profiles">📤 Exportar Perfiles</a>
                                <div class="dropdown-divider"></div>
                                <a href="#" id="show-templates">📋 Plantillas</a>
                                <a href="#" id="show-stats">📊 Estadísticas</a>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="profile-manager-content">
                    <div class="sidebar">
                        <div class="filter-section">
                            <h3>Filtros</h3>
                            <div class="filter-group">
                                <label>Tipo de BD</label>
                                <select id="db-type-filter" class="filter-select">
                                    <option value="">Todos</option>
                                    <option value="SQLite">SQLite</option>
                                    <option value="PostgreSQL">PostgreSQL</option>
                                    <option value="MySQL">MySQL</option>
                                </select>
                            </div>
                            <div class="filter-group">
                                <label>Estado</label>
                                <div class="checkbox-group">
                                    <label class="checkbox-label">
                                        <input type="checkbox" id="favorites-filter">
                                        <span class="checkmark"></span>
                                        Solo Favoritos
                                    </label>
                                    <label class="checkbox-label">
                                        <input type="checkbox" id="recent-filter">
                                        <span class="checkmark"></span>
                                        Usados Recientemente
                                    </label>
                                    <label class="checkbox-label">
                                        <input type="checkbox" id="autoconnect-filter">
                                        <span class="checkmark"></span>
                                        Auto-conectar
                                    </label>
                                </div>
                            </div>
                            <div class="filter-actions">
                                <button id="apply-filters-btn" class="btn btn-primary btn-sm">Aplicar</button>
                                <button id="clear-filters-btn" class="btn btn-secondary btn-sm">Limpiar</button>
                            </div>
                        </div>
                        
                        <div class="quick-access">
                            <h3>Acceso Rápido</h3>
                            <div id="favorites-list" class="quick-list">
                                <div class="loading">Cargando favoritos...</div>
                            </div>
                            <div id="recent-list" class="quick-list">
                                <div class="loading">Cargando recientes...</div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="main-content">
                        <div class="profiles-toolbar">
                            <div class="toolbar-left">
                                <span id="profiles-count" class="count-badge">0 perfiles</span>
                                <div class="view-controls">
                                    <button id="grid-view-btn" class="btn btn-icon active" title="Vista de cuadrícula">
                                        <span class="icon">⊞</span>
                                    </button>
                                    <button id="list-view-btn" class="btn btn-icon" title="Vista de lista">
                                        <span class="icon">☰</span>
                                    </button>
                                </div>
                            </div>
                            <div class="toolbar-right">
                                <select id="sort-select" class="sort-select">
                                    <option value="name">Ordenar por Nombre</option>
                                    <option value="created">Fecha de Creación</option>
                                    <option value="used">Último Uso</option>
                                    <option value="type">Tipo de BD</option>
                                </select>
                            </div>
                        </div>
                        
                        <div id="profiles-container" class="profiles-grid">
                            <div class="loading-state">
                                <div class="loading-spinner"></div>
                                <p>Cargando perfiles...</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Modal de perfil -->
            <div id="profile-modal" class="modal hidden">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3 id="modal-title">Nuevo Perfil</h3>
                        <button class="close-btn" onclick="closeProfileModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="profile-form">
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="profile-name">Nombre *</label>
                                    <input type="text" id="profile-name" required>
                                </div>
                                <div class="form-group">
                                    <label for="profile-db-type">Tipo de BD *</label>
                                    <select id="profile-db-type" required>
                                        <option value="">Seleccionar...</option>
                                        <option value="SQLite">SQLite</option>
                                        <option value="PostgreSQL">PostgreSQL</option>
                                        <option value="MySQL">MySQL</option>
                                    </select>
                                </div>
                            </div>
                            
                            <div class="form-group">
                                <label for="profile-description">Descripción</label>
                                <textarea id="profile-description" rows="2"></textarea>
                            </div>
                            
                            <div id="connection-fields">
                                <!-- Los campos de conexión se generan dinámicamente -->
                            </div>
                            
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="profile-group">Grupo</label>
                                    <select id="profile-group">
                                        <option value="">Sin grupo</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="profile-color">Color</label>
                                    <input type="color" id="profile-color" value="#007acc">
                                </div>
                            </div>
                            
                            <div class="form-group">
                                <label for="profile-tags">Tags (separados por comas)</label>
                                <input type="text" id="profile-tags" placeholder="desarrollo, local, testing">
                            </div>
                            
                            <div class="form-options">
                                <label class="checkbox-label">
                                    <input type="checkbox" id="profile-favorite">
                                    <span class="checkmark"></span>
                                    Marcar como favorito
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="profile-autoconnect">
                                    <span class="checkmark"></span>
                                    Auto-conectar al inicio
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="profile-readonly">
                                    <span class="checkmark"></span>
                                    Solo lectura
                                </label>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="closeProfileModal()">
                            Cancelar
                        </button>
                        <button type="button" id="test-profile-btn" class="btn btn-secondary">
                            <span class="icon">🔍</span>
                            Probar Conexión
                        </button>
                        <button type="submit" form="profile-form" class="btn btn-primary">
                            <span class="icon">💾</span>
                            Guardar
                        </button>
                    </div>
                </div>
            </div>
            
            <!-- Modal de grupo -->
            <div id="group-modal" class="modal hidden">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Nuevo Grupo</h3>
                        <button class="close-btn" onclick="closeGroupModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="group-form">
                            <div class="form-group">
                                <label for="group-name">Nombre del Grupo *</label>
                                <input type="text" id="group-name" required>
                            </div>
                            <div class="form-group">
                                <label for="group-description">Descripción</label>
                                <textarea id="group-description" rows="2"></textarea>
                            </div>
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="group-color">Color</label>
                                    <input type="color" id="group-color" value="#28a745">
                                </div>
                                <div class="form-group">
                                    <label for="group-icon">Icono</label>
                                    <select id="group-icon">
                                        <option value="📁">📁 Carpeta</option>
                                        <option value="🗄️">🗄️ Base de Datos</option>
                                        <option value="🏢">🏢 Empresa</option>
                                        <option value="🔧">🔧 Desarrollo</option>
                                        <option value="🧪">🧪 Testing</option>
                                        <option value="🌐">🌐 Web</option>
                                    </select>
                                </div>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="closeGroupModal()">
                            Cancelar
                        </button>
                        <button type="submit" form="group-form" class="btn btn-primary">
                            <span class="icon">💾</span>
                            Crear Grupo
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
    
    setupEventListeners() {
        // Búsqueda
        document.getElementById('profile-search').addEventListener('input', (e) => {
            this.searchProfiles(e.target.value);
        });
        
        // Botones principales
        document.getElementById('new-profile-btn').addEventListener('click', () => this.showProfileModal());
        document.getElementById('new-group-btn').addEventListener('click', () => this.showGroupModal());
        
        // Filtros
        document.getElementById('apply-filters-btn').addEventListener('click', () => this.applyFilters());
        document.getElementById('clear-filters-btn').addEventListener('click', () => this.clearFilters());
        
        // Vistas
        document.getElementById('grid-view-btn').addEventListener('click', () => this.setView('grid'));
        document.getElementById('list-view-btn').addEventListener('click', () => this.setView('list'));
        
        // Ordenamiento
        document.getElementById('sort-select').addEventListener('change', (e) => {
            this.sortProfiles(e.target.value);
        });
        
        // Formularios
        document.getElementById('profile-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveProfile();
        });
        
        document.getElementById('group-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveGroup();
        });
        
        // Cambio de tipo de BD en el modal
        document.getElementById('profile-db-type').addEventListener('change', (e) => {
            this.updateConnectionFields(e.target.value);
        });
        
        // Menú de acciones
        document.getElementById('actions-menu-btn').addEventListener('click', () => {
            this.toggleActionsMenu();
        });
        
        // Acciones del menú
        document.getElementById('export-profiles').addEventListener('click', () => this.exportProfiles());
        document.getElementById('import-profiles').addEventListener('click', () => this.importProfiles());
        document.getElementById('show-templates').addEventListener('click', () => this.showTemplates());
        document.getElementById('show-stats').addEventListener('click', () => this.showStats());
    }
    
    async loadData() {
        try {
            // Cargar perfiles y grupos
            await Promise.all([
                this.loadProfiles(),
                this.loadGroups()
            ]);
            
            this.renderProfiles();
            this.updateUI();
            
        } catch (error) {
            console.error('Error cargando datos:', error);
            this.showNotification('Error cargando perfiles', 'error');
        }
    }
    
    async loadProfiles() {
        try {
            const { invoke } = await import('@tauri-apps/api/core');
            this.profiles = await invoke('get_all_connection_profiles');
            console.log('Perfiles cargados:', this.profiles.length);
        } catch (error) {
            console.error('Error cargando perfiles:', error);
            this.profiles = [];
        }
    }
    
    async loadGroups() {
        try {
            const { invoke } = await import('@tauri-apps/api/core');
            this.groups = await invoke('get_all_profile_groups');
            console.log('Grupos cargados:', this.groups.length);
        } catch (error) {
            console.error('Error cargando grupos:', error);
            this.groups = [];
        }
    }
    
    renderProfiles() {
        const container = document.getElementById('profiles-container');
        
        if (this.profiles.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🔗</div>
                    <h3>No hay perfiles de conexión</h3>
                    <p>Crea tu primer perfil para comenzar</p>
                    <button class="btn btn-primary" onclick="profileManager.showProfileModal()">
                        <span class="icon">➕</span>
                        Crear Perfil
                    </button>
                </div>
            `;
            return;
        }
        
        const profilesHTML = this.profiles.map(profile => this.createProfileCard(profile)).join('');
        container.innerHTML = profilesHTML;
        
        // Actualizar contador
        document.getElementById('profiles-count').textContent = `${this.profiles.length} perfiles`;
    }
    
    createProfileCard(profile) {
        const dbTypeIcon = this.getDbTypeIcon(profile.db_type);
        const favoriteClass = profile.is_favorite ? 'favorite' : '';
        const colorStyle = profile.color ? `border-left-color: ${profile.color}` : '';
        
        return `
            <div class="profile-card ${favoriteClass}" data-profile-id="${profile.id}" style="${colorStyle}">
                <div class="profile-header">
                    <div class="profile-icon">${dbTypeIcon}</div>
                    <div class="profile-info">
                        <h4 class="profile-name">${profile.name}</h4>
                        <span class="profile-type">${profile.db_type}</span>
                    </div>
                    <div class="profile-actions">
                        <button class="btn btn-icon" onclick="profileManager.toggleFavorite('${profile.id}')" 
                                title="${profile.is_favorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}">
                            <span class="icon">${profile.is_favorite ? '⭐' : '☆'}</span>
                        </button>
                        <div class="dropdown">
                            <button class="btn btn-icon dropdown-toggle">
                                <span class="icon">⋮</span>
                            </button>
                            <div class="dropdown-menu">
                                <a href="#" onclick="profileManager.connectProfile('${profile.id}')">🔗 Conectar</a>
                                <a href="#" onclick="profileManager.editProfile('${profile.id}')">✏️ Editar</a>
                                <a href="#" onclick="profileManager.duplicateProfile('${profile.id}')">📋 Duplicar</a>
                                <div class="dropdown-divider"></div>
                                <a href="#" onclick="profileManager.deleteProfile('${profile.id}')" class="danger">🗑️ Eliminar</a>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="profile-body">
                    ${profile.description ? `<p class="profile-description">${profile.description}</p>` : ''}
                    <div class="profile-details">
                        <span class="detail-item">
                            <span class="icon">🏠</span>
                            ${profile.connection_params.host || 'Local'}
                        </span>
                        <span class="detail-item">
                            <span class="icon">🗄️</span>
                            ${profile.connection_params.database}
                        </span>
                    </div>
                    
                    ${profile.tags.length > 0 ? `
                        <div class="profile-tags">
                            ${profile.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
                        </div>
                    ` : ''}
                </div>
                
                <div class="profile-footer">
                    <div class="profile-meta">
                        <span class="meta-item">
                            <span class="icon">📊</span>
                            ${profile.use_count} usos
                        </span>
                        ${profile.last_used ? `
                            <span class="meta-item">
                                <span class="icon">🕒</span>
                                ${this.formatDate(profile.last_used)}
                            </span>
                        ` : ''}
                    </div>
                    
                    <button class="btn btn-primary btn-sm" onclick="profileManager.connectProfile('${profile.id}')">
                        <span class="icon">🔗</span>
                        Conectar
                    </button>
                </div>
            </div>
        `;
    }
    
    getDbTypeIcon(dbType) {
        const icons = {
            'SQLite': '📄',
            'PostgreSQL': '🐘',
            'MySQL': '🐬',
            'MongoDB': '🍃',
            'Redis': '🔴',
            'Cassandra': '💎'
        };
        return icons[dbType] || '🗄️';
    }
    
    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) return 'Hoy';
        if (diffDays === 1) return 'Ayer';
        if (diffDays < 7) return `Hace ${diffDays} días`;
        
        return date.toLocaleDateString();
    }
    
    showProfileModal(profileId = null) {
        const modal = document.getElementById('profile-modal');
        const title = document.getElementById('modal-title');
        
        if (profileId) {
            title.textContent = 'Editar Perfil';
            this.loadProfileIntoForm(profileId);
        } else {
            title.textContent = 'Nuevo Perfil';
            this.clearProfileForm();
        }
        
        modal.classList.remove('hidden');
    }
    
    showGroupModal() {
        const modal = document.getElementById('group-modal');
        modal.classList.remove('hidden');
    }
    
    updateConnectionFields(dbType) {
        const container = document.getElementById('connection-fields');
        
        if (dbType === 'SQLite') {
            container.innerHTML = `
                <div class="form-group">
                    <label for="profile-database">Ruta del Archivo *</label>
                    <input type="text" id="profile-database" required placeholder="./database.db">
                </div>
            `;
        } else if (dbType === 'PostgreSQL' || dbType === 'MySQL') {
            const defaultPort = dbType === 'PostgreSQL' ? '5432' : '3306';
            container.innerHTML = `
                <div class="form-row">
                    <div class="form-group">
                        <label for="profile-host">Host *</label>
                        <input type="text" id="profile-host" required value="localhost">
                    </div>
                    <div class="form-group">
                        <label for="profile-port">Puerto</label>
                        <input type="number" id="profile-port" value="${defaultPort}">
                    </div>
                </div>
                <div class="form-group">
                    <label for="profile-database">Base de Datos *</label>
                    <input type="text" id="profile-database" required>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="profile-username">Usuario</label>
                        <input type="text" id="profile-username">
                    </div>
                    <div class="form-group">
                        <label for="profile-password">Contraseña</label>
                        <input type="password" id="profile-password">
                    </div>
                </div>
            `;
        } else {
            container.innerHTML = '';
        }
    }
    
    async saveProfile() {
        try {
            const formData = this.getProfileFormData();
            if (!formData) return;
            
            const { invoke } = await import('@tauri-apps/api/core');
            
            if (this.selectedProfile) {
                await invoke('update_connection_profile', {
                    profileId: this.selectedProfile,
                    profile: formData
                });
                this.showNotification('Perfil actualizado correctamente', 'success');
            } else {
                await invoke('create_connection_profile', { profile: formData });
                this.showNotification('Perfil creado correctamente', 'success');
            }
            
            this.closeProfileModal();
            await this.loadProfiles();
            this.renderProfiles();
            
        } catch (error) {
            console.error('Error guardando perfil:', error);
            this.showNotification(`Error: ${error}`, 'error');
        }
    }
    
    getProfileFormData() {
        const name = document.getElementById('profile-name').value.trim();
        const dbType = document.getElementById('profile-db-type').value;
        
        if (!name || !dbType) {
            this.showNotification('Por favor completa los campos requeridos', 'warning');
            return null;
        }
        
        // Construir parámetros de conexión según el tipo de BD
        let connectionParams;
        
        if (dbType === 'SQLite') {
            connectionParams = {
                host: '',
                port: 0,
                database: document.getElementById('profile-database').value,
                username: null,
                password: null,
                ssl_mode: null,
                additional_params: {}
            };
        } else {
            connectionParams = {
                host: document.getElementById('profile-host').value || 'localhost',
                port: parseInt(document.getElementById('profile-port').value) || 0,
                database: document.getElementById('profile-database').value,
                username: document.getElementById('profile-username').value || null,
                password: document.getElementById('profile-password').value || null,
                ssl_mode: null,
                additional_params: {}
            };
        }
        
        const tags = document.getElementById('profile-tags').value
            .split(',')
            .map(tag => tag.trim())
            .filter(tag => tag.length > 0);
        
        return {
            id: this.selectedProfile || '',
            name,
            description: document.getElementById('profile-description').value || null,
            db_type: dbType,
            connection_params: connectionParams,
            group_id: document.getElementById('profile-group').value || null,
            is_favorite: document.getElementById('profile-favorite').checked,
            color: document.getElementById('profile-color').value,
            icon: null,
            tags,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            last_used: null,
            use_count: 0,
            auto_connect: document.getElementById('profile-autoconnect').checked,
            read_only: document.getElementById('profile-readonly').checked,
            timeout_seconds: null,
            max_connections: null,
            custom_settings: {}
        };
    }
    
    closeProfileModal() {
        document.getElementById('profile-modal').classList.add('hidden');
        this.selectedProfile = null;
        this.clearProfileForm();
    }
    
    closeGroupModal() {
        document.getElementById('group-modal').classList.add('hidden');
        document.getElementById('group-form').reset();
    }
    
    clearProfileForm() {
        document.getElementById('profile-form').reset();
        document.getElementById('connection-fields').innerHTML = '';
        document.getElementById('profile-color').value = '#007acc';
    }
    
    async connectProfile(profileId) {
        try {
            const { invoke } = await import('@tauri-apps/api/core');
            
            // Marcar como usado
            await invoke('mark_profile_used', { profileId });
            
            // Obtener datos del perfil
            const profile = await invoke('get_connection_profile', { profileId });
            
            // Conectar usando el sistema de base de datos
            const connectionId = await invoke('connect_database', {
                dbType: profile.db_type,
                connectionParams: profile.connection_params
            });
            
            this.showNotification(`Conectado a ${profile.name}`, 'success');
            
            // Actualizar editor SQL si está disponible
            if (window.sqlEditor) {
                window.sqlEditor.setConnection(connectionId);
            }
            
            // Recargar perfiles para actualizar estadísticas
            await this.loadProfiles();
            this.renderProfiles();
            
        } catch (error) {
            console.error('Error conectando:', error);
            this.showNotification(`Error conectando: ${error}`, 'error');
        }
    }
    
    async toggleFavorite(profileId) {
        try {
            const profile = this.profiles.find(p => p.id === profileId);
            if (!profile) return;
            
            profile.is_favorite = !profile.is_favorite;
            
            const { invoke } = await import('@tauri-apps/api/core');
            await invoke('update_connection_profile', {
                profileId,
                profile
            });
            
            this.renderProfiles();
            this.showNotification(
                profile.is_favorite ? 'Agregado a favoritos' : 'Removido de favoritos',
                'success'
            );
            
        } catch (error) {
            console.error('Error actualizando favorito:', error);
            this.showNotification('Error actualizando favorito', 'error');
        }
    }
    
    showNotification(message, type = 'info') {
        if (window.notificationManager) {
            window.notificationManager.show(message, type);
        } else {
            console.log(`[${type.toUpperCase()}] ${message}`);
        }
    }
    
    updateUI() {
        // Actualizar contadores y estados de la UI
        this.updateQuickAccess();
        this.updateGroupSelector();
    }
    
    async updateQuickAccess() {
        try {
            const { invoke } = await import('@tauri-apps/api/core');
            
            // Cargar favoritos
            const favorites = await invoke('get_favorite_profiles');
            const favoritesContainer = document.getElementById('favorites-list');
            
            if (favorites.length > 0) {
                favoritesContainer.innerHTML = favorites.slice(0, 5).map(profile => `
                    <div class="quick-item" onclick="profileManager.connectProfile('${profile.id}')">
                        <span class="icon">${this.getDbTypeIcon(profile.db_type)}</span>
                        <span class="name">${profile.name}</span>
                    </div>
                `).join('');
            } else {
                favoritesContainer.innerHTML = '<div class="empty-quick">Sin favoritos</div>';
            }
            
            // Cargar recientes
            const recent = await invoke('get_recent_profiles', { limit: 5 });
            const recentContainer = document.getElementById('recent-list');
            
            if (recent.length > 0) {
                recentContainer.innerHTML = recent.map(profile => `
                    <div class="quick-item" onclick="profileManager.connectProfile('${profile.id}')">
                        <span class="icon">${this.getDbTypeIcon(profile.db_type)}</span>
                        <span class="name">${profile.name}</span>
                        <span class="time">${this.formatDate(profile.last_used)}</span>
                    </div>
                `).join('');
            } else {
                recentContainer.innerHTML = '<div class="empty-quick">Sin recientes</div>';
            }
            
        } catch (error) {
            console.error('Error actualizando acceso rápido:', error);
        }
    }
    
    updateGroupSelector() {
        const selector = document.getElementById('profile-group');
        selector.innerHTML = '<option value="">Sin grupo</option>';
        
        this.groups.forEach(group => {
            const option = document.createElement('option');
            option.value = group.id;
            option.textContent = `${group.icon || '📁'} ${group.name}`;
            selector.appendChild(option);
        });
    }
}

// Exponer para uso global
window.ProfileManager = ProfileManager;
window.closeProfileModal = function() {
    if (window.profileManager) {
        window.profileManager.closeProfileModal();
    }
};
window.closeGroupModal = function() {
    if (window.profileManager) {
        window.profileManager.closeGroupModal();
    }
};
