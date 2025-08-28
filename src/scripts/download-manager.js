/**
 * Download Manager
 * Real download functionality with progress tracking, pause/resume, and file management
 */

class DownloadManager {
    constructor(browser) {
        this.browser = browser;
        this.downloads = new Map();
        this.downloadCounter = 0;
        this.isNativeApp = window.__TAURI__ !== undefined;
        this.downloadDirectory = '';
        this.maxConcurrentDownloads = 3;
        this.activeDownloads = 0;
        this.downloadQueue = [];
    }

    async init() {
        console.log('📥 Inicializando Download Manager...');
        
        await this.initializeDownloadDirectory();
        this.setupDownloadInterception();
        this.setupEventListeners();
        
        console.log('✅ Download Manager iniciado');
    }

    async initializeDownloadDirectory() {
        try {
            if (this.isNativeApp) {
                // Usar directorio de descargas del sistema
                this.downloadDirectory = await window.__TAURI__.path.downloadDir();
            } else {
                // Para modo web, usar Downloads API si está disponible
                this.downloadDirectory = 'Downloads';
            }
        } catch (error) {
            console.error('Error inicializando directorio de descargas:', error);
            this.downloadDirectory = 'Downloads';
        }
    }

    setupDownloadInterception() {
        // Interceptar descargas en el WebView
        if (this.browser.webviewFrame) {
            this.interceptWebViewDownloads();
        }
        
        // Interceptar enlaces de descarga
        document.addEventListener('click', (e) => {
            if (e.target.tagName === 'A' && e.target.hasAttribute('download')) {
                e.preventDefault();
                this.startDownload(e.target.href, e.target.download);
            }
        });
    }

    interceptWebViewDownloads() {
        // Interceptar descargas en el iframe del navegador
        try {
            const webviewFrame = this.browser.webviewFrame;
            if (webviewFrame && webviewFrame.contentWindow) {
                webviewFrame.contentWindow.addEventListener('beforeunload', (e) => {
                    // Detectar intentos de descarga
                    this.checkForDownloads();
                });
            }
        } catch (error) {
            console.warn('No se pudo interceptar descargas del WebView:', error);
        }
    }

    setupEventListeners() {
        // Escuchar eventos de descarga del sistema
        if (this.isNativeApp) {
            this.setupNativeDownloadEvents();
        }
    }

    setupNativeDownloadEvents() {
        // Configurar listeners para descargas nativas
        if (window.__TAURI__) {
            window.__TAURI__.event.listen('download-started', (event) => {
                this.handleNativeDownloadStarted(event.payload);
            });
            
            window.__TAURI__.event.listen('download-progress', (event) => {
                this.handleNativeDownloadProgress(event.payload);
            });
            
            window.__TAURI__.event.listen('download-completed', (event) => {
                this.handleNativeDownloadCompleted(event.payload);
            });
            
            window.__TAURI__.event.listen('download-error', (event) => {
                this.handleNativeDownloadError(event.payload);
            });
        }
    }

    async startDownload(url, filename = null, options = {}) {
        try {
            this.downloadCounter++;
            const downloadId = `download-${this.downloadCounter}`;
            
            // Extraer nombre de archivo de la URL si no se proporciona
            if (!filename) {
                filename = this.extractFilenameFromUrl(url);
            }
            
            const download = {
                id: downloadId,
                url: url,
                filename: filename,
                originalFilename: filename,
                status: 'pending',
                progress: 0,
                totalSize: 0,
                downloadedSize: 0,
                speed: 0,
                timeRemaining: 0,
                startTime: Date.now(),
                endTime: null,
                error: null,
                paused: false,
                cancelled: false,
                filePath: '',
                mimeType: '',
                ...options
            };
            
            this.downloads.set(downloadId, download);
            
            // Agregar a la cola si hay demasiadas descargas activas
            if (this.activeDownloads >= this.maxConcurrentDownloads) {
                this.downloadQueue.push(downloadId);
                download.status = 'queued';
                this.browser.updateStatus(`📥 Descarga en cola: ${filename}`);
            } else {
                await this.executeDownload(downloadId);
            }
            
            this.updateDownloadsUI();
            return downloadId;
            
        } catch (error) {
            console.error('Error iniciando descarga:', error);
            this.browser.updateStatus(`❌ Error iniciando descarga: ${error.message}`);
            throw error;
        }
    }

