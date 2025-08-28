# Guía de Solución de Problemas - Navegador de Pruebas Locales

Esta guía te ayudará a resolver los problemas más comunes del Navegador de Pruebas Locales.

## Tabla de Contenidos

- [Problemas de Instalación](#problemas-de-instalación)
- [Problemas de Inicio](#problemas-de-inicio)
- [Problemas de Navegación](#problemas-de-navegación)
- [Problemas de Base de Datos](#problemas-de-base-de-datos)
- [Problemas de Rendimiento](#problemas-de-rendimiento)
- [Problemas de Seguridad](#problemas-de-seguridad)
- [Recopilación de Información](#recopilación-de-información)

## Problemas de Instalación

### Error: "No se puede instalar en Windows"

**Síntomas:**
- El instalador no se ejecuta
- Error de "aplicación no confiable"

**Soluciones:**
1. **Verificar Windows Defender:**
   ```cmd
   # Agregar excepción en Windows Defender
   # Ir a: Configuración > Actualización y seguridad > Seguridad de Windows > Protección contra virus y amenazas
   ```

2. **Instalar WebView2:**
   ```cmd
   # Descargar e instalar Microsoft Edge WebView2
   # https://developer.microsoft.com/microsoft-edge/webview2/
   ```

3. **Ejecutar como administrador:**
   - Clic derecho en el instalador → "Ejecutar como administrador"

### Error: "Dependencias faltantes en Linux"

**Síntomas:**
- Error al ejecutar: "shared libraries not found"

**Soluciones:**
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install -y libwebkit2gtk-4.0-37 libgtk-3-0 libayatana-appindicator3-1

# Fedora/CentOS
sudo dnf install webkit2gtk3 gtk3 libappindicator-gtk3

# Arch Linux
sudo pacman -S webkit2gtk gtk3 libappindicator-gtk3
```

### Error: "No se puede abrir en macOS"

**Síntomas:**
- "La aplicación no se puede abrir porque proviene de un desarrollador no identificado"

**Soluciones:**
1. **Permitir aplicación:**
   ```bash
   # Método 1: Clic derecho → Abrir
   # Método 2: Terminal
   sudo spctl --master-disable
   # Luego volver a habilitar: sudo spctl --master-enable
   ```

2. **Verificar Gatekeeper:**
   ```bash
   spctl --assess --verbose /Applications/Navegador\ de\ Pruebas\ Locales.app
   ```

## Problemas de Inicio

### La aplicación no inicia

**Síntomas:**
- La aplicación se cierra inmediatamente
- Pantalla en blanco
- Error de "failed to load"

**Diagnóstico:**
```bash
# Verificar logs
# Windows: %APPDATA%\navegador-local\logs\
# macOS: ~/Library/Application Support/navegador-local/logs/
# Linux: ~/.local/share/navegador-local/logs/

# Ejecutar con debug
navegador-pruebas-locales --debug
```

**Soluciones:**
1. **Limpiar caché:**
   ```bash
   # Eliminar directorio de configuración
   rm -rf ~/.config/navegador-local  # Linux
   rm -rf ~/Library/Application\ Support/navegador-local  # macOS
   # Windows: Eliminar %APPDATA%\navegador-local
   ```

2. **Verificar permisos:**
   ```bash
   # Linux/macOS
   chmod +x navegador-pruebas-locales
   ```

3. **Reinstalar:**
   - Desinstalar completamente
   - Limpiar archivos residuales
   - Reinstalar desde cero

### Error: "Port already in use"

**Síntomas:**
- Error al iniciar: "Address already in use"

**Soluciones:**
```bash
# Encontrar proceso usando el puerto
lsof -i :3000  # Linux/macOS
netstat -ano | findstr :3000  # Windows

# Terminar proceso
kill -9 <PID>  # Linux/macOS
taskkill /PID <PID> /F  # Windows

# Cambiar puerto en configuración
# Editar archivo de configuración para usar puerto diferente
```

## Problemas de Navegación

### "URL no válida" para localhost

**Síntomas:**
- Error al navegar a URLs locales válidas
- Bloqueo de localhost

**Soluciones:**
1. **Verificar formato de URL:**
   ```
   ✅ Correcto: http://localhost:3000
   ✅ Correcto: http://127.0.0.1:8080
   ❌ Incorrecto: localhost:3000
   ❌ Incorrecto: http://192.168.1.100
   ```

2. **Verificar configuración de seguridad:**
   - Ir a Configuración → Seguridad
   - Verificar hosts permitidos
   - Verificar puertos permitidos

3. **Reiniciar validador de URLs:**
   ```javascript
   // En consola del navegador (F12)
   window.securityManager.enable();
   ```

### Páginas no cargan correctamente

**Síntomas:**
- Páginas en blanco
- Contenido parcial
- Errores de CORS

**Soluciones:**
1. **Verificar servidor local:**
   ```bash
   # Verificar que el servidor esté ejecutándose
   curl http://localhost:3000
   ```

2. **Limpiar caché del navegador:**
   - Ir a Configuración → Avanzado → Limpiar Caché

3. **Verificar Content Security Policy:**
   - Abrir herramientas de desarrollo (F12)
   - Revisar errores en consola

## Problemas de Base de Datos

### No se puede conectar a SQLite

**Síntomas:**
- Error: "Database locked"
- Error: "No such file or directory"

**Soluciones:**
1. **Verificar permisos:**
   ```bash
   # Verificar permisos del archivo de base de datos
   ls -la /path/to/database.db
   chmod 644 /path/to/database.db
   ```

2. **Cerrar conexiones:**
   ```sql
   -- En el editor SQL
   PRAGMA wal_checkpoint(TRUNCATE);
   ```

3. **Recrear base de datos:**
   - Hacer backup de datos importantes
   - Eliminar archivo .db
   - Crear nueva base de datos

### Consultas SQL lentas

**Síntomas:**
- Timeout en consultas
- Interfaz se congela

**Soluciones:**
1. **Optimizar consultas:**
   ```sql
   -- Agregar índices
   CREATE INDEX idx_user_email ON users(email);
   
   -- Usar LIMIT en consultas grandes
   SELECT * FROM large_table LIMIT 1000;
   ```

2. **Verificar tamaño de base de datos:**
   ```sql
   -- Verificar tamaño de tablas
   SELECT name, COUNT(*) FROM sqlite_master 
   WHERE type='table' GROUP BY name;
   ```

## Problemas de Rendimiento

### Alto uso de memoria

**Síntomas:**
- Aplicación lenta
- Sistema se vuelve lento
- Errores de "out of memory"

**Diagnóstico:**
```bash
# Verificar uso de memoria
ps aux | grep navegador  # Linux/macOS
tasklist | findstr navegador  # Windows

# Monitor en tiempo real
top -p $(pgrep navegador)  # Linux
```

**Soluciones:**
1. **Cerrar pestañas innecesarias**
2. **Limpiar caché regularmente**
3. **Reiniciar aplicación periódicamente**
4. **Verificar memory leaks:**
   ```javascript
   // En consola (F12)
   performance.measureUserAgentSpecificMemory();
   ```

### Aplicación lenta

**Síntomas:**
- Respuesta lenta de la interfaz
- Navegación lenta entre pestañas

**Soluciones:**
1. **Verificar recursos del sistema:**
   ```bash
   # CPU y memoria
   htop  # Linux/macOS
   # Windows: Administrador de tareas
   ```

2. **Optimizar configuración:**
   - Reducir número de pestañas abiertas
   - Deshabilitar funciones no necesarias
   - Ajustar configuración de caché

3. **Actualizar drivers gráficos**

## Problemas de Seguridad

### Falsos positivos en validación

**Síntomas:**
- URLs válidas son bloqueadas
- Archivos locales no se pueden abrir

**Soluciones:**
1. **Verificar configuración:**
   ```javascript
   // Verificar hosts permitidos
   console.log(window.securityManager.allowedHosts);
   ```

2. **Ajustar nivel de seguridad:**
   - Ir a Configuración → Seguridad
   - Cambiar de "Estricto" a "Moderado"

3. **Agregar excepciones:**
   - Configuración → Seguridad → Hosts Permitidos
   - Agregar host específico

### Logs de seguridad excesivos

**Síntomas:**
- Muchas entradas en logs de seguridad
- Alertas constantes

**Soluciones:**
1. **Revisar configuración:**
   ```javascript
   // Verificar nivel de logging
   console.log(window.securityManager.getSecurityStats());
   ```

2. **Ajustar filtros:**
   - Configuración → Seguridad → Nivel de Logging

## Recopilación de Información

### Información del Sistema

```bash
# Información básica del sistema
uname -a  # Linux/macOS
systeminfo  # Windows

# Versión de la aplicación
navegador-pruebas-locales --version

# Información de Node.js (si aplica)
node --version
npm --version
```

### Logs de Diagnóstico

```bash
# Generar reporte de diagnóstico
navegador-pruebas-locales --diagnostics > diagnostics.txt

# Logs detallados
export RUST_LOG=debug  # Linux/macOS
set RUST_LOG=debug  # Windows
navegador-pruebas-locales
```

### Información de Red

```bash
# Verificar conectividad
ping localhost
telnet localhost 3000

# Verificar DNS
nslookup localhost
```

## Reportar Problemas

### Información a Incluir

1. **Versión del navegador**
2. **Sistema operativo y versión**
3. **Pasos para reproducir**
4. **Logs relevantes**
5. **Screenshots (si aplica)**

### Dónde Reportar

- **GitHub Issues**: Para bugs y problemas generales
- **Email**: support@navegador-team.com para soporte directo
- **Security**: security@navegador-team.com para problemas de seguridad

### Plantilla de Reporte

```
**Versión**: 1.0.0
**OS**: Ubuntu 22.04
**Instalación**: Instalador oficial

**Problema**: Descripción clara del problema

**Pasos para reproducir**:
1. Paso 1
2. Paso 2
3. Paso 3

**Resultado esperado**: Lo que debería pasar
**Resultado actual**: Lo que realmente pasa

**Logs**:
```
[Pegar logs aquí]
```

**Información adicional**: Cualquier detalle relevante
```

## Recursos Adicionales

- [Documentación completa](README.md)
- [Guía de instalación](INSTALLATION.md)
- [API Documentation](API.md)
- [FAQ](FAQ.md)
- [Comunidad en GitHub](https://github.com/navegador-team/navegador-pruebas-locales/discussions)
