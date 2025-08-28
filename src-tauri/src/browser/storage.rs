/**
 * Sistema de Almacenamiento - Navegador de Pruebas Locales
 * Gestión de cookies, localStorage, sessionStorage y cache
 */

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use chrono::{DateTime, Utc, Duration};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Cookie {
    pub name: String,
    pub value: String,
    pub domain: String,
    pub path: String,
    pub expires: Option<DateTime<Utc>>,
    pub max_age: Option<u64>,
    pub secure: bool,
    pub http_only: bool,
    pub same_site: SameSite,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SameSite {
    Strict,
    Lax,
    None,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StorageEntry {
    pub key: String,
    pub value: String,
    pub domain: String,
    pub created_at: DateTime<Utc>,
    pub last_accessed: DateTime<Utc>,
    pub size_bytes: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CacheEntry {
    pub url: String,
    pub content: Vec<u8>,
    pub content_type: String,
    pub etag: Option<String>,
    pub last_modified: Option<DateTime<Utc>>,
    pub expires: Option<DateTime<Utc>>,
    pub cached_at: DateTime<Utc>,
    pub size_bytes: usize,
    pub hit_count: u32,
}

/// Manager de almacenamiento del navegador
pub struct StorageManager {
    cookies: HashMap<String, Cookie>, // domain:name -> Cookie
    local_storage: HashMap<String, HashMap<String, StorageEntry>>, // domain -> key:value
    session_storage: HashMap<String, HashMap<String, StorageEntry>>, // domain -> key:value
    cache: HashMap<String, CacheEntry>, // url -> CacheEntry
    max_cache_size: usize, // bytes
    current_cache_size: usize,
}

impl StorageManager {
    pub fn new(max_cache_size: usize) -> Self {
        Self {
            cookies: HashMap::new(),
            local_storage: HashMap::new(),
            session_storage: HashMap::new(),
            cache: HashMap::new(),
            max_cache_size,
            current_cache_size: 0,
        }
    }

    // === GESTIÓN DE COOKIES ===

    /// Agregar o actualizar cookie
    pub fn set_cookie(&mut self, domain: &str, cookie: Cookie) -> Result<(), String> {
        // Validar que el dominio sea local
        if !self.is_local_domain(domain) {
            return Err("Solo se permiten cookies para dominios locales".to_string());
        }

        let key = format!("{}:{}", domain, cookie.name);
        self.cookies.insert(key, cookie);
        Ok(())
    }

    /// Obtener cookie
    pub fn get_cookie(&self, domain: &str, name: &str) -> Option<&Cookie> {
        let key = format!("{}:{}", domain, name);
        self.cookies.get(&key)
    }

    /// Obtener todas las cookies de un dominio
    pub fn get_cookies_for_domain(&self, domain: &str) -> Vec<&Cookie> {
        self.cookies
            .values()
            .filter(|cookie| cookie.domain == domain)
            .collect()
    }

    /// Eliminar cookie
    pub fn delete_cookie(&mut self, domain: &str, name: &str) -> bool {
        let key = format!("{}:{}", domain, name);
        self.cookies.remove(&key).is_some()
    }

    /// Limpiar cookies expiradas
    pub fn cleanup_expired_cookies(&mut self) -> usize {
        let now = Utc::now();
        let initial_count = self.cookies.len();

        self.cookies.retain(|_, cookie| {
            if let Some(expires) = cookie.expires {
                expires > now
            } else {
                true
            }
        });

        initial_count - self.cookies.len()
    }

    // === GESTIÓN DE LOCAL STORAGE ===

    /// Establecer valor en localStorage
    pub fn set_local_storage(&mut self, domain: &str, key: &str, value: &str) -> Result<(), String> {
        if !self.is_local_domain(domain) {
            return Err("Solo se permite localStorage para dominios locales".to_string());
        }

        let entry = StorageEntry {
            key: key.to_string(),
            value: value.to_string(),
            domain: domain.to_string(),
            created_at: Utc::now(),
            last_accessed: Utc::now(),
            size_bytes: key.len() + value.len(),
        };

        self.local_storage
            .entry(domain.to_string())
            .or_insert_with(HashMap::new)
            .insert(key.to_string(), entry);

        Ok(())
    }

    /// Obtener valor de localStorage
    pub fn get_local_storage(&mut self, domain: &str, key: &str) -> Option<String> {
        if let Some(domain_storage) = self.local_storage.get_mut(domain) {
            if let Some(entry) = domain_storage.get_mut(key) {
                entry.last_accessed = Utc::now();
                return Some(entry.value.clone());
            }
        }
        None
    }

    /// Eliminar de localStorage
    pub fn remove_local_storage(&mut self, domain: &str, key: &str) -> bool {
        if let Some(domain_storage) = self.local_storage.get_mut(domain) {
            domain_storage.remove(key).is_some()
        } else {
            false
        }
    }

    /// Limpiar localStorage de un dominio
    pub fn clear_local_storage(&mut self, domain: &str) -> usize {
        if let Some(domain_storage) = self.local_storage.get_mut(domain) {
            let count = domain_storage.len();
            domain_storage.clear();
            count
        } else {
            0
        }
    }

    // === GESTIÓN DE SESSION STORAGE ===

    /// Establecer valor en sessionStorage
    pub fn set_session_storage(&mut self, domain: &str, key: &str, value: &str) -> Result<(), String> {
        if !self.is_local_domain(domain) {
            return Err("Solo se permite sessionStorage para dominios locales".to_string());
        }

        let entry = StorageEntry {
            key: key.to_string(),
            value: value.to_string(),
            domain: domain.to_string(),
            created_at: Utc::now(),
            last_accessed: Utc::now(),
            size_bytes: key.len() + value.len(),
        };

        self.session_storage
            .entry(domain.to_string())
            .or_insert_with(HashMap::new)
            .insert(key.to_string(), entry);

        Ok(())
    }

    /// Obtener valor de sessionStorage
    pub fn get_session_storage(&mut self, domain: &str, key: &str) -> Option<String> {
        if let Some(domain_storage) = self.session_storage.get_mut(domain) {
            if let Some(entry) = domain_storage.get_mut(key) {
                entry.last_accessed = Utc::now();
                return Some(entry.value.clone());
            }
        }
        None
    }

    /// Limpiar sessionStorage (se llama al cerrar pestañas)
    pub fn clear_session_storage(&mut self, domain: &str) -> usize {
        if let Some(domain_storage) = self.session_storage.get_mut(domain) {
            let count = domain_storage.len();
            domain_storage.clear();
            count
        } else {
            0
        }
    }

    // === GESTIÓN DE CACHE ===

    /// Agregar al cache
    pub fn cache_resource(&mut self, url: &str, content: Vec<u8>, content_type: &str, etag: Option<String>, expires: Option<DateTime<Utc>>) -> Result<(), String> {
        if !self.is_local_url(url) {
            return Err("Solo se permite cache para URLs locales".to_string());
        }

        let size = content.len();
        
        // Verificar límite de cache
        if self.current_cache_size + size > self.max_cache_size {
            self.evict_cache_entries(size);
        }

        let entry = CacheEntry {
            url: url.to_string(),
            content,
            content_type: content_type.to_string(),
            etag,
            last_modified: None,
            expires,
            cached_at: Utc::now(),
            size_bytes: size,
            hit_count: 0,
        };

        self.current_cache_size += size;
        self.cache.insert(url.to_string(), entry);
        Ok(())
    }

    /// Obtener del cache
    pub fn get_cached_resource(&mut self, url: &str) -> Option<CacheEntry> {
        // Verificar si existe y no ha expirado
        let should_remove = if let Some(entry) = self.cache.get(url) {
            if let Some(expires) = entry.expires {
                Utc::now() > expires
            } else {
                false
            }
        } else {
            return None;
        };

        if should_remove {
            if let Some(entry) = self.cache.remove(url) {
                self.current_cache_size -= entry.size_bytes;
            }
            return None;
        }

        // Actualizar hit count y devolver copia
        if let Some(entry) = self.cache.get_mut(url) {
            entry.hit_count += 1;
            Some(entry.clone())
        } else {
            None
        }
    }

    /// Limpiar cache
    pub fn clear_cache(&mut self) -> usize {
        let count = self.cache.len();
        self.cache.clear();
        self.current_cache_size = 0;
        count
    }

    /// Obtener estadísticas de almacenamiento
    pub fn get_storage_stats(&self) -> serde_json::Value {
        serde_json::json!({
            "cookies": {
                "total": self.cookies.len(),
                "domains": self.get_cookie_domains().len()
            },
            "localStorage": {
                "domains": self.local_storage.len(),
                "total_entries": self.local_storage.values().map(|d| d.len()).sum::<usize>(),
                "total_size": self.calculate_storage_size(&self.local_storage)
            },
            "sessionStorage": {
                "domains": self.session_storage.len(),
                "total_entries": self.session_storage.values().map(|d| d.len()).sum::<usize>(),
                "total_size": self.calculate_storage_size(&self.session_storage)
            },
            "cache": {
                "entries": self.cache.len(),
                "size_bytes": self.current_cache_size,
                "max_size_bytes": self.max_cache_size,
                "hit_rate": self.calculate_cache_hit_rate()
            }
        })
    }

    // Métodos privados
    fn is_local_domain(&self, domain: &str) -> bool {
        domain == "localhost" || domain == "127.0.0.1" || domain.starts_with("127.")
    }

    fn is_local_url(&self, url: &str) -> bool {
        url.starts_with("http://localhost") ||
        url.starts_with("https://localhost") ||
        url.starts_with("http://127.0.0.1") ||
        url.starts_with("https://127.0.0.1") ||
        url.starts_with("file://")
    }

    fn get_cookie_domains(&self) -> std::collections::HashSet<String> {
        self.cookies.values().map(|c| c.domain.clone()).collect()
    }

    fn calculate_storage_size(&self, storage: &HashMap<String, HashMap<String, StorageEntry>>) -> usize {
        storage.values()
            .flat_map(|domain_storage| domain_storage.values())
            .map(|entry| entry.size_bytes)
            .sum()
    }

    fn calculate_cache_hit_rate(&self) -> f64 {
        if self.cache.is_empty() {
            return 0.0;
        }

        let total_hits: u32 = self.cache.values().map(|e| e.hit_count).sum();
        let total_entries = self.cache.len() as u32;
        
        if total_entries > 0 {
            total_hits as f64 / total_entries as f64
        } else {
            0.0
        }
    }

    fn evict_cache_entries(&mut self, needed_space: usize) {
        // Estrategia LRU: eliminar entradas menos usadas
        let mut entries: Vec<(&String, &CacheEntry)> = self.cache.iter().collect();
        entries.sort_by(|a, b| {
            // Ordenar por hit_count (ascendente) y luego por fecha (ascendente)
            match a.1.hit_count.cmp(&b.1.hit_count) {
                std::cmp::Ordering::Equal => a.1.cached_at.cmp(&b.1.cached_at),
                other => other,
            }
        });

        let mut freed_space = 0;
        let mut to_remove = Vec::new();

        for (url, entry) in entries {
            to_remove.push(url.clone());
            freed_space += entry.size_bytes;
            
            if freed_space >= needed_space {
                break;
            }
        }

        for url in to_remove {
            if let Some(entry) = self.cache.remove(&url) {
                self.current_cache_size -= entry.size_bytes;
            }
        }
    }
}

impl Default for StorageManager {
    fn default() -> Self {
        Self::new(100 * 1024 * 1024) // 100MB de cache por defecto
    }
}
