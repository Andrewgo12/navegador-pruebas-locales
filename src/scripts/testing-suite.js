/**
 * JavaScript para Suite de Pruebas - Navegador de Pruebas Locales
 */

class TestingSuite {
    constructor() {
        this.currentSuite = 'all';
        this.isRunning = false;
        this.currentResults = null;
        this.testConfiguration = null;
        
        this.init();
    }
    
    async init() {
        console.log('🧪 Inicializando Suite de Pruebas');
        
        // Cargar configuración por defecto
        await this.loadDefaultConfiguration();
        
        // Configurar event listeners
        this.setupEventListeners();
        
        // Mostrar suite inicial
        this.showTestSuite('all');
        
        console.log('✅ Suite de Pruebas inicializada');
    }
    
    async loadDefaultConfiguration() {
        try {
            this.testConfiguration = await invoke('get_default_test_configuration');
            this.updateConfigurationUI();
        } catch (error) {
            console.error('Error cargando configuración por defecto:', error);
            this.showNotification('Error cargando configuración', 'error');
        }
    }
    
    setupEventListeners() {
        // Atajos de teclado
        document.addEventListener('keydown', (event) => {
            if (event.ctrlKey && event.key === 'Enter') {
                event.preventDefault();
                this.runSelectedTests();
            }
            
            if (event.key === 'Escape' && this.isRunning) {
                event.preventDefault();
                this.stopAllTests();
            }
        });
        
        // Auto-actualización de métricas
        setInterval(() => {
            if (this.isRunning) {
                this.updatePerformanceMetrics();
            }
        }, 2000);
    }
    
    showTestSuite(suiteType) {
        // Actualizar sidebar
        document.querySelectorAll('.suite-item').forEach(item => {
            item.classList.remove('active');
        });
        
        event?.target?.closest('.suite-item')?.classList.add('active');
        
        this.currentSuite = suiteType;
        
        // Actualizar título
        const titles = {
            'all': 'Suite Completa de Pruebas',
            'unit': 'Pruebas Unitarias',
            'integration': 'Pruebas de Integración',
            'performance': 'Pruebas de Rendimiento',
            'security': 'Pruebas de Seguridad'
        };
        
        document.getElementById('content-title').textContent = titles[suiteType] || 'Suite de Pruebas';
        
        // Mostrar información específica de la suite
        this.updateSuiteInfo(suiteType);
    }
    
    updateSuiteInfo(suiteType) {
        const descriptions = {
            'all': 'Ejecuta todas las suites de pruebas disponibles',
            'unit': 'Pruebas de componentes individuales y funciones específicas',
            'integration': 'Pruebas de interacciones entre componentes',
            'performance': 'Benchmarks de rendimiento y optimización',
            'security': 'Validación de políticas de seguridad'
        };
        
        // Aquí podrías mostrar más información específica de cada suite
        console.log(`Suite seleccionada: ${suiteType} - ${descriptions[suiteType]}`);
    }
    
    async runSelectedTests() {
        if (this.isRunning) {
            this.showNotification('Las pruebas ya están en ejecución', 'warning');
            return;
        }
        
        this.isRunning = true;
        this.updateUIForRunning(true);
        
        try {
            this.addLogEntry('info', 'Iniciando ejecución de pruebas...');
            
            let result;
            
            switch (this.currentSuite) {
                case 'all':
                    result = await this.runCompleteTestSuite();
                    break;
                case 'unit':
                    result = await this.runUnitTests();
                    break;
                case 'integration':
                    result = await this.runIntegrationTests();
                    break;
                case 'performance':
                    result = await this.runPerformanceTests();
                    break;
                case 'security':
                    result = await this.runSecurityTests();
                    break;
                default:
                    throw new Error(`Suite desconocida: ${this.currentSuite}`);
            }
            
            this.currentResults = result;
            this.displayResults(result);
            this.updateTestSummary(result);
            
            const success = this.currentSuite === 'all' ? 
                result.total_failed === 0 : 
                result.failed_tests === 0;
            
            this.addLogEntry(
                success ? 'success' : 'error',
                `Pruebas completadas: ${success ? 'ÉXITO' : 'FALLOS DETECTADOS'}`
            );
            
            this.showNotification(
                success ? 'Todas las pruebas pasaron exitosamente' : 'Algunas pruebas fallaron',
                success ? 'success' : 'error'
            );
            
        } catch (error) {
            console.error('Error ejecutando pruebas:', error);
            this.addLogEntry('error', `Error: ${error.message}`);
            this.showNotification('Error ejecutando pruebas', 'error');
        } finally {
            this.isRunning = false;
            this.updateUIForRunning(false);
        }
    }
    
