/**
 * Sistema de Navegación Avanzado
 * Funcionalidades completas de navegación como Chrome/Opera/Brave
 */

class AdvancedNavigationSystem {
    constructor(browser) {
        this.browser = browser;
        this.history = new AdvancedHistory();
        this.bookmarks = new AdvancedBookmarks();
        this.downloads = new AdvancedDownloads();
        this.suggestions = new SmartSuggestions();
        this.addressBarController = new AddressBarController();
        
        this.init();
    }

    async init() {
        console.log('🧭 Inicializando Sistema de Navegación Avanzado...');
        
        await this.history.init();
        await this.bookmarks.init();
        await this.downloads.init();
        await this.suggestions.init();
        
        this.setupAdvancedAddressBar();
        this.setupNavigationShortcuts();
        this.setupContextMenus();
        
        console.log('✅ Sistema de Navegación Avanzado iniciado');
    }

    setupAdvancedAddressBar() {
        const addressBar = document.getElementById('addressBar');
        
        // Autocompletado inteligente
        addressBar.addEventListener('input', (e) => {
            this.handleAddressBarInput(e.target.value);
        });
        
        // Navegación con Enter
        addressBar.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.navigateFromAddressBar(e.target.value);
            } else if (e.key === 'Tab') {
                e.preventDefault();
                this.selectFirstSuggestion();
            }
        });
        
        // Focus y blur effects
        addressBar.addEventListener('focus', () => {
            this.showSuggestions();
        });
        
        addressBar.addEventListener('blur', () => {
            setTimeout(() => this.hideSuggestions(), 150);
        });
    }

    async handleAddressBarInput(input) {
        if (input.length < 2) {
            this.hideSuggestions();
            return;
        }
        
        const suggestions = await this.suggestions.getSuggestions(input);
        this.displaySuggestions(suggestions);
    }

    displaySuggestions(suggestions) {
        let suggestionsContainer = document.getElementById('addressBarSuggestions');
        
        if (!suggestionsContainer) {
            suggestionsContainer = document.createElement('div');
            suggestionsContainer.id = 'addressBarSuggestions';
            suggestionsContainer.className = 'address-bar-suggestions';
            document.querySelector('.address-bar-container').appendChild(suggestionsContainer);
        }
        
        suggestionsContainer.innerHTML = '';
        
        suggestions.forEach((suggestion, index) => {
            const suggestionElement = document.createElement('div');
            suggestionElement.className = 'suggestion-item';
            suggestionElement.innerHTML = `
                <div class="suggestion-icon">${this.getSuggestionIcon(suggestion.type)}</div>
                <div class="suggestion-content">
                    <div class="suggestion-title">${this.highlightMatch(suggestion.title, suggestion.query)}</div>
                    <div class="suggestion-url">${suggestion.url}</div>
                </div>
                <div class="suggestion-type">${suggestion.type}</div>
            `;
            
            suggestionElement.addEventListener('click', () => {
                this.navigateFromSuggestion(suggestion);
            });
            
            suggestionsContainer.appendChild(suggestionElement);
        });
        
        suggestionsContainer.style.display = suggestions.length > 0 ? 'block' : 'none';
    }

    getSuggestionIcon(type) {
        const icons = {
            'history': '🕒',
            'bookmark': '⭐',
            'search': '🔍',
            'url': '🌐',
            'local': '🏠'
        };
        return icons[type] || '🌐';
    }

    highlightMatch(text, query) {
        if (!query) return text;
        const regex = new RegExp(`(${query})`, 'gi');
        return text.replace(regex, '<mark>$1</mark>');
    }

    async navigateFromAddressBar(input) {
        // Detectar tipo de entrada
        if (this.isURL(input)) {
            await this.browser.navigateToUrl(input);
        } else if (this.isLocalPath(input)) {
            await this.browser.navigateToUrl(`file://${input}`);
        } else {
            // Buscar en historial y marcadores primero
            const directMatch = await this.findDirectMatch(input);
            if (directMatch) {
                await this.browser.navigateToUrl(directMatch.url);
            } else {
                // Buscar en motor de búsqueda por defecto
                const searchUrl = this.buildSearchUrl(input);
                await this.browser.navigateToUrl(searchUrl);
            }
        }
        
        this.hideSuggestions();
    }

    isURL(input) {
        const urlPatterns = [
            /^https?:\/\//,
            /^localhost/,
            /^127\.0\.0\.1/,
            /^192\.168\./,
            /^10\./,
            /^\w+\.\w+/
        ];
        return urlPatterns.some(pattern => pattern.test(input));
    }

    isLocalPath(input) {
        return input.includes('\\') || input.includes('/') || input.endsWith('.html') || input.endsWith('.htm');
    }

    async findDirectMatch(query) {
        // Buscar en marcadores
        const bookmarkMatch = await this.bookmarks.search(query);
        if (bookmarkMatch.length > 0) {
            return bookmarkMatch[0];
        }
        
        // Buscar en historial
        const historyMatch = await this.history.search(query);
        if (historyMatch.length > 0) {
            return historyMatch[0];
        }
        
        return null;
    }

    buildSearchUrl(query) {
        // Para desarrollo local, usar DuckDuckGo como motor por defecto
        return `https://duckduckgo.com/?q=${encodeURIComponent(query)}`;
    }

    setupNavigationShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+D - Agregar marcador
            if (e.ctrlKey && e.key === 'd') {
                e.preventDefault();
                this.addCurrentPageToBookmarks();
            }
            
            // Ctrl+Shift+Delete - Limpiar datos de navegación
            if (e.ctrlKey && e.shiftKey && e.key === 'Delete') {
                e.preventDefault();
                this.showClearDataDialog();
            }
            
            // Ctrl+Y - Historial
            if (e.ctrlKey && e.key === 'y') {
                e.preventDefault();
                this.browser.toggleHistory();
            }
            
            // F5 - Recargar
            if (e.key === 'F5') {
                e.preventDefault();
                this.browser.refresh();
            }
            
            // Ctrl+F5 - Recargar forzado
            if (e.ctrlKey && e.key === 'F5') {
                e.preventDefault();
                this.browser.hardRefresh();
            }
        });
    }

    setupContextMenus() {
        // Context menu para links
        document.addEventListener('contextmenu', (e) => {
            const link = e.target.closest('a');
            if (link) {
                e.preventDefault();
                this.showLinkContextMenu(e, link);
            }
        });
        
        // Context menu para imágenes
        document.addEventListener('contextmenu', (e) => {
            if (e.target.tagName === 'IMG') {
                e.preventDefault();
                this.showImageContextMenu(e, e.target);
            }
        });
    }

    showLinkContextMenu(event, link) {
        const contextMenu = document.createElement('div');
        contextMenu.className = 'context-menu';
        contextMenu.innerHTML = `
            <div class="context-menu-item" data-action="open">Abrir enlace</div>
            <div class="context-menu-item" data-action="open-new-tab">Abrir en nueva pestaña</div>
            <div class="context-menu-item" data-action="copy-link">Copiar enlace</div>
            <div class="context-menu-item" data-action="bookmark-link">Agregar a marcadores</div>
        `;
        
        contextMenu.style.left = event.pageX + 'px';
        contextMenu.style.top = event.pageY + 'px';
        
        document.body.appendChild(contextMenu);
        
        contextMenu.addEventListener('click', (e) => {
            const action = e.target.dataset.action;
            this.handleLinkContextAction(action, link);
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

    async handleLinkContextAction(action, link) {
        const url = link.href;
        
        switch (action) {
            case 'open':
                await this.browser.navigateToUrl(url);
                break;
            case 'open-new-tab':
                await this.browser.createNewTab(url);
                break;
            case 'copy-link':
                await this.copyToClipboard(url);
                this.browser.updateStatus('Enlace copiado al portapapeles');
                break;
            case 'bookmark-link':
                await this.bookmarks.add({
                    title: link.textContent || 'Enlace',
                    url: url,
                    folder: 'Enlaces guardados'
                });
                this.browser.updateStatus('Enlace agregado a marcadores');
                break;
        }
    }

    async copyToClipboard(text) {
        if (window.__TAURI__) {
            await window.__TAURI__.clipboard.writeText(text);
        } else {
            await navigator.clipboard.writeText(text);
        }
    }

    async addCurrentPageToBookmarks() {
        const activeTab = this.browser.tabs.get(this.browser.activeTabId);
        if (activeTab && activeTab.url !== 'welcome') {
            await this.bookmarks.add({
                title: activeTab.title,
                url: activeTab.url,
                folder: 'Marcadores'
            });
            this.browser.updateStatus('Página agregada a marcadores');
        }
    }

    showClearDataDialog() {
        const dialog = document.createElement('div');
        dialog.className = 'clear-data-dialog';
        dialog.innerHTML = `
            <div class="dialog-overlay">
                <div class="dialog-content">
                    <h3>Limpiar datos de navegación</h3>
                    <div class="clear-options">
                        <label><input type="checkbox" id="clearHistory" checked> Historial de navegación</label>
                        <label><input type="checkbox" id="clearCookies" checked> Cookies y datos de sitios</label>
                        <label><input type="checkbox" id="clearCache" checked> Imágenes y archivos en caché</label>
                        <label><input type="checkbox" id="clearDownloads"> Historial de descargas</label>
                        <label><input type="checkbox" id="clearPasswords"> Contraseñas guardadas</label>
                    </div>
                    <div class="time-range">
                        <label>Intervalo de tiempo:</label>
                        <select id="timeRange">
                            <option value="hour">Última hora</option>
                            <option value="day">Último día</option>
                            <option value="week">Última semana</option>
                            <option value="month">Último mes</option>
                            <option value="all" selected>Todo el tiempo</option>
                        </select>
                    </div>
                    <div class="dialog-buttons">
                        <button class="btn-cancel">Cancelar</button>
                        <button class="btn-clear">Limpiar datos</button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(dialog);
        
        dialog.querySelector('.btn-cancel').addEventListener('click', () => {
            document.body.removeChild(dialog);
        });
        
        dialog.querySelector('.btn-clear').addEventListener('click', async () => {
            await this.clearBrowsingData(dialog);
            document.body.removeChild(dialog);
        });
    }

    async clearBrowsingData(dialog) {
        const options = {
            history: dialog.querySelector('#clearHistory').checked,
            cookies: dialog.querySelector('#clearCookies').checked,
            cache: dialog.querySelector('#clearCache').checked,
            downloads: dialog.querySelector('#clearDownloads').checked,
            passwords: dialog.querySelector('#clearPasswords').checked,
            timeRange: dialog.querySelector('#timeRange').value
        };
        
        let clearedItems = [];
        
        if (options.history) {
            await this.history.clear(options.timeRange);
            clearedItems.push('historial');
        }
        
        if (options.downloads) {
            await this.downloads.clear(options.timeRange);
            clearedItems.push('descargas');
        }
        
        if (options.cache) {
            await this.clearCache();
            clearedItems.push('caché');
        }
        
        this.browser.updateStatus(`Datos limpiados: ${clearedItems.join(', ')}`);
    }

    async clearCache() {
        // Limpiar caché del navegador
        if ('caches' in window) {
            const cacheNames = await caches.keys();
            await Promise.all(
                cacheNames.map(cacheName => caches.delete(cacheName))
            );
        }
    }

    hideSuggestions() {
        const suggestionsContainer = document.getElementById('addressBarSuggestions');
        if (suggestionsContainer) {
            suggestionsContainer.style.display = 'none';
        }
    }

    showSuggestions() {
        const suggestionsContainer = document.getElementById('addressBarSuggestions');
        if (suggestionsContainer && suggestionsContainer.children.length > 0) {
            suggestionsContainer.style.display = 'block';
        }
    }

    selectFirstSuggestion() {
        const suggestionsContainer = document.getElementById('addressBarSuggestions');
        if (suggestionsContainer) {
            const firstSuggestion = suggestionsContainer.querySelector('.suggestion-item');
            if (firstSuggestion) {
                firstSuggestion.click();
            }
        }
    }
}

/**
 * Sistema de Descargas Avanzado
 */
class AdvancedDownloads {
    constructor() {
        this.downloads = [];
        this.activeDownloads = new Map();
        this.maxConcurrentDownloads = 3;
        this.downloadQueue = [];
        this.dbName = 'BrowserDownloads';
        this.db = null;
    }

    async init() {
        console.log('📥 Inicializando Sistema de Descargas Avanzado...');

        if (window.__TAURI__) {
            await this.initTauriStorage();
        } else {
            await this.initIndexedDB();
        }

        await this.loadDownloads();
        this.setupDownloadInterception();

        console.log('✅ Sistema de Descargas Avanzado iniciado');
    }

    async initTauriStorage() {
        try {
            const downloadsData = await window.__TAURI__.invoke('load_browser_downloads');
            if (downloadsData) {
                this.downloads = downloadsData.downloads || [];
            }
        } catch (error) {
            console.log('Creando nuevo archivo de descargas...');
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
                const store = db.createObjectStore('downloads', { keyPath: 'id', autoIncrement: true });
                store.createIndex('url', 'url', { unique: false });
                store.createIndex('filename', 'filename', { unique: false });
                store.createIndex('status', 'status', { unique: false });
                store.createIndex('startTime', 'startTime', { unique: false });
            };
        });
    }

    async loadDownloads() {
        if (window.__TAURI__) {
            return; // Ya cargado en initTauriStorage
        }

        if (!this.db) return;

        const transaction = this.db.transaction(['downloads'], 'readonly');
        const store = transaction.objectStore('downloads');
        const request = store.getAll();

        request.onsuccess = () => {
            this.downloads = request.result.sort((a, b) => b.startTime - a.startTime);
        };
    }

    setupDownloadInterception() {
        // Interceptar clicks en enlaces de descarga
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a');
            if (link && this.isDownloadLink(link)) {
                e.preventDefault();
                this.startDownload(link.href, link.download || this.getFilenameFromUrl(link.href));
            }
        });

        // Interceptar descargas programáticas
        const originalOpen = window.open;
        window.open = (url, target, features) => {
            if (this.isDownloadUrl(url)) {
                this.startDownload(url);
                return null;
            }
            return originalOpen.call(window, url, target, features);
        };
    }

    isDownloadLink(link) {
        const downloadExtensions = ['.pdf', '.zip', '.rar', '.exe', '.msi', '.dmg', '.deb', '.rpm',
                                   '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.mp3', '.mp4',
                                   '.avi', '.mov', '.jpg', '.png', '.gif', '.svg'];

        return link.hasAttribute('download') ||
               downloadExtensions.some(ext => link.href.toLowerCase().includes(ext));
    }

    isDownloadUrl(url) {
        return url && (url.includes('download') || this.getFilenameFromUrl(url).includes('.'));
    }

    getFilenameFromUrl(url) {
        try {
            const urlObj = new URL(url);
            const pathname = urlObj.pathname;
            return pathname.split('/').pop() || 'download';
        } catch {
            return 'download';
        }
    }

    async startDownload(url, filename = null) {
        const download = {
            id: this.generateDownloadId(),
            url,
            filename: filename || this.getFilenameFromUrl(url),
            status: 'pending', // pending, downloading, completed, failed, cancelled
            progress: 0,
            totalBytes: 0,
            downloadedBytes: 0,
            speed: 0,
            startTime: Date.now(),
            endTime: null,
            error: null,
            path: null
        };

        this.downloads.unshift(download);
        await this.saveDownloads();

        // Agregar a cola de descargas
        if (this.activeDownloads.size < this.maxConcurrentDownloads) {
            await this.processDownload(download);
        } else {
            this.downloadQueue.push(download);
        }

        return download;
    }

    async processDownload(download) {
        this.activeDownloads.set(download.id, download);
        download.status = 'downloading';

        try {
            if (window.__TAURI__) {
                await this.downloadWithTauri(download);
            } else {
                await this.downloadWithFetch(download);
            }
        } catch (error) {
            download.status = 'failed';
            download.error = error.message;
            download.endTime = Date.now();
        }

        this.activeDownloads.delete(download.id);
        await this.saveDownloads();

        // Procesar siguiente descarga en cola
        if (this.downloadQueue.length > 0) {
            const nextDownload = this.downloadQueue.shift();
            await this.processDownload(nextDownload);
        }
    }

    async downloadWithTauri(download) {
        // Usar API de Tauri para descargas
        const result = await window.__TAURI__.invoke('download_file', {
            url: download.url,
            filename: download.filename
        });

        download.status = 'completed';
        download.path = result.path;
        download.totalBytes = result.size;
        download.downloadedBytes = result.size;
        download.progress = 100;
        download.endTime = Date.now();
    }

    async downloadWithFetch(download) {
        const response = await fetch(download.url);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const contentLength = response.headers.get('content-length');
        download.totalBytes = contentLength ? parseInt(contentLength) : 0;

        const reader = response.body.getReader();
        const chunks = [];
        let downloadedBytes = 0;
        const startTime = Date.now();

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            chunks.push(value);
            downloadedBytes += value.length;
            download.downloadedBytes = downloadedBytes;

            if (download.totalBytes > 0) {
                download.progress = (downloadedBytes / download.totalBytes) * 100;
            }

            // Calcular velocidad
            const elapsed = (Date.now() - startTime) / 1000;
            download.speed = downloadedBytes / elapsed;

            // Verificar si fue cancelada
            if (download.status === 'cancelled') {
                throw new Error('Descarga cancelada por el usuario');
            }
        }

        // Crear blob y descargar
        const blob = new Blob(chunks);
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = download.filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        download.status = 'completed';
        download.progress = 100;
        download.endTime = Date.now();
    }

    async cancelDownload(downloadId) {
        const download = this.downloads.find(d => d.id === downloadId);
        if (!download) return false;

        if (download.status === 'downloading') {
            download.status = 'cancelled';
            download.endTime = Date.now();
            this.activeDownloads.delete(downloadId);
        } else if (download.status === 'pending') {
            download.status = 'cancelled';
            download.endTime = Date.now();
            this.downloadQueue = this.downloadQueue.filter(d => d.id !== downloadId);
        }

        await this.saveDownloads();
        return true;
    }

    async retryDownload(downloadId) {
        const download = this.downloads.find(d => d.id === downloadId);
        if (!download || download.status === 'downloading') return false;

        download.status = 'pending';
        download.progress = 0;
        download.downloadedBytes = 0;
        download.error = null;
        download.startTime = Date.now();
        download.endTime = null;

        if (this.activeDownloads.size < this.maxConcurrentDownloads) {
            await this.processDownload(download);
        } else {
            this.downloadQueue.push(download);
        }

        return true;
    }

    async deleteDownload(downloadId) {
        const index = this.downloads.findIndex(d => d.id === downloadId);
        if (index === -1) return false;

        const download = this.downloads[index];

        // Cancelar si está activa
        if (download.status === 'downloading') {
            await this.cancelDownload(downloadId);
        }

        this.downloads.splice(index, 1);
        await this.saveDownloads();
        return true;
    }

    async clear(timeRange = 'all') {
        let cutoffTime = 0;

        switch (timeRange) {
            case 'hour':
                cutoffTime = Date.now() - (60 * 60 * 1000);
                break;
            case 'day':
                cutoffTime = Date.now() - (24 * 60 * 60 * 1000);
                break;
            case 'week':
                cutoffTime = Date.now() - (7 * 24 * 60 * 60 * 1000);
                break;
            case 'month':
                cutoffTime = Date.now() - (30 * 24 * 60 * 60 * 1000);
                break;
            case 'all':
            default:
                cutoffTime = 0;
                break;
        }

        if (cutoffTime === 0) {
            this.downloads = this.downloads.filter(d => d.status === 'downloading');
        } else {
            this.downloads = this.downloads.filter(d =>
                d.startTime >= cutoffTime || d.status === 'downloading'
            );
        }

        await this.saveDownloads();
    }

    generateDownloadId() {
        return 'download_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    async saveDownloads() {
        if (window.__TAURI__) {
            await this.saveTauriDownloads();
        } else {
            await this.saveIndexedDBDownloads();
        }
    }

    async saveTauriDownloads() {
        try {
            const downloadsData = {
                downloads: this.downloads,
                lastUpdated: Date.now()
            };

            await window.__TAURI__.invoke('save_browser_downloads', { downloadsData });
        } catch (error) {
            console.error('Error al guardar descargas:', error);
        }
    }

    async saveIndexedDBDownloads() {
        if (!this.db) return;

        const transaction = this.db.transaction(['downloads'], 'readwrite');
        const store = transaction.objectStore('downloads');

        await store.clear();
        this.downloads.forEach(download => store.add(download));
    }

    getStats() {
        const completed = this.downloads.filter(d => d.status === 'completed').length;
        const failed = this.downloads.filter(d => d.status === 'failed').length;
        const active = this.activeDownloads.size;
        const totalSize = this.downloads
            .filter(d => d.status === 'completed')
            .reduce((sum, d) => sum + d.totalBytes, 0);

        return {
            total: this.downloads.length,
            completed,
            failed,
            active,
            queued: this.downloadQueue.length,
            totalSize
        };
    }
}

// Exportar para uso global
window.AdvancedNavigationSystem = AdvancedNavigationSystem;
window.AdvancedDownloads = AdvancedDownloads;
