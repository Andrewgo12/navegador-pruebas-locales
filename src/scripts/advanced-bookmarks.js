/**
 * Sistema de Marcadores Avanzado
 * Funcionalidades completas de marcadores como Chrome/Opera/Brave
 */

class AdvancedBookmarks {
    constructor() {
        this.bookmarks = [];
        this.folders = new Map();
        this.tags = new Map();
        this.searchIndex = new Map();
        this.dbName = 'BrowserBookmarks';
        this.db = null;
        
        this.initDefaultFolders();
    }

    async init() {
        console.log('⭐ Inicializando Sistema de Marcadores Avanzado...');
        
        if (window.__TAURI__) {
            await this.initTauriStorage();
        } else {
            await this.initIndexedDB();
        }
        
        await this.loadBookmarks();
        this.setupBookmarksBar();
        
        console.log('✅ Sistema de Marcadores Avanzado iniciado');
    }

    initDefaultFolders() {
        this.folders.set('root', {
            id: 'root',
            name: 'Marcadores',
            parent: null,
            children: ['bookmarks-bar', 'other-bookmarks'],
            created: Date.now()
        });
        
        this.folders.set('bookmarks-bar', {
            id: 'bookmarks-bar',
            name: 'Barra de marcadores',
            parent: 'root',
            children: [],
            created: Date.now()
        });
        
        this.folders.set('other-bookmarks', {
            id: 'other-bookmarks',
            name: 'Otros marcadores',
            parent: 'root',
            children: [],
            created: Date.now()
        });
    }

    async initTauriStorage() {
        try {
            const bookmarksData = await window.__TAURI__.invoke('load_browser_bookmarks');
            if (bookmarksData) {
                this.bookmarks = bookmarksData.bookmarks || [];
                this.folders = new Map(bookmarksData.folders || []);
                this.tags = new Map(bookmarksData.tags || []);
            }
        } catch (error) {
            console.log('Creando nuevo archivo de marcadores...');
        }
    }

