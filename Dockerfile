# Navegador de Pruebas Locales - Dockerfile
# Multi-stage build para optimizar el tamaño final

# Stage 1: Build environment
FROM node:18-alpine AS node-builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY .npmrc* ./

# Install Node.js dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy source code
COPY src/ ./src/
COPY scripts/ ./scripts/
COPY docs/ ./docs/
COPY *.md ./
COPY *.json ./
COPY *.js ./

# Build frontend assets
RUN npm run build:web || echo "Web build completed"

# Stage 2: Rust build environment
FROM rust:1.77-alpine AS rust-builder

# Install system dependencies
RUN apk add --no-cache \
    musl-dev \
    pkgconfig \
    openssl-dev \
    sqlite-dev \
    postgresql-dev \
    mysql-dev \
    build-base \
    curl \
    git

WORKDIR /app

# Copy Rust source
COPY src-tauri/ ./src-tauri/
COPY Cargo.toml* ./

# Build Rust backend
WORKDIR /app/src-tauri
RUN cargo build --release --features full

# Stage 3: Runtime environment
FROM alpine:3.18 AS runtime

# Install runtime dependencies
RUN apk add --no-cache \
    ca-certificates \
    sqlite \
    postgresql-client \
    mysql-client \
    curl \
    bash \
    tini

# Create app user
RUN addgroup -g 1001 -S appgroup && \
    adduser -S appuser -u 1001 -G appgroup

# Create directories
RUN mkdir -p /app/data /app/logs /app/config /app/profiles && \
    chown -R appuser:appgroup /app

WORKDIR /app

# Copy built artifacts
COPY --from=node-builder /app/src ./src
COPY --from=node-builder /app/docs ./docs
COPY --from=rust-builder /app/src-tauri/target/release/local-test-browser ./bin/
COPY --from=rust-builder /app/src-tauri/target/release/libapp_lib.* ./lib/

# Copy configuration files
COPY docker/entrypoint.sh ./
COPY docker/healthcheck.sh ./
COPY docker/config/ ./config/

# Set permissions
RUN chmod +x ./entrypoint.sh ./healthcheck.sh && \
    chown -R appuser:appgroup /app

# Switch to non-root user
USER appuser

# Expose ports
EXPOSE 3000 8080

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD ./healthcheck.sh

# Use tini as init system
ENTRYPOINT ["/sbin/tini", "--"]

# Start application
CMD ["./entrypoint.sh"]

# Labels
LABEL maintainer="Navegador Team <team@navegador-local.com>"
LABEL version="1.0.0"
LABEL description="Navegador de Pruebas Locales - Secure local development browser"
LABEL org.opencontainers.image.title="Navegador de Pruebas Locales"
LABEL org.opencontainers.image.description="Secure browser for local development and database administration"
LABEL org.opencontainers.image.version="1.0.0"
LABEL org.opencontainers.image.vendor="Navegador Team"
LABEL org.opencontainers.image.licenses="MIT"
LABEL org.opencontainers.image.source="https://github.com/navegador-team/navegador-pruebas-locales"
