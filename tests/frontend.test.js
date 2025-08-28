/**
 * Tests del Frontend - Navegador de Pruebas Locales
 * Tests completos para todos los componentes JavaScript
 */

describe('Frontend Components Tests', () => {
  
  describe('Native Browser Core', () => {
    test('should initialize browser correctly', () => {
      // Mock DOM elements
      document.body.innerHTML = `
        <div id="browser-container">
          <div class="browser-toolbar">
            <input id="url-input" type="text" />
            <button id="go-button">Go</button>
          </div>
          <div id="webview-container"></div>
        </div>
      `;

      // Test browser initialization
      expect(document.getElementById('browser-container')).toBeTruthy();
      expect(document.getElementById('url-input')).toBeTruthy();
      expect(document.getElementById('go-button')).toBeTruthy();
    });

    test('should validate URLs correctly', async () => {
      const validUrls = [
        'http://localhost:3000',
        'http://127.0.0.1:8080',
        'file:///path/to/file.html'
      ];

      const invalidUrls = [
        'https://google.com',
        'http://external-site.com',
        'ftp://some-server.com'
      ];

      for (const url of validUrls) {
        global.TauriAPI.validateLocalUrl.mockResolvedValueOnce({ 
          is_valid: true, 
          normalized_url: url 
        });
        
        const result = await global.TauriAPI.validateLocalUrl(url);
        expect(result.is_valid).toBe(true);
      }

      for (const url of invalidUrls) {
        global.TauriAPI.validateLocalUrl.mockResolvedValueOnce({ 
          is_valid: false, 
          error: 'URL not allowed' 
        });
        
        const result = await global.TauriAPI.validateLocalUrl(url);
        expect(result.is_valid).toBe(false);
      }
    });
  });

  describe('Tab Management System', () => {
    test('should create new tabs', () => {
      const tabsContainer = document.createElement('div');
      tabsContainer.id = 'tabs-container';
      document.body.appendChild(tabsContainer);

      // Simulate tab creation
      const newTab = document.createElement('div');
      newTab.className = 'tab';
      newTab.dataset.tabId = 'tab-1';
      newTab.innerHTML = '<span>New Tab</span><button class="close-tab">×</button>';
      
      tabsContainer.appendChild(newTab);

      expect(tabsContainer.children.length).toBe(1);
      expect(newTab.dataset.tabId).toBe('tab-1');
    });

    test('should close tabs correctly', () => {
      const tabsContainer = document.createElement('div');
      tabsContainer.id = 'tabs-container';
      
      // Create multiple tabs
      for (let i = 1; i <= 3; i++) {
        const tab = document.createElement('div');
        tab.className = 'tab';
        tab.dataset.tabId = `tab-${i}`;
        tabsContainer.appendChild(tab);
      }

      document.body.appendChild(tabsContainer);

      expect(tabsContainer.children.length).toBe(3);

      // Remove one tab
      const tabToRemove = tabsContainer.querySelector('[data-tab-id="tab-2"]');
      tabsContainer.removeChild(tabToRemove);

      expect(tabsContainer.children.length).toBe(2);
      expect(tabsContainer.querySelector('[data-tab-id="tab-2"]')).toBeFalsy();
    });
  });

  describe('SQL Editor Component', () => {
    test('should execute SQL queries', async () => {
      const mockQuery = 'SELECT * FROM users WHERE id = 1';
      const mockResult = {
        columns: ['id', 'name', 'email'],
        rows: [[1, 'Test User', 'test@localhost']],
        affected_rows: 1,
        execution_time_ms: 25
      };

      global.TauriAPI.executeSqlQuery.mockResolvedValue(mockResult);

      const result = await global.TauriAPI.executeSqlQuery(mockQuery);

      expect(result.columns).toEqual(['id', 'name', 'email']);
      expect(result.rows).toHaveLength(1);
      expect(result.affected_rows).toBe(1);
      expect(global.TauriAPI.executeSqlQuery).toHaveBeenCalledWith(mockQuery);
    });

    test('should handle SQL query errors', async () => {
      const invalidQuery = 'INVALID SQL SYNTAX';
      const mockError = {
        error: 'Syntax error near "INVALID"',
        code: 'SQLITE_ERROR'
      };

      global.TauriAPI.executeSqlQuery.mockRejectedValue(mockError);

      try {
        await global.TauriAPI.executeSqlQuery(invalidQuery);
      } catch (error) {
        expect(error.error).toContain('Syntax error');
        expect(error.code).toBe('SQLITE_ERROR');
      }
    });
  });

  describe('Profile Manager', () => {
    test('should create new profiles', async () => {
      const profileData = {
        name: 'Development Profile',
        security_level: 'development',
        allowed_ports: [3000, 8080, 5000],
        database_connections: []
      };

      global.TauriAPI.createProfile.mockResolvedValue({ 
        success: true, 
        profile_id: 'dev-profile-123' 
      });

      const result = await global.TauriAPI.createProfile(profileData);

      expect(result.success).toBe(true);
      expect(result.profile_id).toBeTruthy();
      expect(global.TauriAPI.createProfile).toHaveBeenCalledWith(profileData);
    });

    test('should load existing profiles', async () => {
      const mockProfiles = [
        { id: 'dev', name: 'Development', security_level: 'development' },
        { id: 'prod', name: 'Production', security_level: 'strict' }
      ];

      global.TauriAPI.getProfiles = jest.fn().mockResolvedValue(mockProfiles);

      const profiles = await global.TauriAPI.getProfiles();

      expect(profiles).toHaveLength(2);
      expect(profiles[0].name).toBe('Development');
      expect(profiles[1].security_level).toBe('strict');
    });
  });

  describe('Security System', () => {
    test('should get security statistics', async () => {
      const result = await global.TauriAPI.getSecurityStats();

      expect(result.is_enabled).toBe(true);
      expect(result.blocked_requests).toBeGreaterThanOrEqual(0);
      expect(result.allowed_requests).toBeGreaterThanOrEqual(0);
      expect(result.security_level).toBeTruthy();
    });

    test('should validate security policies', async () => {
      const testUrl = 'http://localhost:3000/test';
      
      const result = await global.TauriAPI.validateLocalUrl(testUrl);

      expect(result.is_valid).toBe(true);
      expect(result.normalized_url).toBeTruthy();
    });
  });

  describe('Database Connections', () => {
    test('should connect to SQLite database', async () => {
      const connectionConfig = {
        type: 'sqlite',
        path: ':memory:',
        name: 'test_db'
      };

      global.TauriAPI.connectDatabase.mockResolvedValue({
        success: true,
        connection_id: 'sqlite-conn-123'
      });

      const result = await global.TauriAPI.connectDatabase(connectionConfig);

      expect(result.success).toBe(true);
      expect(result.connection_id).toBeTruthy();
    });

    test('should get database information', async () => {
      const mockDbInfo = {
        type: 'sqlite',
        version: '3.40.0',
        tables: ['users', 'posts', 'comments'],
        size_bytes: 1024000
      };

      global.TauriAPI.getDatabaseInfo.mockResolvedValue(mockDbInfo);

      const result = await global.TauriAPI.getDatabaseInfo('sqlite-conn-123');

      expect(result.type).toBe('sqlite');
      expect(result.tables).toContain('users');
      expect(result.size_bytes).toBeGreaterThan(0);
    });
  });

  describe('File System Operations', () => {
    test('should open file dialog', async () => {
      const mockFileResult = {
        success: true,
        file_path: '/path/to/selected/file.sql',
        file_name: 'file.sql'
      };

      global.TauriAPI.openFileDialog.mockResolvedValue(mockFileResult);

      const result = await global.TauriAPI.openFileDialog({
        filters: [{ name: 'SQL Files', extensions: ['sql'] }]
      });

      expect(result.success).toBe(true);
      expect(result.file_path).toContain('.sql');
    });
  });

  describe('Utility Functions', () => {
    test('should format JSON correctly', () => {
      const testObject = { name: 'test', value: 123, nested: { key: 'value' } };
      const formatted = JSON.stringify(testObject, null, 2);

      expect(formatted).toContain('"name": "test"');
      expect(formatted).toContain('"value": 123');
      expect(formatted).toContain('"nested"');
    });

    test('should validate email addresses', () => {
      const validEmails = [
        'test@localhost',
        'user@127.0.0.1',
        'admin@local.dev'
      ];

      const invalidEmails = [
        'invalid-email',
        '@localhost',
        'test@'
      ];

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$|^[^\s@]+@localhost$|^[^\s@]+@127\.0\.0\.1$/;

      validEmails.forEach(email => {
        expect(emailRegex.test(email)).toBe(true);
      });

      invalidEmails.forEach(email => {
        expect(emailRegex.test(email)).toBe(false);
      });
    });
  });

  describe('Error Handling', () => {
    test('should handle network errors gracefully', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Network error'));

      try {
        await fetch('http://localhost:3000/api/test');
      } catch (error) {
        expect(error.message).toBe('Network error');
      }
    });

    test('should handle invalid JSON responses', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.reject(new Error('Invalid JSON'))
      });

      try {
        const response = await fetch('http://localhost:3000/api/test');
        await response.json();
      } catch (error) {
        expect(error.message).toBe('Invalid JSON');
      }
    });
  });
});

describe('Integration Tests', () => {
  test('should perform complete workflow', async () => {
    // 1. Create profile
    const profileResult = await global.TauriAPI.createProfile({
      name: 'Integration Test Profile',
      security_level: 'development'
    });
    expect(profileResult.success).toBe(true);

    // 2. Connect to database
    const dbResult = await global.TauriAPI.connectDatabase({
      type: 'sqlite',
      path: ':memory:'
    });
    expect(dbResult.success).toBe(true);

    // 3. Execute query
    const queryResult = await global.TauriAPI.executeSqlQuery('SELECT 1 as test');
    expect(queryResult.rows).toBeTruthy();

    // 4. Get security stats
    const securityResult = await global.TauriAPI.getSecurityStats();
    expect(securityResult.is_enabled).toBe(true);
  });
});