    async runCompleteTestSuite() {
        this.addLogEntry('info', 'Ejecutando suite completa de pruebas...');
        this.updateProgress(0, 'Preparando ejecución...');
        
        const result = await invoke('run_complete_test_suite', {
            config: this.testConfiguration
        });
        
        // Simular progreso
        for (let i = 0; i <= 100; i += 10) {
            this.updateProgress(i, `Ejecutando pruebas... ${i}%`);
            await this.sleep(200);
        }
        
        this.updateProgress(100, 'Pruebas completadas');
        return result;
    }
    
    async runUnitTests() {
        this.addLogEntry('info', 'Ejecutando pruebas unitarias...');
        this.updateProgress(0, 'Iniciando pruebas unitarias...');
        
        const result = await invoke('run_unit_tests');
        
        for (let i = 0; i <= 100; i += 20) {
            this.updateProgress(i, `Pruebas unitarias... ${i}%`);
            await this.sleep(100);
        }
        
        this.updateProgress(100, 'Pruebas unitarias completadas');
        return result;
    }
    
    async runIntegrationTests() {
        this.addLogEntry('info', 'Ejecutando pruebas de integración...');
        this.updateProgress(0, 'Iniciando pruebas de integración...');
        
        const result = await invoke('run_integration_tests');
        
        for (let i = 0; i <= 100; i += 15) {
            this.updateProgress(i, `Pruebas de integración... ${i}%`);
            await this.sleep(150);
        }
        
        this.updateProgress(100, 'Pruebas de integración completadas');
        return result;
    }
    
    async runPerformanceTests() {
        this.addLogEntry('info', 'Ejecutando pruebas de rendimiento...');
        this.updateProgress(0, 'Iniciando benchmarks...');
        
        const result = await invoke('run_performance_tests');
        
        for (let i = 0; i <= 100; i += 10) {
            this.updateProgress(i, `Benchmarks... ${i}%`);
            await this.sleep(250);
        }
        
        this.updateProgress(100, 'Benchmarks completados');
        return result;
    }
    
    async runSecurityTests() {
        this.addLogEntry('info', 'Ejecutando pruebas de seguridad...');
        this.updateProgress(0, 'Validando políticas de seguridad...');
        
        const result = await invoke('run_security_tests');
        
        for (let i = 0; i <= 100; i += 25) {
            this.updateProgress(i, `Validación de seguridad... ${i}%`);
            await this.sleep(120);
        }
        
        this.updateProgress(100, 'Validación de seguridad completada');
        return result;
    }
    
    stopAllTests() {
        if (!this.isRunning) {
            this.showNotification('No hay pruebas en ejecución', 'info');
            return;
        }
        
        this.isRunning = false;
        this.updateUIForRunning(false);
        this.addLogEntry('warning', 'Ejecución de pruebas detenida por el usuario');
        this.updateProgress(0, 'Detenido');
        this.showNotification('Ejecución de pruebas detenida', 'warning');
    }
    
