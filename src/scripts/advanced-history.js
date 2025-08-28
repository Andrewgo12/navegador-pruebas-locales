/**
 * Sistema de Historial Avanzado
 * Funcionalidades completas de historial como Chrome/Opera/Brave
 */

class AdvancedHistory {
    constructor() {
        this.history = [];
        this.visitCounts = new Map();
        this.searchIndex = new Map();
        this.maxEntries = 10000;
        this.dbName = 'BrowserHistory';
        this.db = null;
    }

    async init() {
        console.log('📚 Inicializando Sistema de Historial Avanzado...');
        
        if (window.__TAURI__) {
            await this.initTauriStorage();
        } else {
            await this.initIndexedDB();
        }
        
        await this.loadHistory();
        this.setupPeriodicCleanup();
        
        console.log('✅ Sistema de Historial Avanzado iniciado');
    }

    async initTauriStorage() {
        // Usar sistema de archivos de Tauri para persistencia
        try {
            const historyData = await window.__TAURI__.invoke('load_browser_history');
            if (historyData) {
                this.history = historyData.entries || [];
                this.visitCounts = new Map(historyData.visitCounts || []);
            }
        } catch (error) {
            console.log('Creando nuevo archivo de historial...');
            this.history = [];
            this.visitCounts = new Map();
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
                
                // Store para entradas de historial
                const historyStore = db.createObjectStore('history', { keyPath: 'id', autoIncrement: true });
                historyStore.createIndex('url', 'url', { unique: false });
                historyStore.createIndex('title', 'title', { unique: false });
                historyStore.createIndex('timestamp', 'timestamp', { unique: false });
                historyStore.createIndex('domain', 'domain', { unique: false });
                
                // Store para contadores de visitas
                const visitsStore = db.createObjectStore('visits', { keyPath: 'url' });
                visitsStore.createIndex('count', 'count', { unique: false });
                visitsStore.createIndex('lastVisit', 'lastVisit', { unique: false });
            };
        });
    }

    async loadHistory() {
        if (window.__TAURI__) {
            // Ya cargado en initTauriStorage
            return;
        }
        
        if (!this.db) return;
        
        const transaction = this.db.transaction(['history', 'visits'], 'readonly');
        const historyStore = transaction.objectStore('history');
        const visitsStore = transaction.objectStore('visits');
        
        // Cargar historial
        const historyRequest = historyStore.getAll();
        historyRequest.onsuccess = () => {
            this.history = historyRequest.result.sort((a, b) => b.timestamp - a.timestamp);
        };
        
        // Cargar contadores de visitas
        const visitsRequest = visitsStore.getAll();
        visitsRequest.onsuccess = () => {
            this.visitCounts = new Map(
                visitsRequest.result.map(item => [item.url, item])
            );
        };
    }

    async addEntry(url, title, favicon = null) {
        const now = Date.now();
        const domain = this.extractDomain(url);
        
        const entry = {
            url,
            title: title || url,
            favicon: favicon || this.getDefaultFavicon(domain),
            timestamp: now,
            domain,
            visitTime: now
        };
        
        // Agregar a historial
        this.history.unshift(entry);
        
        // Actualizar contador de visitas
        const visitData = this.visitCounts.get(url) || { url, count: 0, firstVisit: now, lastVisit: now };
        visitData.count++;
        visitData.lastVisit = now;
        this.visitCounts.set(url, visitData);
        
        // Mantener límite de entradas
        if (this.history.length > this.maxEntries) {
            this.history = this.history.slice(0, this.maxEntries);
        }
        
        // Actualizar índice de búsqueda
        this.updateSearchIndex(entry);
        
        // Persistir cambios
        await this.saveHistory();
        
        return entry;
    }

    extractDomain(url) {
        try {
            const urlObj = new URL(url);
            return urlObj.hostname;
        } catch {
            return 'localhost';
        }
    }

    getDefaultFavicon(domain) {
        if (domain === 'localhost' || domain.startsWith('127.0.0.1') || domain.startsWith('192.168.')) {
            return '🏠';
        }
        return '🌐';
    }

    updateSearchIndex(entry) {
        const searchTerms = [
            ...entry.title.toLowerCase().split(/\s+/),
            ...entry.url.toLowerCase().split(/[\/\.\-_]/),
            entry.domain.toLowerCase()
        ].filter(term => term.length > 2);
        
        searchTerms.forEach(term => {
            if (!this.searchIndex.has(term)) {
                this.searchIndex.set(term, []);
            }
            this.searchIndex.get(term).push(entry);
        });
    }

    async search(query, limit = 10) {
        const searchTerms = query.toLowerCase().split(/\s+/);
        const results = new Map();
        
        searchTerms.forEach(term => {
            // Búsqueda exacta
            if (this.searchIndex.has(term)) {
                this.searchIndex.get(term).forEach(entry => {
                    const score = results.get(entry.url) || 0;
                    results.set(entry.url, score + 2);
                });
            }
            
            // Búsqueda parcial
            for (const [indexTerm, entries] of this.searchIndex) {
                if (indexTerm.includes(term)) {
                    entries.forEach(entry => {
                        const score = results.get(entry.url) || 0;
                        results.set(entry.url, score + 1);
                    });
                }
            }
        });
        
        // Ordenar por relevancia y frecuencia de visitas
        const sortedResults = Array.from(results.entries())
            .map(([url, score]) => {
                const entry = this.history.find(h => h.url === url);
                const visitData = this.visitCounts.get(url) || { count: 1 };
                return {
                    ...entry,
                    searchScore: score + Math.log(visitData.count + 1),
                    visitCount: visitData.count
                };
            })
            .sort((a, b) => b.searchScore - a.searchScore)
            .slice(0, limit);
        
        return sortedResults;
    }

    async getTopSites(limit = 10) {
        const topSites = Array.from(this.visitCounts.values())
            .sort((a, b) => b.count - a.count)
            .slice(0, limit)
            .map(visitData => {
                const entry = this.history.find(h => h.url === visitData.url);
                return {
                    ...entry,
                    visitCount: visitData.count,
                    lastVisit: visitData.lastVisit
                };
            })
            .filter(entry => entry); // Filtrar entradas nulas
        
        return topSites;
    }

    async getHistoryByDate(date) {
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);
        
        return this.history.filter(entry => 
            entry.timestamp >= startOfDay.getTime() && 
            entry.timestamp <= endOfDay.getTime()
        );
    }

    async getHistoryByDomain(domain) {
        return this.history.filter(entry => entry.domain === domain);
    }

    async getRecentHistory(hours = 24) {
        const cutoff = Date.now() - (hours * 60 * 60 * 1000);
        return this.history.filter(entry => entry.timestamp >= cutoff);
    }

    async deleteEntry(url) {
        this.history = this.history.filter(entry => entry.url !== url);
        this.visitCounts.delete(url);
        
        // Limpiar índice de búsqueda
        for (const [term, entries] of this.searchIndex) {
            this.searchIndex.set(term, entries.filter(entry => entry.url !== url));
        }
        
        await this.saveHistory();
    }

    async deleteByDomain(domain) {
        this.history = this.history.filter(entry => entry.domain !== domain);
        
        // Limpiar contadores de visitas
        for (const [url, visitData] of this.visitCounts) {
            if (this.extractDomain(url) === domain) {
                this.visitCounts.delete(url);
            }
        }
        
        // Limpiar índice de búsqueda
        for (const [term, entries] of this.searchIndex) {
            this.searchIndex.set(term, entries.filter(entry => entry.domain !== domain));
        }
        
        await this.saveHistory();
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
            // Limpiar todo
            this.history = [];
            this.visitCounts.clear();
            this.searchIndex.clear();
        } else {
            // Limpiar por rango de tiempo
            const urlsToDelete = new Set();
            this.history = this.history.filter(entry => {
                if (entry.timestamp >= cutoffTime) {
                    urlsToDelete.add(entry.url);
                    return false;
                }
                return true;
            });
            
            // Limpiar contadores de visitas
            for (const url of urlsToDelete) {
                this.visitCounts.delete(url);
            }
            
            // Limpiar índice de búsqueda
            for (const [term, entries] of this.searchIndex) {
                this.searchIndex.set(term, entries.filter(entry => !urlsToDelete.has(entry.url)));
            }
        }
        
        await this.saveHistory();
    }

    async saveHistory() {
        if (window.__TAURI__) {
            await this.saveTauriHistory();
        } else {
            await this.saveIndexedDBHistory();
        }
    }

    async saveTauriHistory() {
        try {
            const historyData = {
                entries: this.history,
                visitCounts: Array.from(this.visitCounts.entries()),
                lastUpdated: Date.now()
            };
            
            await window.__TAURI__.invoke('save_browser_history', { historyData });
        } catch (error) {
            console.error('Error al guardar historial:', error);
        }
    }

    async saveIndexedDBHistory() {
        if (!this.db) return;
        
        const transaction = this.db.transaction(['history', 'visits'], 'readwrite');
        const historyStore = transaction.objectStore('history');
        const visitsStore = transaction.objectStore('visits');
        
        // Limpiar stores
        await historyStore.clear();
        await visitsStore.clear();
        
        // Guardar historial
        this.history.forEach(entry => {
            historyStore.add(entry);
        });
        
        // Guardar contadores de visitas
        this.visitCounts.forEach(visitData => {
            visitsStore.add(visitData);
        });
    }

    setupPeriodicCleanup() {
        // Limpiar entradas antiguas cada hora
        setInterval(() => {
            this.cleanupOldEntries();
        }, 60 * 60 * 1000);
    }

    async cleanupOldEntries() {
        const maxAge = 90 * 24 * 60 * 60 * 1000; // 90 días
        const cutoff = Date.now() - maxAge;
        
        const originalLength = this.history.length;
        this.history = this.history.filter(entry => entry.timestamp >= cutoff);
        
        if (this.history.length < originalLength) {
            console.log(`🧹 Limpieza automática: eliminadas ${originalLength - this.history.length} entradas antiguas`);
            await this.saveHistory();
        }
    }

    getStats() {
        const totalVisits = Array.from(this.visitCounts.values()).reduce((sum, data) => sum + data.count, 0);
        const uniqueSites = this.visitCounts.size;
        const oldestEntry = this.history.length > 0 ? Math.min(...this.history.map(h => h.timestamp)) : Date.now();
        
        return {
            totalEntries: this.history.length,
            totalVisits,
            uniqueSites,
            oldestEntry: new Date(oldestEntry),
            indexSize: this.searchIndex.size
        };
    }
}

// Exportar para uso global
window.AdvancedHistory = AdvancedHistory;
