/**
 * Gestor de Pestañas para el Navegador de Pruebas Locales
 * Maneja la creación, navegación y cierre de pestañas múltiples
 */

class TabsManager {
    constructor() {
        this.tabs = new Map();
        this.activeTabId = null;
        this.nextTabId = 1;
        this.maxTabs = 10; // Límite de pestañas para rendimiento
        
        this.initializeElements();
        this.createInitialTab();
        this.bindEvents();
    }

    initializeElements() {
        this.tabsList = document.getElementById('tabs-list');
        this.webviewContainer = document.getElementById('webview-container');
        this.newTabBtn = document.getElementById('new-tab-inline');
        this.addressBar = document.getElementById('address-bar');

        if (!this.tabsList) {
            console.error('Elemento tabs-list no encontrado');
            return;
        }
    }

    bindEvents() {
        // Botón nueva pestaña
        if (this.newTabBtn) {
            this.newTabBtn.addEventListener('click', () => this.createNewTab());
        }

        // Atajos de teclado
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key) {
                    case 't':
                        e.preventDefault();
                        this.createNewTab();
                        break;
                    case 'w':
                        e.preventDefault();
                        if (this.tabs.size > 1) {
                            this.closeTab(this.activeTabId);
                        }
                        break;
                    case 'Tab':
                        e.preventDefault();
                        this.switchToNextTab();
                        break;
                }
            }
        });
    }

    createInitialTab() {
        this.createNewTab('Nueva pestaña', 'about:blank');
    }

    createNewTab(title = 'Nueva pestaña', url = 'about:blank') {
        if (this.tabs.size >= this.maxTabs) {
            this.showNotification('Máximo de pestañas alcanzado', 'warning');
            return null;
        }

        const tabId = this.nextTabId++;
        const tab = {
            id: tabId,
            title: title,
            url: url,
            isLoading: false,
            canGoBack: false,
            canGoForward: false,
            history: [url],
            historyIndex: 0
        };

        this.tabs.set(tabId, tab);
        this.renderTab(tab);
        this.switchToTab(tabId);
        
        console.log(`Nueva pestaña creada: ${tabId}`);
        return tabId;
    }

    renderTab(tab) {
        const tabElement = document.createElement('div');
        tabElement.className = 'tab';
        tabElement.dataset.tabId = tab.id;
        
        tabElement.innerHTML = `
            <div class="tab-favicon">
                <span class="tab-icon">${tab.isLoading ? '⟳' : '🌐'}</span>
            </div>
            <span class="tab-title" title="${tab.title}">${tab.title}</span>
            <button class="tab-close" title="Cerrar pestaña">×</button>
        `;

        // Eventos de la pestaña
        tabElement.addEventListener('click', (e) => {
            if (!e.target.classList.contains('tab-close')) {
                this.switchToTab(tab.id);
            }
        });

        tabElement.querySelector('.tab-close').addEventListener('click', (e) => {
            e.stopPropagation();
            this.closeTab(tab.id);
        });

        this.tabsList.appendChild(tabElement);
    }

    switchToTab(tabId) {
        if (!this.tabs.has(tabId)) {
            console.error(`Pestaña ${tabId} no encontrada`);
            return;
        }

        // Desactivar pestaña actual
        if (this.activeTabId) {
            const currentTabElement = this.getTabElement(this.activeTabId);
            if (currentTabElement) {
                currentTabElement.classList.remove('active');
            }
        }

        // Activar nueva pestaña
        this.activeTabId = tabId;
        const newTabElement = this.getTabElement(tabId);
        if (newTabElement) {
            newTabElement.classList.add('active');
        }

        const tab = this.tabs.get(tabId);
        this.updateUI(tab);
        this.loadTabContent(tab);
        
        console.log(`Cambiado a pestaña: ${tabId}`);
    }

    switchToNextTab() {
        const tabIds = Array.from(this.tabs.keys());
        const currentIndex = tabIds.indexOf(this.activeTabId);
        const nextIndex = (currentIndex + 1) % tabIds.length;
        this.switchToTab(tabIds[nextIndex]);
    }

    closeTab(tabId) {
        if (!this.tabs.has(tabId)) {
            return;
        }

        // No cerrar la última pestaña
        if (this.tabs.size === 1) {
            this.navigateTab(tabId, 'about:blank');
            this.updateTabTitle(tabId, 'Nueva pestaña');
            return;
        }

        // Remover elemento del DOM
        const tabElement = this.getTabElement(tabId);
        if (tabElement) {
            tabElement.remove();
        }

        // Si cerramos la pestaña activa, cambiar a otra
        if (this.activeTabId === tabId) {
            const remainingTabs = Array.from(this.tabs.keys()).filter(id => id !== tabId);
            this.switchToTab(remainingTabs[0]);
        }

        this.tabs.delete(tabId);
        console.log(`Pestaña cerrada: ${tabId}`);
    }

    navigateTab(tabId, url) {
        const tab = this.tabs.get(tabId);
        if (!tab) return;

        tab.url = url;
        tab.isLoading = true;
        
        // Actualizar historial
        if (tab.historyIndex < tab.history.length - 1) {
            tab.history = tab.history.slice(0, tab.historyIndex + 1);
        }
        tab.history.push(url);
        tab.historyIndex = tab.history.length - 1;
        
        this.updateNavigationState(tab);
        
        if (tabId === this.activeTabId) {
            this.updateUI(tab);
            this.loadTabContent(tab);
        }
    }

    updateTabTitle(tabId, title) {
        const tab = this.tabs.get(tabId);
        if (!tab) return;

        tab.title = title;
        const tabElement = this.getTabElement(tabId);
        if (tabElement) {
            const titleElement = tabElement.querySelector('.tab-title');
            if (titleElement) {
                titleElement.textContent = title;
                titleElement.title = title;
            }
        }
    }

    updateNavigationState(tab) {
        tab.canGoBack = tab.historyIndex > 0;
        tab.canGoForward = tab.historyIndex < tab.history.length - 1;
    }

    goBack(tabId = this.activeTabId) {
        const tab = this.tabs.get(tabId);
        if (!tab || !tab.canGoBack) return;

        tab.historyIndex--;
        tab.url = tab.history[tab.historyIndex];
        this.updateNavigationState(tab);
        
        if (tabId === this.activeTabId) {
            this.updateUI(tab);
            this.loadTabContent(tab);
        }
    }

    goForward(tabId = this.activeTabId) {
        const tab = this.tabs.get(tabId);
        if (!tab || !tab.canGoForward) return;

        tab.historyIndex++;
        tab.url = tab.history[tab.historyIndex];
        this.updateNavigationState(tab);
        
        if (tabId === this.activeTabId) {
            this.updateUI(tab);
            this.loadTabContent(tab);
        }
    }

    reload(tabId = this.activeTabId) {
        const tab = this.tabs.get(tabId);
        if (!tab) return;

        tab.isLoading = true;
        if (tabId === this.activeTabId) {
            this.loadTabContent(tab);
        }
    }

    updateUI(tab) {
        // Actualizar barra de direcciones
        if (this.addressBar) {
            this.addressBar.value = tab.url === 'about:blank' ? '' : tab.url;
        }

        // Actualizar botones de navegación
        const backBtn = document.getElementById('back-btn');
        const forwardBtn = document.getElementById('forward-btn');
        const reloadBtn = document.getElementById('reload-btn');

        if (backBtn) backBtn.disabled = !tab.canGoBack;
        if (forwardBtn) forwardBtn.disabled = !tab.canGoForward;
        if (reloadBtn) reloadBtn.disabled = tab.url === 'about:blank';

        // Actualizar icono de carga
        const tabElement = this.getTabElement(tab.id);
        if (tabElement) {
            const icon = tabElement.querySelector('.tab-icon');
            if (icon) {
                icon.textContent = tab.isLoading ? '⟳' : '🌐';
            }
        }
    }

    loadTabContent(tab) {
        // Aquí se cargaría el contenido real del WebView
        // Por ahora, simulamos la carga
        setTimeout(() => {
            tab.isLoading = false;
            if (tab.id === this.activeTabId) {
                this.updateUI(tab);
            }
        }, 500);
    }

    getTabElement(tabId) {
        return this.tabsList.querySelector(`[data-tab-id="${tabId}"]`);
    }

    showNotification(message, type = 'info') {
        // Implementar sistema de notificaciones
        console.log(`[${type.toUpperCase()}] ${message}`);
    }

    // API pública para otros módulos
    getCurrentTab() {
        return this.tabs.get(this.activeTabId);
    }

    getAllTabs() {
        return Array.from(this.tabs.values());
    }

    getTabCount() {
        return this.tabs.size;
    }
}

// Instancia global del gestor de pestañas
window.tabsManager = null;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.tabsManager = new TabsManager();
    console.log('TabsManager inicializado');
});
