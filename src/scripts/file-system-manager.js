/**
 * File System Manager
 * Real file system integration for both web and native environments
 */

class FileSystemManager {
    constructor(browser) {
        this.browser = browser;
        this.currentDirectory = '';
        this.fileTree = new Map();
        this.openFiles = new Map();
        this.recentFiles = [];
        this.watchedDirectories = new Set();
        this.fileWatchers = new Map();
        this.isNativeApp = window.__TAURI__ !== undefined;
    }

    async init() {
        console.log('📁 Inicializando File System Manager...');
        
        await this.initializeFileSystem();
        this.setupFileWatching();
        this.setupDragAndDrop();
        
        console.log('✅ File System Manager iniciado');
    }

    async initializeFileSystem() {
        try {
            if (this.isNativeApp) {
                // Usar APIs nativas de Tauri
                this.currentDirectory = await window.__TAURI__.path.homeDir();
                await this.loadDirectoryTree(this.currentDirectory);
            } else {
                // Usar File System Access API si está disponible
                if ('showDirectoryPicker' in window) {
                    this.setupWebFileSystemAccess();
                } else {
                    // Fallback para navegadores sin soporte
                    this.setupFallbackFileSystem();
                }
            }
        } catch (error) {
            console.error('Error inicializando file system:', error);
            this.setupFallbackFileSystem();
        }
    }

    async loadDirectoryTree(directoryPath) {
        try {
            if (this.isNativeApp) {
                const entries = await window.__TAURI__.fs.readDir(directoryPath, { recursive: false });
                
                const treeNode = {
                    name: directoryPath.split('/').pop() || directoryPath,
                    path: directoryPath,
                    type: 'directory',
                    children: new Map(),
                    expanded: false,
                    lastModified: Date.now()
                };
                
                for (const entry of entries) {
                    const childNode = {
                        name: entry.name,
                        path: entry.path,
                        type: entry.children ? 'directory' : 'file',
                        size: entry.size || 0,
                        lastModified: entry.lastModified || Date.now(),
                        extension: this.getFileExtension(entry.name)
                    };
                    
                    if (entry.children) {
                        childNode.children = new Map();
                    }
                    
                    treeNode.children.set(entry.name, childNode);
                }
                
                this.fileTree.set(directoryPath, treeNode);
                return treeNode;
                
            } else {
                // Implementación web usando File System Access API
                return await this.loadWebDirectoryTree(directoryPath);
            }
        } catch (error) {
            console.error('Error cargando directorio:', error);
            throw error;
        }
    }

    async loadWebDirectoryTree(directoryHandle) {
        const treeNode = {
            name: directoryHandle.name,
            handle: directoryHandle,
            type: 'directory',
            children: new Map(),
            expanded: false
        };
        
        try {
            for await (const [name, handle] of directoryHandle.entries()) {
                const childNode = {
                    name: name,
                    handle: handle,
                    type: handle.kind,
                    extension: handle.kind === 'file' ? this.getFileExtension(name) : null
                };
                
                if (handle.kind === 'directory') {
                    childNode.children = new Map();
                }
                
                treeNode.children.set(name, childNode);
            }
        } catch (error) {
            console.error('Error leyendo directorio web:', error);
        }
        
        return treeNode;
    }

    setupWebFileSystemAccess() {
        // Configurar File System Access API para navegadores compatibles
        this.webFileSystemSupported = true;
        console.log('📁 File System Access API disponible');
    }

    setupFallbackFileSystem() {
        // Sistema de archivos simulado para navegadores sin soporte
        this.webFileSystemSupported = false;
        this.createVirtualFileSystem();
        console.log('📁 Usando sistema de archivos virtual');
    }

