/**
 * Suite de Pruebas - Navegador de Pruebas Locales
 * Pruebas unitarias, de integración y de rendimiento
 */

// Módulos de pruebas
pub mod unit_tests;
pub mod integration_tests;
pub mod performance_tests;
pub mod security_tests;
pub mod database_tests;

// Utilidades de testing
pub mod test_utils;
pub mod mock_data;
pub mod fixtures;

use std::sync::Once;
use log::LevelFilter;

static INIT: Once = Once::new();

/// Inicializar el entorno de testing
pub fn init_test_environment() {
    INIT.call_once(|| {
        // Configurar logging para tests
        env_logger::Builder::from_default_env()
            .filter_level(LevelFilter::Debug)
            .init();
        
        println!("🧪 Entorno de testing inicializado");
    });
}

/// Configuración común para todas las pruebas
pub struct TestConfig {
    pub test_db_path: String,
    pub temp_dir: String,
    pub mock_server_port: u16,
    pub timeout_seconds: u64,
}

impl Default for TestConfig {
    fn default() -> Self {
        Self {
            test_db_path: ":memory:".to_string(),
            temp_dir: std::env::temp_dir().to_string_lossy().to_string(),
            mock_server_port: 8080,
            timeout_seconds: 30,
        }
    }
}

/// Macro para crear pruebas con configuración automática
#[macro_export]
macro_rules! test_with_setup {
    ($test_name:ident, $test_body:expr) => {
        #[tokio::test]
        async fn $test_name() {
            crate::tests::init_test_environment();
            let config = crate::tests::TestConfig::default();
            
            $test_body(config).await;
        }
    };
}

/// Macro para pruebas que requieren base de datos
#[macro_export]
macro_rules! test_with_database {
    ($test_name:ident, $test_body:expr) => {
        #[tokio::test]
        async fn $test_name() {
            crate::tests::init_test_environment();
            let config = crate::tests::TestConfig::default();
            
            // Crear base de datos temporal
            let db_manager = crate::tests::test_utils::create_test_database().await;
            
            $test_body(config, db_manager).await;
        }
    };
}

/// Macro para pruebas de rendimiento
#[macro_export]
macro_rules! benchmark_test {
    ($test_name:ident, $iterations:expr, $test_body:expr) => {
        #[tokio::test]
        async fn $test_name() {
            crate::tests::init_test_environment();
            let config = crate::tests::TestConfig::default();
            
            let start_time = std::time::Instant::now();
            
            for i in 0..$iterations {
                $test_body(config.clone(), i).await;
            }
            
            let total_time = start_time.elapsed();
            let avg_time = total_time / $iterations;
            
            println!("🏃 Benchmark {}: {} iteraciones en {:?} (promedio: {:?})", 
                stringify!($test_name), $iterations, total_time, avg_time);
        }
    };
}

/// Resultados de pruebas
#[derive(Debug, Clone)]
pub struct TestResult {
    pub test_name: String,
    pub passed: bool,
    pub duration_ms: u64,
    pub error_message: Option<String>,
    pub assertions_count: u32,
}

impl TestResult {
    pub fn success(test_name: String, duration_ms: u64, assertions_count: u32) -> Self {
        Self {
            test_name,
            passed: true,
            duration_ms,
            error_message: None,
            assertions_count,
        }
    }
    
    pub fn failure(test_name: String, duration_ms: u64, error: String) -> Self {
        Self {
            test_name,
            passed: false,
            duration_ms,
            error_message: Some(error),
            assertions_count: 0,
        }
    }
}

/// Suite de pruebas completa
pub struct TestSuite {
    pub results: Vec<TestResult>,
    pub start_time: std::time::Instant,
}

impl TestSuite {
    pub fn new() -> Self {
        Self {
            results: Vec::new(),
            start_time: std::time::Instant::now(),
        }
    }
    
    pub fn add_result(&mut self, result: TestResult) {
        self.results.push(result);
    }
    
    pub fn get_summary(&self) -> TestSummary {
        let total_tests = self.results.len();
        let passed_tests = self.results.iter().filter(|r| r.passed).count();
        let failed_tests = total_tests - passed_tests;
        let total_duration = self.start_time.elapsed();
        
        TestSummary {
            total_tests,
            passed_tests,
            failed_tests,
            total_duration_ms: total_duration.as_millis() as u64,
            success_rate: if total_tests > 0 { 
                (passed_tests as f64 / total_tests as f64) * 100.0 
            } else { 
                0.0 
            },
        }
    }
    