    async executeDownload(downloadId) {
        const download = this.downloads.get(downloadId);
        if (!download) return;
        
        try {
            download.status = 'downloading';
            this.activeDownloads++;
            
            if (this.isNativeApp) {
                await this.executeNativeDownload(download);
            } else {
                await this.executeWebDownload(download);
            }
            
        } catch (error) {
            download.status = 'error';
            download.error = error.message;
            this.browser.updateStatus(`❌ Error en descarga: ${download.filename}`);
        } finally {
            this.activeDownloads--;
            this.processDownloadQueue();
        }
    }

    async executeNativeDownload(download) {
        try {
            const filePath = `${this.downloadDirectory}/${download.filename}`;
            download.filePath = filePath;
            
            // Iniciar descarga nativa usando Tauri
            await window.__TAURI__.invoke('start_download', {
                url: download.url,
                filePath: filePath,
                downloadId: download.id
            });
            
        } catch (error) {
            throw new Error(`Native download failed: ${error.message}`);
        }
    }

    async executeWebDownload(download) {
        try {
            const response = await fetch(download.url);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            // Obtener información del archivo
            download.totalSize = parseInt(response.headers.get('content-length') || '0');
            download.mimeType = response.headers.get('content-type') || 'application/octet-stream';
            
            // Leer el stream de datos
            const reader = response.body.getReader();
            const chunks = [];
            let downloadedSize = 0;
            
            while (true) {
                const { done, value } = await reader.read();
                
                if (done) break;
                
                if (download.cancelled) {
                    throw new Error('Download cancelled');
                }
                
                if (download.paused) {
                    // Esperar hasta que se reanude
                    await this.waitForResume(download);
                }
                
                chunks.push(value);
                downloadedSize += value.length;
                
                // Actualizar progreso
                this.updateDownloadProgress(download, downloadedSize);
            }
            
            // Crear blob y descargar
            const blob = new Blob(chunks, { type: download.mimeType });
            await this.saveWebDownload(download, blob);
            
        } catch (error) {
            throw new Error(`Web download failed: ${error.message}`);
        }
    }

    async saveWebDownload(download, blob) {
        try {
            // Usar File System Access API si está disponible
            if ('showSaveFilePicker' in window) {
                const fileHandle = await window.showSaveFilePicker({
                    suggestedName: download.filename,
                    types: [{
                        description: 'Downloaded file',
                        accept: { [download.mimeType]: [this.getFileExtension(download.filename)] }
                    }]
                });
                
                const writable = await fileHandle.createWritable();
                await writable.write(blob);
                await writable.close();
                
                download.filePath = fileHandle.name;
            } else {
                // Fallback: usar descarga tradicional del navegador
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = download.filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                
                download.filePath = download.filename;
            }
            
            download.status = 'completed';
            download.endTime = Date.now();
            download.progress = 100;
            
            this.browser.updateStatus(`✅ Descarga completada: ${download.filename}`);
            
        } catch (error) {
            throw new Error(`Save failed: ${error.message}`);
        }
    }

    updateDownloadProgress(download, downloadedSize) {
        download.downloadedSize = downloadedSize;
        
        if (download.totalSize > 0) {
            download.progress = (downloadedSize / download.totalSize) * 100;
        }
        
        // Calcular velocidad
        const elapsed = (Date.now() - download.startTime) / 1000;
        download.speed = downloadedSize / elapsed;
        
        // Calcular tiempo restante
        if (download.speed > 0 && download.totalSize > 0) {
            const remaining = (download.totalSize - downloadedSize) / download.speed;
            download.timeRemaining = remaining;
        }
        
        this.updateDownloadsUI();
    }