    createVirtualFileSystem() {
        // Crear estructura de archivos virtual para demostración
        const virtualRoot = {
            name: 'Projects',
            path: '/projects',
            type: 'directory',
            children: new Map(),
            expanded: true
        };
        
        // Proyectos de ejemplo
        const sampleProjects = [
            {
                name: 'my-web-app',
                type: 'directory',
                children: [
                    { name: 'index.html', type: 'file', content: '<!DOCTYPE html>\n<html>\n<head>\n    <title>My App</title>\n</head>\n<body>\n    <h1>Hello World!</h1>\n</body>\n</html>' },
                    { name: 'style.css', type: 'file', content: 'body {\n    font-family: Arial, sans-serif;\n    margin: 0;\n    padding: 20px;\n}' },
                    { name: 'script.js', type: 'file', content: 'console.log("Hello from my app!");\n\ndocument.addEventListener("DOMContentLoaded", function() {\n    console.log("DOM loaded");\n});' },
                    { name: 'package.json', type: 'file', content: '{\n  "name": "my-web-app",\n  "version": "1.0.0",\n  "description": "My awesome web app"\n}' }
                ]
            },
            {
                name: 'api-server',
                type: 'directory',
                children: [
                    { name: 'server.js', type: 'file', content: 'const express = require("express");\nconst app = express();\n\napp.get("/", (req, res) => {\n    res.json({ message: "Hello API!" });\n});\n\napp.listen(3000, () => {\n    console.log("Server running on port 3000");\n});' },
                    { name: 'package.json', type: 'file', content: '{\n  "name": "api-server",\n  "version": "1.0.0",\n  "main": "server.js",\n  "dependencies": {\n    "express": "^4.18.0"\n  }\n}' }
                ]
            }
        ];
        
        sampleProjects.forEach(project => {
            const projectNode = {
                name: project.name,
                path: `/projects/${project.name}`,
                type: 'directory',
                children: new Map(),
                expanded: false
            };
            
            project.children.forEach(file => {
                const fileNode = {
                    name: file.name,
                    path: `/projects/${project.name}/${file.name}`,
                    type: 'file',
                    content: file.content,
                    extension: this.getFileExtension(file.name),
                    size: file.content.length,
                    lastModified: Date.now()
                };
                
                projectNode.children.set(file.name, fileNode);
            });
            
            virtualRoot.children.set(project.name, projectNode);
        });
        
        this.fileTree.set('/projects', virtualRoot);
        this.currentDirectory = '/projects';
    }

    getFileExtension(filename) {
        const parts = filename.split('.');
        return parts.length > 1 ? parts.pop().toLowerCase() : '';
    }

    async openFile(filePath) {
        try {
            let fileContent = '';
            let fileInfo = {};
            
            if (this.isNativeApp) {
                // Leer archivo usando Tauri
                fileContent = await window.__TAURI__.fs.readTextFile(filePath);
                const metadata = await window.__TAURI__.fs.metadata(filePath);
                fileInfo = {
                    path: filePath,
                    name: filePath.split('/').pop(),
                    size: metadata.size,
                    lastModified: metadata.modifiedAt,
                    extension: this.getFileExtension(filePath)
                };
            } else if (this.webFileSystemSupported) {
                // Usar File System Access API
                const fileHandle = await this.getFileHandle(filePath);
                const file = await fileHandle.getFile();
                fileContent = await file.text();
                fileInfo = {
                    path: filePath,
                    name: file.name,
                    size: file.size,
                    lastModified: file.lastModified,
                    extension: this.getFileExtension(file.name),
                    handle: fileHandle
                };
            } else {
                // Sistema virtual
                const fileNode = this.findFileInTree(filePath);
                if (fileNode) {
                    fileContent = fileNode.content || '';
                    fileInfo = {
                        path: filePath,
                        name: fileNode.name,
                        size: fileNode.size || 0,
                        lastModified: fileNode.lastModified || Date.now(),
                        extension: fileNode.extension
                    };
                }
            }
            
            // Agregar a archivos abiertos
            this.openFiles.set(filePath, {
                ...fileInfo,
                content: fileContent,
                modified: false,
                openedAt: Date.now()
            });
            
            // Agregar a archivos recientes
            this.addToRecentFiles(fileInfo);
            
            return {
                content: fileContent,
                info: fileInfo
            };
            
        } catch (error) {
            console.error('Error abriendo archivo:', error);
            throw error;
        }
    }

    async saveFile(filePath, content) {
        try {
            if (this.isNativeApp) {
                // Guardar usando Tauri
                await window.__TAURI__.fs.writeTextFile(filePath, content);
            } else if (this.webFileSystemSupported) {
                // Usar File System Access API
                const fileHandle = await this.getFileHandle(filePath);
                const writable = await fileHandle.createWritable();
                await writable.write(content);
                await writable.close();
            } else {
                // Sistema virtual
                const fileNode = this.findFileInTree(filePath);
                if (fileNode) {
                    fileNode.content = content;
                    fileNode.size = content.length;
                    fileNode.lastModified = Date.now();
                }
            }
            
            // Actualizar archivo abierto
            const openFile = this.openFiles.get(filePath);
            if (openFile) {
                openFile.content = content;
                openFile.modified = false;
                openFile.lastSaved = Date.now();
            }
            
            this.browser.updateStatus(`💾 Archivo guardado: ${filePath.split('/').pop()}`);
            return true;
            
        } catch (error) {
            console.error('Error guardando archivo:', error);
            this.browser.updateStatus(`❌ Error guardando archivo: ${error.message}`);
            throw error;
        }
    }

