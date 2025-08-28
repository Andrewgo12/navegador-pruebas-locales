/**
 * Sistema de Temas y Personalización
 * Temas completos y personalización como Chrome/Opera/Brave
 */

class ThemesSystem {
    constructor(browser) {
        this.browser = browser;
        this.currentTheme = 'dark';
        this.customThemes = new Map();
        this.themeVariables = new Map();
        this.animations = true;
        this.compactMode = false;
        this.customCSS = '';
        
        this.initializeBuiltInThemes();
    }

    async init() {
        console.log('🎨 Inicializando Sistema de Temas...');
        
        await this.loadThemeSettings();
        this.setupThemeControls();
        this.applyCurrentTheme();
        this.setupThemeDetection();
        
        console.log('✅ Sistema de Temas iniciado');
    }

    initializeBuiltInThemes() {
        // Tema Oscuro (por defecto)
        this.customThemes.set('dark', {
            id: 'dark',
            name: 'Oscuro',
            description: 'Tema oscuro para reducir fatiga visual',
            author: 'Sistema',
            version: '1.0.0',
            builtin: true,
            variables: {
                '--bg-primary': '#1a1a1a',
                '--bg-secondary': '#2d2d2d',
                '--bg-tertiary': '#3d3d3d',
                '--bg-hover': '#4d4d4d',
                '--text-primary': '#ffffff',
                '--text-secondary': '#cccccc',
                '--accent-color': '#007acc',
                '--border-color': '#555555',
                '--success-color': '#51cf66',
                '--warning-color': '#ffd93d',
                '--error-color': '#ff6b6b',
                '--info-color': '#74c0fc'
            }
        });
        
        // Tema Claro
        this.customThemes.set('light', {
            id: 'light',
            name: 'Claro',
            description: 'Tema claro para uso diurno',
            author: 'Sistema',
            version: '1.0.0',
            builtin: true,
            variables: {
                '--bg-primary': '#ffffff',
                '--bg-secondary': '#f5f5f5',
                '--bg-tertiary': '#e0e0e0',
                '--bg-hover': '#d0d0d0',
                '--text-primary': '#000000',
                '--text-secondary': '#666666',
                '--accent-color': '#0066cc',
                '--border-color': '#cccccc',
                '--success-color': '#28a745',
                '--warning-color': '#ffc107',
                '--error-color': '#dc3545',
                '--info-color': '#17a2b8'
            }
        });
        
        // Tema Azul
        this.customThemes.set('blue', {
            id: 'blue',
            name: 'Azul Profesional',
            description: 'Tema azul para entorno profesional',
            author: 'Sistema',
            version: '1.0.0',
            builtin: true,
            variables: {
                '--bg-primary': '#0f1419',
                '--bg-secondary': '#1e2328',
                '--bg-tertiary': '#2d3748',
                '--bg-hover': '#4a5568',
                '--text-primary': '#e2e8f0',
                '--text-secondary': '#a0aec0',
                '--accent-color': '#3182ce',
                '--border-color': '#4a5568',
                '--success-color': '#38a169',
                '--warning-color': '#d69e2e',
                '--error-color': '#e53e3e',
                '--info-color': '#3182ce'
            }
        });
        
        // Tema Verde
        this.customThemes.set('green', {
            id: 'green',
            name: 'Verde Desarrollador',
            description: 'Tema verde inspirado en terminales',
            author: 'Sistema',
            version: '1.0.0',
            builtin: true,
            variables: {
                '--bg-primary': '#0d1117',
                '--bg-secondary': '#161b22',
                '--bg-tertiary': '#21262d',
                '--bg-hover': '#30363d',
                '--text-primary': '#c9d1d9',
                '--text-secondary': '#8b949e',
                '--accent-color': '#238636',
                '--border-color': '#30363d',
                '--success-color': '#238636',
                '--warning-color': '#d29922',
                '--error-color': '#f85149',
                '--info-color': '#58a6ff'
            }
        });
        
        // Tema Morado
        this.customThemes.set('purple', {
            id: 'purple',
            name: 'Morado Creativo',
            description: 'Tema morado para creativos',
            author: 'Sistema',
            version: '1.0.0',
            builtin: true,
            variables: {
                '--bg-primary': '#1a0d1a',
                '--bg-secondary': '#2d1b2d',
                '--bg-tertiary': '#3d2b3d',
                '--bg-hover': '#4d3b4d',
                '--text-primary': '#f0e6f0',
                '--text-secondary': '#c9b3c9',
                '--accent-color': '#9f7aea',
                '--border-color': '#553c55',
                '--success-color': '#68d391',
                '--warning-color': '#f6e05e',
                '--error-color': '#fc8181',
                '--info-color': '#90cdf4'
            }
        });
        
        // Tema Alto Contraste
        this.customThemes.set('high-contrast', {
            id: 'high-contrast',
            name: 'Alto Contraste',
            description: 'Tema de alto contraste para accesibilidad',
            author: 'Sistema',
            version: '1.0.0',
            builtin: true,
            variables: {
                '--bg-primary': '#000000',
                '--bg-secondary': '#1a1a1a',
                '--bg-tertiary': '#333333',
                '--bg-hover': '#555555',
                '--text-primary': '#ffffff',
                '--text-secondary': '#ffffff',
                '--accent-color': '#ffff00',
                '--border-color': '#ffffff',
                '--success-color': '#00ff00',
                '--warning-color': '#ffff00',
                '--error-color': '#ff0000',
                '--info-color': '#00ffff'
            }
        });

        // Tema Cyberpunk
        this.customThemes.set('cyberpunk', {
            id: 'cyberpunk',
            name: 'Cyberpunk 2077',
            description: 'Tema futurista con colores neón',
            author: 'Sistema',
            version: '1.0.0',
            builtin: true,
            variables: {
                '--bg-primary': '#0a0a0a',
                '--bg-secondary': '#1a1a2e',
                '--bg-tertiary': '#16213e',
                '--bg-hover': '#0f3460',
                '--text-primary': '#00ff9f',
                '--text-secondary': '#00d4aa',
                '--accent-color': '#ff006e',
                '--border-color': '#0f3460',
                '--success-color': '#00ff9f',
                '--warning-color': '#ffbe0b',
                '--error-color': '#ff006e',
                '--info-color': '#8338ec'
            }
        });

        // Tema Dracula
        this.customThemes.set('dracula', {
            id: 'dracula',
            name: 'Dracula',
            description: 'Tema oscuro con toques de color',
            author: 'Sistema',
            version: '1.0.0',
            builtin: true,
            variables: {
                '--bg-primary': '#282a36',
                '--bg-secondary': '#44475a',
                '--bg-tertiary': '#6272a4',
                '--bg-hover': '#50fa7b',
                '--text-primary': '#f8f8f2',
                '--text-secondary': '#6272a4',
                '--accent-color': '#bd93f9',
                '--border-color': '#44475a',
                '--success-color': '#50fa7b',
                '--warning-color': '#f1fa8c',
                '--error-color': '#ff5555',
                '--info-color': '#8be9fd'
            }
        });

        // Tema Monokai
        this.customThemes.set('monokai', {
            id: 'monokai',
            name: 'Monokai Pro',
            description: 'Tema popular para programadores',
            author: 'Sistema',
            version: '1.0.0',
            builtin: true,
            variables: {
                '--bg-primary': '#2d2a2e',
                '--bg-secondary': '#403e41',
                '--bg-tertiary': '#5b595c',
                '--bg-hover': '#727072',
                '--text-primary': '#fcfcfa',
                '--text-secondary': '#c1c0c0',
                '--accent-color': '#ff6188',
                '--border-color': '#5b595c',
                '--success-color': '#a9dc76',
                '--warning-color': '#ffd866',
                '--error-color': '#ff6188',
                '--info-color': '#78dce8'
            }
        });

        // Tema Retro Wave
        this.customThemes.set('retro-wave', {
            id: 'retro-wave',
            name: 'Retro Wave',
            description: 'Tema retro inspirado en los años 80',
            author: 'Sistema',
            version: '1.0.0',
            builtin: true,
            variables: {
                '--bg-primary': '#2d1b69',
                '--bg-secondary': '#11052c',
                '--bg-tertiary': '#3d2352',
                '--bg-hover': '#4d2d62',
                '--text-primary': '#f72585',
                '--text-secondary': '#b5179e',
                '--accent-color': '#f72585',
                '--border-color': '#4d2d62',
                '--success-color': '#06ffa5',
                '--warning-color': '#ffbe0b',
                '--error-color': '#f72585',
                '--info-color': '#4361ee'
            }
        });
    }

