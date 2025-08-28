/**
 * Sistema de Pestañas Avanzado
 * Funcionalidades completas de pestañas como Chrome/Opera/Brave
 */

class AdvancedTabSystem {
    constructor(browser) {
        this.browser = browser;
        this.tabs = new Map();
        this.tabGroups = new Map();
        this.pinnedTabs = new Set();
        this.mutedTabs = new Set();
        this.suspendedTabs = new Set();
        this.tabHistory = [];
        this.maxTabs = 50;
        this.tabCounter = 1;
        this.activeTabId = null;
        this.lastActiveTabId = null;
        
        // Configuración de memoria
        this.memoryThreshold = 1024 * 1024 * 1024; // 1GB
        this.autoSuspendTime = 30 * 60 * 1000; // 30 minutos
        this.suspendTimer = null;
    }

    async init() {
        console.log('📑 Inicializando Sistema de Pestañas Avanzado...');
        
        this.setupTabEvents();
        this.setupKeyboardShortcuts();
        this.setupContextMenus();
        this.setupMemoryManagement();
        this.setupSessionRestore();
        
        console.log('✅ Sistema de Pestañas Avanzado iniciado');
    }

    setupTabEvents() {
        // Drag and drop para reordenar pestañas
        this.setupTabDragAndDrop();
        
        // Eventos de mouse
        document.addEventListener('mousedown', (e) => {
            const tab = e.target.closest('.tab');
            if (!tab) return;
            
            const tabId = tab.dataset.tabId;
            
            if (e.button === 1) { // Botón medio - cerrar pestaña
                e.preventDefault();
                this.closeTab(tabId);
            } else if (e.button === 0) { // Botón izquierdo
                if (e.ctrlKey) {
                    // Ctrl+Click - nueva pestaña con mismo contenido
                    this.duplicateTab(tabId);
                } else {
                    this.switchToTab(tabId);
                }
            }
        });
        
        // Doble click en área vacía para nueva pestaña
        document.getElementById('tabsContainer').addEventListener('dblclick', (e) => {
            if (e.target.classList.contains('tabs-container')) {
                this.createNewTab();
            }
        });
    }

