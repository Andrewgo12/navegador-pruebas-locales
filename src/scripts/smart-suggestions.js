/**
 * Sistema de Sugerencias Inteligentes
 * Autocompletado avanzado para la barra de direcciones
 */

class SmartSuggestions {
    constructor() {
        this.history = null;
        this.bookmarks = null;
        this.searchEngines = new Map();
        this.localSites = new Map();
        this.suggestionCache = new Map();
        this.maxSuggestions = 8;
        
        this.initSearchEngines();
        this.initLocalSites();
    }

    async init() {
        console.log('🧠 Inicializando Sistema de Sugerencias Inteligentes...');
        
        // Referencias a otros sistemas
        this.history = window.nativeBrowser?.navigationSystem?.history;
        this.bookmarks = window.nativeBrowser?.navigationSystem?.bookmarks;
        
        console.log('✅ Sistema de Sugerencias Inteligentes iniciado');
    }

    initSearchEngines() {
        this.searchEngines.set('google', {
            name: 'Google',
            url: 'https://www.google.com/search?q=',
            icon: '🔍',
            shortcut: 'g'
        });
        
        this.searchEngines.set('duckduckgo', {
            name: 'DuckDuckGo',
            url: 'https://duckduckgo.com/?q=',
            icon: '🦆',
            shortcut: 'ddg'
        });
        
        this.searchEngines.set('bing', {
            name: 'Bing',
            url: 'https://www.bing.com/search?q=',
            icon: '🅱️',
            shortcut: 'b'
        });
        
        this.searchEngines.set('stackoverflow', {
            name: 'Stack Overflow',
            url: 'https://stackoverflow.com/search?q=',
            icon: '📚',
            shortcut: 'so'
        });
        
        this.searchEngines.set('github', {
            name: 'GitHub',
            url: 'https://github.com/search?q=',
            icon: '🐙',
            shortcut: 'gh'
        });
    }

    initLocalSites() {
        // Sitios locales comunes para desarrollo
        this.localSites.set('localhost:3000', {
            title: 'React Development Server',
            description: 'Servidor de desarrollo React',
            icon: '⚛️',
            category: 'development'
        });
        
        this.localSites.set('localhost:8080', {
            title: 'Spring Boot Application',
            description: 'Aplicación Spring Boot',
            icon: '☕',
            category: 'development'
        });
        
        this.localSites.set('localhost:5000', {
            title: 'Flask/Python Server',
            description: 'Servidor Python Flask',
            icon: '🐍',
            category: 'development'
        });
        
        this.localSites.set('localhost:4200', {
            title: 'Angular Development Server',
            description: 'Servidor de desarrollo Angular',
            icon: '🅰️',
            category: 'development'
        });
        
        this.localSites.set('localhost:8000', {
            title: 'Django/Laravel Server',
            description: 'Servidor Django o Laravel',
            icon: '🌐',
            category: 'development'
        });
        
        this.localSites.set('127.0.0.1', {
            title: 'Local Host',
            description: 'Dirección local del sistema',
            icon: '🏠',
            category: 'system'
        });
    }

    async getSuggestions(query) {
        if (!query || query.length < 1) return [];
        
        const cacheKey = query.toLowerCase();
        if (this.suggestionCache.has(cacheKey)) {
            return this.suggestionCache.get(cacheKey);
        }
        
        const suggestions = [];
        
        // 1. Sugerencias de URLs directas
        const urlSuggestions = this.getUrlSuggestions(query);
        suggestions.push(...urlSuggestions);
        
        // 2. Sugerencias de sitios locales
        const localSuggestions = this.getLocalSiteSuggestions(query);
        suggestions.push(...localSuggestions);
        
        // 3. Sugerencias de marcadores
        if (this.bookmarks) {
            const bookmarkSuggestions = await this.getBookmarkSuggestions(query);
            suggestions.push(...bookmarkSuggestions);
        }
        
        // 4. Sugerencias de historial
        if (this.history) {
            const historySuggestions = await this.getHistorySuggestions(query);
            suggestions.push(...historySuggestions);
        }
        
        // 5. Sugerencias de motores de búsqueda
        const searchSuggestions = this.getSearchEngineSuggestions(query);
        suggestions.push(...searchSuggestions);
        
        // 6. Sugerencia de búsqueda por defecto
        if (suggestions.length === 0 || !this.isUrl(query)) {
            suggestions.push({
                type: 'search',
                title: `Buscar "${query}"`,
                url: `https://duckduckgo.com/?q=${encodeURIComponent(query)}`,
                query,
                icon: '🔍',
                score: 1
            });
        }
        
        // Ordenar por relevancia y limitar
        const sortedSuggestions = suggestions
            .sort((a, b) => (b.score || 0) - (a.score || 0))
            .slice(0, this.maxSuggestions);
        
        // Cachear resultado
        this.suggestionCache.set(cacheKey, sortedSuggestions);
        
        // Limpiar caché si es muy grande
        if (this.suggestionCache.size > 100) {
            const keys = Array.from(this.suggestionCache.keys());
            keys.slice(0, 50).forEach(key => this.suggestionCache.delete(key));
        }
        
        return sortedSuggestions;
    }

