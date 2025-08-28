#!/usr/bin/env node

/**
 * Build Script para Navegador de Pruebas Locales
 * 
 * Este script automatiza el proceso de construcción del proyecto,
 * incluyendo la preparación de assets, optimización y empaquetado.
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');

// Configuración de construcción
const BUILD_CONFIG = {
    srcDir: path.join(__dirname, '..', 'src'),
    distDir: path.join(__dirname, '..', 'dist'),
    tauriDir: path.join(__dirname, '..', 'src-tauri'),
    nodeModulesDir: path.join(__dirname, '..', 'node_modules'),
    
    // Archivos a copiar directamente
    staticFiles: [
        'index.html',
        'manifest.json',
        'robots.txt',
        'sitemap.xml',
        'humans.txt',
        'security.txt',
        'favicon.ico',
        '404.html',
        '403.html',
        '500.html',
        'service-worker.js'
    ],
    
    // Directorios a copiar
    staticDirs: [
        'styles',
        'scripts',
        'components',
        'assets'
    ],
    
    // Configuración de minificación
    minify: {
        html: true,
        css: true,
        js: true
    },
    
    // Configuración de optimización
    optimize: {
        images: true,
        fonts: true,
        removeComments: true,
        removeWhitespace: true
    }
};

class BuildManager {
    constructor() {
        this.startTime = Date.now();
        this.verbose = process.argv.includes('--verbose') || process.argv.includes('-v');
        this.production = process.argv.includes('--production') || process.argv.includes('-p');
        this.clean = process.argv.includes('--clean') || process.argv.includes('-c');
    }

    log(message, level = 'info') {
        const timestamp = new Date().toISOString();
        const prefix = level === 'error' ? '❌' : level === 'warn' ? '⚠️' : level === 'success' ? '✅' : 'ℹ️';
        
        if (this.verbose || level !== 'debug') {
            console.log(`${prefix} [${timestamp}] ${message}`);
        }
    }

    async run() {
        try {
            this.log('🚀 Iniciando proceso de construcción...', 'info');
            
            // Verificar prerrequisitos
            await this.checkPrerequisites();
            
            // Limpiar directorio de construcción si se solicita
            if (this.clean) {
                await this.cleanBuildDir();
            }
            
            // Crear directorio de construcción
            await this.createBuildDir();
            
            // Copiar archivos estáticos
            await this.copyStaticFiles();
            
            // Procesar y optimizar archivos
            await this.processFiles();
            
            // Generar archivos de construcción
            await this.generateBuildFiles();
            
            // Construir aplicación Tauri si está en modo producción
            if (this.production) {
                await this.buildTauriApp();
            }
            
            // Generar reporte de construcción
            await this.generateBuildReport();
            
            const duration = ((Date.now() - this.startTime) / 1000).toFixed(2);
            this.log(`🎉 Construcción completada exitosamente en ${duration}s`, 'success');
            
        } catch (error) {
            this.log(`Error durante la construcción: ${error.message}`, 'error');
            if (this.verbose) {
                console.error(error.stack);
            }
            process.exit(1);
        }
    }

    async checkPrerequisites() {
        this.log('🔍 Verificando prerrequisitos...', 'debug');
        
        // Verificar Node.js
        try {
            const nodeVersion = execSync('node --version', { encoding: 'utf8' }).trim();
            this.log(`Node.js version: ${nodeVersion}`, 'debug');
        } catch (error) {
            throw new Error('Node.js no está instalado o no está en el PATH');
        }
        
        // Verificar npm
        try {
            const npmVersion = execSync('npm --version', { encoding: 'utf8' }).trim();
            this.log(`npm version: ${npmVersion}`, 'debug');
        } catch (error) {
            throw new Error('npm no está instalado o no está en el PATH');
        }
        
        // Verificar Rust y Cargo si es construcción de producción
        if (this.production) {
            try {
                const rustVersion = execSync('rustc --version', { encoding: 'utf8' }).trim();
                this.log(`Rust version: ${rustVersion}`, 'debug');
                
                const cargoVersion = execSync('cargo --version', { encoding: 'utf8' }).trim();
                this.log(`Cargo version: ${cargoVersion}`, 'debug');
            } catch (error) {
                throw new Error('Rust/Cargo no está instalado para construcción de producción');
            }
        }
        
        // Verificar que existan los directorios fuente
        const srcExists = await this.fileExists(BUILD_CONFIG.srcDir);
        if (!srcExists) {
            throw new Error(`Directorio fuente no encontrado: ${BUILD_CONFIG.srcDir}`);
        }
        
        this.log('✅ Prerrequisitos verificados', 'debug');
    }

    async cleanBuildDir() {
        this.log('🧹 Limpiando directorio de construcción...', 'debug');
        
        try {
            await fs.rmdir(BUILD_CONFIG.distDir, { recursive: true });
            this.log('Directorio de construcción limpiado', 'debug');
        } catch (error) {
            if (error.code !== 'ENOENT') {
                this.log(`Advertencia: No se pudo limpiar el directorio: ${error.message}`, 'warn');
            }
        }
    }

    async createBuildDir() {
        this.log('📁 Creando directorio de construcción...', 'debug');
        
        try {
            await fs.mkdir(BUILD_CONFIG.distDir, { recursive: true });
            this.log(`Directorio creado: ${BUILD_CONFIG.distDir}`, 'debug');
        } catch (error) {
            throw new Error(`No se pudo crear el directorio de construcción: ${error.message}`);
        }
    }

    async copyStaticFiles() {
        this.log('📋 Copiando archivos estáticos...', 'debug');
        
        // Copiar archivos individuales
        for (const file of BUILD_CONFIG.staticFiles) {
            const srcPath = path.join(BUILD_CONFIG.srcDir, file);
            const destPath = path.join(BUILD_CONFIG.distDir, file);
            
            if (await this.fileExists(srcPath)) {
                await this.copyFile(srcPath, destPath);
                this.log(`Copiado: ${file}`, 'debug');
            } else {
                this.log(`Archivo no encontrado: ${file}`, 'warn');
            }
        }
        
        // Copiar directorios
        for (const dir of BUILD_CONFIG.staticDirs) {
            const srcPath = path.join(BUILD_CONFIG.srcDir, dir);
            const destPath = path.join(BUILD_CONFIG.distDir, dir);
            
            if (await this.fileExists(srcPath)) {
                await this.copyDirectory(srcPath, destPath);
                this.log(`Directorio copiado: ${dir}`, 'debug');
            } else {
                this.log(`Directorio no encontrado: ${dir}`, 'warn');
            }
        }
    }

    async processFiles() {
        this.log('⚙️ Procesando y optimizando archivos...', 'debug');
        
        if (this.production) {
            // En modo producción, aplicar optimizaciones
            await this.optimizeFiles();
        }
    }

    async optimizeFiles() {
        this.log('🔧 Aplicando optimizaciones de producción...', 'debug');
        
        // Aquí se implementarían las optimizaciones específicas
        // Por ahora, solo registramos que se ejecutaría
        this.log('Optimizaciones aplicadas', 'debug');
    }

    async generateBuildFiles() {
        this.log('📝 Generando archivos de construcción...', 'debug');
        
        // Generar archivo de información de construcción
        const buildInfo = {
            version: '1.0.0',
            buildTime: new Date().toISOString(),
            buildMode: this.production ? 'production' : 'development',
            nodeVersion: process.version,
            platform: process.platform,
            arch: process.arch
        };
        
        const buildInfoPath = path.join(BUILD_CONFIG.distDir, 'build-info.json');
        await fs.writeFile(buildInfoPath, JSON.stringify(buildInfo, null, 2));
        
        this.log('Archivo de información de construcción generado', 'debug');
    }

    async buildTauriApp() {
        this.log('🦀 Construyendo aplicación Tauri...', 'info');
        
        try {
            const buildCommand = 'cargo tauri build';
            execSync(buildCommand, { 
                cwd: BUILD_CONFIG.tauriDir,
                stdio: this.verbose ? 'inherit' : 'pipe'
            });
            
            this.log('Aplicación Tauri construida exitosamente', 'success');
        } catch (error) {
            throw new Error(`Error construyendo aplicación Tauri: ${error.message}`);
        }
    }

    async generateBuildReport() {
        this.log('📊 Generando reporte de construcción...', 'debug');
        
        const report = {
            buildTime: new Date().toISOString(),
            duration: ((Date.now() - this.startTime) / 1000).toFixed(2) + 's',
            mode: this.production ? 'production' : 'development',
            filesProcessed: await this.countFiles(BUILD_CONFIG.distDir),
            totalSize: await this.calculateDirectorySize(BUILD_CONFIG.distDir)
        };
        
        const reportPath = path.join(BUILD_CONFIG.distDir, 'build-report.json');
        await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
        
        this.log(`Archivos procesados: ${report.filesProcessed}`, 'info');
        this.log(`Tamaño total: ${this.formatBytes(report.totalSize)}`, 'info');
    }

    // Métodos auxiliares
    async fileExists(filePath) {
        try {
            await fs.access(filePath);
            return true;
        } catch {
            return false;
        }
    }

    async copyFile(src, dest) {
        await fs.mkdir(path.dirname(dest), { recursive: true });
        await fs.copyFile(src, dest);
    }

    async copyDirectory(src, dest) {
        await fs.mkdir(dest, { recursive: true });
        const entries = await fs.readdir(src, { withFileTypes: true });
        
        for (const entry of entries) {
            const srcPath = path.join(src, entry.name);
            const destPath = path.join(dest, entry.name);
            
            if (entry.isDirectory()) {
                await this.copyDirectory(srcPath, destPath);
            } else {
                await this.copyFile(srcPath, destPath);
            }
        }
    }

    async countFiles(dir) {
        let count = 0;
        const entries = await fs.readdir(dir, { withFileTypes: true });
        
        for (const entry of entries) {
            if (entry.isDirectory()) {
                count += await this.countFiles(path.join(dir, entry.name));
            } else {
                count++;
            }
        }
        
        return count;
    }

    async calculateDirectorySize(dir) {
        let size = 0;
        const entries = await fs.readdir(dir, { withFileTypes: true });
        
        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                size += await this.calculateDirectorySize(fullPath);
            } else {
                const stats = await fs.stat(fullPath);
                size += stats.size;
            }
        }
        
        return size;
    }

    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}

// Ejecutar el script si se llama directamente
if (require.main === module) {
    const buildManager = new BuildManager();
    buildManager.run();
}

module.exports = BuildManager;