    async waitForResume(download) {
        return new Promise((resolve) => {
            const checkResume = () => {
                if (!download.paused || download.cancelled) {
                    resolve();
                } else {
                    setTimeout(checkResume, 100);
                }
            };
            checkResume();
        });
    }

    pauseDownload(downloadId) {
        const download = this.downloads.get(downloadId);
        if (download && download.status === 'downloading') {
            download.paused = true;
            download.status = 'paused';
            this.browser.updateStatus(`⏸️ Descarga pausada: ${download.filename}`);
            this.updateDownloadsUI();
        }
    }

    resumeDownload(downloadId) {
        const download = this.downloads.get(downloadId);
        if (download && download.status === 'paused') {
            download.paused = false;
            download.status = 'downloading';
            this.browser.updateStatus(`▶️ Descarga reanudada: ${download.filename}`);
            this.updateDownloadsUI();
        }
    }

    cancelDownload(downloadId) {
        const download = this.downloads.get(downloadId);
        if (download) {
            download.cancelled = true;
            download.status = 'cancelled';
            download.endTime = Date.now();
            
            if (this.isNativeApp) {
                // Cancelar descarga nativa
                window.__TAURI__.invoke('cancel_download', { downloadId });
            }
            
            this.browser.updateStatus(`❌ Descarga cancelada: ${download.filename}`);
            this.updateDownloadsUI();
        }
    }

    removeDownload(downloadId) {
        const download = this.downloads.get(downloadId);
        if (download) {
            if (download.status === 'downloading') {
                this.cancelDownload(downloadId);
            }
            
            this.downloads.delete(downloadId);
            this.updateDownloadsUI();
        }
    }

    retryDownload(downloadId) {
        const download = this.downloads.get(downloadId);
        if (download && (download.status === 'error' || download.status === 'cancelled')) {
            download.status = 'pending';
            download.progress = 0;
            download.downloadedSize = 0;
            download.error = null;
            download.cancelled = false;
            download.paused = false;
            download.startTime = Date.now();
            download.endTime = null;
            
            this.executeDownload(downloadId);
        }
    }

    processDownloadQueue() {
        if (this.downloadQueue.length > 0 && this.activeDownloads < this.maxConcurrentDownloads) {
            const nextDownloadId = this.downloadQueue.shift();
            this.executeDownload(nextDownloadId);
        }
    }

    extractFilenameFromUrl(url) {
        try {
            const urlObj = new URL(url);
            const pathname = urlObj.pathname;
            const filename = pathname.split('/').pop();
            
            if (filename && filename.includes('.')) {
                return filename;
            }
            
            // Generar nombre por defecto
            return `download_${Date.now()}.bin`;
        } catch (error) {
            return `download_${Date.now()}.bin`;
        }
    }

