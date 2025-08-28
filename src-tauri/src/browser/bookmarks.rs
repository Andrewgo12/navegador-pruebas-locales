/**
 * Sistema de Marcadores - Navegador de Pruebas Locales
 * Gestión completa de bookmarks como en navegadores modernos
 */

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use chrono::{DateTime, Utc};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Bookmark {
    pub id: String,
    pub title: String,
    pub url: String,
    pub description: Option<String>,
    pub tags: Vec<String>,
    pub favicon_url: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub visit_count: u32,
    pub last_visited: Option<DateTime<Utc>>,
    pub is_favorite: bool,
    pub folder_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BookmarkFolder {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub parent_id: Option<String>,
    pub created_at: DateTime<Utc>,
    pub position: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BookmarkSearchResult {
    pub bookmarks: Vec<Bookmark>,
    pub total_count: usize,
    pub search_time_ms: u64,
}

/// Manager de marcadores con funcionalidades avanzadas
pub struct BookmarkManager {
    bookmarks: HashMap<String, Bookmark>,
    folders: HashMap<String, BookmarkFolder>,
    tags: HashMap<String, Vec<String>>, // tag -> bookmark_ids
    search_index: HashMap<String, Vec<String>>, // word -> bookmark_ids
}

impl BookmarkManager {
    pub fn new() -> Self {
        Self {
            bookmarks: HashMap::new(),
            folders: HashMap::new(),
            tags: HashMap::new(),
            search_index: HashMap::new(),
        }
    }

    /// Agregar un nuevo marcador
    pub fn add_bookmark(&mut self, title: String, url: String, tags: Vec<String>, folder_id: Option<String>) -> Result<String, String> {
        let id = Uuid::new_v4().to_string();
        let now = Utc::now();

        let bookmark = Bookmark {
            id: id.clone(),
            title: title.clone(),
            url: url.clone(),
            description: None,
            tags: tags.clone(),
            favicon_url: None,
            created_at: now,
            updated_at: now,
            visit_count: 0,
            last_visited: None,
            is_favorite: false,
            folder_id,
        };

        // Validar que la URL sea local
        if !self.is_local_url(&url) {
            return Err("Solo se permiten URLs locales".to_string());
        }

        // Verificar que no existe ya
        if self.bookmarks.values().any(|b| b.url == url) {
            return Err("El marcador ya existe".to_string());
        }

        // Agregar a índices
        self.add_to_search_index(&id, &title, &url, &tags);
        self.add_to_tags_index(&id, &tags);

        self.bookmarks.insert(id.clone(), bookmark);
        Ok(id)
    }

    /// Eliminar marcador
    pub fn remove_bookmark(&mut self, id: &str) -> Result<(), String> {
        if let Some(bookmark) = self.bookmarks.remove(id) {
            // Remover de índices
            self.remove_from_search_index(id, &bookmark.title, &bookmark.url, &bookmark.tags);
            self.remove_from_tags_index(id, &bookmark.tags);
            Ok(())
        } else {
            Err("Marcador no encontrado".to_string())
        }
    }

    /// Actualizar marcador
    pub fn update_bookmark(&mut self, id: &str, title: Option<String>, url: Option<String>, tags: Option<Vec<String>>) -> Result<(), String> {
        // Primero obtener los datos antiguos
        let (old_title, old_url, old_tags) = if let Some(bookmark) = self.bookmarks.get(id) {
            (bookmark.title.clone(), bookmark.url.clone(), bookmark.tags.clone())
        } else {
            return Err("Marcador no encontrado".to_string());
        };

        // Validar nueva URL si se proporciona
        if let Some(ref new_url) = url {
            if !self.is_local_url(new_url) {
                return Err("Solo se permiten URLs locales".to_string());
            }
        }

        // Actualizar el marcador
        if let Some(bookmark) = self.bookmarks.get_mut(id) {
            if let Some(new_title) = title {
                bookmark.title = new_title;
            }
            if let Some(new_url) = url {
                bookmark.url = new_url;
            }
            if let Some(new_tags) = tags {
                bookmark.tags = new_tags;
            }
            bookmark.updated_at = Utc::now();
        }

        // Actualizar índices
        self.remove_from_search_index(id, &old_title, &old_url, &old_tags);
        self.remove_from_tags_index(id, &old_tags);

        // Obtener los nuevos datos para el índice
        let (new_title, new_url, new_tags) = if let Some(bookmark) = self.bookmarks.get(id) {
            (bookmark.title.clone(), bookmark.url.clone(), bookmark.tags.clone())
        } else {
            return Err("Marcador no encontrado después de actualización".to_string());
        };

        self.add_to_search_index(id, &new_title, &new_url, &new_tags);
        self.add_to_tags_index(id, &new_tags);

        Ok(())
    }

    /// Buscar marcadores
    pub fn search_bookmarks(&self, query: &str, limit: Option<usize>) -> BookmarkSearchResult {
        let start_time = std::time::Instant::now();
        let query_lower = query.to_lowercase();
        
        let mut matching_ids = std::collections::HashSet::new();

        // Buscar en títulos y URLs
        for (id, bookmark) in &self.bookmarks {
            if bookmark.title.to_lowercase().contains(&query_lower) ||
               bookmark.url.to_lowercase().contains(&query_lower) {
                matching_ids.insert(id.clone());
            }
        }

        // Buscar en tags
        for tag in self.tags.keys() {
            if tag.to_lowercase().contains(&query_lower) {
                if let Some(bookmark_ids) = self.tags.get(tag) {
                    matching_ids.extend(bookmark_ids.iter().cloned());
                }
            }
        }

        // Buscar en índice de palabras
        for word in self.search_index.keys() {
            if word.contains(&query_lower) {
                if let Some(bookmark_ids) = self.search_index.get(word) {
                    matching_ids.extend(bookmark_ids.iter().cloned());
                }
            }
        }

        // Obtener marcadores y ordenar por relevancia
        let mut bookmarks: Vec<Bookmark> = matching_ids
            .into_iter()
            .filter_map(|id| self.bookmarks.get(&id).cloned())
            .collect();

        // Ordenar por relevancia (favoritos primero, luego por visitas, luego por fecha)
        bookmarks.sort_by(|a, b| {
            match (a.is_favorite, b.is_favorite) {
                (true, false) => std::cmp::Ordering::Less,
                (false, true) => std::cmp::Ordering::Greater,
                _ => {
                    match b.visit_count.cmp(&a.visit_count) {
                        std::cmp::Ordering::Equal => b.created_at.cmp(&a.created_at),
                        other => other,
                    }
                }
            }
        });

        // Aplicar límite
        if let Some(limit) = limit {
            bookmarks.truncate(limit);
        }

        let total_count = bookmarks.len();
        let search_time_ms = start_time.elapsed().as_millis() as u64;

        BookmarkSearchResult {
            bookmarks,
            total_count,
            search_time_ms,
        }
    }

    /// Obtener marcadores por carpeta
    pub fn get_bookmarks_by_folder(&self, folder_id: Option<&str>) -> Vec<Bookmark> {
        self.bookmarks
            .values()
            .filter(|b| b.folder_id.as_deref() == folder_id)
            .cloned()
            .collect()
    }

    /// Obtener marcadores favoritos
    pub fn get_favorite_bookmarks(&self) -> Vec<Bookmark> {
        let mut favorites: Vec<Bookmark> = self.bookmarks
            .values()
            .filter(|b| b.is_favorite)
            .cloned()
            .collect();
        
        favorites.sort_by(|a, b| b.visit_count.cmp(&a.visit_count));
        favorites
    }

    /// Marcar como favorito
    pub fn toggle_favorite(&mut self, id: &str) -> Result<bool, String> {
        if let Some(bookmark) = self.bookmarks.get_mut(id) {
            bookmark.is_favorite = !bookmark.is_favorite;
            bookmark.updated_at = Utc::now();
            Ok(bookmark.is_favorite)
        } else {
            Err("Marcador no encontrado".to_string())
        }
    }

    /// Registrar visita
    pub fn record_visit(&mut self, id: &str) -> Result<(), String> {
        if let Some(bookmark) = self.bookmarks.get_mut(id) {
            bookmark.visit_count += 1;
            bookmark.last_visited = Some(Utc::now());
            bookmark.updated_at = Utc::now();
            Ok(())
        } else {
            Err("Marcador no encontrado".to_string())
        }
    }

    /// Crear carpeta
    pub fn create_folder(&mut self, name: String, parent_id: Option<String>) -> Result<String, String> {
        let id = Uuid::new_v4().to_string();
        let position = self.folders.values()
            .filter(|f| f.parent_id == parent_id)
            .map(|f| f.position)
            .max()
            .unwrap_or(0) + 1;

        let folder = BookmarkFolder {
            id: id.clone(),
            name,
            description: None,
            parent_id,
            created_at: Utc::now(),
            position,
        };

        self.folders.insert(id.clone(), folder);
        Ok(id)
    }

    /// Obtener todas las carpetas
    pub fn get_folders(&self) -> Vec<BookmarkFolder> {
        let mut folders: Vec<BookmarkFolder> = self.folders.values().cloned().collect();
        folders.sort_by_key(|f| f.position);
        folders
    }

    /// Obtener tags más usados
    pub fn get_popular_tags(&self, limit: usize) -> Vec<(String, usize)> {
        let mut tag_counts: HashMap<String, usize> = HashMap::new();
        
        for bookmark in self.bookmarks.values() {
            for tag in &bookmark.tags {
                *tag_counts.entry(tag.clone()).or_insert(0) += 1;
            }
        }

        let mut tags: Vec<(String, usize)> = tag_counts.into_iter().collect();
        tags.sort_by(|a, b| b.1.cmp(&a.1));
        tags.truncate(limit);
        tags
    }

    /// Exportar marcadores
    pub fn export_bookmarks(&self, format: &str) -> Result<String, String> {
        match format {
            "json" => {
                let export_data = serde_json::json!({
                    "bookmarks": self.bookmarks.values().collect::<Vec<_>>(),
                    "folders": self.folders.values().collect::<Vec<_>>(),
                    "exported_at": Utc::now(),
                    "version": "1.0.0"
                });
                serde_json::to_string_pretty(&export_data)
                    .map_err(|e| format!("Error exportando: {}", e))
            },
            "html" => {
                let mut html = String::from("<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<HTML>\n<HEAD>\n<TITLE>Bookmarks</TITLE>\n</HEAD>\n<BODY>\n<H1>Bookmarks</H1>\n<DL><p>\n");
                
                for bookmark in self.bookmarks.values() {
                    html.push_str(&format!(
                        "<DT><A HREF=\"{}\" ADD_DATE=\"{}\">{}</A>\n",
                        bookmark.url,
                        bookmark.created_at.timestamp(),
                        bookmark.title
                    ));
                }
                
                html.push_str("</DL><p>\n</BODY>\n</HTML>");
                Ok(html)
            },
            _ => Err("Formato no soportado".to_string())
        }
    }

    // Métodos privados
    fn is_local_url(&self, url: &str) -> bool {
        url.starts_with("http://localhost") ||
        url.starts_with("https://localhost") ||
        url.starts_with("http://127.0.0.1") ||
        url.starts_with("https://127.0.0.1") ||
        url.starts_with("file://")
    }

    fn add_to_search_index(&mut self, id: &str, title: &str, url: &str, tags: &[String]) {
        let words: Vec<String> = title.split_whitespace()
            .chain(url.split(&['/', ':', '.', '-', '_'][..]))
            .chain(tags.iter().map(|s| s.as_str()))
            .map(|s| s.to_lowercase())
            .filter(|s| s.len() > 2)
            .collect();

        for word in words {
            self.search_index
                .entry(word)
                .or_insert_with(Vec::new)
                .push(id.to_string());
        }
    }

    fn remove_from_search_index(&mut self, id: &str, title: &str, url: &str, tags: &[String]) {
        let words: Vec<String> = title.split_whitespace()
            .chain(url.split(&['/', ':', '.', '-', '_'][..]))
            .chain(tags.iter().map(|s| s.as_str()))
            .map(|s| s.to_lowercase())
            .filter(|s| s.len() > 2)
            .collect();

        for word in words {
            if let Some(bookmark_ids) = self.search_index.get_mut(&word) {
                bookmark_ids.retain(|bid| bid != id);
                if bookmark_ids.is_empty() {
                    self.search_index.remove(&word);
                }
            }
        }
    }

    fn add_to_tags_index(&mut self, id: &str, tags: &[String]) {
        for tag in tags {
            self.tags
                .entry(tag.clone())
                .or_insert_with(Vec::new)
                .push(id.to_string());
        }
    }

    fn remove_from_tags_index(&mut self, id: &str, tags: &[String]) {
        for tag in tags {
            if let Some(bookmark_ids) = self.tags.get_mut(tag) {
                bookmark_ids.retain(|bid| bid != id);
                if bookmark_ids.is_empty() {
                    self.tags.remove(tag);
                }
            }
        }
    }
}

impl Default for BookmarkManager {
    fn default() -> Self {
        Self::new()
    }
}
