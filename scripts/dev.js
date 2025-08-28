#!/usr/bin/env node

/**
 * Development Server Script para Navegador de Pruebas Locales
 * 
 * Este script inicia un servidor de desarrollo con hot reload,
 * proxy para APIs y herramientas de debugging.
 */

const fs = require('fs').promises;
const path = require('path');
const http = require('http');
const { spawn, execSync } = require('child_process');
const chokidar = require('chokidar');

// Configuración del servidor de desarrollo
const DEV_CONFIG = {
    port: 3000,
    host: 'localhost',
    srcDir: path.join(__dirname, '..', 'src'),
    publicDir: path.join(__dirname, '..', 'public'),
    
    // Archivos a vigilar para hot reload
    watchPatterns: [
        'src/**/*.{html,css,js}',
        'src/**/*.json',
        'src-tauri/src/**/*.rs',
        'src-tauri/Cargo.toml',
        'src-tauri/tauri.conf.json'
    ],
    
    // Configuración de proxy
    proxy: {
        '/api': 'http://localhost:8080',
        '/ws': 'ws://localhost:8080'
    },
    
    // Configuración de CORS
    cors: {
        origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
        credentials: true
    }
};

class DevServer {
    constructor() {
        this.server = null;
        this.tauriProcess = null;
        this.watcher = null;
        this.clients = new Set();
        this.verbose = process.argv.includes('--verbose') || process.argv.includes('-v');
        this.noTauri = process.argv.includes('--no-tauri');
        this.port = this.getPort();
    }

    getPort() {
        const portArg = process.argv.find(arg => arg.startsWith('--port='));
        if (portArg) {
            return parseInt(portArg.split('=')[1]);
        }
        return DEV_CONFIG.port;
    }

    log(message, level = 'info') {
        const timestamp = new Date().toISOString();
        const prefix = level === 'error' ? '❌' : level === 'warn' ? '⚠️' : level === 'success' ? '✅' : 'ℹ️';
        
        if (this.verbose || level !== 'debug') {
            console.log(`${prefix} [${timestamp}] ${message}`);
        }
    }

    async start() {
        try {
            this.log('🚀 Iniciando servidor de desarrollo...', 'info');
            
            // Verificar prerrequisitos
            await this.checkPrerequisites();
            
            // Iniciar servidor HTTP
            await this.startHttpServer();
            
            // Configurar file watcher
            this.setupFileWatcher();
            
            // Iniciar Tauri en modo desarrollo (si no está deshabilitado)
            if (!this.noTauri) {
                await this.startTauriDev();
            }
            
            // Configurar manejadores de señales
            this.setupSignalHandlers();
            
            this.log(`🎉 Servidor de desarrollo iniciado en http://${DEV_CONFIG.host}:${this.port}`, 'success');
            
            if (!this.noTauri) {
                this.log('🦀 Tauri se iniciará automáticamente...', 'info');
            }
            
        } catch (error) {
            this.log(`Error iniciando servidor de desarrollo: ${error.message}`, 'error');
            if (this.verbose) {
                console.error(error.stack);
            }
            process.exit(1);
        }
    }

    async checkPrerequisites() {
        this.log('🔍 Verificando prerrequisitos...', 'debug');
        
        // Verificar que existe el directorio src
        try {
            await fs.access(DEV_CONFIG.srcDir);
        } catch {
            throw new Error(`Directorio src no encontrado: ${DEV_CONFIG.srcDir}`);
        }
        
        // Verificar Node.js
        try {
            const nodeVersion = execSync('node --version', { encoding: 'utf8' }).trim();
            this.log(`Node.js version: ${nodeVersion}`, 'debug');
        } catch {
            throw new Error('Node.js no está instalado');
        }
        
        // Verificar Rust/Cargo si Tauri está habilitado
        if (!this.noTauri) {
            try {
                execSync('cargo --version', { encoding: 'utf8' });
            } catch {
                this.log('⚠️ Cargo no encontrado, Tauri será deshabilitado', 'warn');
                this.noTauri = true;
            }
        }
    }

