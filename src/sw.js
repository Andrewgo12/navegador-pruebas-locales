// Service Worker para Navegador Profesional
const CACHE_NAME = 'navegador-profesional-v1.0.0';
const OFFLINE_URL = '/offline.html';

// Archivos esenciales para cachear
const ESSENTIAL_FILES = [
    '/',
    '/index.html',
    '/offline.html',
    '/manifest.json',
    '/favicon.ico',
    
    // Estilos
    '/styles/browser.css',
    '/styles/themes.css',
    '/styles/animations.css',
    '/styles/devtools.css',
    
    // Scripts principales
    '/scripts/native-browser.js',
    '/scripts/advanced-tabs.js',
    '/scripts/integrated-devtools.js',
    '/scripts/extensions-manager.js',
    '/scripts/security-manager.js',
    '/scripts/themes-system.js',
    '/scripts/productivity-tools.js',
    '/scripts/multimedia-manager.js',
    '/scripts/smart-homepage.js',
    '/scripts/file-permissions.js',
    '/scripts/history-bookmarks.js',
    '/scripts/download-manager.js',
    '/scripts/terminal-manager.js'
];

// Instalación del Service Worker
self.addEventListener('install', (event) => {
    console.log('🔧 Service Worker: Instalando...');
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('📦 Service Worker: Cacheando archivos esenciales');
                return cache.addAll(ESSENTIAL_FILES);
            })
            .then(() => {
                console.log('✅ Service Worker: Instalación completada');
                return self.skipWaiting();
            })
            .catch((error) => {
                console.error('❌ Service Worker: Error en instalación:', error);
            })
    );
});

// Activación del Service Worker
self.addEventListener('activate', (event) => {
    console.log('🚀 Service Worker: Activando...');
    
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames.map((cacheName) => {
                        if (cacheName !== CACHE_NAME) {
                            console.log('🗑️ Service Worker: Eliminando cache antigua:', cacheName);
                            return caches.delete(cacheName);
                        }
                    })
                );
            })
            .then(() => {
                console.log('✅ Service Worker: Activación completada');
                return self.clients.claim();
            })
    );
});

// Interceptar requests de red
self.addEventListener('fetch', (event) => {
    // Solo manejar requests HTTP/HTTPS
    if (!event.request.url.startsWith('http')) {
        return;
    }

    // Estrategia: Network First con fallback a Cache
    event.respondWith(
        fetch(event.request)
            .then((response) => {
                // Si la respuesta es válida, cachearla
                if (response.status === 200) {
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME)
                        .then((cache) => {
                            cache.put(event.request, responseClone);
                        });
                }
                return response;
            })
            .catch(() => {
                // Si falla la red, intentar desde cache
                return caches.match(event.request)
                    .then((cachedResponse) => {
                        if (cachedResponse) {
                            return cachedResponse;
                        }
                        
                        // Si es una navegación y no hay cache, mostrar página offline
                        if (event.request.mode === 'navigate') {
                            return caches.match(OFFLINE_URL);
                        }
                        
                        // Para otros recursos, devolver respuesta vacía
                        return new Response('', {
                            status: 408,
                            statusText: 'Request Timeout'
                        });
                    });
            })
    );
});

// Manejar mensajes del cliente
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
    
    if (event.data && event.data.type === 'GET_VERSION') {
        event.ports[0].postMessage({ version: CACHE_NAME });
    }
    
    if (event.data && event.data.type === 'CLEAR_CACHE') {
        caches.delete(CACHE_NAME)
            .then(() => {
                event.ports[0].postMessage({ success: true });
            })
            .catch((error) => {
                event.ports[0].postMessage({ success: false, error: error.message });
            });
    }
});

// Manejar notificaciones push
self.addEventListener('push', (event) => {
    console.log('📨 Service Worker: Push recibido');
    
    const options = {
        body: event.data ? event.data.text() : 'Nueva notificación',
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        vibrate: [100, 50, 100],
        data: {
            dateOfArrival: Date.now(),
            primaryKey: 1
        },
        actions: [
            {
                action: 'explore',
                title: 'Ver',
                icon: '/favicon.ico'
            },
            {
                action: 'close',
                title: 'Cerrar',
                icon: '/favicon.ico'
            }
        ]
    };
    
    event.waitUntil(
        self.registration.showNotification('Navegador Profesional', options)
    );
});

// Manejar clicks en notificaciones
self.addEventListener('notificationclick', (event) => {
    console.log('🔔 Service Worker: Click en notificación');
    
    event.notification.close();
    
    if (event.action === 'explore') {
        event.waitUntil(
            clients.openWindow('/')
        );
    }
});

// Manejar sincronización en background
self.addEventListener('sync', (event) => {
    console.log('🔄 Service Worker: Sincronización en background');
    
    if (event.tag === 'background-sync') {
        event.waitUntil(doBackgroundSync());
    }
});

async function doBackgroundSync() {
    try {
        // Sincronizar datos pendientes
        console.log('📊 Service Worker: Sincronizando datos...');
        
        // Aquí se pueden sincronizar historial, favoritos, configuración, etc.
        // cuando la conexión se restablezca
        
        return Promise.resolve();
    } catch (error) {
        console.error('❌ Service Worker: Error en sincronización:', error);
        throw error;
    }
}

// Manejar actualizaciones de la aplicación
self.addEventListener('updatefound', () => {
    console.log('🔄 Service Worker: Actualización encontrada');
    
    const newWorker = self.registration.installing;
    
    newWorker.addEventListener('statechange', () => {
        if (newWorker.state === 'installed') {
            if (navigator.serviceWorker.controller) {
                // Nueva versión disponible
                console.log('🆕 Service Worker: Nueva versión disponible');
                
                // Notificar al cliente sobre la actualización
                self.clients.matchAll().then((clients) => {
                    clients.forEach((client) => {
                        client.postMessage({
                            type: 'UPDATE_AVAILABLE'
                        });
                    });
                });
            } else {
                // Primera instalación
                console.log('✅ Service Worker: Primera instalación completada');
            }
        }
    });
});

// Utilidades para el cache
const cacheUtils = {
    // Limpiar cache antigua
    async clearOldCaches() {
        const cacheNames = await caches.keys();
        const oldCaches = cacheNames.filter(name => name !== CACHE_NAME);
        
        return Promise.all(
            oldCaches.map(name => caches.delete(name))
        );
    },
    
    // Obtener tamaño del cache
    async getCacheSize() {
        const cache = await caches.open(CACHE_NAME);
        const requests = await cache.keys();
        
        let totalSize = 0;
        for (const request of requests) {
            const response = await cache.match(request);
            if (response) {
                const blob = await response.blob();
                totalSize += blob.size;
            }
        }
        
        return totalSize;
    },
    
    // Precargar recursos importantes
    async precacheResources(urls) {
        const cache = await caches.open(CACHE_NAME);
        return cache.addAll(urls);
    }
};

// Exportar utilidades para uso en el cliente
self.cacheUtils = cacheUtils;

console.log('🚀 Service Worker: Cargado correctamente');
