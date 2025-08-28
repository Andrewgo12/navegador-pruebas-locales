class HistoryBookmarkManager {
    constructor(browser) {
        this.browser = browser;
        this.history = new Map();
        this.bookmarks = new Map();
        this.bookmarkFolders = new Map();
        this.searchIndex = new Map();
        
        this.init();
    }

    async init() {
        await this.loadData();
        this.setupEventListeners();
        this.createSearchIndex();
        
        // Auto-guardar cada 30 segundos
        setInterval(() => this.saveData(), 30000);
        
        // Guardar al cerrar
        window.addEventListener('beforeunload', () => this.saveData());
    }

    async loadData() {
        try {
            if (this.browser.isNativeApp) {
                // Cargar desde backend
                const historyData = await window.__TAURI__.core.invoke('get_browser_history');
                const bookmarksData = await window.__TAURI__.core.invoke('get_bookmarks');
                
                this.history = new Map(historyData.map(item => [item.id, item]));
                this.bookmarks = new Map(bookmarksData.map(item => [item.id, item]));
            } else {
                // Cargar desde localStorage
                const historyData = JSON.parse(localStorage.getItem('browserHistory') || '[]');
                const bookmarksData = JSON.parse(localStorage.getItem('browserBookmarks') || '[]');
                const foldersData = JSON.parse(localStorage.getItem('bookmarkFolders') || '[]');
                
                this.history = new Map(historyData.map(item => [item.id, item]));
                this.bookmarks = new Map(bookmarksData.map(item => [item.id, item]));
                this.bookmarkFolders = new Map(foldersData.map(folder => [folder.id, folder]));
            }
            
            console.log(`📚 Cargado: ${this.history.size} entradas de historial, ${this.bookmarks.size} favoritos`);
        } catch (error) {
            console.error('Error cargando historial y favoritos:', error);
        }
    }

    async saveData() {
        try {
            const historyArray = Array.from(this.history.values());
            const bookmarksArray = Array.from(this.bookmarks.values());
            const foldersArray = Array.from(this.bookmarkFolders.values());
            
            if (this.browser.isNativeApp) {
                // Guardar en backend
                await window.__TAURI__.core.invoke('save_browser_history', { history: historyArray });
                await window.__TAURI__.core.invoke('save_bookmarks', { bookmarks: bookmarksArray });
            } else {
                // Guardar en localStorage
                localStorage.setItem('browserHistory', JSON.stringify(historyArray));
                localStorage.setItem('browserBookmarks', JSON.stringify(bookmarksArray));
                localStorage.setItem('bookmarkFolders', JSON.stringify(foldersArray));
            }
        } catch (error) {
            console.error('Error guardando historial y favoritos:', error);
        }
    }

    addToHistory(url, title = '', favicon = null) {
        if (!url || url.startsWith('about:') || url.startsWith('chrome:')) return;
        
        const id = this.generateId();
        const timestamp = Date.now();
        
        // Buscar entrada existente
        let existingEntry = null;
        for (const entry of this.history.values()) {
            if (entry.url === url) {
                existingEntry = entry;
                break;
            }
        }
        
        if (existingEntry) {
            // Actualizar entrada existente
            existingEntry.lastVisit = timestamp;
            existingEntry.visitCount++;
            existingEntry.title = title || existingEntry.title;
            existingEntry.favicon = favicon || existingEntry.favicon;
        } else {
            // Crear nueva entrada
            const entry = {
                id,
                url,
                title: title || url,
                favicon,
                firstVisit: timestamp,
                lastVisit: timestamp,
                visitCount: 1,
                tags: []
            };
            
            this.history.set(id, entry);
        }
        
        // Actualizar índice de búsqueda
        this.updateSearchIndex(url, title);
        
        // Limpiar historial antiguo (mantener últimos 10000 elementos)
        this.cleanupHistory();
    }

    cleanupHistory() {
        if (this.history.size > 10000) {
            const entries = Array.from(this.history.entries())
                .sort(([,a], [,b]) => b.lastVisit - a.lastVisit)
                .slice(0, 10000);
            
            this.history.clear();
            entries.forEach(([id, entry]) => this.history.set(id, entry));
        }
    }

    searchHistory(query, limit = 50) {
        if (!query) return Array.from(this.history.values()).slice(0, limit);
        
        const lowerQuery = query.toLowerCase();
        const results = [];
        
        for (const entry of this.history.values()) {
            let score = 0;
            
            // Buscar en URL
            if (entry.url.toLowerCase().includes(lowerQuery)) {
                score += entry.url.toLowerCase().indexOf(lowerQuery) === 0 ? 10 : 5;
            }
            
            // Buscar en título
            if (entry.title.toLowerCase().includes(lowerQuery)) {
                score += entry.title.toLowerCase().indexOf(lowerQuery) === 0 ? 8 : 3;
            }
            
            // Buscar en tags
            if (entry.tags.some(tag => tag.toLowerCase().includes(lowerQuery))) {
                score += 2;
            }
            
            // Bonus por frecuencia de visitas
            score += Math.min(entry.visitCount / 10, 5);
            
            // Bonus por recencia
            const daysSinceVisit = (Date.now() - entry.lastVisit) / (1000 * 60 * 60 * 24);
            score += Math.max(0, 5 - daysSinceVisit);
            
            if (score > 0) {
                results.push({ ...entry, score });
            }
        }
        
        return results
            .sort((a, b) => b.score - a.score)
            .slice(0, limit);
    }

    deleteHistoryEntry(id) {
        if (this.history.delete(id)) {
            this.browser.updateStatus('Entrada de historial eliminada');
            this.saveData();
            return true;
        }
        return false;
    }

    clearHistory(olderThan = null) {
        if (olderThan) {
            // Eliminar entradas más antiguas que la fecha especificada
            let deleted = 0;
            for (const [id, entry] of this.history.entries()) {
                if (entry.lastVisit < olderThan) {
                    this.history.delete(id);
                    deleted++;
                }
            }
            this.browser.updateStatus(`${deleted} entradas de historial eliminadas`);
        } else {
            // Limpiar todo el historial
            const count = this.history.size;
            this.history.clear();
            this.browser.updateStatus(`Historial limpiado: ${count} entradas eliminadas`);
        }
        
        this.saveData();
    }

    addBookmark(url, title = '', folder = null, favicon = null) {
        const id = this.generateId();
        const bookmark = {
            id,
            url,
            title: title || url,
            folder,
            favicon,
            created: Date.now(),
            tags: [],
            notes: ''
        };
        
        this.bookmarks.set(id, bookmark);
        this.browser.updateStatus(`Favorito agregado: ${bookmark.title}`);
        this.saveData();
        
        return bookmark;
    }

    removeBookmark(id) {
        const bookmark = this.bookmarks.get(id);
        if (bookmark && this.bookmarks.delete(id)) {
            this.browser.updateStatus(`Favorito eliminado: ${bookmark.title}`);
            this.saveData();
            return true;
        }
        return false;
    }

    updateBookmark(id, updates) {
        const bookmark = this.bookmarks.get(id);
        if (bookmark) {
            Object.assign(bookmark, updates);
            this.browser.updateStatus(`Favorito actualizado: ${bookmark.title}`);
            this.saveData();
            return bookmark;
        }
        return null;
    }

    searchBookmarks(query, folder = null) {
        let results = Array.from(this.bookmarks.values());
        
        if (folder) {
            results = results.filter(bookmark => bookmark.folder === folder);
        }
        
        if (query) {
            const lowerQuery = query.toLowerCase();
            results = results.filter(bookmark => 
                bookmark.title.toLowerCase().includes(lowerQuery) ||
                bookmark.url.toLowerCase().includes(lowerQuery) ||
                bookmark.tags.some(tag => tag.toLowerCase().includes(lowerQuery)) ||
                bookmark.notes.toLowerCase().includes(lowerQuery)
            );
        }
        
        return results.sort((a, b) => b.created - a.created);
    }

    createFolder(name, parent = null) {
        const id = this.generateId();
        const folder = {
            id,
            name,
            parent,
            created: Date.now(),
            children: []
        };
        
        this.bookmarkFolders.set(id, folder);
        
        if (parent) {
            const parentFolder = this.bookmarkFolders.get(parent);
            if (parentFolder) {
                parentFolder.children.push(id);
            }
        }
        
        this.browser.updateStatus(`Carpeta creada: ${name}`);
        this.saveData();
        
        return folder;
    }

    deleteFolder(id) {
        const folder = this.bookmarkFolders.get(id);
        if (!folder) return false;
        
        // Mover favoritos de la carpeta a la raíz
        for (const bookmark of this.bookmarks.values()) {
            if (bookmark.folder === id) {
                bookmark.folder = null;
            }
        }
        
        // Eliminar carpeta
        this.bookmarkFolders.delete(id);
        
        // Remover de carpeta padre
        if (folder.parent) {
            const parentFolder = this.bookmarkFolders.get(folder.parent);
            if (parentFolder) {
                const index = parentFolder.children.indexOf(id);
                if (index !== -1) {
                    parentFolder.children.splice(index, 1);
                }
            }
        }
        
        this.browser.updateStatus(`Carpeta eliminada: ${folder.name}`);
        this.saveData();
        
        return true;
    }

    exportBookmarks(format = 'html') {
        const bookmarks = Array.from(this.bookmarks.values());
        const folders = Array.from(this.bookmarkFolders.values());
        
        if (format === 'html') {
            return this.exportToHTML(bookmarks, folders);
        } else if (format === 'json') {
            return JSON.stringify({ bookmarks, folders }, null, 2);
        }
        
        return null;
    }

    exportToHTML(bookmarks, folders) {
        let html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
`;
        
        // Agrupar favoritos por carpeta
        const bookmarksByFolder = new Map();
        bookmarks.forEach(bookmark => {
            const folder = bookmark.folder || 'root';
            if (!bookmarksByFolder.has(folder)) {
                bookmarksByFolder.set(folder, []);
            }
            bookmarksByFolder.get(folder).push(bookmark);
        });
        
        // Generar HTML para cada carpeta
        for (const [folderId, folderBookmarks] of bookmarksByFolder.entries()) {
            if (folderId !== 'root') {
                const folder = folders.find(f => f.id === folderId);
                html += `    <DT><H3>${folder ? folder.name : 'Carpeta'}</H3>\n    <DL><p>\n`;
            }
            
            folderBookmarks.forEach(bookmark => {
                html += `        <DT><A HREF="${bookmark.url}">${bookmark.title}</A>\n`;
            });
            
            if (folderId !== 'root') {
                html += `    </DL><p>\n`;
            }
        }
        
        html += `</DL><p>`;
        return html;
    }

    async importBookmarks(data, format = 'html') {
        try {
            let imported = 0;
            
            if (format === 'html') {
                imported = await this.importFromHTML(data);
            } else if (format === 'json') {
                imported = await this.importFromJSON(data);
            }
            
            this.browser.updateStatus(`${imported} favoritos importados`);
            this.saveData();
            
            return imported;
        } catch (error) {
            console.error('Error importando favoritos:', error);
            this.browser.showError('Error al importar favoritos');
            return 0;
        }
    }

    async importFromHTML(html) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const links = doc.querySelectorAll('a[href]');
        
        let imported = 0;
        links.forEach(link => {
            const url = link.getAttribute('href');
            const title = link.textContent.trim();
            
            if (url && title) {
                this.addBookmark(url, title);
                imported++;
            }
        });
        
        return imported;
    }

    async importFromJSON(jsonData) {
        const data = JSON.parse(jsonData);
        let imported = 0;
        
        if (data.bookmarks) {
            data.bookmarks.forEach(bookmark => {
                this.addBookmark(bookmark.url, bookmark.title, bookmark.folder, bookmark.favicon);
                imported++;
            });
        }
        
        if (data.folders) {
            data.folders.forEach(folder => {
                this.createFolder(folder.name, folder.parent);
            });
        }
        
        return imported;
    }

    createSearchIndex() {
        this.searchIndex.clear();
        
        // Indexar historial
        for (const entry of this.history.values()) {
            this.indexText(entry.url, entry.id, 'history');
            this.indexText(entry.title, entry.id, 'history');
        }
        
        // Indexar favoritos
        for (const bookmark of this.bookmarks.values()) {
            this.indexText(bookmark.url, bookmark.id, 'bookmark');
            this.indexText(bookmark.title, bookmark.id, 'bookmark');
            this.indexText(bookmark.notes, bookmark.id, 'bookmark');
        }
    }

    indexText(text, id, type) {
        if (!text) return;
        
        const words = text.toLowerCase().split(/\W+/).filter(word => word.length > 2);
        words.forEach(word => {
            if (!this.searchIndex.has(word)) {
                this.searchIndex.set(word, []);
            }
            this.searchIndex.get(word).push({ id, type });
        });
    }

    updateSearchIndex(url, title) {
        // Implementación simplificada - en producción sería más eficiente
        this.createSearchIndex();
    }

    setupEventListeners() {
        // Escuchar eventos de navegación
        document.addEventListener('navigation-completed', (e) => {
            const { url, title, favicon } = e.detail;
            this.addToHistory(url, title, favicon);
        });
    }

    generateId() {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    getStats() {
        const now = Date.now();
        const dayMs = 24 * 60 * 60 * 1000;
        
        let todayVisits = 0;
        let weekVisits = 0;
        let monthVisits = 0;
        
        for (const entry of this.history.values()) {
            const daysSince = (now - entry.lastVisit) / dayMs;
            
            if (daysSince < 1) todayVisits++;
            if (daysSince < 7) weekVisits++;
            if (daysSince < 30) monthVisits++;
        }
        
        return {
            totalHistory: this.history.size,
            totalBookmarks: this.bookmarks.size,
            totalFolders: this.bookmarkFolders.size,
            todayVisits,
            weekVisits,
            monthVisits
        };
    }
}

// Exportar para uso global
window.HistoryBookmarkManager = HistoryBookmarkManager;