    updateUIForRunning(running) {
        const runBtn = document.getElementById('run-btn');
        const stopBtn = document.getElementById('stop-btn');
        
        runBtn.disabled = running;
        stopBtn.disabled = !running;
        
        if (running) {
            runBtn.innerHTML = '<span class="icon">⏳</span> Ejecutando...';
            this.updateSuiteStatus(this.currentSuite, 'running');
        } else {
            runBtn.innerHTML = '<span class="icon">▶️</span> Ejecutar';
            this.updateSuiteStatus(this.currentSuite, 'pending');
        }
        
        // Mostrar/ocultar paneles
        document.getElementById('execution-panel').style.display = running ? 'block' : 'block';
        document.getElementById('results-panel').style.display = this.currentResults ? 'block' : 'none';
        document.getElementById('metrics-panel').style.display = this.currentResults ? 'block' : 'none';
    }
    
    updateSuiteStatus(suite, status) {
        const statusElement = document.getElementById(`${suite}-status`);
        if (statusElement) {
            const statusIcons = {
                'pending': '⏸️',
                'running': '🔄',
                'success': '✅',
                'error': '❌',
                'warning': '⚠️'
            };
            
            statusElement.textContent = statusIcons[status] || '⏸️';
            statusElement.className = `suite-status ${status}`;
        }
    }
    
    updateProgress(percentage, message) {
        const progressFill = document.getElementById('progress-fill');
        const progressText = document.getElementById('progress-text');
        
        progressFill.style.width = `${percentage}%`;
        progressText.textContent = message;
        
        // Cambiar color según progreso
        if (percentage === 100) {
            progressFill.style.background = 'var(--test-success)';
        } else if (percentage > 0) {
            progressFill.style.background = 'var(--test-running)';
        }
    }
    
    addLogEntry(type, message) {
        const logContainer = document.getElementById('execution-log');
        const timestamp = new Date().toLocaleTimeString();
        
        const logEntry = document.createElement('div');
        logEntry.className = `log-entry ${type}`;
        logEntry.innerHTML = `
            <span class="log-time">${timestamp}</span>
            <span class="log-message">${message}</span>
        `;
        
        logContainer.appendChild(logEntry);
        logContainer.scrollTop = logContainer.scrollHeight;
        
        // Mantener solo los últimos 100 logs
        while (logContainer.children.length > 100) {
            logContainer.removeChild(logContainer.firstChild);
        }
    }
    
    displayResults(results) {
        const resultsContent = document.getElementById('results-content');
        
        if (this.currentSuite === 'all') {
            // Mostrar resultados de suite completa
            this.displayCompleteResults(results, resultsContent);
        } else {
            // Mostrar resultados de suite individual
            this.displaySuiteResults(results, resultsContent);
        }
        
        document.getElementById('results-panel').style.display = 'block';
        document.getElementById('metrics-panel').style.display = 'block';
    }
    
    displayCompleteResults(results, container) {
        container.innerHTML = '';
        
        // Resumen general
        const summaryDiv = document.createElement('div');
        summaryDiv.className = 'test-suite-result';
        summaryDiv.innerHTML = `
            <div class="suite-result-header">
                <div class="suite-result-title">
                    🎯 Resumen General
                </div>
                <div class="suite-result-stats">
                    ${results.total_passed}/${results.total_tests} pruebas exitosas (${results.overall_success_rate.toFixed(1)}%)
                </div>
            </div>
        `;
        container.appendChild(summaryDiv);
        
        // Resultados por suite
        results.suites.forEach(suite => {
            const suiteDiv = document.createElement('div');
            suiteDiv.className = 'test-suite-result fade-in';
            
            const statusIcon = suite.failed_tests === 0 ? '✅' : '❌';
            
            suiteDiv.innerHTML = `
                <div class="suite-result-header">
                    <div class="suite-result-title">
                        ${statusIcon} ${suite.suite_name}
                    </div>
                    <div class="suite-result-stats">
                        ${suite.passed_tests}/${suite.total_tests} exitosas (${suite.success_rate.toFixed(1)}%) - ${suite.duration_ms}ms
                    </div>
                </div>
                <div class="test-results-list">
                    ${suite.test_results.map(test => `
                        <div class="test-result-item">
                            <div class="test-result-status">${test.passed ? '✅' : '❌'}</div>
                            <div class="test-result-name">${test.test_name}</div>
                            <div class="test-result-duration">${test.duration_ms}ms</div>
                            <div class="test-result-assertions">${test.assertions_count} assertions</div>
                        </div>
                    `).join('')}
                </div>
            `;
            
            container.appendChild(suiteDiv);
        });
    }
    
