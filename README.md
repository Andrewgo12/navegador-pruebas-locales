# 🌐 Navegador de Pruebas Locales

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/navegador-team/navegador-pruebas-locales)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)](#instalación)
[![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)](#build)

**Navegador seguro y especializado para desarrollo local y administración de bases de datos**

Un navegador web moderno construido con **Tauri** y **Rust** que proporciona un entorno seguro y controlado para el desarrollo local, con capacidades avanzadas de administración de bases de datos y herramientas de desarrollo integradas.

## ✨ Características Principales

### 🔒 **Seguridad Avanzada**
- **Navegación restringida** solo a localhost y redes privadas
- **Validación multicapa** de URLs con detección de amenazas
- **Políticas de seguridad** configurables y personalizables
- **Rate limiting** y protección contra ataques
- **Sanitización automática** de contenido sospechoso

### 🗄️ **Soporte Multi-Base de Datos**
- **SQLite** - Base de datos embebida
- **PostgreSQL** - Base de datos relacional avanzada
- **MySQL/MariaDB** - Compatibilidad completa
- **MongoDB** - Base de datos NoSQL (próximamente)
- **Redis** - Cache y almacenamiento en memoria (próximamente)

### 🛠️ **Herramientas de Desarrollo**
- **Editor SQL** con sintaxis highlighting
- **Explorador de esquemas** interactivo
- **Visor de logs** en tiempo real
- **Monitor de rendimiento** integrado
- **Sistema de perfiles** para conexiones

### 🎨 **Interfaz Moderna**
- **Tema oscuro** profesional
- **Sistema de pestañas** avanzado
- **Interfaz responsive** y adaptable
- **Componentes modulares** y reutilizables
- **Experiencia de usuario** optimizada

## 🚀 Instalación

### Prerrequisitos

- **Node.js** 16.0.0 o superior
- **Rust** 1.70.0 o superior
- **Git** para clonar el repositorio

### Instalación Rápida

```bash
# Clonar el repositorio
git clone https://github.com/navegador-team/navegador-pruebas-locales.git
cd navegador-pruebas-locales

# Instalar dependencias
npm install

# Ejecutar en modo desarrollo
npm run dev
```

### Build para Producción

```bash
# Build universal (detecta plataforma automáticamente)
npm run build

# Build con instalador
npm run build:installer

# Build específico por plataforma
npm run build:windows   # Windows
npm run build:macos     # macOS
npm run build:linux     # Linux
```

## 📖 Uso

### Inicio Rápido

1. **Ejecutar la aplicación**
   ```bash
   npm run dev
   ```

2. **Crear un perfil de conexión**
   - Ir a "Gestión de Perfiles"
   - Crear nuevo perfil con datos de conexión
   - Guardar y conectar

3. **Navegar de forma segura**
   - Solo URLs locales están permitidas
   - Indicador de seguridad en tiempo real
   - Validación automática de contenido

### Conexión a Bases de Datos

#### SQLite
```javascript
// Configuración de ejemplo
{
  "host": "",
  "port": 0,
  "database": "/ruta/a/base.db",
  "type": "SQLite"
}
```

#### PostgreSQL
```javascript
// Configuración de ejemplo
{
  "host": "localhost",
  "port": 5432,
  "database": "mi_base",
  "username": "usuario",
  "password": "contraseña",
  "type": "PostgreSQL"
}
```

#### MySQL
```javascript
// Configuración de ejemplo
{
  "host": "localhost",
  "port": 3306,
  "database": "mi_base",
  "username": "root",
  "password": "contraseña",
  "type": "MySQL"
}
```

## 🏗️ Arquitectura

### Frontend (Web)
- **HTML5** + **CSS3** + **JavaScript ES6+**
- **Componentes modulares** y reutilizables
- **API de Tauri** para comunicación con backend
- **Interfaz responsive** con tema oscuro

### Backend (Rust)
- **Tauri Framework** para aplicaciones desktop
- **Tokio** para programación asíncrona
- **Drivers nativos** para cada base de datos
- **Pool de conexiones** optimizado
- **Sistema de seguridad** multicapa

### Estructura del Proyecto
```
navegador-pruebas-locales/
├── src/                    # Frontend web
│   ├── components/         # Componentes reutilizables
│   ├── scripts/           # Lógica JavaScript
│   ├── styles/            # Estilos CSS
│   └── *.html             # Páginas de la aplicación
├── src-tauri/             # Backend Rust
│   ├── src/               # Código fuente Rust
│   │   ├── commands/      # Comandos Tauri
│   │   ├── database/      # Módulos de base de datos
│   │   ├── security/      # Sistema de seguridad
│   │   └── ...
│   ├── tests/             # Pruebas unitarias e integración
│   └── Cargo.toml         # Dependencias Rust
├── scripts/               # Scripts de build
├── docs/                  # Documentación
└── package.json           # Configuración Node.js
```

## 🧪 Testing

### Ejecutar Todas las Pruebas
```bash
npm test
```

### Pruebas Específicas
```bash
# Frontend
npm run test:frontend

# Backend
npm run test:backend

# Integración
npm run test:integration

# Rendimiento
npm run test:performance
```

### Cobertura de Código
```bash
npm test -- --coverage
```

## 🔧 Desarrollo

### Configuración del Entorno
```bash
# Instalar herramientas de desarrollo
npm install

# Configurar hooks de Git
npm run prepare

# Verificar configuración
npm run validate
```

### Scripts de Desarrollo
```bash
# Desarrollo con hot reload
npm run dev

# Linting
npm run lint

# Formateo de código
npm run format

# Limpieza
npm run clean

# Documentación
npm run docs
```

### Contribuir

1. Fork el proyecto
2. Crear rama de feature (`git checkout -b feature/nueva-caracteristica`)
3. Commit cambios (`git commit -am 'Agregar nueva característica'`)
4. Push a la rama (`git push origin feature/nueva-caracteristica`)
5. Crear Pull Request

## 📊 Rendimiento

### Métricas de Rendimiento
- **Tiempo de inicio**: < 2 segundos
- **Uso de memoria**: < 100MB en reposo
- **Conexiones simultáneas**: Hasta 50 por tipo de BD
- **Consultas por segundo**: > 1000 (SQLite)

### Optimizaciones
- **Pool de conexiones** inteligente
- **Cache de consultas** frecuentes
- **Lazy loading** de componentes
- **Compresión** de recursos

## 🔐 Seguridad

### Características de Seguridad
- **Validación de URLs** en tiempo real
- **Sandboxing** de contenido web
- **Encriptación** de credenciales
- **Auditoría** de accesos
- **Rate limiting** configurable

### Políticas de Seguridad
- Solo navegación local permitida
- Bloqueo automático de contenido malicioso
- Validación de certificados SSL
- Protección contra XSS y CSRF

## 📝 Changelog

### v1.0.0 (2024-01-XX)
- ✨ Lanzamiento inicial
- 🔒 Sistema de seguridad completo
- 🗄️ Soporte multi-base de datos
- 🎨 Interfaz moderna y responsive
- 🧪 Suite de testing completa
- 📦 Scripts de build universales

## 📄 Licencia

Este proyecto está licenciado bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 🤝 Soporte

- **Documentación**: [docs/](docs/)
- **Issues**: [GitHub Issues](https://github.com/navegador-team/navegador-pruebas-locales/issues)
- **Discusiones**: [GitHub Discussions](https://github.com/navegador-team/navegador-pruebas-locales/discussions)
- **Email**: team@navegador-local.com

## 🙏 Agradecimientos

- **Tauri Team** por el excelente framework
- **Rust Community** por las librerías de base de datos
- **Contribuidores** del proyecto

---

<div align="center">

**[⬆ Volver arriba](#-navegador-de-pruebas-locales)**

Hecho con ❤️ por el equipo de Navegador de Pruebas Locales

</div>