    getUrlSuggestions(query) {
        const suggestions = [];
        const lowerQuery = query.toLowerCase();
        
        // Detectar si parece una URL
        if (this.isUrl(query)) {
            let url = query;
            
            // Agregar protocolo si falta
            if (!url.includes('://')) {
                if (lowerQuery.startsWith('localhost') || lowerQuery.startsWith('127.0.0.1') || lowerQuery.startsWith('192.168.')) {
                    url = 'http://' + url;
                } else {
                    url = 'https://' + url;
                }
            }
            
            suggestions.push({
                type: 'url',
                title: url,
                url: url,
                query,
                icon: '🌐',
                score: 10
            });
        }
        
        // Sugerir puertos comunes para localhost
        if (lowerQuery.includes('localhost') || lowerQuery.includes('127.0.0.1')) {
            const commonPorts = ['3000', '8080', '5000', '4200', '8000', '9000', '3001'];
            commonPorts.forEach(port => {
                const url = `http://localhost:${port}`;
                if (url.toLowerCase().includes(lowerQuery)) {
                    suggestions.push({
                        type: 'url',
                        title: url,
                        url: url,
                        query,
                        icon: '🏠',
                        score: 8
                    });
                }
            });
        }
        
        return suggestions;
    }

    getLocalSiteSuggestions(query) {
        const suggestions = [];
        const lowerQuery = query.toLowerCase();
        
        for (const [address, info] of this.localSites) {
            if (address.toLowerCase().includes(lowerQuery) || 
                info.title.toLowerCase().includes(lowerQuery) ||
                info.description.toLowerCase().includes(lowerQuery)) {
                
                suggestions.push({
                    type: 'local',
                    title: info.title,
                    url: `http://${address}`,
                    description: info.description,
                    query,
                    icon: info.icon,
                    score: 7
                });
            }
        }
        
        return suggestions;
    }

    async getBookmarkSuggestions(query) {
        if (!this.bookmarks) return [];
        
        try {
            const bookmarkResults = await this.bookmarks.search(query, { limit: 3 });
            return bookmarkResults.map(bookmark => ({
                type: 'bookmark',
                title: bookmark.title,
                url: bookmark.url,
                query,
                icon: '⭐',
                score: 6
            }));
        } catch (error) {
            console.warn('Error al buscar marcadores:', error);
            return [];
        }
    }

    async getHistorySuggestions(query) {
        if (!this.history) return [];
        
        try {
            const historyResults = await this.history.search(query, 3);
            return historyResults.map(entry => ({
                type: 'history',
                title: entry.title,
                url: entry.url,
                query,
                icon: '🕒',
                score: 5
            }));
        } catch (error) {
            console.warn('Error al buscar historial:', error);
            return [];
        }
    }

    getSearchEngineSuggestions(query) {
        const suggestions = [];
        const lowerQuery = query.toLowerCase();
        
        // Detectar atajos de motores de búsqueda
        for (const [key, engine] of this.searchEngines) {
            if (lowerQuery.startsWith(engine.shortcut + ' ')) {
                const searchQuery = query.substring(engine.shortcut.length + 1);
                suggestions.push({
                    type: 'search',
                    title: `Buscar "${searchQuery}" en ${engine.name}`,
                    url: engine.url + encodeURIComponent(searchQuery),
                    query,
                    icon: engine.icon,
                    score: 9
                });
            }
        }
        
        // Sugerencias de motores de búsqueda populares
        if (suggestions.length === 0 && !this.isUrl(query)) {
            const popularEngines = ['duckduckgo', 'google'];
            popularEngines.forEach((engineKey, index) => {
                const engine = this.searchEngines.get(engineKey);
                if (engine) {
                    suggestions.push({
                        type: 'search',
                        title: `Buscar "${query}" en ${engine.name}`,
                        url: engine.url + encodeURIComponent(query),
                        query,
                        icon: engine.icon,
                        score: 4 - index
                    });
                }
            });
        }
        
        return suggestions;
    }