    async loadThemeSettings() {
        try {
            if (window.__TAURI__) {
                const settings = await window.__TAURI__.invoke('load_theme_settings');
                if (settings) {
                    this.currentTheme = settings.currentTheme || 'dark';
                    this.animations = settings.animations !== false;
                    this.compactMode = settings.compactMode === true;
                    this.customCSS = settings.customCSS || '';
                }
            } else {
                const stored = localStorage.getItem('themeSettings');
                if (stored) {
                    const settings = JSON.parse(stored);
                    Object.assign(this, settings);
                }
            }
        } catch (error) {
            console.warn('Error al cargar configuración de temas:', error);
        }
    }

    setupThemeControls() {
        // Agregar botón de temas a la barra de herramientas
        const browserActions = document.querySelector('.browser-actions');
        if (!browserActions) return;
        
        const themesButton = document.createElement('button');
        themesButton.className = 'action-btn';
        themesButton.id = 'themesBtn';
        themesButton.title = 'Temas y Personalización';
        themesButton.innerHTML = '🎨';
        
        themesButton.addEventListener('click', () => {
            this.showThemesDialog();
        });
        
        browserActions.appendChild(themesButton);
    }

    applyCurrentTheme() {
        const theme = this.customThemes.get(this.currentTheme);
        if (!theme) return;
        
        // Aplicar variables CSS del tema
        Object.entries(theme.variables).forEach(([property, value]) => {
            document.documentElement.style.setProperty(property, value);
        });
        
        // Aplicar modo compacto si está habilitado
        if (this.compactMode) {
            document.body.classList.add('compact-mode');
        } else {
            document.body.classList.remove('compact-mode');
        }
        
        // Aplicar animaciones
        if (!this.animations) {
            document.body.classList.add('no-animations');
        } else {
            document.body.classList.remove('no-animations');
        }
        
        // Aplicar CSS personalizado
        this.applyCustomCSS();
        
        // Actualizar atributo de tema
        document.body.setAttribute('data-theme', this.currentTheme);

        // Actualizar meta theme-color para móviles
        this.updateThemeColor(theme.variables['--bg-primary']);

        // Notificar cambio de tema a otros componentes
        this.notifyThemeChange(theme);

        // Guardar configuración
        this.saveThemeSettings();

        console.log(`🎨 Tema aplicado: ${theme.name}`);
        this.browser.updateStatus(`🎨 Tema cambiado a: ${theme.name}`);
    }