    displaySuiteResults(results, container) {
        container.innerHTML = '';
        
        const suiteDiv = document.createElement('div');
        suiteDiv.className = 'test-suite-result fade-in';
        
        const statusIcon = results.failed_tests === 0 ? '✅' : '❌';
        
        suiteDiv.innerHTML = `
            <div class="suite-result-header">
                <div class="suite-result-title">
                    ${statusIcon} ${results.suite_name}
                </div>
                <div class="suite-result-stats">
                    ${results.passed_tests}/${results.total_tests} exitosas (${results.success_rate.toFixed(1)}%) - ${results.duration_ms}ms
                </div>
            </div>
            <div class="test-results-list">
                ${results.test_results.map(test => `
                    <div class="test-result-item">
                        <div class="test-result-status">${test.passed ? '✅' : '❌'}</div>
                        <div class="test-result-name">${test.test_name}</div>
                        <div class="test-result-duration">${test.duration_ms}ms</div>
                        <div class="test-result-assertions">${test.assertions_count} assertions</div>
                    </div>
                `).join('')}
            </div>
        `;
        
        container.appendChild(suiteDiv);
    }
    
    updateTestSummary(results) {
        if (this.currentSuite === 'all') {
            document.getElementById('total-tests').textContent = results.total_tests;
            document.getElementById('passed-tests').textContent = results.total_passed;
            document.getElementById('failed-tests').textContent = results.total_failed;
            document.getElementById('success-rate').textContent = `${results.overall_success_rate.toFixed(1)}%`;
        } else {
            document.getElementById('total-tests').textContent = results.total_tests;
            document.getElementById('passed-tests').textContent = results.passed_tests;
            document.getElementById('failed-tests').textContent = results.failed_tests;
            document.getElementById('success-rate').textContent = `${results.success_rate.toFixed(1)}%`;
        }
    }
    
    async updatePerformanceMetrics() {
        try {
            const metrics = await invoke('get_test_performance_metrics');
            
            document.getElementById('avg-duration').textContent = `${metrics.average_test_duration_ms.toFixed(1)}ms`;
            document.getElementById('tests-per-second').textContent = `${metrics.tests_per_second.toFixed(1)}/s`;
            document.getElementById('memory-usage').textContent = `${metrics.memory_usage_mb.toFixed(1)}MB`;
            document.getElementById('cpu-usage').textContent = `${metrics.cpu_usage_percent.toFixed(1)}%`;
        } catch (error) {
            console.error('Error actualizando métricas:', error);
        }
    }
    
    // Utilidades
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    showNotification(message, type = 'info') {
        // Implementar sistema de notificaciones
        console.log(`[${type.toUpperCase()}] ${message}`);
    }
    
    updateConfigurationUI() {
        if (!this.testConfiguration) return;

        document.getElementById('parallel-execution').checked = this.testConfiguration.parallel_execution;
        document.getElementById('generate-report').checked = this.testConfiguration.generate_report;
        document.getElementById('timeout-seconds').value = this.testConfiguration.timeout_seconds;
        document.getElementById('report-format').value = this.testConfiguration.report_format;
    }
}

// Instancia global
let testingSuite;

// Funciones globales para la interfaz
function goBack() {
    window.location.href = 'index.html';
}

function showTestSuite(suiteType) {
    if (testingSuite) {
        testingSuite.showTestSuite(suiteType);
    }
}

function runSelectedTests() {
    if (testingSuite) {
        testingSuite.runSelectedTests();
    }
}