    isUrl(input) {
        const urlPatterns = [
            /^https?:\/\//,
            /^localhost/,
            /^127\.0\.0\.1/,
            /^192\.168\./,
            /^10\./,
            /^\w+\.\w+/,
            /^file:\/\//
        ];
        
        return urlPatterns.some(pattern => pattern.test(input.toLowerCase()));
    }

    // Métodos para personalización
    
    addCustomSearchEngine(key, name, url, icon, shortcut) {
        this.searchEngines.set(key, {
            name,
            url,
            icon,
            shortcut
        });
    }

    removeSearchEngine(key) {
        this.searchEngines.delete(key);
    }

    addLocalSite(address, info) {
        this.localSites.set(address, info);
    }

    removeLocalSite(address) {
        this.localSites.delete(address);
    }

    clearCache() {
        this.suggestionCache.clear();
    }

    getStats() {
        return {
            searchEngines: this.searchEngines.size,
            localSites: this.localSites.size,
            cacheSize: this.suggestionCache.size,
            maxSuggestions: this.maxSuggestions
        };
    }
}

/**
 * Controlador de la Barra de Direcciones
 */
class AddressBarController {
    constructor() {
        this.suggestions = null;
        this.currentSuggestions = [];
        this.selectedIndex = -1;
        this.isShowingSuggestions = false;
    }

    init(suggestionsSystem) {
        this.suggestions = suggestionsSystem;
        this.setupEventListeners();
    }

    setupEventListeners() {
        const addressBar = document.getElementById('addressBar');
        if (!addressBar) return;
        
        // Navegación con teclado en sugerencias
        addressBar.addEventListener('keydown', (e) => {
            if (!this.isShowingSuggestions) return;
            
            switch (e.key) {
                case 'ArrowDown':
                    e.preventDefault();
                    this.selectNext();
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    this.selectPrevious();
                    break;
                case 'Tab':
                    e.preventDefault();
                    this.selectNext();
                    break;
                case 'Escape':
                    e.preventDefault();
                    this.hideSuggestions();
                    break;
            }
        });
    }

    selectNext() {
        if (this.currentSuggestions.length === 0) return;
        
        this.selectedIndex = (this.selectedIndex + 1) % this.currentSuggestions.length;
        this.updateSelection();
    }

    selectPrevious() {
        if (this.currentSuggestions.length === 0) return;
        
        this.selectedIndex = this.selectedIndex <= 0 
            ? this.currentSuggestions.length - 1 
            : this.selectedIndex - 1;
        this.updateSelection();
    }

    updateSelection() {
        const suggestionsContainer = document.getElementById('addressBarSuggestions');
        if (!suggestionsContainer) return;
        
        const items = suggestionsContainer.querySelectorAll('.suggestion-item');
        items.forEach((item, index) => {
            item.classList.toggle('selected', index === this.selectedIndex);
        });
        
        // Actualizar barra de direcciones con la sugerencia seleccionada
        if (this.selectedIndex >= 0 && this.selectedIndex < this.currentSuggestions.length) {
            const selectedSuggestion = this.currentSuggestions[this.selectedIndex];
            const addressBar = document.getElementById('addressBar');
            if (addressBar) {
                addressBar.value = selectedSuggestion.url;
            }
        }
    }

    hideSuggestions() {
        const suggestionsContainer = document.getElementById('addressBarSuggestions');
        if (suggestionsContainer) {
            suggestionsContainer.style.display = 'none';
        }
        this.isShowingSuggestions = false;
        this.selectedIndex = -1;
        this.currentSuggestions = [];
    }

    showSuggestions(suggestions) {
        this.currentSuggestions = suggestions;
        this.selectedIndex = -1;
        this.isShowingSuggestions = suggestions.length > 0;
    }
}

// Exportar para uso global
window.SmartSuggestions = SmartSuggestions;
window.AddressBarController = AddressBarController;
