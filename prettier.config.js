/**
 * Prettier Configuration para Navegador de Pruebas Locales
 * 
 * Configuración de formateo de código consistente
 * para todo el proyecto
 */

module.exports = {
  // Configuración básica
  printWidth: 100,
  tabWidth: 2,
  useTabs: false,
  semi: true,
  singleQuote: true,
  quoteProps: 'as-needed',
  trailingComma: 'none',
  bracketSpacing: true,
  bracketSameLine: false,
  arrowParens: 'avoid',
  
  // Configuración de fin de línea
  endOfLine: 'lf',
  
  // Configuración de espacios en blanco
  insertPragma: false,
  requirePragma: false,
  
  // Configuración de prosa
  proseWrap: 'preserve',
  
  // Configuración de HTML
  htmlWhitespaceSensitivity: 'css',
  
  // Configuración de Vue (si se usa en el futuro)
  vueIndentScriptAndStyle: false,
  
  // Configuración de archivos embebidos
  embeddedLanguageFormatting: 'auto',
  
  // Configuración específica por tipo de archivo
  overrides: [
    // Archivos JavaScript
    {
      files: ['*.js', '*.jsx'],
      options: {
        parser: 'babel',
        printWidth: 100,
        tabWidth: 2,
        singleQuote: true,
        trailingComma: 'none',
        bracketSpacing: true,
        arrowParens: 'avoid'
      }
    },
    
    // Archivos JSON
    {
      files: ['*.json', '*.jsonc'],
      options: {
        parser: 'json',
        printWidth: 80,
        tabWidth: 2,
        trailingComma: 'none'
      }
    },
    
    // Archivos HTML
    {
      files: ['*.html', '*.htm'],
      options: {
        parser: 'html',
        printWidth: 120,
        tabWidth: 2,
        htmlWhitespaceSensitivity: 'css',
        bracketSameLine: false
      }
    },
    
    // Archivos CSS
    {
      files: ['*.css', '*.scss', '*.sass', '*.less'],
      options: {
        parser: 'css',
        printWidth: 100,
        tabWidth: 2,
        singleQuote: false
      }
    },
    
    // Archivos Markdown
    {
      files: ['*.md', '*.mdx'],
      options: {
        parser: 'markdown',
        printWidth: 80,
        tabWidth: 2,
        proseWrap: 'always',
        singleQuote: false
      }
    },
    
    // Archivos YAML
    {
      files: ['*.yml', '*.yaml'],
      options: {
        parser: 'yaml',
        printWidth: 80,
        tabWidth: 2,
        singleQuote: true
      }
    },
    
    // Archivos de configuración específicos
    {
      files: ['package.json'],
      options: {
        parser: 'json-stringify',
        printWidth: 80,
        tabWidth: 2,
        trailingComma: 'none'
      }
    },
    
    // Archivos de configuración de Tauri
    {
      files: ['src-tauri/tauri.conf.json'],
      options: {
        parser: 'json',
        printWidth: 80,
        tabWidth: 2,
        trailingComma: 'none'
      }
    },
    
    // Archivos de configuración de Cargo
    {
      files: ['Cargo.toml', 'src-tauri/Cargo.toml'],
      options: {
        parser: 'toml',
        printWidth: 80,
        tabWidth: 2
      }
    },
    
    // Scripts de build
    {
      files: ['scripts/*.js'],
      options: {
        parser: 'babel',
        printWidth: 100,
        tabWidth: 2,
        singleQuote: true,
        trailingComma: 'none'
      }
    },
    
    // Archivos de prueba
    {
      files: ['tests/**/*.js', '**/*.test.js', '**/*.spec.js'],
      options: {
        parser: 'babel',
        printWidth: 100,
        tabWidth: 2,
        singleQuote: true,
        trailingComma: 'none'
      }
    },
    
    // Archivos de documentación
    {
      files: ['docs/**/*.md', 'README.md', 'CHANGELOG.md', 'CONTRIBUTING.md'],
      options: {
        parser: 'markdown',
        printWidth: 80,
        tabWidth: 2,
        proseWrap: 'always'
      }
    },
    
    // Archivos de configuración de GitHub
    {
      files: ['.github/**/*.yml', '.github/**/*.yaml'],
      options: {
        parser: 'yaml',
        printWidth: 80,
        tabWidth: 2
      }
    },
    
    // Archivos de configuración de VS Code
    {
      files: ['.vscode/*.json'],
      options: {
        parser: 'json',
        printWidth: 80,
        tabWidth: 2,
        trailingComma: 'none'
      }
    }
  ],
  
  // Plugins adicionales (si están instalados)
  plugins: [
    // Plugin para Rust (si se instala)
    // 'prettier-plugin-rust',
    
    // Plugin para TOML (si se instala)
    // 'prettier-plugin-toml',
    
    // Plugin para SQL (si se instala)
    // 'prettier-plugin-sql'
  ]
};