function stopAllTests() {
    if (testingSuite) {
        testingSuite.stopAllTests();
    }
}

function loadTestConfiguration() {
    document.getElementById('config-modal').style.display = 'flex';

    // Cargar configuración actual en el modal
    if (testingSuite && testingSuite.testConfiguration) {
        const config = testingSuite.testConfiguration;

        document.getElementById('config-unit-tests').checked = config.run_unit_tests;
        document.getElementById('config-integration-tests').checked = config.run_integration_tests;
        document.getElementById('config-performance-tests').checked = config.run_performance_tests;
        document.getElementById('config-security-tests').checked = config.run_security_tests;
        document.getElementById('config-parallel').checked = config.parallel_execution;
        document.getElementById('config-generate-report').checked = config.generate_report;
        document.getElementById('config-timeout').value = config.timeout_seconds;
        document.getElementById('config-report-format').value = config.report_format;
    }
}

function closeConfigModal() {
    document.getElementById('config-modal').style.display = 'none';
}

async function saveTestConfiguration() {
    const config = {
        run_unit_tests: document.getElementById('config-unit-tests').checked,
        run_integration_tests: document.getElementById('config-integration-tests').checked,
        run_performance_tests: document.getElementById('config-performance-tests').checked,
        run_security_tests: document.getElementById('config-security-tests').checked,
        parallel_execution: document.getElementById('config-parallel').checked,
        generate_report: document.getElementById('config-generate-report').checked,
        timeout_seconds: parseInt(document.getElementById('config-timeout').value),
        report_format: document.getElementById('config-report-format').value,
    };

    try {
        // Validar configuración
        await invoke('validate_test_configuration', { config });

        // Guardar configuración
        testingSuite.testConfiguration = config;
        testingSuite.updateConfigurationUI();

        closeConfigModal();
        testingSuite.showNotification('Configuración guardada exitosamente', 'success');

    } catch (error) {
        console.error('Error validando configuración:', error);
        testingSuite.showNotification(`Error en configuración: ${error}`, 'error');
    }
}

async function exportResults(format) {
    if (!testingSuite || !testingSuite.currentResults) {
        testingSuite?.showNotification('No hay resultados para exportar', 'warning');
        return;
    }

    try {
        const results = testingSuite.currentResults;
        let content;
        let filename;
        let mimeType;

        switch (format) {
            case 'json':
                content = JSON.stringify(results, null, 2);
                filename = `test-results-${new Date().toISOString().split('T')[0]}.json`;
                mimeType = 'application/json';
                break;

            case 'html':
                content = generateHTMLReport(results);
                filename = `test-results-${new Date().toISOString().split('T')[0]}.html`;
                mimeType = 'text/html';
                break;

            default:
                throw new Error(`Formato no soportado: ${format}`);
        }

        // Crear y descargar archivo
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        URL.revokeObjectURL(url);

        testingSuite.showNotification(`Resultados exportados como ${format.toUpperCase()}`, 'success');

    } catch (error) {
        console.error('Error exportando resultados:', error);
        testingSuite.showNotification('Error exportando resultados', 'error');
    }
}

