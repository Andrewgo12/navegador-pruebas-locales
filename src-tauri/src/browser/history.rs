/**
 * Sistema de Historial - Navegador de Pruebas Locales
 * Gestión completa del historial de navegación como en navegadores modernos
 */

use serde::{Deserialize, Serialize};
use std::collections::{HashMap, VecDeque};
use chrono::{DateTime, Utc, Duration, Timelike};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HistoryEntry {
    pub id: String,
    pub url: String,
    pub title: String,
    pub visit_time: DateTime<Utc>,
    pub visit_duration: Option<u64>, // segundos
    pub tab_id: String,
    pub favicon_url: Option<String>,
    pub page_load_time: Option<u64>, // milisegundos
    pub referrer: Option<String>,
    pub visit_count: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HistorySearchResult {
    pub entries: Vec<HistoryEntry>,
    pub total_count: usize,
    pub search_time_ms: u64,
    pub date_range: (DateTime<Utc>, DateTime<Utc>),
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HistoryStats {
    pub total_visits: u64,
    pub unique_urls: u64,
    pub average_session_time: f64,
    pub most_visited_urls: Vec<(String, u32)>,
    pub visits_by_hour: HashMap<u8, u32>,
    pub visits_by_day: HashMap<String, u32>,
}

/// Manager de historial con funcionalidades avanzadas
pub struct HistoryManager {
    entries: VecDeque<HistoryEntry>,
    url_visits: HashMap<String, u32>,
    search_index: HashMap<String, Vec<String>>, // word -> entry_ids
    max_entries: usize,
    retention_days: u32,
}

impl HistoryManager {
    pub fn new(max_entries: usize, retention_days: u32) -> Self {
        Self {
            entries: VecDeque::new(),
            url_visits: HashMap::new(),
            search_index: HashMap::new(),
            max_entries,
            retention_days,
        }
    }

    /// Agregar entrada al historial
    pub fn add_entry(&mut self, url: String, title: String, tab_id: String, referrer: Option<String>) -> String {
        let id = Uuid::new_v4().to_string();
        let now = Utc::now();

        // Incrementar contador de visitas para esta URL
        let visit_count = *self.url_visits.get(&url).unwrap_or(&0) + 1;
        self.url_visits.insert(url.clone(), visit_count);

        let entry = HistoryEntry {
            id: id.clone(),
            url: url.clone(),
            title: title.clone(),
            visit_time: now,
            visit_duration: None,
            tab_id,
            favicon_url: None,
            page_load_time: None,
            referrer,
            visit_count,
        };

        // Agregar al índice de búsqueda
        self.add_to_search_index(&id, &title, &url);

        // Agregar al historial
        self.entries.push_back(entry);

        // Mantener límite de entradas
        if self.entries.len() > self.max_entries {
            if let Some(removed) = self.entries.pop_front() {
                self.remove_from_search_index(&removed.id, &removed.title, &removed.url);
            }
        }

        // Limpiar entradas antiguas
        self.cleanup_old_entries();

        id
    }

    /// Actualizar duración de visita
    pub fn update_visit_duration(&mut self, entry_id: &str, duration_seconds: u64) -> Result<(), String> {
        for entry in &mut self.entries {
            if entry.id == entry_id {
                entry.visit_duration = Some(duration_seconds);
                return Ok(());
            }
        }
        Err("Entrada de historial no encontrada".to_string())
    }

    /// Actualizar tiempo de carga de página
    pub fn update_page_load_time(&mut self, entry_id: &str, load_time_ms: u64) -> Result<(), String> {
        for entry in &mut self.entries {
            if entry.id == entry_id {
                entry.page_load_time = Some(load_time_ms);
                return Ok(());
            }
        }
        Err("Entrada de historial no encontrada".to_string())
    }

    /// Buscar en el historial
    pub fn search(&self, query: &str, limit: Option<usize>, date_from: Option<DateTime<Utc>>, date_to: Option<DateTime<Utc>>) -> HistorySearchResult {
        let start_time = std::time::Instant::now();
        let query_lower = query.to_lowercase();

        let mut matching_entries = Vec::new();

        for entry in &self.entries {
            // Filtrar por fecha si se especifica
            if let Some(from) = date_from {
                if entry.visit_time < from {
                    continue;
                }
            }
            if let Some(to) = date_to {
                if entry.visit_time > to {
                    continue;
                }
            }

            // Buscar en título y URL
            if entry.title.to_lowercase().contains(&query_lower) ||
               entry.url.to_lowercase().contains(&query_lower) {
                matching_entries.push(entry.clone());
            }
        }

        // Ordenar por fecha (más reciente primero)
        matching_entries.sort_by(|a, b| b.visit_time.cmp(&a.visit_time));

        // Aplicar límite
        if let Some(limit) = limit {
            matching_entries.truncate(limit);
        }

        let total_count = matching_entries.len();
        let search_time_ms = start_time.elapsed().as_millis() as u64;

        let date_range = if let (Some(first), Some(last)) = (self.entries.front(), self.entries.back()) {
            (last.visit_time, first.visit_time)
        } else {
            (Utc::now(), Utc::now())
        };

        HistorySearchResult {
            entries: matching_entries,
            total_count,
            search_time_ms,
            date_range,
        }
    }

    /// Obtener historial reciente
    pub fn get_recent(&self, limit: usize) -> Vec<HistoryEntry> {
        self.entries
            .iter()
            .rev()
            .take(limit)
            .cloned()
            .collect()
    }

    /// Obtener estadísticas del historial
    pub fn get_stats(&self) -> HistoryStats {
        let total_visits = self.entries.len() as u64;
        let unique_urls = self.url_visits.len() as u64;

        // Calcular tiempo promedio de sesión
        let total_duration: u64 = self.entries
            .iter()
            .filter_map(|e| e.visit_duration)
            .sum();
        let entries_with_duration = self.entries
            .iter()
            .filter(|e| e.visit_duration.is_some())
            .count();
        let average_session_time = if entries_with_duration > 0 {
            total_duration as f64 / entries_with_duration as f64
        } else {
            0.0
        };

        // URLs más visitadas
        let mut most_visited: Vec<(String, u32)> = self.url_visits
            .iter()
            .map(|(url, count)| (url.clone(), *count))
            .collect();
        most_visited.sort_by(|a, b| b.1.cmp(&a.1));
        most_visited.truncate(10);

        // Visitas por hora
        let mut visits_by_hour: HashMap<u8, u32> = HashMap::new();
        for entry in &self.entries {
            let hour = entry.visit_time.hour() as u8;
            *visits_by_hour.entry(hour).or_insert(0) += 1;
        }

        // Visitas por día
        let mut visits_by_day: HashMap<String, u32> = HashMap::new();
        for entry in &self.entries {
            let day = entry.visit_time.format("%Y-%m-%d").to_string();
            *visits_by_day.entry(day).or_insert(0) += 1;
        }

        HistoryStats {
            total_visits,
            unique_urls,
            average_session_time,
            most_visited_urls: most_visited,
            visits_by_hour,
            visits_by_day,
        }
    }

    /// Limpiar historial
    pub fn clear_history(&mut self, date_from: Option<DateTime<Utc>>, date_to: Option<DateTime<Utc>>) -> usize {
        let initial_count = self.entries.len();

        if date_from.is_none() && date_to.is_none() {
            // Limpiar todo
            self.entries.clear();
            self.url_visits.clear();
            self.search_index.clear();
        } else {
            // Limpiar por rango de fechas
            self.entries.retain(|entry| {
                if let Some(from) = date_from {
                    if entry.visit_time < from {
                        return false;
                    }
                }
                if let Some(to) = date_to {
                    if entry.visit_time > to {
                        return false;
                    }
                }
                true
            });

            // Reconstruir índices
            self.rebuild_indices();
        }

        initial_count - self.entries.len()
    }

    // Métodos privados
    fn add_to_search_index(&mut self, id: &str, title: &str, url: &str) {
        let words: Vec<String> = title.split_whitespace()
            .chain(url.split(&['/', ':', '.', '-', '_'][..]))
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

    fn remove_from_search_index(&mut self, id: &str, title: &str, url: &str) {
        let words: Vec<String> = title.split_whitespace()
            .chain(url.split(&['/', ':', '.', '-', '_'][..]))
            .map(|s| s.to_lowercase())
            .filter(|s| s.len() > 2)
            .collect();

        for word in words {
            if let Some(entry_ids) = self.search_index.get_mut(&word) {
                entry_ids.retain(|eid| eid != id);
                if entry_ids.is_empty() {
                    self.search_index.remove(&word);
                }
            }
        }
    }

    fn cleanup_old_entries(&mut self) {
        let cutoff_date = Utc::now() - Duration::days(self.retention_days as i64);
        
        let initial_len = self.entries.len();
        self.entries.retain(|entry| entry.visit_time > cutoff_date);
        
        if self.entries.len() != initial_len {
            self.rebuild_indices();
        }
    }

    fn rebuild_indices(&mut self) {
        self.search_index.clear();
        self.url_visits.clear();

        let entries: Vec<_> = self.entries.iter().map(|e| (e.id.clone(), e.title.clone(), e.url.clone())).collect();
        for (id, title, url) in entries {
            self.add_to_search_index(&id, &title, &url);
            *self.url_visits.entry(url).or_insert(0) += 1;
        }
    }
}

impl Default for HistoryManager {
    fn default() -> Self {
        Self::new(10000, 90) // 10k entradas, 90 días de retención
    }
}
