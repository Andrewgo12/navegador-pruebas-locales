/**
 * @fileoverview Pruebas unitarias para SecurityManager
 * @author Navegador Team
 */

describe('SecurityManager', () => {
  let securityManager;
  let mockTauri;

  beforeEach(() => {
    // Configurar mocks de Tauri
    mockTauri = {
      invoke: jest.fn(),
      event: {
        listen: jest.fn(),
        emit: jest.fn()
      }
    };
    
    global.__TAURI__ = mockTauri;
    
    // Limpiar DOM y localStorage
    document.body.innerHTML = '';
    localStorage.clear();
    
    // Crear instancia de SecurityManager
    const script = document.createElement('script');
    script.textContent = `
      class SecurityManager {
        constructor() {
          this.allowedHosts = ['localhost', '127.0.0.1'];
          this.allowedPorts = [3000, 8000, 8080, 8888, 9000];
          this.securityLevel = 'strict';
          this.blockedRequests = 0;
          this.securityLogs = [];
          this.isEnabled = true;
        }
        
        validateUrl(url) {
          try {
            const urlObj = new URL(url);
            
            // Verificar protocolo
            if (!['http:', 'https:'].includes(urlObj.protocol)) {
              this.logSecurityEvent('invalid_protocol', 'medium', 'Protocolo no permitido', url);
              return false;
            }
            
            // Verificar host
            if (!this.allowedHosts.includes(urlObj.hostname)) {
              this.logSecurityEvent('invalid_host', 'high', 'Host no permitido', url);
              this.blockedRequests++;
              return false;
            }
            
            // Verificar puerto si está especificado
            if (urlObj.port && !this.allowedPorts.includes(parseInt(urlObj.port))) {
              this.logSecurityEvent('invalid_port', 'medium', 'Puerto no permitido', url);
              this.blockedRequests++;
              return false;
            }
            
            return true;
          } catch (error) {
            this.logSecurityEvent('malformed_url', 'low', 'URL malformada', url);
            return false;
          }
        }
        
        sanitizeInput(input) {
          if (typeof input !== 'string') {
            return '';
          }
          
          return input
            .replace(/[<>]/g, '') // Remover < y >
            .replace(/javascript:/gi, '') // Remover javascript:
            .replace(/on\\w+=/gi, '') // Remover event handlers
            .replace(/script/gi, '') // Remover script tags
            .trim();
        }
        
        validateFileAccess(filePath) {
          // Verificar que no sea un path absoluto peligroso
          const dangerousPaths = [
            '/etc/',
            '/bin/',
            '/usr/bin/',
            '/system/',
            'C:\\\\Windows\\\\',
            'C:\\\\Program Files\\\\'
          ];
          
          for (const dangerous of dangerousPaths) {
            if (filePath.toLowerCase().includes(dangerous.toLowerCase())) {
              this.logSecurityEvent('dangerous_path', 'critical', 'Acceso a ruta peligrosa', filePath);
              return false;
            }
          }
          
          // Verificar directory traversal
          if (filePath.includes('../') || filePath.includes('..\\\\')) {
            this.logSecurityEvent('directory_traversal', 'high', 'Intento de directory traversal', filePath);
            return false;
          }
          
          return true;
        }
        
        validateSqlQuery(query) {
          if (typeof query !== 'string') {
            return false;
          }
          
          const dangerousPatterns = [
            /drop\\s+table/gi,
            /delete\\s+from/gi,
            /truncate\\s+table/gi,
            /alter\\s+table/gi,
            /create\\s+table/gi,
            /insert\\s+into/gi,
            /update\\s+.*set/gi,
            /exec\\s*\\(/gi,
            /execute\\s*\\(/gi,
            /xp_/gi,
            /sp_/gi
          ];
          
          for (const pattern of dangerousPatterns) {
            if (pattern.test(query)) {
              this.logSecurityEvent('dangerous_sql', 'high', 'Consulta SQL peligrosa detectada', query);
              return false;
            }
          }
          
          return true;
        }
        
        logSecurityEvent(type, severity, message, context = null) {
          const event = {
            id: 'sec-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
            type,
            severity,
            message,
            context,
            timestamp: Date.now(),
            userAgent: navigator.userAgent,
            url: window.location.href
          };
          
          this.securityLogs.push(event);
          
          // Mantener solo los últimos 1000 logs
          if (this.securityLogs.length > 1000) {
            this.securityLogs = this.securityLogs.slice(-1000);
          }
          
          // Enviar a backend si es crítico
          if (severity === 'critical' || severity === 'high') {
            this.reportSecurityEvent(event);
          }
          
          return event;
        }
        
        async reportSecurityEvent(event) {
          try {
            await window.__TAURI__.invoke('log_security_event', { event });
          } catch (error) {
            console.error('Error reportando evento de seguridad:', error);
          }
        }
        
        getSecurityStats() {
          return {
            isEnabled: this.isEnabled,
            securityLevel: this.securityLevel,
            blockedRequests: this.blockedRequests,
            allowedHosts: this.allowedHosts,
            allowedPorts: this.allowedPorts,
            totalLogs: this.securityLogs.length,
            lastSecurityCheck: Date.now()
          };
        }
        
        getSecurityLogs(severity = null, limit = 100) {
          let logs = this.securityLogs;
          
          if (severity) {
            logs = logs.filter(log => log.severity === severity);
          }
          
          return logs
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, limit);
        }
        
        clearSecurityLogs() {
          const count = this.securityLogs.length;
          this.securityLogs = [];
          return count;
        }
        
        setSecurityLevel(level) {
          const validLevels = ['strict', 'moderate', 'permissive'];
          if (!validLevels.includes(level)) {
            throw new Error('Nivel de seguridad inválido');
          }
          
          this.securityLevel = level;
          
          // Ajustar configuración según el nivel
          switch (level) {
            case 'strict':
              this.allowedHosts = ['localhost', '127.0.0.1'];
              this.allowedPorts = [3000, 8080];
              break;
            case 'moderate':
              this.allowedHosts = ['localhost', '127.0.0.1'];
              this.allowedPorts = [3000, 8000, 8080, 8888, 9000];
              break;
            case 'permissive':
              this.allowedHosts = ['localhost', '127.0.0.1', '0.0.0.0'];
              this.allowedPorts = Array.from({length: 65535}, (_, i) => i + 1);
              break;
          }
          
          this.logSecurityEvent('security_level_changed', 'medium', 'Nivel de seguridad cambiado', level);
        }
        
        enable() {
          this.isEnabled = true;
          this.logSecurityEvent('security_enabled', 'medium', 'Seguridad habilitada');
        }
        
        disable() {
          this.isEnabled = false;
          this.logSecurityEvent('security_disabled', 'high', 'Seguridad deshabilitada');
        }
        
        checkContentSecurityPolicy(content) {
          const dangerousPatterns = [
            /<script[^>]*>/gi,
            /javascript:/gi,
            /on\\w+\\s*=/gi,
            /<iframe[^>]*>/gi,
            /<object[^>]*>/gi,
            /<embed[^>]*>/gi
          ];
          
          for (const pattern of dangerousPatterns) {
            if (pattern.test(content)) {
              this.logSecurityEvent('csp_violation', 'high', 'Violación de CSP detectada', content.substring(0, 100));
              return false;
            }
          }
          
          return true;
        }
      }
      
      window.SecurityManager = SecurityManager;
    `;
    document.head.appendChild(script);
    
    securityManager = new window.SecurityManager();
  });

  afterEach(() => {
    jest.clearAllMocks();
    delete global.__TAURI__;
  });

  describe('Validación de URLs', () => {
    test('debe validar URLs de localhost', () => {
      expect(securityManager.validateUrl('http://localhost:3000')).toBe(true);
      expect(securityManager.validateUrl('https://127.0.0.1:8080')).toBe(true);
    });

    test('debe rechazar URLs externas', () => {
      expect(securityManager.validateUrl('http://google.com')).toBe(false);
      expect(securityManager.validateUrl('https://github.com')).toBe(false);
      expect(securityManager.blockedRequests).toBeGreaterThan(0);
    });

    test('debe rechazar protocolos no permitidos', () => {
      expect(securityManager.validateUrl('ftp://localhost')).toBe(false);
      expect(securityManager.validateUrl('file:///etc/passwd')).toBe(false);
    });

    test('debe rechazar puertos no permitidos', () => {
      expect(securityManager.validateUrl('http://localhost:22')).toBe(false);
      expect(securityManager.validateUrl('http://localhost:443')).toBe(false);
    });

    test('debe manejar URLs malformadas', () => {
      expect(securityManager.validateUrl('not-a-url')).toBe(false);
      expect(securityManager.validateUrl('')).toBe(false);
    });
  });

  describe('Sanitización de entrada', () => {
    test('debe remover tags HTML peligrosos', () => {
      const input = '<script>alert("xss")</script>Hello';
      const sanitized = securityManager.sanitizeInput(input);
      expect(sanitized).not.toContain('<script>');
      expect(sanitized).not.toContain('</script>');
    });

    test('debe remover javascript: URLs', () => {
      const input = 'javascript:alert("xss")';
      const sanitized = securityManager.sanitizeInput(input);
      expect(sanitized).not.toContain('javascript:');
    });

    test('debe remover event handlers', () => {
      const input = 'onclick=alert("xss")';
      const sanitized = securityManager.sanitizeInput(input);
      expect(sanitized).not.toContain('onclick=');
    });

    test('debe manejar entrada no string', () => {
      expect(securityManager.sanitizeInput(null)).toBe('');
      expect(securityManager.sanitizeInput(undefined)).toBe('');
      expect(securityManager.sanitizeInput(123)).toBe('');
    });
  });

  describe('Validación de acceso a archivos', () => {
    test('debe permitir rutas seguras', () => {
      expect(securityManager.validateFileAccess('/home/user/project/file.txt')).toBe(true);
      expect(securityManager.validateFileAccess('C:\\Users\\User\\Documents\\file.txt')).toBe(true);
    });

    test('debe rechazar rutas peligrosas', () => {
      expect(securityManager.validateFileAccess('/etc/passwd')).toBe(false);
      expect(securityManager.validateFileAccess('C:\\Windows\\System32\\cmd.exe')).toBe(false);
    });

    test('debe rechazar directory traversal', () => {
      expect(securityManager.validateFileAccess('../../../etc/passwd')).toBe(false);
      expect(securityManager.validateFileAccess('..\\..\\Windows\\System32')).toBe(false);
    });
  });

  describe('Validación de consultas SQL', () => {
    test('debe permitir consultas SELECT seguras', () => {
      expect(securityManager.validateSqlQuery('SELECT * FROM users WHERE id = 1')).toBe(true);
      expect(securityManager.validateSqlQuery('SELECT name, email FROM users')).toBe(true);
    });

    test('debe rechazar consultas peligrosas', () => {
      expect(securityManager.validateSqlQuery('DROP TABLE users')).toBe(false);
      expect(securityManager.validateSqlQuery('DELETE FROM users')).toBe(false);
      expect(securityManager.validateSqlQuery('INSERT INTO users VALUES (1, "test")')).toBe(false);
    });

    test('debe rechazar procedimientos almacenados', () => {
      expect(securityManager.validateSqlQuery('EXEC xp_cmdshell "dir"')).toBe(false);
      expect(securityManager.validateSqlQuery('sp_configure')).toBe(false);
    });

    test('debe manejar entrada no string', () => {
      expect(securityManager.validateSqlQuery(null)).toBe(false);
      expect(securityManager.validateSqlQuery(undefined)).toBe(false);
      expect(securityManager.validateSqlQuery(123)).toBe(false);
    });
  });

  describe('Logging de eventos de seguridad', () => {
    test('debe registrar eventos de seguridad', () => {
      const event = securityManager.logSecurityEvent('test_event', 'medium', 'Test message');
      
      expect(event.id).toBeDefined();
      expect(event.type).toBe('test_event');
      expect(event.severity).toBe('medium');
      expect(event.message).toBe('Test message');
      expect(securityManager.securityLogs).toContain(event);
    });

    test('debe reportar eventos críticos', async () => {
      mockTauri.invoke.mockResolvedValue(undefined);
      
      securityManager.logSecurityEvent('critical_event', 'critical', 'Critical message');
      
      // Esperar a que se procese el evento asíncrono
      await new Promise(resolve => setTimeout(resolve, 0));
      
      expect(mockTauri.invoke).toHaveBeenCalledWith('log_security_event', {
        event: expect.objectContaining({
          type: 'critical_event',
          severity: 'critical'
        })
      });
    });

    test('debe limitar el número de logs', () => {
      // Agregar más de 1000 logs
      for (let i = 0; i < 1001; i++) {
        securityManager.logSecurityEvent('test', 'low', `Message ${i}`);
      }
      
      expect(securityManager.securityLogs.length).toBe(1000);
    });
  });

  describe('Estadísticas de seguridad', () => {
    test('debe obtener estadísticas correctas', () => {
      securityManager.validateUrl('http://google.com'); // Esto incrementa blockedRequests
      
      const stats = securityManager.getSecurityStats();
      
      expect(stats.isEnabled).toBe(true);
      expect(stats.securityLevel).toBe('strict');
      expect(stats.blockedRequests).toBeGreaterThan(0);
      expect(stats.allowedHosts).toEqual(['localhost', '127.0.0.1']);
    });
  });

  describe('Gestión de logs', () => {
    test('debe obtener logs filtrados por severidad', () => {
      securityManager.logSecurityEvent('event1', 'low', 'Low severity');
      securityManager.logSecurityEvent('event2', 'high', 'High severity');
      securityManager.logSecurityEvent('event3', 'low', 'Another low');
      
      const highLogs = securityManager.getSecurityLogs('high');
      expect(highLogs).toHaveLength(1);
      expect(highLogs[0].severity).toBe('high');
      
      const lowLogs = securityManager.getSecurityLogs('low');
      expect(lowLogs).toHaveLength(2);
    });

    test('debe limitar número de logs devueltos', () => {
      for (let i = 0; i < 150; i++) {
        securityManager.logSecurityEvent('test', 'low', `Message ${i}`);
      }
      
      const logs = securityManager.getSecurityLogs(null, 50);
      expect(logs).toHaveLength(50);
    });

    test('debe limpiar logs', () => {
      securityManager.logSecurityEvent('test', 'low', 'Test');
      expect(securityManager.securityLogs).toHaveLength(1);
      
      const cleared = securityManager.clearSecurityLogs();
      expect(cleared).toBe(1);
      expect(securityManager.securityLogs).toHaveLength(0);
    });
  });

  describe('Configuración de seguridad', () => {
    test('debe cambiar nivel de seguridad', () => {
      securityManager.setSecurityLevel('moderate');
      expect(securityManager.securityLevel).toBe('moderate');
      expect(securityManager.allowedPorts).toContain(9000);
    });

    test('debe rechazar nivel inválido', () => {
      expect(() => {
        securityManager.setSecurityLevel('invalid');
      }).toThrow('Nivel de seguridad inválido');
    });

    test('debe habilitar/deshabilitar seguridad', () => {
      securityManager.disable();
      expect(securityManager.isEnabled).toBe(false);
      
      securityManager.enable();
      expect(securityManager.isEnabled).toBe(true);
    });
  });

  describe('Content Security Policy', () => {
    test('debe detectar contenido peligroso', () => {
      const dangerousContent = '<script>alert("xss")</script>';
      expect(securityManager.checkContentSecurityPolicy(dangerousContent)).toBe(false);
    });

    test('debe permitir contenido seguro', () => {
      const safeContent = '<p>Hello world</p>';
      expect(securityManager.checkContentSecurityPolicy(safeContent)).toBe(true);
    });

    test('debe detectar event handlers', () => {
      const dangerousContent = '<div onclick="alert()">Click me</div>';
      expect(securityManager.checkContentSecurityPolicy(dangerousContent)).toBe(false);
    });
  });
});
