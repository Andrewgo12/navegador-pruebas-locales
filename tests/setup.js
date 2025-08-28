/**
 * Setup para Jest - Navegador de Pruebas Locales
 * Configuración global para todos los tests de JavaScript
 */

// Mock de Tauri API para tests
global.__TAURI__ = {
  invoke: jest.fn(),
  event: {
    listen: jest.fn(),
    emit: jest.fn(),
  },
  window: {
    getCurrent: jest.fn(() => ({
      setTitle: jest.fn(),
      center: jest.fn(),
      requestUserAttention: jest.fn(),
    })),
  },
  dialog: {
    open: jest.fn(),
    save: jest.fn(),
    message: jest.fn(),
    ask: jest.fn(),
    confirm: jest.fn(),
  },
  fs: {
    readTextFile: jest.fn(),
    writeTextFile: jest.fn(),
    readDir: jest.fn(),
    createDir: jest.fn(),
    exists: jest.fn(),
  },
  path: {
    join: jest.fn((...paths) => paths.join('/')),
    dirname: jest.fn(),
    basename: jest.fn(),
  },
  os: {
    platform: jest.fn(() => 'linux'),
    version: jest.fn(() => '1.0.0'),
  },
};

// Mock de TauriAPI personalizada
global.TauriAPI = {
  invoke: jest.fn(),
  navigateToUrl: jest.fn(),
  executeSqlQuery: jest.fn(),
  createProfile: jest.fn(),
  getSecurityStats: jest.fn(),
  connectDatabase: jest.fn(),
  getDatabaseInfo: jest.fn(),
  getCollectionsOrTables: jest.fn(),
  validateLocalUrl: jest.fn(),
  openFileDialog: jest.fn(),
};

// Mock de console para tests silenciosos
const originalConsole = global.console;
global.console = {
  ...originalConsole,
  log: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
};

// Mock de localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  length: 0,
  key: jest.fn(),
};
global.localStorage = localStorageMock;

// Mock de sessionStorage
const sessionStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  length: 0,
  key: jest.fn(),
};
global.sessionStorage = sessionStorageMock;

// Mock de fetch
global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve({}),
    text: () => Promise.resolve(''),
  })
);

// Mock de WebSocket
global.WebSocket = jest.fn(() => ({
  send: jest.fn(),
  close: jest.fn(),
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
  readyState: 1,
}));

// Mock de URL
global.URL = jest.fn((url) => ({
  href: url,
  protocol: 'http:',
  hostname: 'localhost',
  port: '3000',
  pathname: '/',
  search: '',
  hash: '',
}));

// Mock de performance
global.performance = {
  now: jest.fn(() => Date.now()),
  mark: jest.fn(),
  measure: jest.fn(),
  getEntriesByName: jest.fn(() => []),
  getEntriesByType: jest.fn(() => []),
};

// Mock de ResizeObserver
global.ResizeObserver = jest.fn(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// Mock de IntersectionObserver
global.IntersectionObserver = jest.fn(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// Configuración de timeouts para tests
jest.setTimeout(10000);

// Limpiar mocks antes de cada test
beforeEach(() => {
  jest.clearAllMocks();
  
  // Reset localStorage mock
  localStorageMock.getItem.mockClear();
  localStorageMock.setItem.mockClear();
  localStorageMock.removeItem.mockClear();
  localStorageMock.clear.mockClear();
  
  // Reset sessionStorage mock
  sessionStorageMock.getItem.mockClear();
  sessionStorageMock.setItem.mockClear();
  sessionStorageMock.removeItem.mockClear();
  sessionStorageMock.clear.mockClear();
  
  // Reset fetch mock
  global.fetch.mockClear();
});

// Configuración global para tests
global.testConfig = {
  timeout: 5000,
  mockDelay: 100,
  testDatabase: ':memory:',
  testPort: 8080,
};

// Utilidades para tests
global.testUtils = {
  // Simular delay
  delay: (ms) => new Promise(resolve => setTimeout(resolve, ms)),
  
  // Crear mock de respuesta exitosa
  createSuccessResponse: (data) => ({
    ok: true,
    status: 200,
    json: () => Promise.resolve(data),
    text: () => Promise.resolve(JSON.stringify(data)),
  }),
  
  // Crear mock de respuesta de error
  createErrorResponse: (status, message) => ({
    ok: false,
    status,
    json: () => Promise.resolve({ error: message }),
    text: () => Promise.resolve(JSON.stringify({ error: message })),
  }),
  
  // Mock de datos de prueba
  mockData: {
    profile: {
      id: 'test-profile',
      name: 'Test Profile',
      security_level: 'development',
      allowed_ports: [3000, 8080],
    },
    queryResult: {
      columns: ['id', 'name', 'email'],
      rows: [
        [1, 'Test User', 'test@localhost'],
        [2, 'Another User', 'another@localhost'],
      ],
      affected_rows: 2,
      execution_time_ms: 45,
    },
    securityStats: {
      is_enabled: true,
      blocked_requests: 5,
      allowed_requests: 100,
      security_level: 'strict',
    },
  },
};

// Configurar mocks por defecto
beforeAll(() => {
  // Mock de TauriAPI con respuestas por defecto
  global.TauriAPI.executeSqlQuery.mockResolvedValue(global.testUtils.mockData.queryResult);
  global.TauriAPI.getSecurityStats.mockResolvedValue(global.testUtils.mockData.securityStats);
  global.TauriAPI.createProfile.mockResolvedValue({ success: true });
  global.TauriAPI.validateLocalUrl.mockResolvedValue({ is_valid: true, normalized_url: 'http://localhost:3000' });
});

// Limpiar después de todos los tests
afterAll(() => {
  // Restaurar console original si es necesario
  if (process.env.NODE_ENV !== 'test') {
    global.console = originalConsole;
  }
});
