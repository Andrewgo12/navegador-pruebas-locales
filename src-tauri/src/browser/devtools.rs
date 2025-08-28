/**
 * Developer Tools - Navegador de Pruebas Locales
 * Herramientas de desarrollo como en Chrome DevTools
 */

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use chrono::{DateTime, Utc};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConsoleMessage {
    pub id: String,
    pub level: ConsoleLevel,
    pub message: String,
    pub source: String,
    pub line: Option<u32>,
    pub column: Option<u32>,
    pub timestamp: DateTime<Utc>,
    pub tab_id: String,
    pub stack_trace: Option<Vec<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ConsoleLevel {
    Log,
    Info,
    Warn,
    Error,
    Debug,
    Trace,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkRequest {
    pub id: String,
    pub url: String,
    pub method: String,
    pub status: Option<u16>,
    pub request_headers: HashMap<String, String>,
    pub response_headers: HashMap<String, String>,
    pub request_body: Option<String>,
    pub response_body: Option<String>,
    pub start_time: DateTime<Utc>,
    pub end_time: Option<DateTime<Utc>>,
    pub duration_ms: Option<u64>,
    pub size_bytes: Option<u64>,
    pub tab_id: String,
    pub initiator: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DOMElement {
    pub tag_name: String,
    pub id: Option<String>,
    pub class_name: Option<String>,
    pub attributes: HashMap<String, String>,
    pub text_content: Option<String>,
    pub children_count: u32,
    pub xpath: String,
    pub css_selector: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PerformanceMetric {
    pub name: String,
    pub value: f64,
    pub unit: String,
    pub timestamp: DateTime<Utc>,
    pub tab_id: String,
    pub url: String,
}

/// Manager de herramientas de desarrollo
pub struct DevToolsManager {
    console_messages: HashMap<String, Vec<ConsoleMessage>>, // tab_id -> messages
    network_requests: HashMap<String, Vec<NetworkRequest>>, // tab_id -> requests
    performance_metrics: HashMap<String, Vec<PerformanceMetric>>, // tab_id -> metrics
    breakpoints: HashMap<String, Vec<Breakpoint>>, // tab_id -> breakpoints
    max_console_messages: usize,
    max_network_requests: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Breakpoint {
    pub id: String,
    pub file_url: String,
    pub line_number: u32,
    pub condition: Option<String>,
    pub enabled: bool,
    pub hit_count: u32,
}

impl DevToolsManager {
    pub fn new() -> Self {
        Self {
            console_messages: HashMap::new(),
            network_requests: HashMap::new(),
            performance_metrics: HashMap::new(),
            breakpoints: HashMap::new(),
            max_console_messages: 1000,
            max_network_requests: 500,
        }
    }

    // === CONSOLE ===

    /// Agregar mensaje de consola
    pub fn add_console_message(&mut self, tab_id: &str, level: ConsoleLevel, message: String, source: String, line: Option<u32>, column: Option<u32>) -> String {
        let id = Uuid::new_v4().to_string();
        
        let console_message = ConsoleMessage {
            id: id.clone(),
            level,
            message,
            source,
            line,
            column,
            timestamp: Utc::now(),
            tab_id: tab_id.to_string(),
            stack_trace: None,
        };

        let messages = self.console_messages
            .entry(tab_id.to_string())
            .or_insert_with(Vec::new);

        messages.push(console_message);

        // Mantener límite
        if messages.len() > self.max_console_messages {
            messages.remove(0);
        }

        id
    }

    /// Obtener mensajes de consola
    pub fn get_console_messages(&self, tab_id: &str, level_filter: Option<ConsoleLevel>) -> Vec<&ConsoleMessage> {
        if let Some(messages) = self.console_messages.get(tab_id) {
            if let Some(filter_level) = level_filter {
                messages.iter()
                    .filter(|msg| std::mem::discriminant(&msg.level) == std::mem::discriminant(&filter_level))
                    .collect()
            } else {
                messages.iter().collect()
            }
        } else {
            Vec::new()
        }
    }

    /// Limpiar consola
    pub fn clear_console(&mut self, tab_id: &str) -> usize {
        if let Some(messages) = self.console_messages.get_mut(tab_id) {
            let count = messages.len();
            messages.clear();
            count
        } else {
            0
        }
    }

    // === NETWORK ===

    /// Registrar request de red
    pub fn log_network_request(&mut self, tab_id: &str, url: String, method: String, request_headers: HashMap<String, String>) -> String {
        let id = Uuid::new_v4().to_string();
        
        let request = NetworkRequest {
            id: id.clone(),
            url,
            method,
            status: None,
            request_headers,
            response_headers: HashMap::new(),
            request_body: None,
            response_body: None,
            start_time: Utc::now(),
            end_time: None,
            duration_ms: None,
            size_bytes: None,
            tab_id: tab_id.to_string(),
            initiator: None,
        };

        let requests = self.network_requests
            .entry(tab_id.to_string())
            .or_insert_with(Vec::new);

        requests.push(request);

        // Mantener límite
        if requests.len() > self.max_network_requests {
            requests.remove(0);
        }

        id
    }

    /// Completar request de red
    pub fn complete_network_request(&mut self, tab_id: &str, request_id: &str, status: u16, response_headers: HashMap<String, String>, response_body: Option<String>) -> Result<(), String> {
        if let Some(requests) = self.network_requests.get_mut(tab_id) {
            for request in requests {
                if request.id == request_id {
                    request.status = Some(status);
                    request.response_headers = response_headers;
                    request.response_body = response_body;
                    request.end_time = Some(Utc::now());
                    
                    if let Some(duration) = request.end_time.unwrap().signed_duration_since(request.start_time).num_milliseconds().try_into().ok() {
                        request.duration_ms = Some(duration);
                    }
                    
                    return Ok(());
                }
            }
        }
        Err("Request no encontrado".to_string())
    }

    /// Obtener requests de red
    pub fn get_network_requests(&self, tab_id: &str) -> Vec<&NetworkRequest> {
        if let Some(requests) = self.network_requests.get(tab_id) {
            requests.iter().collect()
        } else {
            Vec::new()
        }
    }

    // === PERFORMANCE ===

    /// Registrar métrica de rendimiento
    pub fn record_performance_metric(&mut self, tab_id: &str, name: String, value: f64, unit: String, url: String) {
        let metric = PerformanceMetric {
            name,
            value,
            unit,
            timestamp: Utc::now(),
            tab_id: tab_id.to_string(),
            url,
        };

        self.performance_metrics
            .entry(tab_id.to_string())
            .or_insert_with(Vec::new)
            .push(metric);
    }

    /// Obtener métricas de rendimiento
    pub fn get_performance_metrics(&self, tab_id: &str) -> Vec<&PerformanceMetric> {
        if let Some(metrics) = self.performance_metrics.get(tab_id) {
            metrics.iter().collect()
        } else {
            Vec::new()
        }
    }

    // === BREAKPOINTS ===

    /// Agregar breakpoint
    pub fn add_breakpoint(&mut self, tab_id: &str, file_url: String, line_number: u32, condition: Option<String>) -> String {
        let id = Uuid::new_v4().to_string();
        
        let breakpoint = Breakpoint {
            id: id.clone(),
            file_url,
            line_number,
            condition,
            enabled: true,
            hit_count: 0,
        };

        self.breakpoints
            .entry(tab_id.to_string())
            .or_insert_with(Vec::new)
            .push(breakpoint);

        id
    }

    /// Obtener breakpoints
    pub fn get_breakpoints(&self, tab_id: &str) -> Vec<&Breakpoint> {
        if let Some(breakpoints) = self.breakpoints.get(tab_id) {
            breakpoints.iter().collect()
        } else {
            Vec::new()
        }
    }

    /// Limpiar datos de pestaña cerrada
    pub fn cleanup_tab_data(&mut self, tab_id: &str) {
        self.console_messages.remove(tab_id);
        self.network_requests.remove(tab_id);
        self.performance_metrics.remove(tab_id);
        self.breakpoints.remove(tab_id);
    }

    // Métodos privados
    fn url_matches_patterns(&self, url: &str, patterns: &[String]) -> bool {
        for pattern in patterns {
            if self.url_matches_pattern(url, pattern) {
                return true;
            }
        }
        false
    }

    fn url_matches_pattern(&self, url: &str, pattern: &str) -> bool {
        if pattern == "*" {
            return true;
        }
        
        if pattern.contains("*") {
            let pattern_parts: Vec<&str> = pattern.split('*').collect();
            if pattern_parts.len() == 2 {
                let prefix = pattern_parts[0];
                let suffix = pattern_parts[1];
                return url.starts_with(prefix) && url.ends_with(suffix);
            }
        }
        
        url == pattern
    }
}

impl Default for DevToolsManager {
    fn default() -> Self {
        Self::new()
    }
}