    getFileExtension(filename) {
        const parts = filename.split('.');
        return parts.length > 1 ? `.${parts.pop()}` : '';
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    formatSpeed(bytesPerSecond) {
        return this.formatFileSize(bytesPerSecond) + '/s';
    }

    formatTime(seconds) {
        if (seconds < 60) {
            return `${Math.round(seconds)}s`;
        } else if (seconds < 3600) {
            const minutes = Math.floor(seconds / 60);
            const remainingSeconds = Math.round(seconds % 60);
            return `${minutes}m ${remainingSeconds}s`;
        } else {
            const hours = Math.floor(seconds / 3600);
            const minutes = Math.floor((seconds % 3600) / 60);
            return `${hours}h ${minutes}m`;
        }
    }

    // Event handlers para descargas nativas
    handleNativeDownloadStarted(payload) {
        const download = this.downloads.get(payload.downloadId);
        if (download) {
            download.status = 'downloading';
            download.totalSize = payload.totalSize || 0;
            this.updateDownloadsUI();
        }
    }

    handleNativeDownloadProgress(payload) {
        const download = this.downloads.get(payload.downloadId);
        if (download) {
            this.updateDownloadProgress(download, payload.downloadedSize);
        }
    }

    handleNativeDownloadCompleted(payload) {
        const download = this.downloads.get(payload.downloadId);
        if (download) {
            download.status = 'completed';
            download.progress = 100;
            download.endTime = Date.now();
            download.filePath = payload.filePath;
            
            this.browser.updateStatus(`✅ Descarga completada: ${download.filename}`);
            this.updateDownloadsUI();
        }
    }

    handleNativeDownloadError(payload) {
        const download = this.downloads.get(payload.downloadId);
        if (download) {
            download.status = 'error';
            download.error = payload.error;
            download.endTime = Date.now();
            
            this.browser.updateStatus(`❌ Error en descarga: ${download.filename}`);
            this.updateDownloadsUI();
        }
    }

    updateDownloadsUI() {
        // Actualizar UI de descargas
        if (this.browser.sidebar && this.browser.sidebarType === 'downloads') {
            this.renderDownloadsList();
        }
        
        // Actualizar badge de descargas
        this.updateDownloadsBadge();
    }

    renderDownloadsList() {
        const sidebarContent = document.getElementById('sidebarContent');
        if (!sidebarContent) return;
        
        const downloads = Array.from(this.downloads.values()).reverse();
        
        sidebarContent.innerHTML = `
            <div class="downloads-header">
                <h3>📥 Descargas</h3>
                <div class="downloads-stats">
                    <span>Total: ${downloads.length}</span>
                    <span>Activas: ${this.activeDownloads}</span>
                    <span>En cola: ${this.downloadQueue.length}</span>
                </div>
            </div>
            <div class="downloads-list">
                ${downloads.map(download => this.renderDownloadItem(download)).join('')}
            </div>
        `;
        
        // Agregar event listeners
        this.setupDownloadItemListeners();
    }

    renderDownloadItem(download) {
        const statusIcon = {
            'pending': '⏳',
            'queued': '📋',
            'downloading': '📥',
            'paused': '⏸️',
            'completed': '✅',
            'error': '❌',
            'cancelled': '🚫'
        };
        
        const progressBar = download.totalSize > 0 ? 
            `<div class="progress-bar">
                <div class="progress-fill" style="width: ${download.progress}%"></div>
            </div>` : '';
        
        const sizeInfo = download.totalSize > 0 ? 
            `${this.formatFileSize(download.downloadedSize)} / ${this.formatFileSize(download.totalSize)}` :
            this.formatFileSize(download.downloadedSize);
        
        const speedInfo = download.status === 'downloading' && download.speed > 0 ?
            `${this.formatSpeed(download.speed)} - ${this.formatTime(download.timeRemaining)} restante` : '';
        
        return `
            <div class="download-item" data-download-id="${download.id}">
                <div class="download-icon">${statusIcon[download.status]}</div>
                <div class="download-info">
                    <div class="download-filename" title="${download.filename}">${download.filename}</div>
                    <div class="download-details">
                        <span class="download-size">${sizeInfo}</span>
                        ${speedInfo ? `<span class="download-speed">${speedInfo}</span>` : ''}
                        ${download.error ? `<span class="download-error">${download.error}</span>` : ''}
                    </div>
                    ${progressBar}
                </div>
                <div class="download-actions">
                    ${this.renderDownloadActions(download)}
                </div>
            </div>
        `;
    }

    renderDownloadActions(download) {
        const actions = [];
        
        switch (download.status) {
            case 'downloading':
                actions.push('<button class="download-action pause-btn" title="Pausar">⏸️</button>');
                actions.push('<button class="download-action cancel-btn" title="Cancelar">❌</button>');
                break;
            case 'paused':
                actions.push('<button class="download-action resume-btn" title="Reanudar">▶️</button>');
                actions.push('<button class="download-action cancel-btn" title="Cancelar">❌</button>');
                break;
            case 'error':
            case 'cancelled':
                actions.push('<button class="download-action retry-btn" title="Reintentar">🔄</button>');
                actions.push('<button class="download-action remove-btn" title="Eliminar">🗑️</button>');
                break;
            case 'completed':
                if (this.isNativeApp) {
                    actions.push('<button class="download-action open-btn" title="Abrir archivo">📂</button>');
                    actions.push('<button class="download-action show-btn" title="Mostrar en carpeta">👁️</button>');
                }
                actions.push('<button class="download-action remove-btn" title="Eliminar de la lista">🗑️</button>');
                break;
            default:
                actions.push('<button class="download-action remove-btn" title="Eliminar">🗑️</button>');
        }
        
        return actions.join('');
    }

    setupDownloadItemListeners() {
        document.querySelectorAll('.download-item').forEach(item => {
            const downloadId = item.dataset.downloadId;
            
            // Pausar
            const pauseBtn = item.querySelector('.pause-btn');
            if (pauseBtn) {
                pauseBtn.addEventListener('click', () => this.pauseDownload(downloadId));
            }
            
            // Reanudar
            const resumeBtn = item.querySelector('.resume-btn');
            if (resumeBtn) {
                resumeBtn.addEventListener('click', () => this.resumeDownload(downloadId));
            }
            
            // Cancelar
            const cancelBtn = item.querySelector('.cancel-btn');
            if (cancelBtn) {
                cancelBtn.addEventListener('click', () => this.cancelDownload(downloadId));
            }
            
            // Reintentar
            const retryBtn = item.querySelector('.retry-btn');
            if (retryBtn) {
                retryBtn.addEventListener('click', () => this.retryDownload(downloadId));
            }
            
            // Eliminar
            const removeBtn = item.querySelector('.remove-btn');
            if (removeBtn) {
                removeBtn.addEventListener('click', () => this.removeDownload(downloadId));
            }
            
            // Abrir archivo
            const openBtn = item.querySelector('.open-btn');
            if (openBtn) {
                openBtn.addEventListener('click', () => this.openDownloadedFile(downloadId));
            }
            
            // Mostrar en carpeta
            const showBtn = item.querySelector('.show-btn');
            if (showBtn) {
                showBtn.addEventListener('click', () => this.showDownloadedFile(downloadId));
            }
        });
    }

    async openDownloadedFile(downloadId) {
        const download = this.downloads.get(downloadId);
        if (download && download.filePath && this.isNativeApp) {
            try {
                await window.__TAURI__.shell.open(download.filePath);
            } catch (error) {
                this.browser.updateStatus(`❌ Error abriendo archivo: ${error.message}`);
            }
        }
    }

    async showDownloadedFile(downloadId) {
        const download = this.downloads.get(downloadId);
        if (download && download.filePath && this.isNativeApp) {
            try {
                await window.__TAURI__.shell.open(this.downloadDirectory);
            } catch (error) {
                this.browser.updateStatus(`❌ Error mostrando carpeta: ${error.message}`);
            }
        }
    }

    updateDownloadsBadge() {
        const badge = document.getElementById('downloadsBadge');
        if (badge) {
            const activeCount = Array.from(this.downloads.values())
                .filter(d => d.status === 'downloading' || d.status === 'pending').length;
            
            badge.textContent = activeCount;
            badge.style.display = activeCount > 0 ? 'inline' : 'none';
        }
    }

    clearCompletedDownloads() {
        const completedDownloads = Array.from(this.downloads.entries())
            .filter(([id, download]) => download.status === 'completed');
        
        completedDownloads.forEach(([id]) => {
            this.downloads.delete(id);
        });
        
        this.updateDownloadsUI();
        this.browser.updateStatus(`🧹 ${completedDownloads.length} descargas completadas eliminadas`);
    }

    getDownloadStats() {
        const downloads = Array.from(this.downloads.values());
        
        return {
            total: downloads.length,
            active: downloads.filter(d => d.status === 'downloading').length,
            completed: downloads.filter(d => d.status === 'completed').length,
            failed: downloads.filter(d => d.status === 'error').length,
            paused: downloads.filter(d => d.status === 'paused').length,
            queued: this.downloadQueue.length,
            totalDownloaded: downloads.reduce((sum, d) => sum + d.downloadedSize, 0)
        };
    }
}

// Export for global use
window.DownloadManager = DownloadManager;