    async createFile(directoryPath, fileName, content = '') {
        const filePath = `${directoryPath}/${fileName}`;
        
        try {
            if (this.isNativeApp) {
                await window.__TAURI__.fs.writeTextFile(filePath, content);
            } else if (this.webFileSystemSupported) {
                const dirHandle = await this.getDirectoryHandle(directoryPath);
                const fileHandle = await dirHandle.getFileHandle(fileName, { create: true });
                const writable = await fileHandle.createWritable();
                await writable.write(content);
                await writable.close();
            } else {
                // Sistema virtual
                const dirNode = this.findFileInTree(directoryPath);
                if (dirNode && dirNode.type === 'directory') {
                    const fileNode = {
                        name: fileName,
                        path: filePath,
                        type: 'file',
                        content: content,
                        extension: this.getFileExtension(fileName),
                        size: content.length,
                        lastModified: Date.now()
                    };
                    dirNode.children.set(fileName, fileNode);
                }
            }
            
            // Actualizar árbol de archivos
            await this.refreshDirectory(directoryPath);
            
            this.browser.updateStatus(`📄 Archivo creado: ${fileName}`);
            return filePath;
            
        } catch (error) {
            console.error('Error creando archivo:', error);
            this.browser.updateStatus(`❌ Error creando archivo: ${error.message}`);
            throw error;
        }
    }

    async createDirectory(parentPath, dirName) {
        const dirPath = `${parentPath}/${dirName}`;
        
        try {
            if (this.isNativeApp) {
                await window.__TAURI__.fs.createDir(dirPath);
            } else if (this.webFileSystemSupported) {
                const parentHandle = await this.getDirectoryHandle(parentPath);
                await parentHandle.getDirectoryHandle(dirName, { create: true });
            } else {
                // Sistema virtual
                const parentNode = this.findFileInTree(parentPath);
                if (parentNode && parentNode.type === 'directory') {
                    const dirNode = {
                        name: dirName,
                        path: dirPath,
                        type: 'directory',
                        children: new Map(),
                        expanded: false,
                        lastModified: Date.now()
                    };
                    parentNode.children.set(dirName, dirNode);
                }
            }
            
            // Actualizar árbol de archivos
            await this.refreshDirectory(parentPath);
            
            this.browser.updateStatus(`📁 Directorio creado: ${dirName}`);
            return dirPath;
            
        } catch (error) {
            console.error('Error creando directorio:', error);
            this.browser.updateStatus(`❌ Error creando directorio: ${error.message}`);
            throw error;
        }
    }

