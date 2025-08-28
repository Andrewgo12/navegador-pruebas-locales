// Navegador de Pruebas Locales - Service Worker
// Versión: 1.0.0

const CACHE_NAME = 'navegador-local-v1.0.0';
const CACHE_VERSION = '1.0.0';

// Recursos críticos que siempre deben estar en caché
const CRITICAL_RESOURCES = [
    '/',
    '/index.html',
    '/manifest.json',
    '/favicon.ico',
    '/styles/main.css',
    '/styles/components.css',
    '/scripts/native-browser.js',
    '/scripts/advanced-dev-tools.js',
    '/scripts/file-system-manager.js',
    '/scripts/security-manager.js'
];

// Recursos opcionales que se cachean bajo demanda
const OPTIONAL_RESOURCES = [
    '/components/sql-editor.js',
    '/components/database-manager.js',
    '/404.html',
    '/403.html',
    '/500.html'
];

// Recursos que nunca deben cachearse
const NO_CACHE_PATTERNS = [
    /\/api\//,
    /\/debug\//,
    /\/admin\//,
    /\/logs\//,
    /\.log$/,
    /\.tmp$/,
    /\.temp$/
];

// Instalación del Service Worker
self.addEventListener('install', event => {
    console.log('[SW] Instalando Service Worker v' + CACHE_VERSION);
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('[SW] Cacheando recursos críticos');
                return cache.addAll(CRITICAL_RESOURCES);
            })
            .then(() => {
                console.log('[SW] Recursos críticos cacheados exitosamente');
                return self.skipWaiting();
            })
            .catch(error => {
                console.error('[SW] Error cacheando recursos críticos:', error);
            })
    );
});

// Activación del Service Worker
self.addEventListener('activate', event => {
    console.log('[SW] Activando Service Worker v' + CACHE_VERSION);
    
    event.waitUntil(
        caches.keys()
            .then(cacheNames => {
                return Promise.all(
                    cacheNames.map(cacheName => {
                        if (cacheName !== CACHE_NAME) {
                            console.log('[SW] Eliminando caché obsoleto:', cacheName);
                            return caches.delete(cacheName);
                        }
                    })
                );
            })
            .then(() => {
                console.log('[SW] Service Worker activado');
                return self.clients.claim();
            })
    );
});

// Interceptar requests
self.addEventListener('fetch', event => {
    const request = event.request;
    const url = new URL(request.url);
    
    // Solo manejar requests del mismo origen
    if (url.origin !== location.origin) {
        return;
    }
    
    // No cachear recursos prohibidos
    if (NO_CACHE_PATTERNS.some(pattern => pattern.test(url.pathname))) {
        return;
    }
    
    // Estrategia Cache First para recursos estáticos
    if (isStaticResource(url.pathname)) {
        event.respondWith(cacheFirst(request));
    }
    // Estrategia Network First para contenido dinámico
    else {
        event.respondWith(networkFirst(request));
    }
});

// Determinar si es un recurso estático
function isStaticResource(pathname) {
    const staticExtensions = ['.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.woff', '.woff2'];
    const staticPaths = ['/styles/', '/scripts/', '/components/', '/assets/'];
    
    return staticExtensions.some(ext => pathname.endsWith(ext)) ||
           staticPaths.some(path => pathname.startsWith(path)) ||
           pathname === '/' ||
           pathname === '/index.html' ||
           pathname === '/manifest.json';
}

// Estrategia Cache First
async function cacheFirst(request) {
    try {
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
    } catch (error) {
        console.error('[SW] Error en Cache First:', error);
        
        // Fallback a página de error si está disponible
        if (request.mode === 'navigate') {
            const errorPage = await caches.match('/404.html');
            if (errorPage) {
                return errorPage;
            }
        }
        
        throw error;
    }
}

// Estrategia Network First
async function networkFirst(request) {
    try {
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
    } catch (error) {
        console.error('[SW] Error en Network First:', error);
        
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        // Fallback para navegación
        if (request.mode === 'navigate') {
            const fallbackPage = await caches.match('/index.html');
            if (fallbackPage) {
                return fallbackPage;
            }
        }
        
        throw error;
    }
}

// Manejar mensajes del cliente
self.addEventListener('message', event => {
    const { type, data } = event.data;
    
    switch (type) {
        case 'SKIP_WAITING':
            self.skipWaiting();
            break;
            
        case 'GET_VERSION':
            event.ports[0].postMessage({ version: CACHE_VERSION });
            break;
            
        case 'CLEAR_CACHE':
            clearCache().then(() => {
                event.ports[0].postMessage({ success: true });
            }).catch(error => {
                event.ports[0].postMessage({ success: false, error: error.message });
            });
            break;
            
        case 'CACHE_RESOURCE':
            if (data && data.url) {
                cacheResource(data.url).then(() => {
                    event.ports[0].postMessage({ success: true });
                }).catch(error => {
                    event.ports[0].postMessage({ success: false, error: error.message });
                });
            }
            break;
    }
});

// Limpiar caché
async function clearCache() {
    const cacheNames = await caches.keys();
    await Promise.all(
        cacheNames.map(cacheName => caches.delete(cacheName))
    );
    console.log('[SW] Caché limpiado');
}

// Cachear recurso específico
async function cacheResource(url) {
    const cache = await caches.open(CACHE_NAME);
    const response = await fetch(url);
    if (response.ok) {
        await cache.put(url, response);
        console.log('[SW] Recurso cacheado:', url);
    }
}

// Manejar errores no capturados
self.addEventListener('error', event => {
    console.error('[SW] Error no capturado:', event.error);
});

self.addEventListener('unhandledrejection', event => {
    console.error('[SW] Promise rechazada no manejada:', event.reason);
});

console.log('[SW] Service Worker cargado - Versión:', CACHE_VERSION);