function generateHTMLReport(results) {
    const isCompleteResults = results.hasOwnProperty('suites');

    if (isCompleteResults) {
        return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reporte de Pruebas - ${new Date().toLocaleDateString()}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; }
        .header { text-align: center; margin-bottom: 30px; }
        .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
        .metric { background: #f8f9fa; padding: 15px; border-radius: 6px; text-align: center; }
        .metric-value { font-size: 2em; font-weight: bold; color: #007acc; }
        .success { color: #28a745; }
        .failure { color: #dc3545; }
        .suite { margin-bottom: 20px; padding: 15px; border: 1px solid #ddd; border-radius: 6px; }
        .test-item { padding: 8px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🧪 Reporte de Pruebas</h1>
            <p>Generado el: ${new Date().toLocaleString()}</p>
        </div>

        <div class="summary">
            <div class="metric">
                <div class="metric-value">${results.total_tests}</div>
                <div>Pruebas Totales</div>
            </div>
            <div class="metric">
                <div class="metric-value success">${results.total_passed}</div>
                <div>Exitosas</div>
            </div>
            <div class="metric">
                <div class="metric-value failure">${results.total_failed}</div>
                <div>Fallidas</div>
            </div>
            <div class="metric">
                <div class="metric-value">${results.overall_success_rate.toFixed(1)}%</div>
                <div>Tasa de Éxito</div>
            </div>
        </div>

        <div class="suites">
            ${results.suites.map(suite => `
                <div class="suite">
                    <h3>${suite.failed_tests === 0 ? '✅' : '❌'} ${suite.suite_name}</h3>
                    <p>${suite.passed_tests}/${suite.total_tests} pruebas exitosas (${suite.success_rate.toFixed(1)}%)</p>
                    <div class="tests">
                        ${suite.test_results.map(test => `
                            <div class="test-item">
                                <span>${test.passed ? '✅' : '❌'} ${test.test_name}</span>
                                <span>${test.duration_ms}ms</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `).join('')}
        </div>
    </div>
</body>
</html>
        `;
    } else {
        // Reporte para suite individual
        return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reporte de ${results.suite_name} - ${new Date().toLocaleDateString()}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .container { max-width: 800px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; }
        .header { text-align: center; margin-bottom: 30px; }
        .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-bottom: 30px; }
        .metric { background: #f8f9fa; padding: 15px; border-radius: 6px; text-align: center; }
        .metric-value { font-size: 1.5em; font-weight: bold; color: #007acc; }
        .success { color: #28a745; }
        .failure { color: #dc3545; }
        .test-item { padding: 8px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>${results.failed_tests === 0 ? '✅' : '❌'} ${results.suite_name}</h1>
            <p>Generado el: ${new Date().toLocaleString()}</p>
        </div>

        <div class="summary">
            <div class="metric">
                <div class="metric-value">${results.total_tests}</div>
                <div>Pruebas Totales</div>
            </div>
            <div class="metric">
                <div class="metric-value success">${results.passed_tests}</div>
                <div>Exitosas</div>
            </div>
            <div class="metric">
                <div class="metric-value failure">${results.failed_tests}</div>
                <div>Fallidas</div>
            </div>
            <div class="metric">
                <div class="metric-value">${results.success_rate.toFixed(1)}%</div>
                <div>Tasa de Éxito</div>
            </div>
        </div>

        <div class="tests">
            <h3>Resultados Detallados</h3>
            ${results.test_results.map(test => `
                <div class="test-item">
                    <span>${test.passed ? '✅' : '❌'} ${test.test_name}</span>
                    <span>${test.duration_ms}ms (${test.assertions_count} assertions)</span>
                </div>
            `).join('')}
        </div>
    </div>
</body>
</html>
        `;
    }
}

async function clearResults() {
    if (testingSuite) {
        testingSuite.currentResults = null;
        document.getElementById('results-panel').style.display = 'none';
        document.getElementById('metrics-panel').style.display = 'none';

        // Limpiar resumen
        document.getElementById('total-tests').textContent = '0';
        document.getElementById('passed-tests').textContent = '0';
        document.getElementById('failed-tests').textContent = '0';
        document.getElementById('success-rate').textContent = '0%';

        // Limpiar log
        document.getElementById('execution-log').innerHTML = `
            <div class="log-entry info">
                <span class="log-time">--:--:--</span>
                <span class="log-message">Sistema de pruebas inicializado</span>
            </div>
        `;

        // Resetear progreso
        testingSuite.updateProgress(0, 'Listo para ejecutar');

        testingSuite.showNotification('Resultados limpiados', 'info');
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    testingSuite = new TestingSuite();
});

// Cerrar modal al hacer clic fuera
document.addEventListener('click', (event) => {
    const modal = document.getElementById('config-modal');
    if (event.target === modal) {
        closeConfigModal();
    }
});