    findFileInTree(path) {
        // Buscar archivo o directorio en el árbol virtual
        for (const [rootPath, rootNode] of this.fileTree.entries()) {
            if (path === rootPath) {
                return rootNode;
            }
            
            const relativePath = path.replace(rootPath, '').replace(/^\//, '');
            if (relativePath) {
                const parts = relativePath.split('/');
                let currentNode = rootNode;
                
                for (const part of parts) {
                    if (currentNode.children && currentNode.children.has(part)) {
                        currentNode = currentNode.children.get(part);
                    } else {
                        return null;
                    }
                }
                
                return currentNode;
            }
        }
        
        return null;
    }

    addToRecentFiles(fileInfo) {
        // Remover si ya existe
        this.recentFiles = this.recentFiles.filter(f => f.path !== fileInfo.path);
        
        // Agregar al inicio
        this.recentFiles.unshift({
            ...fileInfo,
            openedAt: Date.now()
        });
        
        // Mantener solo los últimos 20
        if (this.recentFiles.length > 20) {
            this.recentFiles = this.recentFiles.slice(0, 20);
        }
    }

    setupFileWatching() {
        // Configurar observación de cambios en archivos
        if (this.isNativeApp) {
            this.setupNativeFileWatching();
        } else {
            this.setupWebFileWatching();
        }
    }

    setupNativeFileWatching() {
        // Usar APIs nativas para observar cambios
        // Esto se implementaría con las APIs de Tauri para file watching
        console.log('📁 File watching nativo configurado');
    }

    setupWebFileWatching() {
        // Polling para detectar cambios en archivos abiertos
        setInterval(() => {
            this.checkForFileChanges();
        }, 2000);
    }

    async checkForFileChanges() {
        for (const [filePath, openFile] of this.openFiles.entries()) {
            try {
                if (this.webFileSystemSupported && openFile.handle) {
                    const file = await openFile.handle.getFile();
                    if (file.lastModified > openFile.lastModified) {
                        this.notifyFileChanged(filePath, file.lastModified);
                    }
                }
            } catch (error) {
                console.warn('Error checking file changes:', error);
            }
        }
    }

    notifyFileChanged(filePath, newModified) {
        const fileName = filePath.split('/').pop();
        const shouldReload = confirm(`El archivo "${fileName}" ha sido modificado externamente. ¿Desea recargarlo?`);
        
        if (shouldReload) {
            this.reloadFile(filePath);
        } else {
            // Marcar como modificado para evitar pérdida de cambios
            const openFile = this.openFiles.get(filePath);
            if (openFile) {
                openFile.modified = true;
            }
        }
    }

    async reloadFile(filePath) {
        try {
            const fileData = await this.openFile(filePath);
            
            // Notificar a editores abiertos
            if (this.browser.advancedDevTools && this.browser.advancedDevTools.panels) {
                const editorPanel = this.browser.advancedDevTools.panels.get('editor');
                if (editorPanel && editorPanel.reloadFile) {
                    editorPanel.reloadFile(filePath, fileData.content);
                }
            }
            
            this.browser.updateStatus(`🔄 Archivo recargado: ${filePath.split('/').pop()}`);
        } catch (error) {
            console.error('Error recargando archivo:', error);
            this.browser.updateStatus(`❌ Error recargando archivo: ${error.message}`);
        }
    }

    setupDragAndDrop() {
        // Configurar drag and drop para archivos
        document.addEventListener('dragover', (e) => {
            e.preventDefault();
        });
        
        document.addEventListener('drop', async (e) => {
            e.preventDefault();
            
            const files = Array.from(e.dataTransfer.files);
            for (const file of files) {
                await this.handleDroppedFile(file);
            }
        });
    }

    async handleDroppedFile(file) {
        try {
            const content = await file.text();
            const fileName = file.name;
            
            // Crear archivo en el directorio actual
            const filePath = await this.createFile(this.currentDirectory, fileName, content);
            
            // Abrir archivo en editor si está disponible
            if (this.browser.advancedDevTools) {
                const editorPanel = this.browser.advancedDevTools.panels.get('editor');
                if (editorPanel && editorPanel.openFile) {
                    editorPanel.openFile({
                        name: fileName,
                        path: filePath,
                        type: 'file',
                        language: this.getLanguageFromExtension(this.getFileExtension(fileName))
                    });
                }
            }
            
        } catch (error) {
            console.error('Error procesando archivo arrastrado:', error);
            this.browser.updateStatus(`❌ Error procesando archivo: ${error.message}`);
        }
    }

    getLanguageFromExtension(extension) {
        const languageMap = {
            'js': 'javascript',
            'ts': 'typescript',
            'html': 'html',
            'htm': 'html',
            'css': 'css',
            'scss': 'scss',
            'sass': 'sass',
            'json': 'json',
            'xml': 'xml',
            'py': 'python',
            'java': 'java',
            'cpp': 'cpp',
            'c': 'c',
            'cs': 'csharp',
            'php': 'php',
            'rb': 'ruby',
            'go': 'go',
            'rs': 'rust',
            'sql': 'sql',
            'md': 'markdown',
            'txt': 'text'
        };
        
        return languageMap[extension] || 'text';
    }

    async refreshDirectory(directoryPath) {
        try {
            await this.loadDirectoryTree(directoryPath);
            
            // Notificar a componentes que usen el árbol de archivos
            if (this.browser.advancedDevTools) {
                const editorPanel = this.browser.advancedDevTools.panels.get('editor');
                if (editorPanel && editorPanel.refreshFileTree) {
                    editorPanel.refreshFileTree();
                }
            }
            
        } catch (error) {
            console.error('Error refrescando directorio:', error);
        }
    }

    getStats() {
        return {
            currentDirectory: this.currentDirectory,
            openFiles: this.openFiles.size,
            recentFiles: this.recentFiles.length,
            watchedDirectories: this.watchedDirectories.size,
            isNativeApp: this.isNativeApp,
            webFileSystemSupported: this.webFileSystemSupported
        };
    }
}

// Export for global use
window.FileSystemManager = FileSystemManager;