    async initIndexedDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, 1);
            
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve();
            };
            
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // Store para marcadores
                const bookmarksStore = db.createObjectStore('bookmarks', { keyPath: 'id', autoIncrement: true });
                bookmarksStore.createIndex('url', 'url', { unique: false });
                bookmarksStore.createIndex('title', 'title', { unique: false });
                bookmarksStore.createIndex('folder', 'folder', { unique: false });
                bookmarksStore.createIndex('created', 'created', { unique: false });
                
                // Store para carpetas
                const foldersStore = db.createObjectStore('folders', { keyPath: 'id' });
                foldersStore.createIndex('parent', 'parent', { unique: false });
                
                // Store para tags
                const tagsStore = db.createObjectStore('tags', { keyPath: 'name' });
            };
        });
    }

    async loadBookmarks() {
        if (window.__TAURI__) {
            return; // Ya cargado en initTauriStorage
        }
        
        if (!this.db) return;
        
        const transaction = this.db.transaction(['bookmarks', 'folders', 'tags'], 'readonly');
        
        // Cargar marcadores
        const bookmarksRequest = transaction.objectStore('bookmarks').getAll();
        bookmarksRequest.onsuccess = () => {
            this.bookmarks = bookmarksRequest.result;
            this.rebuildSearchIndex();
        };
        
        // Cargar carpetas
        const foldersRequest = transaction.objectStore('folders').getAll();
        foldersRequest.onsuccess = () => {
            foldersRequest.result.forEach(folder => {
                this.folders.set(folder.id, folder);
            });
        };
        
        // Cargar tags
        const tagsRequest = transaction.objectStore('tags').getAll();
        tagsRequest.onsuccess = () => {
            tagsRequest.result.forEach(tag => {
                this.tags.set(tag.name, tag);
            });
        };
    }

    async add(bookmarkData) {
        const bookmark = {
            id: this.generateId(),
            title: bookmarkData.title,
            url: bookmarkData.url,
            folder: bookmarkData.folder || 'other-bookmarks',
            favicon: bookmarkData.favicon || this.getDefaultFavicon(bookmarkData.url),
            description: bookmarkData.description || '',
            tags: bookmarkData.tags || [],
            created: Date.now(),
            modified: Date.now(),
            visitCount: 0,
            lastVisited: null
        };
        
        this.bookmarks.push(bookmark);
        
        // Agregar a la carpeta
        const folder = this.folders.get(bookmark.folder);
        if (folder) {
            folder.children.push(bookmark.id);
        }
        
        // Procesar tags
        bookmark.tags.forEach(tagName => {
            if (!this.tags.has(tagName)) {
                this.tags.set(tagName, {
                    name: tagName,
                    bookmarks: [],
                    created: Date.now()
                });
            }
            this.tags.get(tagName).bookmarks.push(bookmark.id);
        });
        
        // Actualizar índice de búsqueda
        this.updateSearchIndex(bookmark);
        
        await this.saveBookmarks();
        return bookmark;
    }

    async createFolder(name, parent = 'other-bookmarks') {
        const folder = {
            id: this.generateId(),
            name,
            parent,
            children: [],
            created: Date.now()
        };
        
        this.folders.set(folder.id, folder);
        
        // Agregar a la carpeta padre
        const parentFolder = this.folders.get(parent);
        if (parentFolder) {
            parentFolder.children.push(folder.id);
        }
        
        await this.saveBookmarks();
        return folder;
    }

    async move(bookmarkId, targetFolder) {
        const bookmark = this.bookmarks.find(b => b.id === bookmarkId);
        if (!bookmark) return false;
        
        // Remover de carpeta actual
        const currentFolder = this.folders.get(bookmark.folder);
        if (currentFolder) {
            currentFolder.children = currentFolder.children.filter(id => id !== bookmarkId);
        }
        
        // Agregar a nueva carpeta
        bookmark.folder = targetFolder;
        const newFolder = this.folders.get(targetFolder);
        if (newFolder) {
            newFolder.children.push(bookmarkId);
        }
        
        bookmark.modified = Date.now();
        await this.saveBookmarks();
        return true;
    }

    async update(bookmarkId, updates) {
        const bookmark = this.bookmarks.find(b => b.id === bookmarkId);
        if (!bookmark) return false;
        
        // Actualizar tags si han cambiado
        if (updates.tags && JSON.stringify(updates.tags) !== JSON.stringify(bookmark.tags)) {
            // Remover de tags antiguos
            bookmark.tags.forEach(tagName => {
                const tag = this.tags.get(tagName);
                if (tag) {
                    tag.bookmarks = tag.bookmarks.filter(id => id !== bookmarkId);
                    if (tag.bookmarks.length === 0) {
                        this.tags.delete(tagName);
                    }
                }
            });
            
            // Agregar a tags nuevos
            updates.tags.forEach(tagName => {
                if (!this.tags.has(tagName)) {
                    this.tags.set(tagName, {
                        name: tagName,
                        bookmarks: [],
                        created: Date.now()
                    });
                }
                this.tags.get(tagName).bookmarks.push(bookmarkId);
            });
        }
        
        // Aplicar actualizaciones
        Object.assign(bookmark, updates, { modified: Date.now() });
        
        // Actualizar índice de búsqueda
        this.updateSearchIndex(bookmark);
        
        await this.saveBookmarks();
        return bookmark;
    }

    async delete(bookmarkId) {
        const bookmarkIndex = this.bookmarks.findIndex(b => b.id === bookmarkId);
        if (bookmarkIndex === -1) return false;
        
        const bookmark = this.bookmarks[bookmarkIndex];
        
        // Remover de carpeta
        const folder = this.folders.get(bookmark.folder);
        if (folder) {
            folder.children = folder.children.filter(id => id !== bookmarkId);
        }
        
        // Remover de tags
        bookmark.tags.forEach(tagName => {
            const tag = this.tags.get(tagName);
            if (tag) {
                tag.bookmarks = tag.bookmarks.filter(id => id !== bookmarkId);
                if (tag.bookmarks.length === 0) {
                    this.tags.delete(tagName);
                }
            }
        });
        
        // Remover del array
        this.bookmarks.splice(bookmarkIndex, 1);
        
        // Limpiar índice de búsqueda
        this.removeFromSearchIndex(bookmark);
        
        await this.saveBookmarks();
        return true;
    }

    async search(query, options = {}) {
        const {
            folder = null,
            tags = [],
            limit = 20,
            sortBy = 'relevance' // 'relevance', 'created', 'modified', 'title'
        } = options;
        
        let results = [];
        
        if (query) {
            const searchTerms = query.toLowerCase().split(/\s+/);
            const scores = new Map();
            
            searchTerms.forEach(term => {
                // Búsqueda en índice
                for (const [indexTerm, bookmarkIds] of this.searchIndex) {
                    if (indexTerm.includes(term)) {
                        bookmarkIds.forEach(id => {
                            const score = scores.get(id) || 0;
                            const boost = indexTerm === term ? 3 : 1;
                            scores.set(id, score + boost);
                        });
                    }
                }
            });
            
            results = Array.from(scores.entries())
                .map(([id, score]) => ({
                    bookmark: this.bookmarks.find(b => b.id === id),
                    score
                }))
                .filter(item => item.bookmark)
                .sort((a, b) => b.score - a.score)
                .map(item => item.bookmark);
        } else {
            results = [...this.bookmarks];
        }
        
        // Filtrar por carpeta
        if (folder) {
            results = results.filter(b => b.folder === folder);
        }
        
        // Filtrar por tags
        if (tags.length > 0) {
            results = results.filter(b => 
                tags.every(tag => b.tags.includes(tag))
            );
        }
        
        // Ordenar
        switch (sortBy) {
            case 'created':
                results.sort((a, b) => b.created - a.created);
                break;
            case 'modified':
                results.sort((a, b) => b.modified - a.modified);
                break;
            case 'title':
                results.sort((a, b) => a.title.localeCompare(b.title));
                break;
            // 'relevance' ya está ordenado por score
        }
        
        return results.slice(0, limit);
    }

    async getByFolder(folderId) {
        const folder = this.folders.get(folderId);
        if (!folder) return [];
        
        return folder.children
            .map(id => {
                // Puede ser un marcador o una subcarpeta
                const bookmark = this.bookmarks.find(b => b.id === id);
                if (bookmark) return { type: 'bookmark', data: bookmark };
                
                const subfolder = this.folders.get(id);
                if (subfolder) return { type: 'folder', data: subfolder };
                
                return null;
            })
            .filter(item => item !== null);
    }

    async getByTag(tagName) {
        const tag = this.tags.get(tagName);
        if (!tag) return [];
        
        return tag.bookmarks
            .map(id => this.bookmarks.find(b => b.id === id))
            .filter(bookmark => bookmark !== null);
    }

    setupBookmarksBar() {
        const bookmarksBar = document.createElement('div');
        bookmarksBar.id = 'bookmarksBar';
        bookmarksBar.className = 'bookmarks-bar';
        
        // Insertar después de la barra de pestañas
        const tabsContainer = document.getElementById('tabsContainer');
        tabsContainer.parentNode.insertBefore(bookmarksBar, tabsContainer.nextSibling);
        
        this.renderBookmarksBar();
    }

    async renderBookmarksBar() {
        const bookmarksBar = document.getElementById('bookmarksBar');
        if (!bookmarksBar) return;
        
        const barBookmarks = await this.getByFolder('bookmarks-bar');
        
        bookmarksBar.innerHTML = `
            <div class="bookmarks-bar-content">
                ${barBookmarks.map(item => {
                    if (item.type === 'bookmark') {
                        return `
                            <div class="bookmark-item" data-url="${item.data.url}" title="${item.data.title}">
                                <img class="bookmark-favicon" src="${item.data.favicon}" alt="">
                                <span class="bookmark-title">${item.data.title}</span>
                            </div>
                        `;
                    } else if (item.type === 'folder') {
                        return `
                            <div class="bookmark-folder" data-folder="${item.data.id}" title="${item.data.name}">
                                <span class="folder-icon">📁</span>
                                <span class="folder-name">${item.data.name}</span>
                            </div>
                        `;
                    }
                    return '';
                }).join('')}
                <div class="bookmark-add" title="Agregar marcador">+</div>
            </div>
        `;
        
        // Agregar event listeners
        bookmarksBar.addEventListener('click', (e) => {
            const bookmarkItem = e.target.closest('.bookmark-item');
            const folderItem = e.target.closest('.bookmark-folder');
            const addButton = e.target.closest('.bookmark-add');
            
            if (bookmarkItem) {
                const url = bookmarkItem.dataset.url;
                window.nativeBrowser?.navigateToUrl(url);
            } else if (folderItem) {
                this.showFolderDropdown(folderItem, folderItem.dataset.folder);
            } else if (addButton) {
                this.showAddBookmarkDialog();
            }
        });
    }

    generateId() {
        return 'bookmark_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    getDefaultFavicon(url) {
        try {
            const domain = new URL(url).hostname;
            if (domain === 'localhost' || domain.startsWith('127.0.0.1') || domain.startsWith('192.168.')) {
                return '🏠';
            }
        } catch {}
        return '🌐';
    }

    updateSearchIndex(bookmark) {
        const terms = [
            ...bookmark.title.toLowerCase().split(/\s+/),
            ...bookmark.url.toLowerCase().split(/[\/\.\-_]/),
            ...bookmark.tags.map(tag => tag.toLowerCase()),
            bookmark.description.toLowerCase()
        ].filter(term => term.length > 2);
        
        terms.forEach(term => {
            if (!this.searchIndex.has(term)) {
                this.searchIndex.set(term, []);
            }
            if (!this.searchIndex.get(term).includes(bookmark.id)) {
                this.searchIndex.get(term).push(bookmark.id);
            }
        });
    }

    removeFromSearchIndex(bookmark) {
        for (const [term, bookmarkIds] of this.searchIndex) {
            const index = bookmarkIds.indexOf(bookmark.id);
            if (index > -1) {
                bookmarkIds.splice(index, 1);
                if (bookmarkIds.length === 0) {
                    this.searchIndex.delete(term);
                }
            }
        }
    }

    rebuildSearchIndex() {
        this.searchIndex.clear();
        this.bookmarks.forEach(bookmark => {
            this.updateSearchIndex(bookmark);
        });
    }

    async saveBookmarks() {
        if (window.__TAURI__) {
            await this.saveTauriBookmarks();
        } else {
            await this.saveIndexedDBBookmarks();
        }
    }

    async saveTauriBookmarks() {
        try {
            const bookmarksData = {
                bookmarks: this.bookmarks,
                folders: Array.from(this.folders.entries()),
                tags: Array.from(this.tags.entries()),
                lastUpdated: Date.now()
            };
            
            await window.__TAURI__.invoke('save_browser_bookmarks', { bookmarksData });
        } catch (error) {
            console.error('Error al guardar marcadores:', error);
        }
    }

    async saveIndexedDBBookmarks() {
        if (!this.db) return;
        
        const transaction = this.db.transaction(['bookmarks', 'folders', 'tags'], 'readwrite');
        
        // Limpiar y guardar marcadores
        const bookmarksStore = transaction.objectStore('bookmarks');
        await bookmarksStore.clear();
        this.bookmarks.forEach(bookmark => bookmarksStore.add(bookmark));
        
        // Limpiar y guardar carpetas
        const foldersStore = transaction.objectStore('folders');
        await foldersStore.clear();
        this.folders.forEach(folder => foldersStore.add(folder));
        
        // Limpiar y guardar tags
        const tagsStore = transaction.objectStore('tags');
        await tagsStore.clear();
        this.tags.forEach(tag => tagsStore.add(tag));
    }

    getStats() {
        return {
            totalBookmarks: this.bookmarks.length,
            totalFolders: this.folders.size,
            totalTags: this.tags.size,
            bookmarksBarItems: this.folders.get('bookmarks-bar')?.children.length || 0
        };
    }
}

// Exportar para uso global
window.AdvancedBookmarks = AdvancedBookmarks;