    updateThemeColor(color) {
        let themeColorMeta = document.querySelector('meta[name="theme-color"]');
        if (!themeColorMeta) {
            themeColorMeta = document.createElement('meta');
            themeColorMeta.name = 'theme-color';
            document.head.appendChild(themeColorMeta);
        }
        themeColorMeta.content = color;
    }

    notifyThemeChange(theme) {
        // Notificar a otros sistemas sobre el cambio de tema
        const event = new CustomEvent('themeChanged', {
            detail: { theme: theme, themeId: this.currentTheme }
        });
        document.dispatchEvent(event);

        // Notificar a sistemas específicos
        if (this.browser.devToolsSystem) {
            this.browser.devToolsSystem.onThemeChanged(theme);
        }

        if (this.browser.extensionsSystem) {
            this.browser.extensionsSystem.onThemeChanged(theme);
        }
    }

    async saveThemeSettings() {
        const settings = {
            currentTheme: this.currentTheme,
            animations: this.animations,
            compactMode: this.compactMode,
            customCSS: this.customCSS
        };

        try {
            if (this.browser.isNativeApp) {
                await window.__TAURI__.invoke('save_theme_settings', { settings });
            } else {
                localStorage.setItem('themeSettings', JSON.stringify(settings));

                // Guardar temas personalizados
                const customThemes = {};
                this.customThemes.forEach((theme, id) => {
                    if (!theme.builtin) {
                        customThemes[id] = theme;
                    }
                });
                localStorage.setItem('customThemes', JSON.stringify(customThemes));
            }
        } catch (error) {
            console.error('Error guardando configuración de temas:', error);
        }
    }