    async startHttpServer() {
        this.log('🌐 Iniciando servidor HTTP...', 'debug');
        
        this.server = http.createServer(async (req, res) => {
            await this.handleRequest(req, res);
        });
        
        return new Promise((resolve, reject) => {
            this.server.listen(this.port, DEV_CONFIG.host, (error) => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            });
        });
    }

    async handleRequest(req, res) {
        const url = new URL(req.url, `http://${req.headers.host}`);
        
        // Configurar CORS
        this.setCorsHeaders(res);
        
        // Manejar preflight requests
        if (req.method === 'OPTIONS') {
            res.writeHead(200);
            res.end();
            return;
        }
        
        // Manejar WebSocket upgrade para hot reload
        if (req.headers.upgrade === 'websocket' && url.pathname === '/dev-ws') {
            this.handleWebSocketUpgrade(req, res);
            return;
        }
        
        // Proxy para APIs
        if (this.shouldProxy(url.pathname)) {
            await this.handleProxy(req, res);
            return;
        }
        
        // Servir archivos estáticos
        await this.serveStaticFile(req, res, url.pathname);
    }

    setCorsHeaders(res) {
        res.setHeader('Access-Control-Allow-Origin', DEV_CONFIG.cors.origin.join(', '));
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        if (DEV_CONFIG.cors.credentials) {
            res.setHeader('Access-Control-Allow-Credentials', 'true');
        }
    }

    shouldProxy(pathname) {
        return Object.keys(DEV_CONFIG.proxy).some(path => pathname.startsWith(path));
    }

    async handleProxy(req, res) {
        // Implementación básica de proxy
        // En un entorno real, usarías una librería como http-proxy-middleware
        this.log(`Proxy request: ${req.url}`, 'debug');
        res.writeHead(502);
        res.end('Proxy not implemented in dev server');
    }

    async serveStaticFile(req, res, pathname) {
        try {
            // Normalizar la ruta
            if (pathname === '/') {
                pathname = '/index.html';
            }
            
            // Construir ruta del archivo
            const filePath = path.join(DEV_CONFIG.srcDir, pathname);
            
            // Verificar que el archivo existe y está dentro del directorio src
            const normalizedPath = path.normalize(filePath);
            if (!normalizedPath.startsWith(DEV_CONFIG.srcDir)) {
                res.writeHead(403);
                res.end('Forbidden');
                return;
            }
            
            // Leer y servir el archivo
            const content = await fs.readFile(filePath);
            const ext = path.extname(filePath);
            const contentType = this.getContentType(ext);
            
            res.setHeader('Content-Type', contentType);
            
            // Inyectar script de hot reload en archivos HTML
            if (ext === '.html') {
                const modifiedContent = this.injectHotReloadScript(content.toString());
                res.writeHead(200);
                res.end(modifiedContent);
            } else {
                res.writeHead(200);
                res.end(content);
            }
            
            this.log(`Served: ${pathname}`, 'debug');
            
        } catch (error) {
            if (error.code === 'ENOENT') {
                // Archivo no encontrado, servir 404.html si existe
                try {
                    const notFoundPath = path.join(DEV_CONFIG.srcDir, '404.html');
                    const content = await fs.readFile(notFoundPath);
                    res.setHeader('Content-Type', 'text/html');
                    res.writeHead(404);
                    res.end(content);
                } catch {
                    res.writeHead(404);
                    res.end('Not Found');
                }
            } else {
                this.log(`Error serving ${pathname}: ${error.message}`, 'error');
                res.writeHead(500);
                res.end('Internal Server Error');
            }
        }
    }

    getContentType(ext) {
        const mimeTypes = {
            '.html': 'text/html',
            '.css': 'text/css',
            '.js': 'application/javascript',
            '.json': 'application/json',
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.gif': 'image/gif',
            '.svg': 'image/svg+xml',
            '.ico': 'image/x-icon',
            '.woff': 'font/woff',
            '.woff2': 'font/woff2',
            '.ttf': 'font/ttf',
            '.eot': 'application/vnd.ms-fontobject'
        };
        
        return mimeTypes[ext] || 'application/octet-stream';
    }

    injectHotReloadScript(html) {
        const hotReloadScript = `
        <script>
        (function() {
            const ws = new WebSocket('ws://localhost:${this.port}/dev-ws');
            ws.onmessage = function(event) {
                const data = JSON.parse(event.data);
                if (data.type === 'reload') {
                    console.log('🔄 Hot reload triggered');
                    window.location.reload();
                }
            };
            ws.onopen = function() {
                console.log('🔗 Hot reload connected');
            };
            ws.onclose = function() {
                console.log('❌ Hot reload disconnected');
                // Intentar reconectar después de 1 segundo
                setTimeout(() => window.location.reload(), 1000);
            };
        })();
        </script>
        `;
        
        // Inyectar antes del cierre de </body> o al final si no existe
        if (html.includes('</body>')) {
            return html.replace('</body>', hotReloadScript + '</body>');
        } else {
            return html + hotReloadScript;
        }
    }

    setupFileWatcher() {
        this.log('👀 Configurando file watcher...', 'debug');
        
        this.watcher = chokidar.watch(DEV_CONFIG.watchPatterns, {
            ignored: /node_modules|\.git|target/,
            persistent: true,
            ignoreInitial: true
        });
        
        this.watcher.on('change', (filePath) => {
            this.log(`📝 Archivo modificado: ${filePath}`, 'debug');
            this.notifyClients({ type: 'reload', file: filePath });
        });
        
        this.watcher.on('add', (filePath) => {
            this.log(`➕ Archivo agregado: ${filePath}`, 'debug');
            this.notifyClients({ type: 'reload', file: filePath });
        });
        
        this.watcher.on('unlink', (filePath) => {
            this.log(`➖ Archivo eliminado: ${filePath}`, 'debug');
            this.notifyClients({ type: 'reload', file: filePath });
        });
    }

    notifyClients(message) {
        const messageStr = JSON.stringify(message);
        this.clients.forEach(client => {
            if (client.readyState === 1) { // WebSocket.OPEN
                client.send(messageStr);
            }
        });
    }

    async startTauriDev() {
        this.log('🦀 Iniciando Tauri en modo desarrollo...', 'debug');
        
        try {
            this.tauriProcess = spawn('cargo', ['tauri', 'dev'], {
                cwd: path.join(__dirname, '..'),
                stdio: this.verbose ? 'inherit' : 'pipe'
            });
            
            this.tauriProcess.on('error', (error) => {
                this.log(`Error en proceso Tauri: ${error.message}`, 'error');
            });
            
            this.tauriProcess.on('exit', (code) => {
                if (code !== 0) {
                    this.log(`Proceso Tauri terminó con código: ${code}`, 'warn');
                }
            });
            
        } catch (error) {
            this.log(`Error iniciando Tauri: ${error.message}`, 'error');
        }
    }

    setupSignalHandlers() {
        const cleanup = () => {
            this.log('🛑 Cerrando servidor de desarrollo...', 'info');
            
            if (this.watcher) {
                this.watcher.close();
            }
            
            if (this.server) {
                this.server.close();
            }
            
            if (this.tauriProcess) {
                this.tauriProcess.kill();
            }
            
            process.exit(0);
        };
        
        process.on('SIGINT', cleanup);
        process.on('SIGTERM', cleanup);
        process.on('SIGQUIT', cleanup);
    }
}

// Ejecutar el servidor si se llama directamente
if (require.main === module) {
    const devServer = new DevServer();
    devServer.start();
}

module.exports = DevServer;
