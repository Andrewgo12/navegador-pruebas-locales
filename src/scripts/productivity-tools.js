class ProductivityTools {
    constructor(browser) {
        this.browser = browser;
        this.notes = new Map();
        this.tasks = new Map();
        this.bookmarks = new Map();
        this.sessions = new Map();
        this.workspaces = new Map();
        this.focusMode = false;
        this.pomodoroTimer = null;
        this.pomodoroState = {
            isRunning: false,
            timeLeft: 25 * 60, // 25 minutos
            isBreak: false,
            completedPomodoros: 0
        };
        
        this.init();
    }

    async init() {
        await this.loadProductivityData();
        this.setupEventListeners();
        this.setupKeyboardShortcuts();
        
        console.log('📋 Productivity Tools inicializado');
    }

    async loadProductivityData() {
        try {
            // Cargar notas
            const notesData = localStorage.getItem('productivityNotes');
            if (notesData) {
                const notes = JSON.parse(notesData);
                notes.forEach(note => this.notes.set(note.id, note));
            }

            // Cargar tareas
            const tasksData = localStorage.getItem('productivityTasks');
            if (tasksData) {
                const tasks = JSON.parse(tasksData);
                tasks.forEach(task => this.tasks.set(task.id, task));
            }

            // Cargar sesiones de trabajo
            const sessionsData = localStorage.getItem('workSessions');
            if (sessionsData) {
                const sessions = JSON.parse(sessionsData);
                sessions.forEach(session => this.sessions.set(session.id, session));
            }

            // Cargar espacios de trabajo
            const workspacesData = localStorage.getItem('workspaces');
            if (workspacesData) {
                const workspaces = JSON.parse(workspacesData);
                workspaces.forEach(workspace => this.workspaces.set(workspace.id, workspace));
            }

            console.log(`📊 Cargados: ${this.notes.size} notas, ${this.tasks.size} tareas, ${this.sessions.size} sesiones`);
        } catch (error) {
            console.error('Error cargando datos de productividad:', error);
        }
    }

    setupEventListeners() {
        // Escuchar eventos de productividad
        document.addEventListener('productivity-action', (e) => {
            this.handleProductivityAction(e.detail);
        });

        // Escuchar cambios de pestaña para tracking de tiempo
        document.addEventListener('tab-activated', (e) => {
            this.trackTabTime(e.detail.tabId);
        });
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+Shift+N - Nueva nota rápida
            if (e.ctrlKey && e.shiftKey && e.key === 'N') {
                e.preventDefault();
                this.showQuickNote();
            }

            // Ctrl+Shift+L - Lista de tareas
            if (e.ctrlKey && e.shiftKey && e.key === 'L') {
                e.preventDefault();
                this.showTaskList();
            }

            // Ctrl+Shift+P - Pomodoro timer
            if (e.ctrlKey && e.shiftKey && e.key === 'P') {
                e.preventDefault();
                this.togglePomodoro();
            }

            // Ctrl+Shift+F - Modo focus
            if (e.ctrlKey && e.shiftKey && e.key === 'F') {
                e.preventDefault();
                this.toggleFocusMode();
            }
        });
    }

    showQuickNote() {
        const modal = this.createQuickNoteModal();
        document.body.appendChild(modal);
    }

    createQuickNoteModal() {
        const modal = document.createElement('div');
        modal.className = 'quick-note-modal';
        modal.innerHTML = `
            <div class="quick-note-dialog">
                <div class="quick-note-header">
                    <h3>📝 Nota Rápida</h3>
                    <button onclick="this.closest('.quick-note-modal').remove()">×</button>
                </div>
                <div class="quick-note-content">
                    <input type="text" class="note-title" placeholder="Título de la nota..." autofocus>
                    <textarea class="note-content" placeholder="Escribe tu nota aquí..." rows="6"></textarea>
                    <div class="note-tags">
                        <input type="text" class="note-tags-input" placeholder="Etiquetas (separadas por comas)">
                    </div>
                </div>
                <div class="quick-note-actions">
                    <button class="btn-secondary" onclick="this.closest('.quick-note-modal').remove()">Cancelar</button>
                    <button class="btn-primary" onclick="saveQuickNote(this)">💾 Guardar</button>
                </div>
            </div>
        `;

        // Agregar estilos
        if (!document.getElementById('quickNoteStyles')) {
            const style = document.createElement('style');
            style.id = 'quickNoteStyles';
            style.textContent = `
                .quick-note-modal {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.7);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 10000;
                    animation: fadeIn 0.3s ease;
                }

                .quick-note-dialog {
                    background: var(--bg-secondary, #2d2d2d);
                    border-radius: 8px;
                    width: 90%;
                    max-width: 500px;
                    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
                }

                .quick-note-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 20px;
                    border-bottom: 1px solid var(--border-color, #555);
                }

                .quick-note-header h3 {
                    margin: 0;
                    color: var(--text-primary, #fff);
                }

                .quick-note-header button {
                    background: none;
                    border: none;
                    color: var(--text-secondary, #ccc);
                    font-size: 18px;
                    cursor: pointer;
                }

                .quick-note-content {
                    padding: 20px;
                }

                .note-title, .note-content, .note-tags-input {
                    width: 100%;
                    padding: 12px;
                    border: 1px solid var(--border-color, #555);
                    border-radius: 4px;
                    background: var(--bg-tertiary, #3d3d3d);
                    color: var(--text-primary, #fff);
                    font-size: 14px;
                    margin-bottom: 12px;
                    font-family: inherit;
                }

                .note-content {
                    resize: vertical;
                    min-height: 120px;
                }

                .quick-note-actions {
                    display: flex;
                    gap: 12px;
                    justify-content: flex-end;
                    padding: 20px;
                    border-top: 1px solid var(--border-color, #555);
                }

                .btn-primary, .btn-secondary {
                    padding: 8px 16px;
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 13px;
                }

                .btn-primary {
                    background: var(--accent-color, #007acc);
                    color: white;
                }

                .btn-secondary {
                    background: var(--bg-tertiary, #3d3d3d);
                    color: var(--text-primary, #fff);
                    border: 1px solid var(--border-color, #555);
                }
            `;
            document.head.appendChild(style);
        }

        // Función global para guardar nota
        window.saveQuickNote = (button) => {
            const modal = button.closest('.quick-note-modal');
            const title = modal.querySelector('.note-title').value.trim();
            const content = modal.querySelector('.note-content').value.trim();
            const tags = modal.querySelector('.note-tags-input').value.trim();

            if (!title && !content) {
                alert('Por favor, ingresa un título o contenido para la nota');
                return;
            }

            const note = {
                id: this.generateId(),
                title: title || 'Nota sin título',
                content,
                tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
                created: Date.now(),
                modified: Date.now()
            };

            this.notes.set(note.id, note);
            this.saveProductivityData();
            
            modal.remove();
            this.browser.updateStatus(`📝 Nota guardada: ${note.title}`);
        };

        return modal;
    }

    showTaskList() {
        const taskPage = this.generateTaskListPage();
        this.browser.createNewTab('data:text/html,' + encodeURIComponent(taskPage));
    }

    generateTaskListPage() {
        const tasks = Array.from(this.tasks.values());
        const completedTasks = tasks.filter(task => task.completed);
        const pendingTasks = tasks.filter(task => !task.completed);

        return `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Lista de Tareas</title>
                <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #1a1a1a; color: #fff; }
                    .tasks-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
                    .task-stats { display: flex; gap: 20px; margin-bottom: 30px; }
                    .stat-card { background: #2d2d2d; padding: 16px; border-radius: 8px; text-align: center; min-width: 100px; }
                    .stat-value { font-size: 24px; font-weight: bold; color: #007acc; }
                    .stat-label { font-size: 12px; color: #ccc; margin-top: 4px; }
                    .task-input { display: flex; gap: 12px; margin-bottom: 30px; }
                    .task-input input { flex: 1; padding: 12px; border: 1px solid #555; border-radius: 4px; background: #2d2d2d; color: #fff; }
                    .task-sections { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; }
                    .task-section h3 { margin: 0 0 16px 0; color: #fff; }
                    .task-item { display: flex; align-items: center; gap: 12px; padding: 12px; background: #2d2d2d; border-radius: 6px; margin-bottom: 8px; }
                    .task-checkbox { width: 18px; height: 18px; border: 2px solid #555; border-radius: 3px; cursor: pointer; }
                    .task-checkbox.completed { background: #007acc; border-color: #007acc; }
                    .task-text { flex: 1; }
                    .task-text.completed { text-decoration: line-through; opacity: 0.6; }
                    .task-priority { padding: 2px 6px; border-radius: 10px; font-size: 10px; }
                    .priority-high { background: #ff6b6b; color: white; }
                    .priority-medium { background: #feca57; color: black; }
                    .priority-low { background: #51cf66; color: white; }
                    .btn { padding: 8px 16px; border: none; border-radius: 4px; cursor: pointer; font-size: 13px; }
                    .btn-primary { background: #007acc; color: white; }
                    .btn-danger { background: #ff6b6b; color: white; }
                </style>
            </head>
            <body>
                <div class="tasks-header">
                    <h1>📋 Lista de Tareas</h1>
                    <button class="btn btn-primary" onclick="exportTasks()">📤 Exportar</button>
                </div>
                
                <div class="task-stats">
                    <div class="stat-card">
                        <div class="stat-value">${pendingTasks.length}</div>
                        <div class="stat-label">Pendientes</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${completedTasks.length}</div>
                        <div class="stat-label">Completadas</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${tasks.length}</div>
                        <div class="stat-label">Total</div>
                    </div>
                </div>
                
                <div class="task-input">
                    <input type="text" id="newTaskInput" placeholder="Nueva tarea..." onkeypress="if(event.key==='Enter') addTask()">
                    <select id="taskPriority">
                        <option value="low">Baja</option>
                        <option value="medium" selected>Media</option>
                        <option value="high">Alta</option>
                    </select>
                    <button class="btn btn-primary" onclick="addTask()">➕ Agregar</button>
                </div>
                
                <div class="task-sections">
                    <div class="pending-tasks">
                        <h3>⏳ Tareas Pendientes</h3>
                        ${pendingTasks.map(task => `
                            <div class="task-item">
                                <div class="task-checkbox" onclick="toggleTask('${task.id}')"></div>
                                <div class="task-text">${task.text}</div>
                                <div class="task-priority priority-${task.priority}">${task.priority.toUpperCase()}</div>
                                <button class="btn btn-danger" onclick="deleteTask('${task.id}')">🗑️</button>
                            </div>
                        `).join('')}
                    </div>
                    
                    <div class="completed-tasks">
                        <h3>✅ Tareas Completadas</h3>
                        ${completedTasks.map(task => `
                            <div class="task-item">
                                <div class="task-checkbox completed" onclick="toggleTask('${task.id}')">✓</div>
                                <div class="task-text completed">${task.text}</div>
                                <div class="task-priority priority-${task.priority}">${task.priority.toUpperCase()}</div>
                                <button class="btn btn-danger" onclick="deleteTask('${task.id}')">🗑️</button>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <script>
                    function addTask() {
                        const input = document.getElementById('newTaskInput');
                        const priority = document.getElementById('taskPriority').value;
                        const text = input.value.trim();
                        
                        if (!text) return;
                        
                        if (window.parent && window.parent.nativeBrowser) {
                            window.parent.nativeBrowser.productivityTools.addTask(text, priority);
                            setTimeout(() => location.reload(), 500);
                        }
                        
                        input.value = '';
                    }
                    
                    function toggleTask(taskId) {
                        if (window.parent && window.parent.nativeBrowser) {
                            window.parent.nativeBrowser.productivityTools.toggleTask(taskId);
                            setTimeout(() => location.reload(), 500);
                        }
                    }
                    
                    function deleteTask(taskId) {
                        if (confirm('¿Eliminar esta tarea?')) {
                            if (window.parent && window.parent.nativeBrowser) {
                                window.parent.nativeBrowser.productivityTools.deleteTask(taskId);
                                setTimeout(() => location.reload(), 500);
                            }
                        }
                    }
                    
                    function exportTasks() {
                        if (window.parent && window.parent.nativeBrowser) {
                            window.parent.nativeBrowser.productivityTools.exportTasks();
                        }
                    }
                </script>
            </body>
            </html>
        `;
    }

    addTask(text, priority = 'medium') {
        const task = {
            id: this.generateId(),
            text,
            priority,
            completed: false,
            created: Date.now()
        };

        this.tasks.set(task.id, task);
        this.saveProductivityData();
        this.browser.updateStatus(`📋 Tarea agregada: ${text}`);
    }

    toggleTask(taskId) {
        const task = this.tasks.get(taskId);
        if (task) {
            task.completed = !task.completed;
            task.modified = Date.now();
            this.saveProductivityData();
            
            const status = task.completed ? 'completada' : 'reactivada';
            this.browser.updateStatus(`✅ Tarea ${status}: ${task.text}`);
        }
    }

    deleteTask(taskId) {
        const task = this.tasks.get(taskId);
        if (task) {
            this.tasks.delete(taskId);
            this.saveProductivityData();
            this.browser.updateStatus(`🗑️ Tarea eliminada: ${task.text}`);
        }
    }

    exportTasks() {
        const tasks = Array.from(this.tasks.values());
        const exportData = {
            tasks,
            exported: Date.now(),
            version: '1.0.0'
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tareas-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);

        this.browser.updateStatus('📤 Tareas exportadas');
    }

    togglePomodoro() {
        if (this.pomodoroState.isRunning) {
            this.pausePomodoro();
        } else {
            this.startPomodoro();
        }
    }

    startPomodoro() {
        this.pomodoroState.isRunning = true;
        this.showPomodoroTimer();
        
        this.pomodoroTimer = setInterval(() => {
            this.pomodoroState.timeLeft--;
            this.updatePomodoroDisplay();
            
            if (this.pomodoroState.timeLeft <= 0) {
                this.completePomodoroSession();
            }
        }, 1000);

        this.browser.updateStatus('🍅 Pomodoro iniciado');
    }

    pausePomodoro() {
        this.pomodoroState.isRunning = false;
        if (this.pomodoroTimer) {
            clearInterval(this.pomodoroTimer);
            this.pomodoroTimer = null;
        }
        this.browser.updateStatus('⏸️ Pomodoro pausado');
    }

    completePomodoroSession() {
        this.pausePomodoro();
        
        if (this.pomodoroState.isBreak) {
            // Fin del descanso, iniciar nuevo pomodoro
            this.pomodoroState.isBreak = false;
            this.pomodoroState.timeLeft = 25 * 60;
            this.browser.updateStatus('✅ Descanso completado. ¡Listo para trabajar!');
        } else {
            // Fin del pomodoro, iniciar descanso
            this.pomodoroState.completedPomodoros++;
            this.pomodoroState.isBreak = true;
            
            // Descanso largo cada 4 pomodoros
            const breakTime = this.pomodoroState.completedPomodoros % 4 === 0 ? 15 * 60 : 5 * 60;
            this.pomodoroState.timeLeft = breakTime;
            
            this.browser.updateStatus('🎉 ¡Pomodoro completado! Tiempo de descanso.');
        }
        
        this.updatePomodoroDisplay();
        this.showPomodoroNotification();
    }

    showPomodoroTimer() {
        let timer = document.getElementById('pomodoroTimer');
        if (!timer) {
            timer = document.createElement('div');
            timer.id = 'pomodoroTimer';
            timer.className = 'pomodoro-timer';
            timer.innerHTML = `
                <div class="pomodoro-display">
                    <div class="pomodoro-time">25:00</div>
                    <div class="pomodoro-status">Trabajando</div>
                    <div class="pomodoro-controls">
                        <button onclick="window.nativeBrowser.productivityTools.togglePomodoro()">⏸️</button>
                        <button onclick="window.nativeBrowser.productivityTools.resetPomodoro()">🔄</button>
                    </div>
                </div>
            `;
            
            // Agregar estilos
            if (!document.getElementById('pomodoroStyles')) {
                const style = document.createElement('style');
                style.id = 'pomodoroStyles';
                style.textContent = `
                    .pomodoro-timer {
                        position: fixed;
                        top: 20px;
                        right: 20px;
                        background: var(--bg-secondary, #2d2d2d);
                        border: 1px solid var(--border-color, #555);
                        border-radius: 8px;
                        padding: 16px;
                        z-index: 1000;
                        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                    }

                    .pomodoro-display {
                        text-align: center;
                    }

                    .pomodoro-time {
                        font-size: 24px;
                        font-weight: bold;
                        color: var(--accent-color, #007acc);
                        margin-bottom: 8px;
                    }

                    .pomodoro-status {
                        font-size: 12px;
                        color: var(--text-secondary, #ccc);
                        margin-bottom: 12px;
                    }

                    .pomodoro-controls {
                        display: flex;
                        gap: 8px;
                        justify-content: center;
                    }

                    .pomodoro-controls button {
                        background: var(--bg-tertiary, #3d3d3d);
                        border: 1px solid var(--border-color, #555);
                        color: var(--text-primary, #fff);
                        border-radius: 4px;
                        padding: 6px 12px;
                        cursor: pointer;
                        font-size: 14px;
                    }

                    .pomodoro-controls button:hover {
                        background: var(--bg-hover, #4d4d4d);
                    }
                `;
                document.head.appendChild(style);
            }
            
            document.body.appendChild(timer);
        }
        
        this.updatePomodoroDisplay();
    }

    updatePomodoroDisplay() {
        const timer = document.getElementById('pomodoroTimer');
        if (!timer) return;
        
        const minutes = Math.floor(this.pomodoroState.timeLeft / 60);
        const seconds = this.pomodoroState.timeLeft % 60;
        const timeText = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        const timeDisplay = timer.querySelector('.pomodoro-time');
        const statusDisplay = timer.querySelector('.pomodoro-status');
        
        if (timeDisplay) timeDisplay.textContent = timeText;
        if (statusDisplay) {
            statusDisplay.textContent = this.pomodoroState.isBreak ? 'Descansando' : 'Trabajando';
        }
    }

    resetPomodoro() {
        this.pausePomodoro();
        this.pomodoroState.timeLeft = 25 * 60;
        this.pomodoroState.isBreak = false;
        this.updatePomodoroDisplay();
        this.browser.updateStatus('🔄 Pomodoro reiniciado');
    }

    showPomodoroNotification() {
        if ('Notification' in window && Notification.permission === 'granted') {
            const title = this.pomodoroState.isBreak ? '🎉 ¡Pomodoro completado!' : '✅ Descanso terminado';
            const body = this.pomodoroState.isBreak ? 'Tiempo de descanso' : 'Listo para trabajar';
            
            new Notification(title, { body, icon: '/favicon.ico' });
        }
    }

    toggleFocusMode() {
        this.focusMode = !this.focusMode;
        
        if (this.focusMode) {
            this.enableFocusMode();
        } else {
            this.disableFocusMode();
        }
    }

    enableFocusMode() {
        // Ocultar elementos distractores
        document.body.classList.add('focus-mode');
        
        // Agregar overlay de focus
        const overlay = document.createElement('div');
        overlay.id = 'focusOverlay';
        overlay.className = 'focus-overlay';
        overlay.innerHTML = `
            <div class="focus-message">
                <h2>🎯 Modo Focus Activado</h2>
                <p>Minimizando distracciones para máxima productividad</p>
                <button onclick="window.nativeBrowser.productivityTools.disableFocusMode()">Salir del Modo Focus</button>
            </div>
        `;
        
        document.body.appendChild(overlay);
        
        // Ocultar notificaciones no esenciales
        this.suppressNotifications = true;
        
        this.browser.updateStatus('🎯 Modo Focus activado');
        
        // Auto-desactivar después de 2 horas
        setTimeout(() => {
            if (this.focusMode) {
                this.disableFocusMode();
            }
        }, 2 * 60 * 60 * 1000);
    }

    disableFocusMode() {
        this.focusMode = false;
        document.body.classList.remove('focus-mode');
        
        const overlay = document.getElementById('focusOverlay');
        if (overlay) {
            overlay.remove();
        }
        
        this.suppressNotifications = false;
        this.browser.updateStatus('🎯 Modo Focus desactivado');
    }

    trackTabTime(tabId) {
        const now = Date.now();
        
        // Finalizar tracking de pestaña anterior
        if (this.currentTrackedTab) {
            const session = this.sessions.get(this.currentTrackedTab) || {
                id: this.currentTrackedTab,
                url: '',
                title: '',
                timeSpent: 0,
                visits: []
            };
            
            session.timeSpent += now - this.trackingStartTime;
            this.sessions.set(this.currentTrackedTab, session);
        }
        
        // Iniciar tracking de nueva pestaña
        this.currentTrackedTab = tabId;
        this.trackingStartTime = now;
    }

    generateProductivityReport() {
        const report = {
            period: 'today',
            date: new Date().toISOString().split('T')[0],
            tasks: {
                total: this.tasks.size,
                completed: Array.from(this.tasks.values()).filter(t => t.completed).length,
                pending: Array.from(this.tasks.values()).filter(t => !t.completed).length
            },
            pomodoros: this.pomodoroState.completedPomodoros,
            notes: this.notes.size,
            focusTime: this.calculateFocusTime(),
            topSites: this.getTopSites()
        };
        
        return report;
    }

    calculateFocusTime() {
        // Calcular tiempo total en modo focus hoy
        return 0; // Implementar lógica de cálculo
    }

    getTopSites() {
        // Obtener sitios más visitados
        return Array.from(this.sessions.values())
            .sort((a, b) => b.timeSpent - a.timeSpent)
            .slice(0, 5)
            .map(session => ({
                url: session.url,
                title: session.title,
                timeSpent: session.timeSpent
            }));
    }

    async saveProductivityData() {
        try {
            localStorage.setItem('productivityNotes', JSON.stringify(Array.from(this.notes.values())));
            localStorage.setItem('productivityTasks', JSON.stringify(Array.from(this.tasks.values())));
            localStorage.setItem('workSessions', JSON.stringify(Array.from(this.sessions.values())));
            localStorage.setItem('workspaces', JSON.stringify(Array.from(this.workspaces.values())));
        } catch (error) {
            console.error('Error guardando datos de productividad:', error);
        }
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    openProductivityDashboard() {
        const report = this.generateProductivityReport();
        const dashboardPage = this.generateProductivityDashboard(report);
        this.browser.createNewTab('data:text/html,' + encodeURIComponent(dashboardPage));
    }

    generateProductivityDashboard(report) {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Dashboard de Productividad</title>
                <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #1a1a1a; color: #fff; }
                    .dashboard-header { text-align: center; margin-bottom: 40px; }
                    .dashboard-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 40px; }
                    .stat-card { background: #2d2d2d; border-radius: 8px; padding: 20px; text-align: center; border: 1px solid #555; }
                    .stat-value { font-size: 32px; font-weight: bold; color: #007acc; margin-bottom: 8px; }
                    .stat-label { color: #ccc; font-size: 14px; }
                    .dashboard-sections { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; }
                    .dashboard-section { background: #2d2d2d; border-radius: 8px; padding: 20px; border: 1px solid #555; }
                    .section-title { font-size: 18px; font-weight: 500; margin-bottom: 16px; color: #fff; }
                    .progress-bar { width: 100%; height: 8px; background: #555; border-radius: 4px; overflow: hidden; margin: 8px 0; }
                    .progress-fill { height: 100%; background: #007acc; border-radius: 4px; }
                </style>
            </head>
            <body>
                <div class="dashboard-header">
                    <h1>📊 Dashboard de Productividad</h1>
                    <p>Resumen de tu actividad de hoy</p>
                </div>
                
                <div class="dashboard-stats">
                    <div class="stat-card">
                        <div class="stat-value">${report.tasks.completed}</div>
                        <div class="stat-label">Tareas Completadas</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${report.pomodoros}</div>
                        <div class="stat-label">Pomodoros</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${report.notes}</div>
                        <div class="stat-label">Notas Creadas</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${Math.round(report.focusTime / 60)}</div>
                        <div class="stat-label">Minutos de Focus</div>
                    </div>
                </div>
                
                <div class="dashboard-sections">
                    <div class="dashboard-section">
                        <div class="section-title">📋 Progreso de Tareas</div>
                        <div>Completadas: ${report.tasks.completed} / ${report.tasks.total}</div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${(report.tasks.completed / report.tasks.total * 100) || 0}%"></div>
                        </div>
                    </div>
                    
                    <div class="dashboard-section">
                        <div class="section-title">🌐 Sitios Más Visitados</div>
                        ${report.topSites.map((site, index) => `
                            <div style="margin-bottom: 8px;">
                                <div>${index + 1}. ${site.title || site.url}</div>
                                <div style="font-size: 12px; color: #ccc;">${Math.round(site.timeSpent / 60000)} minutos</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </body>
            </html>
        `;
    }
}

// Exportar para uso global
window.ProductivityTools = ProductivityTools;