    applyCustomCSS() {
        let customStyleElement = document.getElementById('customThemeCSS');
        
        if (!customStyleElement) {
            customStyleElement = document.createElement('style');
            customStyleElement.id = 'customThemeCSS';
            document.head.appendChild(customStyleElement);
        }
        
        customStyleElement.textContent = this.customCSS;
    }

    setupThemeDetection() {
        // Detectar preferencia del sistema
        if (window.matchMedia) {
            const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');
            
            darkModeQuery.addEventListener('change', (e) => {
                if (this.currentTheme === 'auto') {
                    this.applySystemTheme(e.matches);
                }
            });
        }
    }

    applySystemTheme(isDark) {
        const systemTheme = isDark ? 'dark' : 'light';
        this.switchTheme(systemTheme);
    }

    switchTheme(themeId) {
        if (!this.customThemes.has(themeId)) {
            console.warn(`Tema no encontrado: ${themeId}`);
            return false;
        }
        
        this.currentTheme = themeId;
        this.applyCurrentTheme();
        this.saveThemeSettings();
        
        this.browser.updateStatus(`Tema cambiado: ${this.customThemes.get(themeId).name}`);
        return true;
    }

    showThemesDialog() {
        const dialog = document.createElement('div');
        dialog.className = 'themes-dialog';
        dialog.innerHTML = `
            <div class="dialog-overlay">
                <div class="dialog-content themes-manager">
                    <div class="dialog-header">
                        <h3>🎨 Temas y Personalización</h3>
                        <button class="dialog-close">×</button>
                    </div>
                    <div class="themes-content">
                        <div class="themes-grid">
                            ${Array.from(this.customThemes.values()).map(theme => `
                                <div class="theme-card ${theme.id === this.currentTheme ? 'active' : ''}" 
                                     data-theme-id="${theme.id}">
                                    <div class="theme-preview" style="background: ${theme.variables['--bg-primary']}; color: ${theme.variables['--text-primary']};">
                                        <div class="preview-header" style="background: ${theme.variables['--bg-secondary']};">
                                            <div class="preview-buttons">
                                                <div class="preview-btn" style="background: ${theme.variables['--error-color']};"></div>
                                                <div class="preview-btn" style="background: ${theme.variables['--warning-color']};"></div>
                                                <div class="preview-btn" style="background: ${theme.variables['--success-color']};"></div>
                                            </div>
                                        </div>
                                        <div class="preview-content">
                                            <div class="preview-text" style="color: ${theme.variables['--text-primary']};">Aa</div>
                                            <div class="preview-accent" style="background: ${theme.variables['--accent-color']};"></div>
                                        </div>
                                    </div>
                                    <div class="theme-info">
                                        <div class="theme-name">${theme.name}</div>
                                        <div class="theme-description">${theme.description}</div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                        
                        <div class="theme-options">
                            <div class="option-group">
                                <label>
                                    <input type="checkbox" id="animationsToggle" ${this.animations ? 'checked' : ''}>
                                    Habilitar animaciones
                                </label>
                            </div>
                            <div class="option-group">
                                <label>
                                    <input type="checkbox" id="compactModeToggle" ${this.compactMode ? 'checked' : ''}>
                                    Modo compacto
                                </label>
                            </div>
                        </div>
                        
                        <div class="custom-css-section">
                            <h4>CSS Personalizado</h4>
                            <textarea id="customCSSEditor" placeholder="/* Agrega tu CSS personalizado aquí */">${this.customCSS}</textarea>
                            <div class="css-actions">
                                <button class="btn-secondary" id="resetCSS">🔄 Resetear</button>
                                <button class="btn-primary" id="applyCSS">✅ Aplicar</button>
                            </div>
                        </div>
                        
                        <div class="theme-actions">
                            <button class="btn-secondary" id="exportTheme">📤 Exportar Tema</button>
                            <button class="btn-secondary" id="importTheme">📥 Importar Tema</button>
                            <button class="btn-primary" id="createTheme">➕ Crear Tema</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(dialog);
        
        this.setupThemeDialogEvents(dialog);
    }