    setupTabDragAndDrop() {
        let draggedTab = null;
        let draggedTabId = null;
        
        document.addEventListener('dragstart', (e) => {
            const tab = e.target.closest('.tab');
            if (!tab) return;
            
            draggedTab = tab;
            draggedTabId = tab.dataset.tabId;
            tab.classList.add('dragging');
            
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/html', tab.outerHTML);
        });
        
        document.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            
            const tab = e.target.closest('.tab');
            if (tab && tab !== draggedTab) {
                const rect = tab.getBoundingClientRect();
                const midpoint = rect.left + rect.width / 2;
                
                if (e.clientX < midpoint) {
                    tab.classList.add('drop-before');
                    tab.classList.remove('drop-after');
                } else {
                    tab.classList.add('drop-after');
                    tab.classList.remove('drop-before');
                }
            }
        });
        
        document.addEventListener('drop', (e) => {
            e.preventDefault();
            
            const targetTab = e.target.closest('.tab');
            if (targetTab && targetTab !== draggedTab && draggedTabId) {
                const targetTabId = targetTab.dataset.tabId;
                const insertBefore = targetTab.classList.contains('drop-before');
                
                this.moveTab(draggedTabId, targetTabId, insertBefore);
            }
            
            this.clearDragStyles();
        });
        
        document.addEventListener('dragend', () => {
            this.clearDragStyles();
        });
    }

    clearDragStyles() {
        document.querySelectorAll('.tab').forEach(tab => {
            tab.classList.remove('dragging', 'drop-before', 'drop-after');
        });
    }

    moveTab(draggedTabId, targetTabId, insertBefore = false) {
        const tabs = Array.from(this.tabs.entries());
        const draggedIndex = tabs.findIndex(([id]) => id === draggedTabId);
        const targetIndex = tabs.findIndex(([id]) => id === targetTabId);

        if (draggedIndex === -1 || targetIndex === -1 || draggedIndex === targetIndex) {
            return;
        }

        // Extraer la pestaña arrastrada
        const [draggedEntry] = tabs.splice(draggedIndex, 1);

        // Calcular nueva posición
        let newIndex = targetIndex;
        if (draggedIndex < targetIndex) {
            newIndex = insertBefore ? targetIndex - 1 : targetIndex;
        } else {
            newIndex = insertBefore ? targetIndex : targetIndex + 1;
        }

        // Insertar en nueva posición
        tabs.splice(newIndex, 0, draggedEntry);

        // Recrear el Map con el nuevo orden
        this.tabs.clear();
        tabs.forEach(([id, tab]) => {
            this.tabs.set(id, tab);
        });

        // Re-renderizar pestañas con animación
        this.renderTabs();

        // Mostrar notificación de éxito
        this.browser.updateStatus(`Pestaña reordenada: ${draggedEntry[1].title}`);

        // Guardar sesión
        this.saveSession();
    }

    showGroupDialog(tabId) {
        const tab = this.tabs.get(tabId);
        if (!tab) return;

        // Crear modal de agrupación
        const modal = document.createElement('div');
        modal.className = 'group-dialog-modal';
        modal.innerHTML = `
            <div class="group-dialog">
                <div class="group-dialog-header">
                    <h3>Agrupar Pestaña</h3>
                    <button class="close-btn" onclick="this.closest('.group-dialog-modal').remove()">×</button>
                </div>
                <div class="group-dialog-content">
                    <p>Agrupar: <strong>${tab.title}</strong></p>
                    <div class="group-options">
                        <div class="existing-groups">
                            <h4>Grupos Existentes</h4>
                            <div class="groups-list">
                                ${Array.from(this.tabGroups.entries()).map(([groupId, group]) => `
                                    <div class="group-option" data-group-id="${groupId}">
                                        <div class="group-color" style="background: ${group.color}"></div>
                                        <span class="group-name">${group.name}</span>
                                        <span class="group-count">(${group.tabs.length} pestañas)</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                        <div class="new-group">
                            <h4>Crear Nuevo Grupo</h4>
                            <input type="text" id="groupName" placeholder="Nombre del grupo" maxlength="30">
                            <div class="color-picker">
                                <div class="color-option" data-color="#ff6b6b" style="background: #ff6b6b"></div>
                                <div class="color-option" data-color="#4ecdc4" style="background: #4ecdc4"></div>
                                <div class="color-option" data-color="#45b7d1" style="background: #45b7d1"></div>
                                <div class="color-option" data-color="#96ceb4" style="background: #96ceb4"></div>
                                <div class="color-option" data-color="#feca57" style="background: #feca57"></div>
                                <div class="color-option" data-color="#ff9ff3" style="background: #ff9ff3"></div>
                                <div class="color-option" data-color="#54a0ff" style="background: #54a0ff"></div>
                                <div class="color-option" data-color="#5f27cd" style="background: #5f27cd"></div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="group-dialog-actions">
                    <button class="btn-secondary" onclick="this.closest('.group-dialog-modal').remove()">Cancelar</button>
                    <button class="btn-primary" id="confirmGroup">Agrupar</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        let selectedColor = '#4ecdc4';

        // Event listeners
        modal.querySelectorAll('.color-option').forEach(option => {
            option.addEventListener('click', () => {
                modal.querySelectorAll('.color-option').forEach(o => o.classList.remove('selected'));
                option.classList.add('selected');
                selectedColor = option.dataset.color;
            });
        });

        modal.querySelectorAll('.group-option').forEach(option => {
            option.addEventListener('click', () => {
                const groupId = option.dataset.groupId;
                this.addTabToGroup(tabId, groupId);
                modal.remove();
            });
        });

        modal.querySelector('#confirmGroup').addEventListener('click', () => {
            const groupName = modal.querySelector('#groupName').value.trim();
            if (groupName) {
                const groupId = this.createTabGroup(groupName, selectedColor);
                this.addTabToGroup(tabId, groupId);
                modal.remove();
            } else {
                modal.querySelector('#groupName').focus();
            }
        });

        // Cerrar con Escape
        const handleEscape = (e) => {
            if (e.key === 'Escape') {
                modal.remove();
                document.removeEventListener('keydown', handleEscape);
            }
        };
        document.addEventListener('keydown', handleEscape);

        // Focus en el input
        setTimeout(() => modal.querySelector('#groupName').focus(), 100);
    }

    createTabGroup(name, color) {
        const groupId = `group-${Date.now()}`;
        const group = {
            id: groupId,
            name,
            color,
            tabs: [],
            created: Date.now(),
            collapsed: false
        };

        this.tabGroups.set(groupId, group);
        this.browser.updateStatus(`Grupo creado: ${name}`);
        return groupId;
    }

    addTabToGroup(tabId, groupId) {
        const tab = this.tabs.get(tabId);
        const group = this.tabGroups.get(groupId);

        if (!tab || !group) return;

        // Remover de grupo anterior si existe
        this.removeTabFromAllGroups(tabId);

        // Agregar al nuevo grupo
        group.tabs.push(tabId);
        tab.groupId = groupId;

        this.renderTabs();
        this.browser.updateStatus(`Pestaña agregada al grupo: ${group.name}`);
        this.saveSession();
    }

    removeTabFromAllGroups(tabId) {
        for (const [groupId, group] of this.tabGroups.entries()) {
            const index = group.tabs.indexOf(tabId);
            if (index !== -1) {
                group.tabs.splice(index, 1);

                // Eliminar grupo si está vacío
                if (group.tabs.length === 0) {
                    this.tabGroups.delete(groupId);
                }
                break;
            }
        }

        const tab = this.tabs.get(tabId);
        if (tab) {
            delete tab.groupId;
        }
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+T - Nueva pestaña
            if (e.ctrlKey && e.key === 't') {
                e.preventDefault();
                this.createNewTab();
            }
            
            // Ctrl+W - Cerrar pestaña
            if (e.ctrlKey && e.key === 'w') {
                e.preventDefault();
                this.closeActiveTab();
            }
            
            // Ctrl+Shift+T - Restaurar pestaña cerrada
            if (e.ctrlKey && e.shiftKey && e.key === 'T') {
                e.preventDefault();
                this.restoreClosedTab();
            }
            
            // Ctrl+Tab - Siguiente pestaña
            if (e.ctrlKey && e.key === 'Tab') {
                e.preventDefault();
                this.switchToNextTab();
            }
            
            // Ctrl+Shift+Tab - Pestaña anterior
            if (e.ctrlKey && e.shiftKey && e.key === 'Tab') {
                e.preventDefault();
                this.switchToPreviousTab();
            }
            
            // Ctrl+1-9 - Cambiar a pestaña específica
            if (e.ctrlKey && e.key >= '1' && e.key <= '9') {
                e.preventDefault();
                const index = parseInt(e.key) - 1;
                this.switchToTabByIndex(index);
            }
            
            // Ctrl+0 - Última pestaña
            if (e.ctrlKey && e.key === '0') {
                e.preventDefault();
                this.switchToLastTab();
            }
            
            // Ctrl+Shift+A - Fijar/desfijar pestaña
            if (e.ctrlKey && e.shiftKey && e.key === 'A') {
                e.preventDefault();
                this.togglePinTab(this.activeTabId);
            }
            
            // Ctrl+M - Silenciar/activar sonido de pestaña
            if (e.ctrlKey && e.key === 'm') {
                e.preventDefault();
                this.toggleMuteTab(this.activeTabId);
            }
        });
    }

    setupContextMenus() {
        document.addEventListener('contextmenu', (e) => {
            const tab = e.target.closest('.tab');
            if (!tab) return;
            
            e.preventDefault();
            this.showTabContextMenu(e, tab.dataset.tabId);
        });
    }

    showTabContextMenu(event, tabId) {
        const tab = this.tabs.get(tabId);
        if (!tab) return;
        
        const contextMenu = document.createElement('div');
        contextMenu.className = 'context-menu tab-context-menu';
        
        const isPinned = this.pinnedTabs.has(tabId);
        const isMuted = this.mutedTabs.has(tabId);
        const isSuspended = this.suspendedTabs.has(tabId);
        
        contextMenu.innerHTML = `
            <div class="context-menu-item" data-action="reload">🔄 Recargar</div>
            <div class="context-menu-item" data-action="duplicate">📋 Duplicar</div>
            <div class="context-menu-item" data-action="pin">${isPinned ? '📌 Desfijar' : '📌 Fijar'}</div>
            <div class="context-menu-item" data-action="mute">${isMuted ? '🔊 Activar sonido' : '🔇 Silenciar'}</div>
            <div class="context-menu-separator"></div>
            <div class="context-menu-item" data-action="suspend">${isSuspended ? '⚡ Activar' : '💤 Suspender'}</div>
            <div class="context-menu-item" data-action="group">👥 Agrupar pestañas</div>
            <div class="context-menu-separator"></div>
            <div class="context-menu-item" data-action="close-others">❌ Cerrar otras</div>
            <div class="context-menu-item" data-action="close-right">➡️ Cerrar a la derecha</div>
            <div class="context-menu-item" data-action="close-left">⬅️ Cerrar a la izquierda</div>
            <div class="context-menu-separator"></div>
            <div class="context-menu-item" data-action="close">🗑️ Cerrar pestaña</div>
        `;
        
        contextMenu.style.left = event.pageX + 'px';
        contextMenu.style.top = event.pageY + 'px';
        
        document.body.appendChild(contextMenu);
        
        contextMenu.addEventListener('click', (e) => {
            const action = e.target.dataset.action;
            if (action) {
                this.handleTabContextAction(action, tabId);
            }
            document.body.removeChild(contextMenu);
        });
        
        // Cerrar al hacer click fuera
        setTimeout(() => {
            document.addEventListener('click', () => {
                if (document.body.contains(contextMenu)) {
                    document.body.removeChild(contextMenu);
                }
            }, { once: true });
        }, 100);
    }

    async handleTabContextAction(action, tabId) {
        switch (action) {
            case 'reload':
                await this.reloadTab(tabId);
                break;
            case 'duplicate':
                await this.duplicateTab(tabId);
                break;
            case 'pin':
                this.togglePinTab(tabId);
                break;
            case 'mute':
                this.toggleMuteTab(tabId);
                break;
            case 'suspend':
                this.toggleSuspendTab(tabId);
                break;
            case 'group':
                this.showGroupDialog(tabId);
                break;
            case 'close-others':
                this.closeOtherTabs(tabId);
                break;
            case 'close-right':
                this.closeTabsToRight(tabId);
                break;
            case 'close-left':
                this.closeTabsToLeft(tabId);
                break;
            case 'close':
                this.closeTab(tabId);
                break;
        }
    }

    async createNewTab(url = null, options = {}) {
        const tabId = `tab-${++this.tabCounter}`;
        
        const tab = {
            id: tabId,
            title: url ? 'Cargando...' : 'Nueva pestaña',
            url: url || 'welcome',
            favicon: '🌐',
            isActive: false,
            isLoading: false,
            canGoBack: false,
            canGoForward: false,
            created: Date.now(),
            lastAccessed: Date.now(),
            memoryUsage: 0,
            groupId: options.groupId || null,
            ...options
        };
        
        this.tabs.set(tabId, tab);
        
        // Agregar a historial de pestañas
        this.tabHistory.push({
            action: 'created',
            tabId,
            timestamp: Date.now(),
            data: { ...tab }
        });
        
        this.renderTabs();
        
        if (options.activate !== false) {
            await this.switchToTab(tabId);
        }
        
        if (url) {
            await this.browser.navigateToUrl(url);
        }
        
        return tab;
    }

    async closeTab(tabId) {
        const tab = this.tabs.get(tabId);
        if (!tab) return false;
        
        // No cerrar pestañas fijadas sin confirmación
        if (this.pinnedTabs.has(tabId)) {
            const confirmed = confirm('¿Cerrar pestaña fijada?');
            if (!confirmed) return false;
            this.pinnedTabs.delete(tabId);
        }
        
        // Guardar en historial para restaurar
        this.tabHistory.push({
            action: 'closed',
            tabId,
            timestamp: Date.now(),
            data: { ...tab }
        });
        
        // Limpiar referencias
        this.tabs.delete(tabId);
        this.mutedTabs.delete(tabId);
        this.suspendedTabs.delete(tabId);
        
        // Si era la pestaña activa, cambiar a otra
        if (this.activeTabId === tabId) {
            await this.switchToNextAvailableTab();
        }
        
        this.renderTabs();
        return true;
    }

    async switchToTab(tabId) {
        const tab = this.tabs.get(tabId);
        if (!tab) return false;
        
        // Desactivar pestaña anterior
        if (this.activeTabId) {
            const oldTab = this.tabs.get(this.activeTabId);
            if (oldTab) {
                oldTab.isActive = false;
            }
        }
        
        // Activar nueva pestaña
        this.lastActiveTabId = this.activeTabId;
        this.activeTabId = tabId;
        tab.isActive = true;
        tab.lastAccessed = Date.now();
        
        // Reactivar pestaña suspendida
        if (this.suspendedTabs.has(tabId)) {
            await this.unsuspendTab(tabId);
        }
        
        this.renderTabs();
        
        // Navegar al contenido de la pestaña
        if (tab.url !== 'welcome') {
            await this.browser.navigateToUrl(tab.url);
        } else {
            this.browser.showWelcomeScreen();
        }
        
        return true;
    }

    togglePinTab(tabId) {
        if (this.pinnedTabs.has(tabId)) {
            this.pinnedTabs.delete(tabId);
        } else {
            this.pinnedTabs.add(tabId);
        }
        this.renderTabs();
    }

    toggleMuteTab(tabId) {
        if (this.mutedTabs.has(tabId)) {
            this.mutedTabs.delete(tabId);
        } else {
            this.mutedTabs.add(tabId);
        }
        this.renderTabs();
    }

    async toggleSuspendTab(tabId) {
        if (this.suspendedTabs.has(tabId)) {
            await this.unsuspendTab(tabId);
        } else {
            await this.suspendTab(tabId);
        }
    }

    async suspendTab(tabId) {
        const tab = this.tabs.get(tabId);
        if (!tab || tab.isActive) return false;
        
        this.suspendedTabs.add(tabId);
        tab.suspendedAt = Date.now();
        
        // Liberar memoria (simulado)
        tab.memoryUsage = Math.floor(tab.memoryUsage * 0.1);
        
        this.renderTabs();
        return true;
    }

    async unsuspendTab(tabId) {
        const tab = this.tabs.get(tabId);
        if (!tab) return false;
        
        this.suspendedTabs.delete(tabId);
        delete tab.suspendedAt;
        
        // Recargar contenido si es necesario
        if (tab.url !== 'welcome') {
            await this.browser.navigateToUrl(tab.url);
        }
        
        this.renderTabs();
        return true;
    }

    setupMemoryManagement() {
        // Monitorear uso de memoria cada 30 segundos
        setInterval(() => {
            this.updateMemoryUsage();
            this.autoSuspendInactiveTabs();
        }, 30000);
    }

    updateMemoryUsage() {
        // Simular uso de memoria por pestaña
        this.tabs.forEach(tab => {
            if (!this.suspendedTabs.has(tab.id)) {
                // Incrementar uso de memoria gradualmente
                tab.memoryUsage += Math.random() * 1024 * 1024; // 0-1MB por ciclo
                
                // Simular picos de memoria para pestañas activas
                if (tab.isActive) {
                    tab.memoryUsage += Math.random() * 5 * 1024 * 1024; // 0-5MB extra
                }
            }
        });
    }

    autoSuspendInactiveTabs() {
        const now = Date.now();
        
        this.tabs.forEach(tab => {
            if (tab.isActive || this.pinnedTabs.has(tab.id) || this.suspendedTabs.has(tab.id)) {
                return;
            }
            
            const inactiveTime = now - tab.lastAccessed;
            if (inactiveTime > this.autoSuspendTime) {
                this.suspendTab(tab.id);
                console.log(`🛌 Pestaña suspendida automáticamente: ${tab.title}`);
            }
        });
    }

    setupSessionRestore() {
        // Guardar sesión cada 30 segundos
        setInterval(() => {
            this.saveSession();
        }, 30000);
        
        // Guardar al cerrar
        window.addEventListener('beforeunload', () => {
            this.saveSession();
        });
    }

    async saveSession() {
        const sessionData = {
            tabs: Array.from(this.tabs.values()),
            activeTabId: this.activeTabId,
            pinnedTabs: Array.from(this.pinnedTabs),
            mutedTabs: Array.from(this.mutedTabs),
            tabGroups: Array.from(this.tabGroups.entries()),
            timestamp: Date.now()
        };
        
        if (window.__TAURI__) {
            try {
                await window.__TAURI__.invoke('save_tab_session', { sessionData });
            } catch (error) {
                console.warn('Error al guardar sesión de pestañas:', error);
            }
        } else {
            localStorage.setItem('browserTabSession', JSON.stringify(sessionData));
        }
    }

    async restoreSession() {
        let sessionData = null;
        
        if (window.__TAURI__) {
            try {
                sessionData = await window.__TAURI__.invoke('load_tab_session');
            } catch (error) {
                console.warn('Error al cargar sesión de pestañas:', error);
            }
        } else {
            const stored = localStorage.getItem('browserTabSession');
            if (stored) {
                sessionData = JSON.parse(stored);
            }
        }
        
        if (sessionData && sessionData.tabs) {
            // Restaurar pestañas
            sessionData.tabs.forEach(tabData => {
                this.tabs.set(tabData.id, tabData);
            });
            
            // Restaurar estado
            this.activeTabId = sessionData.activeTabId;
            this.pinnedTabs = new Set(sessionData.pinnedTabs || []);
            this.mutedTabs = new Set(sessionData.mutedTabs || []);
            this.tabGroups = new Map(sessionData.tabGroups || []);
            
            this.renderTabs();
            
            if (this.activeTabId) {
                await this.switchToTab(this.activeTabId);
            }
            
            console.log(`📂 Sesión restaurada: ${sessionData.tabs.length} pestañas`);
        }
    }

    renderTabs() {
        const container = document.getElementById('tabsContainer');
        if (!container) return;
        
        // Limpiar pestañas existentes
        const existingTabs = container.querySelectorAll('.tab');
        existingTabs.forEach(tab => tab.remove());
        
        // Ordenar pestañas: fijadas primero
        const sortedTabs = Array.from(this.tabs.values()).sort((a, b) => {
            const aPinned = this.pinnedTabs.has(a.id);
            const bPinned = this.pinnedTabs.has(b.id);
            
            if (aPinned && !bPinned) return -1;
            if (!aPinned && bPinned) return 1;
            return a.created - b.created;
        });
        
        // Renderizar pestañas
        sortedTabs.forEach(tab => {
            const tabElement = this.createTabElement(tab);
            container.insertBefore(tabElement, container.querySelector('.new-tab-btn'));
        });
    }

    createTabElement(tab) {
        const tabElement = document.createElement('div');
        tabElement.className = `tab ${tab.isActive ? 'active' : ''}`;
        tabElement.setAttribute('data-tab-id', tab.id);
        tabElement.draggable = true;
        
        const isPinned = this.pinnedTabs.has(tab.id);
        const isMuted = this.mutedTabs.has(tab.id);
        const isSuspended = this.suspendedTabs.has(tab.id);
        
        // Clases adicionales
        if (isPinned) tabElement.classList.add('pinned');
        if (isMuted) tabElement.classList.add('muted');
        if (isSuspended) tabElement.classList.add('suspended');
        if (tab.isLoading) tabElement.classList.add('loading');
        
        tabElement.innerHTML = `
            ${isPinned ? '<div class="pin-indicator">📌</div>' : ''}
            <img class="tab-favicon" src="${tab.favicon}" alt="Favicon">
            <span class="tab-title">${tab.title}</span>
            ${isMuted ? '<div class="mute-indicator">🔇</div>' : ''}
            ${isSuspended ? '<div class="suspend-indicator">💤</div>' : ''}
            ${tab.isLoading ? '<div class="loading-indicator"></div>' : ''}
            ${!isPinned ? '<button class="tab-close" title="Cerrar pestaña">×</button>' : ''}
        `;
        
        // Event listeners
        tabElement.addEventListener('click', (e) => {
            if (!e.target.classList.contains('tab-close')) {
                this.switchToTab(tab.id);
            }
        });
        
        const closeBtn = tabElement.querySelector('.tab-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.closeTab(tab.id);
            });
        }
        
        return tabElement;
    }

    getStats() {
        const totalMemory = Array.from(this.tabs.values())
            .reduce((sum, tab) => sum + (tab.memoryUsage || 0), 0);
        
        return {
            totalTabs: this.tabs.size,
            pinnedTabs: this.pinnedTabs.size,
            mutedTabs: this.mutedTabs.size,
            suspendedTabs: this.suspendedTabs.size,
            totalMemoryUsage: totalMemory,
            averageMemoryPerTab: this.tabs.size > 0 ? totalMemory / this.tabs.size : 0
        };
    }
}

// Exportar para uso global
window.AdvancedTabSystem = AdvancedTabSystem;
