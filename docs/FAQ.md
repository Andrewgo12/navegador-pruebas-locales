# Preguntas Frecuentes (FAQ) - Navegador de Pruebas Locales

## Tabla de Contenidos

- [General](#general)
- [Instalación y Configuración](#instalación-y-configuración)
- [Uso y Funcionalidades](#uso-y-funcionalidades)
- [Seguridad](#seguridad)
- [Desarrollo](#desarrollo)
- [Troubleshooting](#troubleshooting)

## General

### ¿Qué es el Navegador de Pruebas Locales?

El Navegador de Pruebas Locales es una aplicación nativa diseñada específicamente para desarrolladores que trabajan con aplicaciones web locales. Combina un navegador web seguro con herramientas de desarrollo avanzadas, editor de código y administrador de bases de datos, todo en una sola aplicación.

### ¿Por qué usar este navegador en lugar de Chrome/Firefox?

- **Seguridad**: Solo permite acceso a localhost, protegiendo contra accesos accidentales a sitios externos
- **Herramientas integradas**: Editor de código, administrador de DB y dev tools en una sola aplicación
- **Optimizado para desarrollo**: Funcionalidades específicas para desarrollo web local
- **Sin distracciones**: No hay extensiones, anuncios o notificaciones externas

### ¿Es gratuito?

Sí, el Navegador de Pruebas Locales es completamente gratuito y de código abierto bajo licencia MIT.

### ¿En qué plataformas funciona?

- Windows 10/11 (x64)
- macOS 10.13+ (Intel y Apple Silicon)
- Linux (Ubuntu 18.04+, Fedora, Arch, etc.)

## Instalación y Configuración

### ¿Cómo instalo el navegador?

Consulta nuestra [Guía de Instalación](INSTALLATION.md) para instrucciones detalladas por plataforma.

### ¿Necesito instalar dependencias adicionales?

**Para usuarios finales**: No, el instalador incluye todo lo necesario.

**Para desarrollo**: Sí, necesitas Node.js 18+ y Rust 1.70+.

### ¿Dónde se guardan mis datos?

- **Windows**: `%APPDATA%\navegador-local\`
- **macOS**: `~/Library/Application Support/navegador-local/`
- **Linux**: `~/.local/share/navegador-local/`

### ¿Puedo cambiar la ubicación de los datos?

Sí, puedes configurar directorios personalizados:

```bash
# Variables de entorno
export NAVEGADOR_DATA_DIR=/path/to/custom/data
export NAVEGADOR_CONFIG_DIR=/path/to/custom/config
```

### ¿Cómo actualizo el navegador?

- **Windows/macOS**: El navegador verificará automáticamente actualizaciones
- **Linux**: Descargar nueva versión desde GitHub Releases
- **Código fuente**: `git pull && npm run tauri build`

## Uso y Funcionalidades

### ¿Cómo abro una nueva pestaña?

- **Teclado**: `Ctrl+T` (Windows/Linux) o `Cmd+T` (macOS)
- **Interfaz**: Clic en el botón "+" en la barra de pestañas
- **Menú**: Archivo → Nueva Pestaña

### ¿Cómo accedo a las herramientas de desarrollo?

- **Teclado**: `F12`
- **Clic derecho**: "Inspeccionar elemento"
- **Menú**: Ver → Herramientas de Desarrollo

### ¿Puedo usar extensiones de navegador?

No, por diseño no soportamos extensiones para mantener la seguridad y simplicidad. Las funcionalidades necesarias están integradas.

### ¿Cómo abro archivos locales?

- **Menú**: Archivo → Abrir Archivo
- **Teclado**: `Ctrl+O`
- **Arrastrar y soltar**: Arrastra archivos a la ventana

### ¿Qué tipos de base de datos soporta?

Actualmente:
- ✅ SQLite (completo)
- 🚧 MySQL (en desarrollo)
- 🚧 PostgreSQL (en desarrollo)

### ¿Puedo conectar a bases de datos remotas?

No, por seguridad solo se permiten conexiones a bases de datos locales (localhost).

## Seguridad

### ¿Por qué solo funciona con localhost?

Esta es una característica de seguridad fundamental. Previene:
- Acceso accidental a sitios externos
- Filtración de datos de desarrollo
- Ataques de phishing
- Exposición de credenciales locales

### ¿Puedo deshabilitar las restricciones de seguridad?

Las restricciones básicas no se pueden deshabilitar completamente, pero puedes:
- Ajustar el nivel de seguridad (Estricto → Moderado)
- Agregar puertos adicionales permitidos
- Configurar excepciones específicas

### ¿Mis datos están seguros?

Sí:
- Todos los datos se almacenan localmente
- No hay telemetría ni tracking
- Comunicación encriptada con APIs locales
- Auditoría completa de accesos

### ¿Qué información se registra en los logs?

- Eventos de navegación (URLs visitadas)
- Operaciones de archivos (abrir, guardar, crear)
- Consultas de base de datos ejecutadas
- Eventos de seguridad
- Errores y advertencias

Los logs NO incluyen:
- Contenido de archivos
- Datos de formularios
- Credenciales o passwords
- Información personal

## Desarrollo

### ¿Cómo contribuyo al proyecto?

1. **Fork** el repositorio en GitHub
2. **Crea** una rama para tu feature: `git checkout -b feature/nueva-funcionalidad`
3. **Desarrolla** y prueba tus cambios
4. **Envía** un Pull Request

Consulta [CONTRIBUTING.md](../CONTRIBUTING.md) para más detalles.

### ¿Cómo reporto un bug?

Usa nuestro [formulario de bug report](https://github.com/navegador-team/navegador-pruebas-locales/issues/new?template=bug_report.yml) en GitHub.

### ¿Cómo sugiero una nueva funcionalidad?

Usa nuestro [formulario de feature request](https://github.com/navegador-team/navegador-pruebas-locales/issues/new?template=feature_request.yml) en GitHub.

### ¿Puedo crear plugins o extensiones?

Actualmente no hay sistema de plugins, pero está en nuestro roadmap para la versión 2.0.

### ¿Cómo compilo desde código fuente?

```bash
# Prerrequisitos
npm install
cargo install tauri-cli

# Desarrollo
npm run tauri dev

# Producción
npm run tauri build
```

## Troubleshooting

### La aplicación consume mucha memoria

**Causas comunes**:
- Muchas pestañas abiertas
- Archivos grandes en el editor
- Consultas de DB que devuelven muchos resultados

**Soluciones**:
- Cerrar pestañas innecesarias
- Usar LIMIT en consultas SQL
- Reiniciar la aplicación periódicamente

### Las herramientas de desarrollo no funcionan

**Verificaciones**:
1. Presiona `F12` para abrir/cerrar
2. Verifica que no hay errores en consola
3. Reinicia la aplicación
4. Verifica permisos de la aplicación

### No puedo guardar archivos

**Verificaciones**:
1. Permisos de escritura en el directorio
2. Espacio disponible en disco
3. Archivo no está siendo usado por otro proceso
4. Ruta del archivo es válida

### La base de datos está corrupta

**Recuperación**:
```sql
-- Verificar integridad
PRAGMA integrity_check;

-- Reparar si es posible
PRAGMA wal_checkpoint(TRUNCATE);

-- Último recurso: recrear desde backup
```

## Contacto y Soporte

### ¿Dónde puedo obtener ayuda?

1. **Documentación**: [docs/README.md](README.md)
2. **GitHub Issues**: Para bugs y feature requests
3. **GitHub Discussions**: Para preguntas generales
4. **Email**: support@navegador-team.com

### ¿Hay una comunidad de usuarios?

Sí, únete a nuestras [GitHub Discussions](https://github.com/navegador-team/navegador-pruebas-locales/discussions) para:
- Hacer preguntas
- Compartir tips y trucos
- Mostrar tus proyectos
- Conectar con otros desarrolladores

### ¿Con qué frecuencia se actualiza?

- **Releases estables**: Cada 3 meses
- **Hotfixes**: Según necesidad
- **Beta releases**: Mensualmente

### ¿Hay roadmap público?

Sí, consulta nuestro [ROADMAP.md](../ROADMAP.md) para ver las funcionalidades planificadas.

## Preguntas Técnicas

### ¿Qué tecnologías usa el navegador?

- **Frontend**: HTML5, CSS3, JavaScript ES2022
- **Backend**: Rust con Tauri
- **Base de datos**: SQLite (con soporte futuro para MySQL/PostgreSQL)
- **UI Framework**: Vanilla JavaScript (sin frameworks pesados)

### ¿Por qué Tauri en lugar de Electron?

- **Rendimiento**: Menor uso de memoria y CPU
- **Seguridad**: Mejor aislamiento y control de permisos
- **Tamaño**: Binarios más pequeños
- **Nativo**: Mejor integración con el sistema operativo

### ¿Soporta WebAssembly?

Actualmente no, pero está planificado para versiones futuras.

### ¿Puedo usar el navegador para desarrollo móvil?

Sí, incluye herramientas para simular dispositivos móviles y responsive design.

---

**¿No encontraste tu pregunta?** 

Crea un issue en GitHub o envía un email a support@navegador-team.com