    setupThemeDialogEvents(dialog) {
        // Cerrar dialog
        dialog.querySelector('.dialog-close').addEventListener('click', () => {
            document.body.removeChild(dialog);
        });
        
        // Seleccionar tema
        dialog.querySelectorAll('.theme-card').forEach(card => {
            card.addEventListener('click', () => {
                const themeId = card.dataset.themeId;
                this.switchTheme(themeId);
                
                // Actualizar UI
                dialog.querySelectorAll('.theme-card').forEach(c => c.classList.remove('active'));
                card.classList.add('active');
            });
        });
        
        // Opciones de tema
        dialog.querySelector('#animationsToggle').addEventListener('change', (e) => {
            this.animations = e.target.checked;
            this.applyCurrentTheme();
            this.saveThemeSettings();
        });
        
        dialog.querySelector('#compactModeToggle').addEventListener('change', (e) => {
            this.compactMode = e.target.checked;
            this.applyCurrentTheme();
            this.saveThemeSettings();
        });
        
        // CSS personalizado
        dialog.querySelector('#applyCSS').addEventListener('click', () => {
            this.customCSS = dialog.querySelector('#customCSSEditor').value;
            this.applyCustomCSS();
            this.saveThemeSettings();
            this.browser.updateStatus('CSS personalizado aplicado');
        });
        
        dialog.querySelector('#resetCSS').addEventListener('click', () => {
            dialog.querySelector('#customCSSEditor').value = '';
            this.customCSS = '';
            this.applyCustomCSS();
            this.saveThemeSettings();
            this.browser.updateStatus('CSS personalizado reseteado');
        });
        
        // Acciones de tema
        dialog.querySelector('#exportTheme').addEventListener('click', () => {
            this.exportCurrentTheme();
        });
        
        dialog.querySelector('#importTheme').addEventListener('click', () => {
            this.showImportThemeDialog();
        });
        
        dialog.querySelector('#createTheme').addEventListener('click', () => {
            this.showCreateThemeDialog();
        });
    }