    pub fn print_summary(&self) {
        let summary = self.get_summary();
        
        println!("\n📊 RESUMEN DE PRUEBAS");
        println!("═══════════════════════");
        println!("✅ Pruebas exitosas: {}", summary.passed_tests);
        println!("❌ Pruebas fallidas: {}", summary.failed_tests);
        println!("📈 Tasa de éxito: {:.1}%", summary.success_rate);
        println!("⏱️  Tiempo total: {}ms", summary.total_duration_ms);
        
        if summary.failed_tests > 0 {
            println!("\n❌ PRUEBAS FALLIDAS:");
            for result in &self.results {
                if !result.passed {
                    println!("  • {}: {}", result.test_name, 
                        result.error_message.as_ref().unwrap_or(&"Error desconocido".to_string()));
                }
            }
        }
    }
}

#[derive(Debug, Clone)]
pub struct TestSummary {
    pub total_tests: usize,
    pub passed_tests: usize,
    pub failed_tests: usize,
    pub total_duration_ms: u64,
    pub success_rate: f64,
}

/// Assertions personalizadas para testing
pub mod assertions {
    use std::fmt::Debug;
    
    pub fn assert_eq_with_message<T: PartialEq + Debug>(
        left: T, 
        right: T, 
        message: &str
    ) {
        if left != right {
            panic!("Assertion failed: {}\nExpected: {:?}\nActual: {:?}", message, right, left);
        }
    }
    
    pub fn assert_contains(haystack: &str, needle: &str, message: &str) {
        if !haystack.contains(needle) {
            panic!("Assertion failed: {}\nString '{}' does not contain '{}'", message, haystack, needle);
        }
    }
    
    pub fn assert_response_time(duration_ms: u64, max_ms: u64, operation: &str) {
        if duration_ms > max_ms {
            panic!("Performance assertion failed: {} took {}ms, expected <{}ms", 
                operation, duration_ms, max_ms);
        }
    }
    
    pub fn assert_memory_usage(used_mb: u64, max_mb: u64, component: &str) {
        if used_mb > max_mb {
            panic!("Memory assertion failed: {} uses {}MB, expected <{}MB", 
                component, used_mb, max_mb);
        }
    }
}

/// Utilidades para mocking
pub mod mocking {
    use std::collections::HashMap;
    use serde_json::Value;
    
    pub struct MockServer {
        pub port: u16,
        pub responses: HashMap<String, Value>,
    }
    
    impl MockServer {
        pub fn new(port: u16) -> Self {
            Self {
                port,
                responses: HashMap::new(),
            }
        }
        
        pub fn add_response(&mut self, path: String, response: Value) {
            self.responses.insert(path, response);
        }
        
        pub async fn start(&self) -> Result<(), Box<dyn std::error::Error>> {
            // Implementar servidor mock básico
            println!("🔧 Mock server iniciado en puerto {}", self.port);
            Ok(())
        }
    }
    
    pub struct MockDatabase {
        pub data: HashMap<String, Vec<HashMap<String, Value>>>,
    }
    
    impl MockDatabase {
        pub fn new() -> Self {
            Self {
                data: HashMap::new(),
            }
        }
        
        pub fn add_table(&mut self, table_name: String, rows: Vec<HashMap<String, Value>>) {
            self.data.insert(table_name, rows);
        }
        
        pub fn query(&self, table: &str) -> Option<&Vec<HashMap<String, Value>>> {
            self.data.get(table)
        }
    }
}

/// Fixtures para datos de prueba
pub mod test_fixtures {
    use serde_json::{json, Value};
    use std::collections::HashMap;

    pub fn create_sample_profile() -> Value {
        json!({
            "id": "test_profile",
            "name": "Perfil de Prueba",
            "description": "Perfil para testing automatizado",
            "settings": {
                "security": {
                    "block_internet": true,
                    "localhost_only": true,
                    "strict_mode": false
                },
                "ui": {
                    "theme": "dark",
                    "show_dev_tools": true
                }
            }
        })
    }

    pub fn create_sample_navigation_history() -> Vec<HashMap<String, Value>> {
        vec![
            {
                let mut entry = HashMap::new();
                entry.insert("url".to_string(), json!("http://localhost:3000"));
                entry.insert("title".to_string(), json!("Test Page 1"));
                entry.insert("visit_time".to_string(), json!("2025-08-26T10:00:00Z"));
                entry
            },
            {
                let mut entry = HashMap::new();
                entry.insert("url".to_string(), json!("file:///test.html"));
                entry.insert("title".to_string(), json!("Local Test File"));
                entry.insert("visit_time".to_string(), json!("2025-08-26T10:05:00Z"));
                entry
            }
        ]
    }

    pub fn create_sample_security_events() -> Vec<HashMap<String, Value>> {
        vec![
            {
                let mut event = HashMap::new();
                event.insert("event_type".to_string(), json!("PermissionRequest"));
                event.insert("permission".to_string(), json!("LocalhostAccess"));
                event.insert("origin".to_string(), json!("localhost:3000"));
                event.insert("result".to_string(), json!("Allowed"));
                event
            }
        ]
    }
}

// Módulo principal del test runner
pub mod test_runner;
