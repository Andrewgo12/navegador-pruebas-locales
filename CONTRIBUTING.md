# 🤝 Guía de Contribución - Navegador de Pruebas Locales

¡Gracias por tu interés en contribuir al Navegador de Pruebas Locales! Esta guía te ayudará a empezar.

## 📋 Tabla de Contenidos

- [Código de Conducta](#código-de-conducta)
- [Cómo Contribuir](#cómo-contribuir)
- [Configuración del Entorno](#configuración-del-entorno)
- [Proceso de Desarrollo](#proceso-de-desarrollo)
- [Estándares de Código](#estándares-de-código)
- [Testing](#testing)
- [Documentación](#documentación)
- [Proceso de Review](#proceso-de-review)

## 📜 Código de Conducta

Este proyecto adhiere al [Contributor Covenant Code of Conduct](https://www.contributor-covenant.org/). Al participar, se espera que mantengas este código.

## 🚀 Cómo Contribuir

### Tipos de Contribuciones Bienvenidas

- 🐛 **Reportes de Bugs**: Ayúdanos a identificar y corregir problemas
- ✨ **Nuevas Funcionalidades**: Propón e implementa nuevas características
- 📚 **Documentación**: Mejora la documentación existente
- 🧪 **Testing**: Agrega o mejora tests
- 🎨 **UI/UX**: Mejoras en la interfaz de usuario
- ⚡ **Rendimiento**: Optimizaciones de performance
- 🔒 **Seguridad**: Mejoras en seguridad

### Proceso de Contribución

1. **Fork** el repositorio
2. **Crear** una rama para tu contribución (`git checkout -b feature/nueva-funcionalidad`)
3. **Desarrollar** tu contribución siguiendo los estándares
4. **Agregar tests** para tu código
5. **Ejecutar** la suite completa de tests
6. **Commit** tus cambios con mensajes descriptivos
7. **Push** a tu fork (`git push origin feature/nueva-funcionalidad`)
8. **Crear** un Pull Request

## 🛠️ Configuración del Entorno

### Requisitos del Sistema

- **Rust**: 1.70+ (instalar desde [rustup.rs](https://rustup.rs/))
- **Node.js**: 18+ (recomendado usar [nvm](https://github.com/nvm-sh/nvm))
- **Git**: Para control de versiones

### Configuración Inicial

```bash
# 1. Clonar tu fork
git clone https://github.com/TU-USUARIO/navegador-pruebas-locales.git
cd navegador-pruebas-locales

# 2. Agregar upstream remoto
git remote add upstream https://github.com/REPO-ORIGINAL/navegador-pruebas-locales.git

# 3. Instalar dependencias de Rust
cd src-tauri
cargo build

# 4. Instalar dependencias de Node.js
cd ..
npm install

# 5. Verificar que todo funciona
npm run tauri dev
```

### Herramientas Recomendadas

- **IDE**: VS Code con extensiones de Rust y Tauri
- **Linting**: Clippy para Rust, ESLint para JavaScript
- **Formatting**: rustfmt para Rust, Prettier para JavaScript

## 🔄 Proceso de Desarrollo

### Flujo de Trabajo

1. **Sincronizar** con upstream antes de empezar
   ```bash
   git fetch upstream
   git checkout main
   git merge upstream/main
   ```

2. **Crear rama** para tu feature
   ```bash
   git checkout -b feature/descripcion-corta
   ```

3. **Desarrollar** siguiendo los estándares
4. **Commit frecuente** con mensajes descriptivos
5. **Push** y crear Pull Request

### Convenciones de Commits

Usamos [Conventional Commits](https://www.conventionalcommits.org/):

```
tipo(scope): descripción corta

Descripción más detallada si es necesaria.

Fixes #123
```

**Tipos válidos:**
- `feat`: Nueva funcionalidad
- `fix`: Corrección de bug
- `docs`: Cambios en documentación
- `style`: Cambios de formato (no afectan lógica)
- `refactor`: Refactoring de código
- `test`: Agregar o modificar tests
- `chore`: Tareas de mantenimiento

**Ejemplos:**
```
feat(security): agregar validación de puertos personalizados
fix(database): corregir leak de memoria en pool de conexiones
docs(readme): actualizar instrucciones de instalación
test(security): agregar tests para validación de URLs
```

## 📏 Estándares de Código

### Rust

```rust
// Usar rustfmt con configuración por defecto
cargo fmt

// Usar clippy para linting
cargo clippy -- -D warnings

// Documentar funciones públicas
/// Valida una URL para navegación segura
/// 
/// # Arguments
/// * `url` - La URL a validar
/// 
/// # Returns
/// * `Ok(String)` - URL normalizada si es válida
/// * `Err(NetworkSecurityError)` - Error si la URL no es segura
pub fn validate_url(&self, url: &str) -> Result<String, NetworkSecurityError> {
    // implementación
}
```

### JavaScript

```javascript
// Usar Prettier con configuración del proyecto
npm run format

// Usar ESLint
npm run lint

// Documentar funciones con JSDoc
/**
 * Ejecuta una consulta SQL en la base de datos
 * @param {string} connectionId - ID de la conexión
 * @param {string} query - Consulta SQL a ejecutar
 * @param {Array} params - Parámetros de la consulta
 * @returns {Promise<QueryResult>} Resultado de la consulta
 */
async function executeQuery(connectionId, query, params = []) {
    // implementación
}
```

### CSS

```css
/* Usar BEM methodology para clases */
.panel__header {}
.panel__header--active {}
.panel__content {}

/* Usar variables CSS para temas */
:root {
    --primary-color: #2563eb;
    --background-color: #1f2937;
}
```

## 🧪 Testing

### Ejecutar Tests

```bash
# Tests completos
npm run test

# Solo tests de Rust
cd src-tauri && cargo test

# Solo tests de JavaScript
npm run test:js

# Tests de integración
npm run test:integration

# Tests de rendimiento
cargo test --release benchmark
```

### Escribir Tests

#### Tests Unitarios (Rust)

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_url_validation() {
        let validator = NetworkSecurityValidator::new();
        
        // Test caso válido
        assert!(validator.validate_url("http://localhost:3000").is_ok());
        
        // Test caso inválido
        assert!(validator.validate_url("http://google.com").is_err());
    }

    #[tokio::test]
    async fn test_database_connection() {
        let mut manager = DatabaseManager::new();
        
        let params = ConnectionParams {
            database_type: "SQLite".to_string(),
            database: ":memory:".to_string(),
            host: "localhost".to_string(),
            port: 0,
            username: None,
            password: None,
        };
        
        let result = manager.create_connection("test", params).await;
        assert!(result.is_ok());
    }
}
```

#### Tests de Integración

```rust
#[tokio::test]
async fn test_full_navigation_flow() {
    let app_state = setup_test_app().await;
    
    // Test navegación completa
    let result = navigate_to_url(
        app_state.clone(),
        "tab-1".to_string(),
        "http://localhost:3000".to_string()
    ).await;
    
    assert!(result.is_ok());
}
```

### Cobertura de Tests

Mantenemos una cobertura mínima del 80% para nuevo código:

```bash
# Generar reporte de cobertura
cargo tarpaulin --out Html
```

## 📚 Documentación

### Documentar Código

- **Rust**: Usar `///` para documentación pública
- **JavaScript**: Usar JSDoc para funciones públicas
- **README**: Actualizar si cambias funcionalidad principal
- **CHANGELOG**: Agregar entrada para cambios notables

### Actualizar Documentación

Si tu contribución afecta:
- **Funcionalidad de usuario**: Actualizar Manual de Usuario
- **Instalación**: Actualizar Guía de Instalación
- **Arquitectura**: Actualizar Documentación Técnica
- **API**: Actualizar documentación de comandos

## 🔍 Proceso de Review

### Antes de Crear PR

- [ ] Tests pasan localmente
- [ ] Linting sin errores
- [ ] Documentación actualizada
- [ ] Commits bien formateados
- [ ] Branch actualizada con main

### Checklist del PR

```markdown
## Descripción
Breve descripción de los cambios

## Tipo de Cambio
- [ ] Bug fix (cambio que corrige un issue)
- [ ] Nueva funcionalidad (cambio que agrega funcionalidad)
- [ ] Breaking change (cambio que rompe compatibilidad)
- [ ] Documentación

## Testing
- [ ] Tests unitarios agregados/actualizados
- [ ] Tests de integración agregados/actualizados
- [ ] Tests pasan localmente
- [ ] Cobertura de código mantenida

## Checklist
- [ ] Código sigue los estándares del proyecto
- [ ] Self-review realizado
- [ ] Documentación actualizada
- [ ] Commits siguen convenciones
```

### Criterios de Aprobación

- ✅ **Funcionalidad**: El código hace lo que dice hacer
- ✅ **Tests**: Cobertura adecuada y tests pasando
- ✅ **Estándares**: Sigue las convenciones del proyecto
- ✅ **Documentación**: Cambios documentados apropiadamente
- ✅ **Rendimiento**: No degrada el rendimiento existente
- ✅ **Seguridad**: No introduce vulnerabilidades

## 🐛 Reportar Bugs

### Información Requerida

```markdown
**Descripción del Bug**
Descripción clara y concisa del problema.

**Pasos para Reproducir**
1. Ir a '...'
2. Hacer click en '....'
3. Scroll down to '....'
4. Ver error

**Comportamiento Esperado**
Descripción clara de lo que esperabas que pasara.

**Screenshots**
Si aplica, agregar screenshots para explicar el problema.

**Información del Sistema:**
 - OS: [e.g. Windows 11, macOS 12.0, Ubuntu 22.04]
 - Versión del Navegador: [e.g. 1.0.0]
 - Versión de Rust: [e.g. 1.70.0]
 - Versión de Node.js: [e.g. 18.17.0]

**Contexto Adicional**
Cualquier otra información relevante sobre el problema.
```

## 💡 Sugerir Funcionalidades

### Template para Feature Request

```markdown
**¿Tu feature request está relacionada con un problema?**
Descripción clara del problema. Ej. Estoy siempre frustrado cuando [...]

**Describe la solución que te gustaría**
Descripción clara y concisa de lo que quieres que pase.

**Describe alternativas que has considerado**
Descripción clara de cualquier solución alternativa que hayas considerado.

**Contexto adicional**
Cualquier otro contexto o screenshots sobre el feature request.
```

## 🏷️ Labels del Proyecto

- `bug` - Algo no está funcionando
- `enhancement` - Nueva funcionalidad o mejora
- `documentation` - Mejoras en documentación
- `good first issue` - Bueno para nuevos contribuidores
- `help wanted` - Ayuda extra es bienvenida
- `security` - Relacionado con seguridad
- `performance` - Relacionado con rendimiento
- `ui/ux` - Relacionado con interfaz de usuario

## 📞 Obtener Ayuda

- **Issues**: Para bugs y feature requests
- **Discussions**: Para preguntas generales
- **Documentation**: Revisar docs/ para información detallada

---

¡Gracias por contribuir al Navegador de Pruebas Locales! 🎉