    async exportCurrentTheme() {
        const theme = this.customThemes.get(this.currentTheme);
        if (!theme) return;
        
        const exportData = {
            ...theme,
            customCSS: this.customCSS,
            animations: this.animations,
            compactMode: this.compactMode,
            exportDate: new Date().toISOString(),
            browserVersion: '1.0.0'
        };
        
        if (window.__TAURI__) {
            try {
                const filePath = await window.__TAURI__.dialog.save({
                    defaultPath: `${theme.name.toLowerCase().replace(/\s+/g, '-')}-theme.json`,
                    filters: [{
                        name: 'Theme Files',
                        extensions: ['json']
                    }]
                });
                
                if (filePath) {
                    await window.__TAURI__.fs.writeTextFile(filePath, JSON.stringify(exportData, null, 2));
                    this.browser.updateStatus('Tema exportado correctamente');
                }
            } catch (error) {
                console.error('Error al exportar tema:', error);
            }
        } else {
            // Fallback para navegador web
            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${theme.name.toLowerCase().replace(/\s+/g, '-')}-theme.json`;
            a.click();
            URL.revokeObjectURL(url);
        }
    }

    showImportThemeDialog() {
        if (window.__TAURI__) {
            window.__TAURI__.dialog.open({
                filters: [{
                    name: 'Theme Files',
                    extensions: ['json']
                }]
            }).then(async (filePath) => {
                if (filePath) {
                    try {
                        const themeData = await window.__TAURI__.fs.readTextFile(filePath);
                        const theme = JSON.parse(themeData);
                        await this.importTheme(theme);
                    } catch (error) {
                        console.error('Error al importar tema:', error);
                        this.browser.updateStatus('Error al importar tema');
                    }
                }
            });
        } else {
            // Fallback para navegador web
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json';
            input.onchange = async (e) => {
                const file = e.target.files[0];
                if (file) {
                    try {
                        const text = await file.text();
                        const theme = JSON.parse(text);
                        await this.importTheme(theme);
                    } catch (error) {
                        console.error('Error al importar tema:', error);
                        this.browser.updateStatus('Error al importar tema');
                    }
                }
            };
            input.click();
        }
    }

    async importTheme(themeData) {
        // Validar estructura del tema
        if (!themeData.id || !themeData.name || !themeData.variables) {
            throw new Error('Formato de tema inválido');
        }
        
        // Generar ID único si ya existe
        let themeId = themeData.id;
        if (this.customThemes.has(themeId)) {
            themeId = `${themeId}-imported-${Date.now()}`;
            themeData.id = themeId;
        }
        
        // Registrar tema
        this.customThemes.set(themeId, {
            ...themeData,
            builtin: false,
            imported: true,
            importDate: Date.now()
        });
        
        await this.saveThemeSettings();
        this.browser.updateStatus(`Tema importado: ${themeData.name}`);
        
        // Aplicar tema importado
        this.switchTheme(themeId);
    }

    showCreateThemeDialog() {
        const dialog = document.createElement('div');
        dialog.className = 'create-theme-dialog';
        dialog.innerHTML = `
            <div class="dialog-overlay">
                <div class="dialog-content theme-creator">
                    <div class="dialog-header">
                        <h3>➕ Crear Tema Personalizado</h3>
                        <button class="dialog-close">×</button>
                    </div>
                    <div class="theme-creator-content">
                        <div class="theme-basic-info">
                            <input type="text" id="themeName" placeholder="Nombre del tema">
                            <input type="text" id="themeDescription" placeholder="Descripción del tema">
                        </div>
                        <div class="color-picker-grid">
                            <div class="color-group">
                                <label>Fondo Principal</label>
                                <input type="color" id="bgPrimary" value="#1a1a1a">
                            </div>
                            <div class="color-group">
                                <label>Fondo Secundario</label>
                                <input type="color" id="bgSecondary" value="#2d2d2d">
                            </div>
                            <div class="color-group">
                                <label>Texto Principal</label>
                                <input type="color" id="textPrimary" value="#ffffff">
                            </div>
                            <div class="color-group">
                                <label>Color de Acento</label>
                                <input type="color" id="accentColor" value="#007acc">
                            </div>
                        </div>
                        <div class="theme-preview-live" id="themePreviewLive">
                            <div class="preview-browser">
                                <div class="preview-toolbar">
                                    <div class="preview-nav-btn"></div>
                                    <div class="preview-address-bar"></div>
                                </div>
                                <div class="preview-content">Vista previa del tema</div>
                            </div>
                        </div>
                        <div class="theme-creator-actions">
                            <button class="btn-secondary" id="cancelCreate">Cancelar</button>
                            <button class="btn-primary" id="saveTheme">💾 Guardar Tema</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(dialog);
        
        // Event listeners
        dialog.querySelector('.dialog-close').addEventListener('click', () => {
            document.body.removeChild(dialog);
        });
        
        dialog.querySelector('#cancelCreate').addEventListener('click', () => {
            document.body.removeChild(dialog);
        });
        
        dialog.querySelector('#saveTheme').addEventListener('click', () => {
            this.saveCustomTheme(dialog);
        });
        
        // Live preview
        dialog.querySelectorAll('input[type="color"]').forEach(input => {
            input.addEventListener('input', () => {
                this.updateThemePreview(dialog);
            });
        });
    }

    updateThemePreview(dialog) {
        const preview = dialog.querySelector('#themePreviewLive');
        const bgPrimary = dialog.querySelector('#bgPrimary').value;
        const bgSecondary = dialog.querySelector('#bgSecondary').value;
        const textPrimary = dialog.querySelector('#textPrimary').value;
        const accentColor = dialog.querySelector('#accentColor').value;
        
        preview.style.setProperty('--preview-bg-primary', bgPrimary);
        preview.style.setProperty('--preview-bg-secondary', bgSecondary);
        preview.style.setProperty('--preview-text-primary', textPrimary);
        preview.style.setProperty('--preview-accent-color', accentColor);
    }

    async saveCustomTheme(dialog) {
        const name = dialog.querySelector('#themeName').value.trim();
        const description = dialog.querySelector('#themeDescription').value.trim();
        
        if (!name) {
            alert('Por favor ingresa un nombre para el tema');
            return;
        }
        
        const themeId = name.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now();
        
        const customTheme = {
            id: themeId,
            name,
            description: description || 'Tema personalizado',
            author: 'Usuario',
            version: '1.0.0',
            builtin: false,
            created: Date.now(),
            variables: {
                '--bg-primary': dialog.querySelector('#bgPrimary').value,
                '--bg-secondary': dialog.querySelector('#bgSecondary').value,
                '--bg-tertiary': this.lightenColor(dialog.querySelector('#bgSecondary').value, 20),
                '--bg-hover': this.lightenColor(dialog.querySelector('#bgSecondary').value, 40),
                '--text-primary': dialog.querySelector('#textPrimary').value,
                '--text-secondary': this.adjustOpacity(dialog.querySelector('#textPrimary').value, 0.7),
                '--accent-color': dialog.querySelector('#accentColor').value,
                '--border-color': this.lightenColor(dialog.querySelector('#bgPrimary').value, 60),
                '--success-color': '#51cf66',
                '--warning-color': '#ffd93d',
                '--error-color': '#ff6b6b',
                '--info-color': '#74c0fc'
            }
        };
        
        this.customThemes.set(themeId, customTheme);
        await this.saveThemeSettings();
        
        this.browser.updateStatus(`Tema creado: ${name}`);
        document.body.removeChild(dialog);
        
        // Aplicar el nuevo tema
        this.switchTheme(themeId);
    }

    lightenColor(color, percent) {
        // Función auxiliar para aclarar colores
        const num = parseInt(color.replace("#", ""), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;
        return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
            (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
            (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
    }

    adjustOpacity(color, opacity) {
        // Convertir color hex a rgba con opacidad
        const hex = color.replace('#', '');
        const r = parseInt(hex.substr(0, 2), 16);
        const g = parseInt(hex.substr(2, 2), 16);
        const b = parseInt(hex.substr(4, 2), 16);
        return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    }

    async saveThemeSettings() {
        const settings = {
            currentTheme: this.currentTheme,
            animations: this.animations,
            compactMode: this.compactMode,
            customCSS: this.customCSS,
            customThemes: Array.from(this.customThemes.entries()).filter(([id, theme]) => !theme.builtin)
        };
        
        if (window.__TAURI__) {
            try {
                await window.__TAURI__.invoke('save_theme_settings', { settings });
            } catch (error) {
                console.error('Error al guardar configuración de temas:', error);
            }
        } else {
            localStorage.setItem('themeSettings', JSON.stringify(settings));
        }
    }

    getAvailableThemes() {
        return Array.from(this.customThemes.values());
    }

    deleteCustomTheme(themeId) {
        const theme = this.customThemes.get(themeId);
        if (!theme || theme.builtin) return false;
        
        this.customThemes.delete(themeId);
        
        // Si era el tema actual, cambiar a tema por defecto
        if (this.currentTheme === themeId) {
            this.switchTheme('dark');
        }
        
        this.saveThemeSettings();
        return true;
    }

    getStats() {
        return {
            currentTheme: this.currentTheme,
            totalThemes: this.customThemes.size,
            builtinThemes: Array.from(this.customThemes.values()).filter(t => t.builtin).length,
            customThemes: Array.from(this.customThemes.values()).filter(t => !t.builtin).length,
            animations: this.animations,
            compactMode: this.compactMode,
            hasCustomCSS: this.customCSS.length > 0
        };
    }
}

// Exportar para uso global
window.ThemesSystem = ThemesSystem;
