module.exports = {
  env: {
    browser: true,
    es2021: true,
    node: true,
    jest: true
  },
  extends: [
    'eslint:recommended'
  ],
  parserOptions: {
    ecmaVersion: 2021,
    sourceType: 'module'
  },
  rules: {
    'no-unused-vars': 'warn',
    'no-console': 'off',
    'prefer-const': 'error',
    'no-var': 'error',
    'semi': ['error', 'always'],
    'quotes': ['error', 'single'],
    'indent': ['error', 2],
    'comma-dangle': ['error', 'es5'],
    'no-trailing-spaces': 'error',
    'eol-last': 'error',
    'no-multiple-empty-lines': ['error', { max: 2 }],
    'space-before-function-paren': ['error', 'never'],
    'keyword-spacing': 'error',
    'space-infix-ops': 'error',
    'comma-spacing': 'error',
    'brace-style': 'error',
    'curly': 'error',
    'eqeqeq': 'error',
    'no-eval': 'error',
    'no-implied-eval': 'error',
    'no-new-func': 'error',
    'no-script-url': 'error',
    'no-alert': 'warn',
    'no-debugger': 'warn'
  },
  globals: {
    '__TAURI__': 'readonly',
    'window': 'readonly',
    'document': 'readonly',
    'console': 'readonly',
    'localStorage': 'readonly',
    'sessionStorage': 'readonly',
    'fetch': 'readonly',
    'URL': 'readonly',
    'URLSearchParams': 'readonly',
    'FormData': 'readonly',
    'Blob': 'readonly',
    'File': 'readonly',
    'FileReader': 'readonly',
    'WebSocket': 'readonly',
    'Worker': 'readonly',
    'SharedWorker': 'readonly',
    'ServiceWorker': 'readonly',
    'navigator': 'readonly',
    'location': 'readonly',
    'history': 'readonly',
    'crypto': 'readonly',
    'performance': 'readonly',
    'requestAnimationFrame': 'readonly',
    'cancelAnimationFrame': 'readonly',
    'setTimeout': 'readonly',
    'clearTimeout': 'readonly',
    'setInterval': 'readonly',
    'clearInterval': 'readonly',
    'Promise': 'readonly',
    'Map': 'readonly',
    'Set': 'readonly',
    'WeakMap': 'readonly',
    'WeakSet': 'readonly',
    'Symbol': 'readonly',
    'Proxy': 'readonly',
    'Reflect': 'readonly',
    'ArrayBuffer': 'readonly',
    'DataView': 'readonly',
    'Int8Array': 'readonly',
    'Uint8Array': 'readonly',
    'Uint8ClampedArray': 'readonly',
    'Int16Array': 'readonly',
    'Uint16Array': 'readonly',
    'Int32Array': 'readonly',
    'Uint32Array': 'readonly',
    'Float32Array': 'readonly',
    'Float64Array': 'readonly'
  },
  overrides: [
    {
      files: ['**/*.test.js', '**/*.spec.js'],
      env: {
        jest: true
      },
      globals: {
        'describe': 'readonly',
        'it': 'readonly',
        'test': 'readonly',
        'expect': 'readonly',
        'beforeAll': 'readonly',
        'afterAll': 'readonly',
        'beforeEach': 'readonly',
        'afterEach': 'readonly',
        'jest': 'readonly'
      }
    }
  ]
};
