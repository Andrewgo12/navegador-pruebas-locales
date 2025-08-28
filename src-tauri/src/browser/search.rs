/**
 * Sistema de Búsqueda - Navegador de Pruebas Locales
 * Motor de búsqueda avanzado para contenido local
 */

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use chrono::{DateTime, Utc};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchResult {
    pub id: String,
    pub title: String,
    pub url: String,
    pub snippet: String,
    pub score: f64,
    pub result_type: SearchResultType,
    pub last_modified: Option<DateTime<Utc>>,
    pub file_size: Option<u64>,
    pub mime_type: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
pub enum SearchResultType {
    WebPage,
    LocalFile,
    Bookmark,
    HistoryEntry,
    DatabaseRecord,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchQuery {
    pub query: String,
    pub filters: SearchFilters,
    pub sort_by: SortBy,
    pub limit: usize,
    pub offset: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchFilters {
    pub result_types: Vec<SearchResultType>,
    pub date_from: Option<DateTime<Utc>>,
    pub date_to: Option<DateTime<Utc>>,
    pub file_types: Vec<String>,
    pub domains: Vec<String>,
    pub min_score: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SortBy {
    Relevance,
    Date,
    Title,
    Url,
    FileSize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchResponse {
    pub results: Vec<SearchResult>,
    pub total_count: usize,
    pub search_time_ms: u64,
    pub suggestions: Vec<String>,
    pub facets: SearchFacets,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchFacets {
    pub result_types: HashMap<SearchResultType, usize>,
    pub domains: HashMap<String, usize>,
    pub file_types: HashMap<String, usize>,
    pub date_ranges: HashMap<String, usize>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IndexedDocument {
    pub id: String,
    pub url: String,
    pub title: String,
    pub content: String,
    pub keywords: Vec<String>,
    pub indexed_at: DateTime<Utc>,
    pub last_modified: Option<DateTime<Utc>>,
    pub file_size: Option<u64>,
    pub mime_type: Option<String>,
    pub metadata: HashMap<String, String>,
}

/// Motor de búsqueda para contenido local
pub struct SearchEngine {
    documents: HashMap<String, IndexedDocument>,
    word_index: HashMap<String, Vec<String>>, // word -> document_ids
    url_index: HashMap<String, String>, // url -> document_id
    suggestions: Vec<String>,
    stop_words: std::collections::HashSet<String>,
}

impl SearchEngine {
    pub fn new() -> Self {
        let stop_words = [
            "a", "an", "and", "are", "as", "at", "be", "by", "for", "from",
            "has", "he", "in", "is", "it", "its", "of", "on", "that", "the",
            "to", "was", "will", "with", "el", "la", "de", "en", "y", "a",
            "es", "se", "no", "te", "lo", "le", "da", "su", "por", "son",
        ].iter().map(|s| s.to_string()).collect();

        Self {
            documents: HashMap::new(),
            word_index: HashMap::new(),
            url_index: HashMap::new(),
            suggestions: Vec::new(),
            stop_words,
        }
    }

    /// Indexar documento
    pub fn index_document(&mut self, url: String, title: String, content: String, metadata: HashMap<String, String>) -> Result<String, String> {
        let id = Uuid::new_v4().to_string();
        let now = Utc::now();

        // Extraer keywords del contenido
        let keywords = self.extract_keywords(&title, &content);

        let document = IndexedDocument {
            id: id.clone(),
            url: url.clone(),
            title: title.clone(),
            content: content.clone(),
            keywords: keywords.clone(),
            indexed_at: now,
            last_modified: Some(now),
            file_size: Some(content.len() as u64),
            mime_type: metadata.get("content-type").cloned(),
            metadata,
        };

        // Remover documento existente si existe
        if let Some(existing_id) = self.url_index.get(&url).cloned() {
            self.remove_document(&existing_id)?;
        }

        // Agregar al índice de palabras
        for word in &keywords {
            self.word_index
                .entry(word.clone())
                .or_insert_with(Vec::new)
                .push(id.clone());
        }

        // Agregar a índices
        self.documents.insert(id.clone(), document);
        self.url_index.insert(url, id.clone());

        // Actualizar sugerencias
        self.update_suggestions(&title, &keywords);

        log::debug!("Documento indexado: {} ({})", title, id);
        Ok(id)
    }

    /// Remover documento del índice
    pub fn remove_document(&mut self, id: &str) -> Result<(), String> {
        if let Some(document) = self.documents.remove(id) {
            // Remover del índice de URLs
            self.url_index.remove(&document.url);

            // Remover del índice de palabras
            for word in &document.keywords {
                if let Some(doc_ids) = self.word_index.get_mut(word) {
                    doc_ids.retain(|doc_id| doc_id != id);
                    if doc_ids.is_empty() {
                        self.word_index.remove(word);
                    }
                }
            }

            log::debug!("Documento removido del índice: {}", id);
            Ok(())
        } else {
            Err("Documento no encontrado en el índice".to_string())
        }
    }

    /// Buscar documentos
    pub fn search(&self, query: &SearchQuery) -> SearchResponse {
        let start_time = std::time::Instant::now();
        let query_words = self.tokenize_query(&query.query);

        let mut results = Vec::new();
        let mut document_scores: HashMap<String, f64> = HashMap::new();

        // Buscar por palabras
        for word in &query_words {
            if let Some(doc_ids) = self.word_index.get(word) {
                for doc_id in doc_ids {
                    if let Some(document) = self.documents.get(doc_id) {
                        let score = self.calculate_relevance_score(document, &query_words);
                        
                        // Aplicar filtros
                        if self.matches_filters(document, &query.filters) {
                            document_scores.insert(doc_id.clone(), score);
                        }
                    }
                }
            }
        }

        // Convertir a resultados
        for (doc_id, score) in document_scores {
            if let Some(document) = self.documents.get(&doc_id) {
                if let Some(min_score) = query.filters.min_score {
                    if score < min_score {
                        continue;
                    }
                }

                let snippet = self.generate_snippet(&document.content, &query_words);
                
                results.push(SearchResult {
                    id: doc_id,
                    title: document.title.clone(),
                    url: document.url.clone(),
                    snippet,
                    score,
                    result_type: SearchResultType::WebPage, // Determinar tipo real
                    last_modified: document.last_modified,
                    file_size: document.file_size,
                    mime_type: document.mime_type.clone(),
                });
            }
        }

        // Ordenar resultados
        self.sort_results(&mut results, &query.sort_by);

        // Aplicar paginación
        let total_count = results.len();
        let start = query.offset;
        let end = std::cmp::min(start + query.limit, total_count);
        results = results.into_iter().skip(start).take(end - start).collect();

        // Generar facets
        let facets = self.generate_facets(&results);

        // Generar sugerencias
        let suggestions = self.generate_suggestions(&query.query);

        let search_time_ms = start_time.elapsed().as_millis() as u64;

        SearchResponse {
            results,
            total_count,
            search_time_ms,
            suggestions,
            facets,
        }
    }

    /// Obtener sugerencias de búsqueda
    pub fn get_search_suggestions(&self, partial_query: &str, limit: usize) -> Vec<String> {
        let query_lower = partial_query.to_lowercase();
        
        self.suggestions
            .iter()
            .filter(|suggestion| suggestion.to_lowercase().contains(&query_lower))
            .take(limit)
            .cloned()
            .collect()
    }

    /// Obtener estadísticas del índice
    pub fn get_index_stats(&self) -> serde_json::Value {
        serde_json::json!({
            "total_documents": self.documents.len(),
            "total_words": self.word_index.len(),
            "total_urls": self.url_index.len(),
            "total_suggestions": self.suggestions.len(),
            "index_size_estimate": self.estimate_index_size(),
            "most_common_words": self.get_most_common_words(10),
            "recent_documents": self.get_recent_documents(5)
        })
    }

    // Métodos privados
    fn extract_keywords(&self, title: &str, content: &str) -> Vec<String> {
        let text = format!("{} {}", title, content);
        let words: Vec<String> = text
            .to_lowercase()
            .split_whitespace()
            .filter_map(|word| {
                let cleaned = word.trim_matches(|c: char| !c.is_alphanumeric());
                if cleaned.len() > 2 && !self.stop_words.contains(cleaned) {
                    Some(cleaned.to_string())
                } else {
                    None
                }
            })
            .collect();

        // Deduplicar manteniendo orden
        let mut unique_words = Vec::new();
        let mut seen = std::collections::HashSet::new();
        
        for word in words {
            if seen.insert(word.clone()) {
                unique_words.push(word);
            }
        }

        unique_words
    }

    fn tokenize_query(&self, query: &str) -> Vec<String> {
        query
            .to_lowercase()
            .split_whitespace()
            .filter_map(|word| {
                let cleaned = word.trim_matches(|c: char| !c.is_alphanumeric());
                if cleaned.len() > 2 && !self.stop_words.contains(cleaned) {
                    Some(cleaned.to_string())
                } else {
                    None
                }
            })
            .collect()
    }

    fn calculate_relevance_score(&self, document: &IndexedDocument, query_words: &[String]) -> f64 {
        let mut score = 0.0;
        let title_lower = document.title.to_lowercase();
        let content_lower = document.content.to_lowercase();

        for word in query_words {
            // Puntuación por título (peso mayor)
            if title_lower.contains(word) {
                score += 10.0;
            }

            // Puntuación por contenido
            let content_matches = content_lower.matches(word).count();
            score += content_matches as f64 * 1.0;

            // Puntuación por keywords
            if document.keywords.contains(word) {
                score += 5.0;
            }

            // Puntuación por URL
            if document.url.to_lowercase().contains(word) {
                score += 3.0;
            }
        }

        // Normalizar por longitud del documento
        if document.content.len() > 0 {
            score = score / (document.content.len() as f64).log10();
        }

        score
    }

    fn matches_filters(&self, document: &IndexedDocument, filters: &SearchFilters) -> bool {
        // Filtro por tipo de resultado
        if !filters.result_types.is_empty() {
            let doc_type = self.determine_result_type(document);
            if !filters.result_types.contains(&doc_type) {
                return false;
            }
        }

        // Filtro por fecha
        if let Some(date_from) = filters.date_from {
            if let Some(last_modified) = document.last_modified {
                if last_modified < date_from {
                    return false;
                }
            }
        }

        if let Some(date_to) = filters.date_to {
            if let Some(last_modified) = document.last_modified {
                if last_modified > date_to {
                    return false;
                }
            }
        }

        // Filtro por tipo de archivo
        if !filters.file_types.is_empty() {
            if let Some(mime_type) = &document.mime_type {
                let file_type = mime_type.split('/').next().unwrap_or("");
                if !filters.file_types.contains(&file_type.to_string()) {
                    return false;
                }
            }
        }

        // Filtro por dominio
        if !filters.domains.is_empty() {
            if let Ok(url) = url::Url::parse(&document.url) {
                if let Some(host) = url.host_str() {
                    if !filters.domains.contains(&host.to_string()) {
                        return false;
                    }
                }
            }
        }

        true
    }

    fn sort_results(&self, results: &mut Vec<SearchResult>, sort_by: &SortBy) {
        match sort_by {
            SortBy::Relevance => {
                results.sort_by(|a, b| b.score.partial_cmp(&a.score).unwrap_or(std::cmp::Ordering::Equal));
            },
            SortBy::Date => {
                results.sort_by(|a, b| {
                    match (a.last_modified, b.last_modified) {
                        (Some(a_date), Some(b_date)) => b_date.cmp(&a_date),
                        (Some(_), None) => std::cmp::Ordering::Less,
                        (None, Some(_)) => std::cmp::Ordering::Greater,
                        (None, None) => std::cmp::Ordering::Equal,
                    }
                });
            },
            SortBy::Title => {
                results.sort_by(|a, b| a.title.cmp(&b.title));
            },
            SortBy::Url => {
                results.sort_by(|a, b| a.url.cmp(&b.url));
            },
            SortBy::FileSize => {
                results.sort_by(|a, b| {
                    match (a.file_size, b.file_size) {
                        (Some(a_size), Some(b_size)) => b_size.cmp(&a_size),
                        (Some(_), None) => std::cmp::Ordering::Less,
                        (None, Some(_)) => std::cmp::Ordering::Greater,
                        (None, None) => std::cmp::Ordering::Equal,
                    }
                });
            },
        }
    }

    fn generate_snippet(&self, content: &str, query_words: &[String]) -> String {
        const SNIPPET_LENGTH: usize = 200;
        const CONTEXT_WORDS: usize = 10;

        // Encontrar la primera ocurrencia de cualquier palabra de búsqueda
        let content_lower = content.to_lowercase();
        let mut best_position = 0;
        let mut best_word = "";

        for word in query_words {
            if let Some(pos) = content_lower.find(word) {
                if best_word.is_empty() || pos < best_position {
                    best_position = pos;
                    best_word = word;
                }
            }
        }

        if best_word.is_empty() {
            // No se encontraron palabras, devolver el inicio
            return content.chars().take(SNIPPET_LENGTH).collect::<String>() + "...";
        }

        // Encontrar el inicio del contexto
        let words: Vec<&str> = content.split_whitespace().collect();
        let mut word_position = 0;
        
        for (i, word) in words.iter().enumerate() {
            if word.to_lowercase().contains(best_word) {
                word_position = i;
                break;
            }
        }

        let start = word_position.saturating_sub(CONTEXT_WORDS);
        let end = std::cmp::min(word_position + CONTEXT_WORDS, words.len());
        
        let snippet_words = &words[start..end];
        let mut snippet = snippet_words.join(" ");

        // Resaltar palabras de búsqueda
        for word in query_words {
            let pattern = regex::Regex::new(&format!(r"(?i)\b{}\b", regex::escape(word))).unwrap();
            snippet = pattern.replace_all(&snippet, |caps: &regex::Captures| {
                format!("<mark>{}</mark>", &caps[0])
            }).to_string();
        }

        if start > 0 {
            snippet = format!("...{}", snippet);
        }
        if end < words.len() {
            snippet = format!("{}...", snippet);
        }

        snippet
    }

    fn generate_facets(&self, results: &[SearchResult]) -> SearchFacets {
        let mut result_types = HashMap::new();
        let mut domains = HashMap::new();
        let mut file_types = HashMap::new();
        let mut date_ranges = HashMap::new();

        for result in results {
            // Contar tipos de resultado
            *result_types.entry(result.result_type.clone()).or_insert(0) += 1;

            // Contar dominios
            if let Ok(url) = url::Url::parse(&result.url) {
                if let Some(host) = url.host_str() {
                    *domains.entry(host.to_string()).or_insert(0) += 1;
                }
            }

            // Contar tipos de archivo
            if let Some(mime_type) = &result.mime_type {
                let file_type = mime_type.split('/').next().unwrap_or("unknown");
                *file_types.entry(file_type.to_string()).or_insert(0) += 1;
            }

            // Contar rangos de fecha
            if let Some(last_modified) = result.last_modified {
                let days_ago = Utc::now().signed_duration_since(last_modified).num_days();
                let range = match days_ago {
                    0..=1 => "Hoy",
                    2..=7 => "Esta semana",
                    8..=30 => "Este mes",
                    31..=365 => "Este año",
                    _ => "Más antiguo",
                };
                *date_ranges.entry(range.to_string()).or_insert(0) += 1;
            }
        }

        SearchFacets {
            result_types,
            domains,
            file_types,
            date_ranges,
        }
    }

    fn generate_suggestions(&self, query: &str) -> Vec<String> {
        let query_lower = query.to_lowercase();
        
        self.suggestions
            .iter()
            .filter(|suggestion| suggestion.to_lowercase().starts_with(&query_lower))
            .take(5)
            .cloned()
            .collect()
    }

    fn update_suggestions(&mut self, title: &str, keywords: &[String]) {
        // Agregar título como sugerencia
        if !self.suggestions.contains(&title.to_string()) {
            self.suggestions.push(title.to_string());
        }

        // Agregar keywords como sugerencias
        for keyword in keywords {
            if keyword.len() > 3 && !self.suggestions.contains(keyword) {
                self.suggestions.push(keyword.clone());
            }
        }

        // Mantener límite de sugerencias
        if self.suggestions.len() > 1000 {
            self.suggestions.truncate(1000);
        }
    }

    fn determine_result_type(&self, document: &IndexedDocument) -> SearchResultType {
        if document.url.starts_with("file://") {
            SearchResultType::LocalFile
        } else {
            SearchResultType::WebPage
        }
    }

    fn estimate_index_size(&self) -> usize {
        // Estimación aproximada del tamaño del índice en bytes
        let documents_size = self.documents.len() * 1000; // Aproximado
        let word_index_size = self.word_index.len() * 100; // Aproximado
        let suggestions_size = self.suggestions.len() * 50; // Aproximado
        
        documents_size + word_index_size + suggestions_size
    }

    fn get_most_common_words(&self, limit: usize) -> Vec<(String, usize)> {
        let mut word_counts: Vec<(String, usize)> = self.word_index
            .iter()
            .map(|(word, doc_ids)| (word.clone(), doc_ids.len()))
            .collect();
        
        word_counts.sort_by(|a, b| b.1.cmp(&a.1));
        word_counts.truncate(limit);
        word_counts
    }

    fn get_recent_documents(&self, limit: usize) -> Vec<String> {
        let mut documents: Vec<&IndexedDocument> = self.documents.values().collect();
        documents.sort_by(|a, b| {
            match (a.last_modified, b.last_modified) {
                (Some(a_date), Some(b_date)) => b_date.cmp(&a_date),
                (Some(_), None) => std::cmp::Ordering::Less,
                (None, Some(_)) => std::cmp::Ordering::Greater,
                (None, None) => a.indexed_at.cmp(&b.indexed_at),
            }
        });
        
        documents
            .into_iter()
            .take(limit)
            .map(|doc| doc.title.clone())
            .collect()
    }
}

impl Default for SearchEngine {
    fn default() -> Self {
        Self::new()
    }
}
