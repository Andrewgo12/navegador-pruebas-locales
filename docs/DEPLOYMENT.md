# Guía de Despliegue - Navegador de Pruebas Locales

Esta guía describe cómo desplegar el Navegador de Pruebas Locales en diferentes entornos.

## Tabla de Contenidos

- [Despliegue Local](#despliegue-local)
- [Despliegue con Docker](#despliegue-con-docker)
- [Despliegue en Producción](#despliegue-en-producción)
- [CI/CD](#cicd)
- [Monitoreo](#monitoreo)
- [Troubleshooting](#troubleshooting)

## Despliegue Local

### Desarrollo

```bash
# Clonar repositorio
git clone https://github.com/navegador-team/navegador-pruebas-locales.git
cd navegador-pruebas-locales

# Instalar dependencias
npm install

# Iniciar en modo desarrollo
npm run dev
```

### Construcción Local

```bash
# Construir aplicación web
npm run build

# Construir aplicación nativa
npm run tauri build
```

## Despliegue con Docker

### Desarrollo con Docker

```bash
# Construir imagen de desarrollo
docker build -f Dockerfile.dev -t navegador-local:dev .

# Ejecutar contenedor de desarrollo
docker run -d \
  --name navegador-dev \
  -p 3000:3000 \
  -p 8080:8080 \
  -v $(pwd):/app \
  navegador-local:dev
```

### Producción con Docker

```bash
# Construir imagen de producción
docker build -t navegador-local:latest .

# Ejecutar contenedor de producción
docker run -d \
  --name navegador-prod \
  -p 3000:3000 \
  -v navegador_data:/app/data \
  -v navegador_logs:/app/logs \
  --restart unless-stopped \
  navegador-local:latest
```

### Docker Compose

```bash
# Desarrollo completo
docker-compose up -d

# Solo servicios principales
docker-compose up -d navegador-dev postgres-test mysql-test

# Producción
docker-compose -f docker-compose.prod.yml up -d
```

## Despliegue en Producción

### Requisitos del Sistema

**Servidor Mínimo:**
- CPU: 2 cores
- RAM: 4GB
- Disco: 20GB SSD
- OS: Ubuntu 20.04+ / CentOS 8+ / Windows Server 2019+

**Servidor Recomendado:**
- CPU: 4+ cores
- RAM: 8GB+
- Disco: 50GB+ SSD
- OS: Ubuntu 22.04 LTS

### Instalación en Ubuntu

```bash
# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar dependencias
sudo apt install -y curl wget git build-essential

# Instalar Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Instalar Docker (opcional)
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Clonar y configurar aplicación
git clone https://github.com/navegador-team/navegador-pruebas-locales.git
cd navegador-pruebas-locales
npm install --production
npm run build
```

### Configuración de Nginx

```nginx
# /etc/nginx/sites-available/navegador-local
server {
    listen 80;
    server_name tu-dominio.com;
    
    # Redirigir HTTP a HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name tu-dominio.com;
    
    # Certificados SSL
    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;
    
    # Configuración SSL
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;
    ssl_prefer_server_ciphers off;
    
    # Headers de seguridad
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload";
    
    # Proxy a la aplicación
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    # Archivos estáticos
    location /static/ {
        alias /path/to/navegador-pruebas-locales/dist/static/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # Logs
    access_log /var/log/nginx/navegador-local.access.log;
    error_log /var/log/nginx/navegador-local.error.log;
}
```

### Servicio Systemd

```ini
# /etc/systemd/system/navegador-local.service
[Unit]
Description=Navegador de Pruebas Locales
After=network.target

[Service]
Type=simple
User=navegador
WorkingDirectory=/opt/navegador-pruebas-locales
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production
Environment=PORT=3000

# Límites de recursos
LimitNOFILE=65536
MemoryLimit=1G

# Seguridad
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/opt/navegador-pruebas-locales/data
ReadWritePaths=/opt/navegador-pruebas-locales/logs

[Install]
WantedBy=multi-user.target
```

```bash
# Habilitar y iniciar servicio
sudo systemctl enable navegador-local
sudo systemctl start navegador-local
sudo systemctl status navegador-local
```

## CI/CD

### GitHub Actions

El proyecto incluye workflows de CI/CD automáticos:

- **CI Pipeline**: Ejecuta en cada push/PR
  - Linting y formateo
  - Pruebas unitarias
  - Pruebas de integración
  - Análisis de seguridad
  - Construcción de artefactos

- **Release Pipeline**: Ejecuta en cada release
  - Construcción multiplataforma
  - Generación de binarios
  - Publicación de artefactos
  - Actualización de documentación

### Despliegue Automático

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  release:
    types: [published]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to server
        uses: appleboy/ssh-action@v0.1.5
        with:
          host: ${{ secrets.HOST }}
          username: ${{ secrets.USERNAME }}
          key: ${{ secrets.SSH_KEY }}
          script: |
            cd /opt/navegador-pruebas-locales
            git pull origin main
            npm install --production
            npm run build
            sudo systemctl restart navegador-local
```

## Monitoreo

### Logs

```bash
# Logs de la aplicación
tail -f /opt/navegador-pruebas-locales/logs/navegador.log

# Logs del sistema
journalctl -u navegador-local -f

# Logs de Nginx
tail -f /var/log/nginx/navegador-local.access.log
tail -f /var/log/nginx/navegador-local.error.log
```

### Métricas

```bash
# Uso de recursos
htop
iotop
nethogs

# Estado del servicio
systemctl status navegador-local

# Conexiones de red
netstat -tulpn | grep :3000
```

### Alertas

```bash
# Script de monitoreo simple
#!/bin/bash
# /opt/scripts/check-navegador.sh

SERVICE="navegador-local"
EMAIL="admin@tu-dominio.com"

if ! systemctl is-active --quiet $SERVICE; then
    echo "Servicio $SERVICE está caído" | mail -s "Alerta: Servicio Caído" $EMAIL
    systemctl restart $SERVICE
fi

# Agregar a crontab
# */5 * * * * /opt/scripts/check-navegador.sh
```

## Troubleshooting

### Problemas Comunes

#### Servicio no inicia

```bash
# Verificar logs
journalctl -u navegador-local --no-pager

# Verificar configuración
sudo systemctl status navegador-local

# Verificar puertos
sudo netstat -tulpn | grep :3000
```

#### Alto uso de memoria

```bash
# Verificar procesos
ps aux | grep node | head -10

# Verificar memoria disponible
free -h

# Reiniciar servicio
sudo systemctl restart navegador-local
```

#### Problemas de conectividad

```bash
# Verificar firewall
sudo ufw status
sudo iptables -L

# Verificar DNS
nslookup tu-dominio.com

# Verificar certificados SSL
openssl s_client -connect tu-dominio.com:443
```

### Recuperación de Desastres

#### Backup

```bash
#!/bin/bash
# Script de backup
BACKUP_DIR="/backup/navegador-local"
DATA_DIR="/opt/navegador-pruebas-locales/data"
DATE=$(date +%Y%m%d_%H%M%S)

# Crear backup
tar -czf "$BACKUP_DIR/backup_$DATE.tar.gz" "$DATA_DIR"

# Limpiar backups antiguos (mantener últimos 7 días)
find "$BACKUP_DIR" -name "backup_*.tar.gz" -mtime +7 -delete
```

#### Restauración

```bash
# Detener servicio
sudo systemctl stop navegador-local

# Restaurar datos
tar -xzf /backup/navegador-local/backup_YYYYMMDD_HHMMSS.tar.gz -C /opt/navegador-pruebas-locales/

# Verificar permisos
sudo chown -R navegador:navegador /opt/navegador-pruebas-locales/data

# Reiniciar servicio
sudo systemctl start navegador-local
```

## Seguridad en Producción

### Configuración de Firewall

```bash
# UFW (Ubuntu)
sudo ufw enable
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw deny 3000/tcp  # Solo acceso interno
```

### Actualizaciones de Seguridad

```bash
# Actualizaciones automáticas del sistema
sudo apt install unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades

# Actualizaciones de la aplicación
# Configurar en crontab para verificar actualizaciones
0 2 * * * cd /opt/navegador-pruebas-locales && git fetch && git status
```

### Hardening

```bash
# Configurar fail2ban
sudo apt install fail2ban
sudo systemctl enable fail2ban

# Configurar límites de recursos
echo "navegador soft nofile 65536" >> /etc/security/limits.conf
echo "navegador hard nofile 65536" >> /etc/security/limits.conf
```

## Contacto y Soporte

- **Documentación**: [docs/README.md](README.md)
- **Issues**: [GitHub Issues](https://github.com/navegador-team/navegador-pruebas-locales/issues)
- **Email**: deploy@navegador-team.com
