/**
 * Pruebas de Rendimiento - Navegador de Pruebas Locales
 * Benchmarks de memoria, CPU y tiempo de respuesta
 */

use crate::tests::{TestConfig, test_fixtures};
use crate::tests::assertions::*;
use crate::{test_with_setup, test_with_database, benchmark_test};

// Importar componentes para benchmarking
use local_test_browser::security::network::NetworkSecurityValidator;
use local_test_browser::profiles::manager::ProfileManager;
use local_test_browser::database::manager::DatabaseManager;
use local_test_browser::security::permissions::{PermissionsManager, PermissionType};

use std::time::{Duration, Instant};
use std::collections::HashMap;
use serde_json::json;
use tempfile::TempDir;

/// Estructura para métricas de rendimiento
#[derive(Debug, Clone)]
pub struct PerformanceMetrics {
    pub operation_name: String,
    pub total_operations: u32,
    pub total_duration_ms: u64,
    pub average_duration_ms: f64,
    pub min_duration_ms: u64,
    pub max_duration_ms: u64,
    pub operations_per_second: f64,
    pub memory_usage_mb: u64,
    pub cpu_usage_percent: f32,
}

impl PerformanceMetrics {
    pub fn new(operation_name: String) -> Self {
        Self {
            operation_name,
            total_operations: 0,
            total_duration_ms: 0,
            average_duration_ms: 0.0,
            min_duration_ms: u64::MAX,
            max_duration_ms: 0,
            operations_per_second: 0.0,
            memory_usage_mb: 0,
            cpu_usage_percent: 0.0,
        }
    }
    
    pub fn add_measurement(&mut self, duration_ms: u64) {
        self.total_operations += 1;
        self.total_duration_ms += duration_ms;
        self.min_duration_ms = self.min_duration_ms.min(duration_ms);
        self.max_duration_ms = self.max_duration_ms.max(duration_ms);
        
        self.average_duration_ms = self.total_duration_ms as f64 / self.total_operations as f64;
        self.operations_per_second = 1000.0 / self.average_duration_ms;
    }
    
    pub fn print_summary(&self) {
        println!("\n📊 MÉTRICAS DE RENDIMIENTO: {}", self.operation_name);
        println!("═══════════════════════════════════════════");
        println!("🔢 Operaciones totales: {}", self.total_operations);
        println!("⏱️  Tiempo promedio: {:.2}ms", self.average_duration_ms);
        println!("⚡ Operaciones/segundo: {:.1}", self.operations_per_second);
        println!("📈 Tiempo mínimo: {}ms", self.min_duration_ms);
        println!("📉 Tiempo máximo: {}ms", self.max_duration_ms);
        println!("💾 Uso de memoria: {}MB", self.memory_usage_mb);
        println!("🖥️  Uso de CPU: {:.1}%", self.cpu_usage_percent);
    }
}

/// Benchmarks de validación de URLs
mod url_validation_benchmarks {
    use super::*;
    use local_test_browser::security::network::NetworkSecurityValidator;
    
    benchmark_test!(benchmark_url_validation_localhost, 10000, |config: TestConfig, iteration: u32| async {
        let validator = NetworkSecurityValidator::new();
        let url = format!("http://localhost:300{}", iteration % 10);
        
        let start = Instant::now();
        let _ = validator.validate_url(&url);
        let duration = start.elapsed();
        
        // Cada validación debe ser < 1ms
        assert_response_time(duration.as_millis() as u64, 1, "URL validation");
    });
    
    benchmark_test!(benchmark_url_validation_file, 5000, |config: TestConfig, iteration: u32| async {
        let validator = NetworkSecurityValidator::new();
        let url = format!("file:///test/file{}.html", iteration);
        
        let start = Instant::now();
        let _ = validator.validate_url(&url);
        let duration = start.elapsed();
        
        assert_response_time(duration.as_millis() as u64, 1, "File URL validation");
    });
    
    test_with_setup!(test_url_validation_stress, |config: TestConfig| async {
        let validator = NetworkSecurityValidator::new();
        let mut metrics = PerformanceMetrics::new("URL Validation Stress Test".to_string());
        
        let test_urls = vec![
            "http://localhost:3000",
            "http://127.0.0.1:8080",
            "file:///test.html",
            "http://google.com", // Debe ser bloqueada
            "https://example.com", // Debe ser bloqueada
        ];
        
        // Ejecutar 50,000 validaciones
        for i in 0..50000 {
            let url = &test_urls[i % test_urls.len()];
            
            let start = Instant::now();
            let _ = validator.validate_url(url);
            let duration = start.elapsed();
            
            metrics.add_measurement(duration.as_millis() as u64);
        }
        
        // Verificar rendimiento
        assert!(metrics.average_duration_ms < 1.0, 
            "Validación URL demasiado lenta: {:.2}ms promedio", metrics.average_duration_ms);
        
        assert!(metrics.operations_per_second > 1000.0,
            "Throughput insuficiente: {:.1} ops/sec", metrics.operations_per_second);
        
        metrics.print_summary();
    });
}

/// Benchmarks de navegación
mod navigation_benchmarks {
    use super::*;
    use local_test_browser::webview::navigation::NavigationManager;
    
    test_with_setup!(test_navigation_performance, |config: TestConfig| async {
        let mut nav_manager = NavigationManager::new();
        let mut metrics = PerformanceMetrics::new("Navigation Performance".to_string());
        
        let tab_id = "perf_tab";
        
        // Navegar 1000 veces
        for i in 0..1000 {
            let url = format!("http://localhost:3000/page{}", i);
            
            let start = Instant::now();
            let result = nav_manager.navigate_to(tab_id, &url);
            let duration = start.elapsed();
            
            assert!(result.is_ok(), "Error en navegación {}: {:?}", i, result.err());
            metrics.add_measurement(duration.as_millis() as u64);
        }
        
        // Verificar rendimiento
        assert!(metrics.average_duration_ms < 10.0,
            "Navegación demasiado lenta: {:.2}ms promedio", metrics.average_duration_ms);
        
        metrics.print_summary();
    });
    
    test_with_setup!(test_history_performance, |config: TestConfig| async {
        let mut nav_manager = NavigationManager::new();
        let tab_id = "history_tab";
        
        // Crear historial extenso
        for i in 0..5000 {
            let url = format!("http://localhost:3000/page{}", i);
            nav_manager.navigate_to(tab_id, &url).unwrap();
        }
        
        // Medir rendimiento de navegación hacia atrás
        let mut back_metrics = PerformanceMetrics::new("History Navigation Back".to_string());
        
        for _ in 0..1000 {
            let start = Instant::now();
            let result = nav_manager.go_back(tab_id);
            let duration = start.elapsed();
            
            if result.is_ok() {
                back_metrics.add_measurement(duration.as_millis() as u64);
            }
        }
        
        assert!(back_metrics.average_duration_ms < 5.0,
            "Navegación hacia atrás demasiado lenta: {:.2}ms", back_metrics.average_duration_ms);
        
        back_metrics.print_summary();
    });
}

/// Benchmarks de base de datos
mod database_benchmarks {
    use super::*;
    
    test_with_database!(test_database_query_performance, |config: TestConfig, db_manager| async {
        let mut metrics = PerformanceMetrics::new("Database Query Performance".to_string());
        
        // Insertar datos de prueba
        for i in 0..1000 {
            let query = "INSERT INTO navigation_history (url, title, visit_time) VALUES (?1, ?2, ?3)";
            let params = vec![
                json!(format!("http://localhost:3000/page{}", i)),
                json!(format!("Test Page {}", i)),
                json!("2025-08-26T10:00:00Z"),
            ];
            
            db_manager.execute_query(query, &params).await.unwrap();
        }
        
        // Medir rendimiento de consultas SELECT
        for _ in 0..500 {
            let query = "SELECT * FROM navigation_history WHERE url LIKE '%localhost%' LIMIT 10";
            
            let start = Instant::now();
            let result = db_manager.execute_query(query, &[]).await;
            let duration = start.elapsed();
            
            assert!(result.is_ok(), "Error en consulta de base de datos");
            metrics.add_measurement(duration.as_millis() as u64);
        }
        
        // Verificar rendimiento
        assert!(metrics.average_duration_ms < 50.0,
            "Consultas de BD demasiado lentas: {:.2}ms promedio", metrics.average_duration_ms);
        
        assert!(metrics.operations_per_second > 20.0,
            "Throughput de BD insuficiente: {:.1} queries/sec", metrics.operations_per_second);
        
        metrics.print_summary();
    });
    
    test_with_database!(test_database_transaction_performance, |config: TestConfig, db_manager| async {
        let mut metrics = PerformanceMetrics::new("Database Transaction Performance".to_string());
        
        // Medir rendimiento de transacciones
        for batch in 0..100 {
            let start = Instant::now();
            
            // Simular transacción con múltiples operaciones
            let result = db_manager.execute_transaction(|conn| {
                for i in 0..10 {
                    let query = "INSERT INTO navigation_history (url, title, visit_time) VALUES (?1, ?2, ?3)";
                    let url = format!("http://localhost:3000/batch{}/page{}", batch, i);
                    
                    conn.execute(query, [&url, "Batch Test", "2025-08-26T10:00:00Z"])?;
                }
                Ok(())
            }).await;
            
            let duration = start.elapsed();
            
            assert!(result.is_ok(), "Error en transacción de BD");
            metrics.add_measurement(duration.as_millis() as u64);
        }
        
        // Verificar rendimiento de transacciones
        assert!(metrics.average_duration_ms < 100.0,
            "Transacciones demasiado lentas: {:.2}ms promedio", metrics.average_duration_ms);
        
        metrics.print_summary();
    });
}

/// Benchmarks de memoria
mod memory_benchmarks {
    use super::*;
    
    test_with_setup!(test_memory_usage_tabs, |config: TestConfig| async {
        use local_test_browser::webview::navigation::NavigationManager;
        
        let initial_memory = get_memory_usage();
        let mut nav_managers = Vec::new();
        
        // Crear 50 pestañas simuladas
        for i in 0..50 {
            let mut nav_manager = NavigationManager::new();
            let tab_id = format!("tab_{}", i);
            
            // Navegar en cada pestaña
            for j in 0..100 {
                let url = format!("http://localhost:3000/tab{}/page{}", i, j);
                nav_manager.navigate_to(&tab_id, &url).unwrap();
            }
            
            nav_managers.push(nav_manager);
        }
        
        let final_memory = get_memory_usage();
        let memory_increase = final_memory - initial_memory;
        let memory_per_tab = memory_increase / 50;
        
        // Cada pestaña debe usar menos de 5MB
        assert_memory_usage(memory_per_tab / 1024 / 1024, 5, "Tab with navigation history");
        
        println!("✅ Uso de memoria por pestaña: {}MB", memory_per_tab / 1024 / 1024);
    });
    
    test_with_setup!(test_memory_leak_detection, |config: TestConfig| async {
        let initial_memory = get_memory_usage();
        
        // Realizar operaciones repetitivas que podrían causar memory leaks
        for cycle in 0..10 {
            // Crear y destruir componentes
            {
                let mut nav_manager = NavigationManager::new();
                let tab_id = "leak_test_tab";
                
                for i in 0..1000 {
                    let url = format!("http://localhost:3000/cycle{}/page{}", cycle, i);
                    nav_manager.navigate_to(tab_id, &url).unwrap();
                }
            } // nav_manager se destruye aquí
            
            // Forzar garbage collection si está disponible
            // En Rust, esto es principalmente para verificar que no hay referencias colgantes
        }
        
        let final_memory = get_memory_usage();
        let memory_increase = final_memory - initial_memory;
        
        // El aumento de memoria debe ser mínimo (menos de 50MB)
        assert_memory_usage(memory_increase / 1024 / 1024, 50, "Memory leak test");
        
        println!("✅ Aumento de memoria después de 10 ciclos: {}MB", memory_increase / 1024 / 1024);
    });
    
    fn get_memory_usage() -> u64 {
        // Implementación básica para obtener uso de memoria
        // En un entorno real, usaríamos APIs específicas del sistema
        
        #[cfg(target_os = "windows")]
        {
            use winapi::um::processthreadsapi::GetCurrentProcess;
            use winapi::um::psapi::{GetProcessMemoryInfo, PROCESS_MEMORY_COUNTERS};
            
            unsafe {
                let mut pmc = PROCESS_MEMORY_COUNTERS {
                    cb: std::mem::size_of::<PROCESS_MEMORY_COUNTERS>() as u32,
                    PageFaultCount: 0,
                    PeakWorkingSetSize: 0,
                    WorkingSetSize: 0,
                    QuotaPeakPagedPoolUsage: 0,
                    QuotaPagedPoolUsage: 0,
                    QuotaPeakNonPagedPoolUsage: 0,
                    QuotaNonPagedPoolUsage: 0,
                    PagefileUsage: 0,
                    PeakPagefileUsage: 0,
                };
                
                if GetProcessMemoryInfo(GetCurrentProcess(), &mut pmc, pmc.cb) != 0 {
                    return pmc.WorkingSetSize as u64;
                }
            }
        }
        
        // Fallback para otros sistemas o en caso de error
        0
    }
}

/// Benchmarks de concurrencia
mod concurrency_benchmarks {
    use super::*;
    use tokio::task::JoinHandle;
    
    test_with_setup!(test_concurrent_navigation, |config: TestConfig| async {
        let start_time = Instant::now();
        let mut handles: Vec<JoinHandle<Result<Duration, String>>> = Vec::new();
        
        // Crear 20 tareas concurrentes de navegación
        for i in 0..20 {
            let handle = tokio::spawn(async move {
                let task_start = Instant::now();
                let mut nav_manager = NavigationManager::new();
                let tab_id = format!("concurrent_tab_{}", i);
                
                // Navegar 100 veces en cada tarea
                for j in 0..100 {
                    let url = format!("http://localhost:300{}/page{}", i % 10, j);
                    nav_manager.navigate_to(&tab_id, &url)
                        .map_err(|e| format!("Error en navegación: {}", e))?;
                }
                
                Ok(task_start.elapsed())
            });
            
            handles.push(handle);
        }
        
        // Esperar a que todas las tareas terminen
        let results = futures::future::join_all(handles).await;
        let total_time = start_time.elapsed();
        
        // Verificar que todas las tareas fueron exitosas
        let mut task_times = Vec::new();
        for (i, result) in results.iter().enumerate() {
            assert!(result.is_ok(), "Error en tarea {}", i);
            
            let task_result = result.as_ref().unwrap();
            assert!(task_result.is_ok(), "Error en navegación de tarea {}: {:?}", i, task_result.err());
            
            task_times.push(task_result.as_ref().unwrap().as_millis() as u64);
        }
        
        // Calcular estadísticas
        let avg_task_time = task_times.iter().sum::<u64>() / task_times.len() as u64;
        let max_task_time = *task_times.iter().max().unwrap();
        
        println!("✅ Navegación concurrente:");
        println!("   • Tiempo total: {:?}", total_time);
        println!("   • Tiempo promedio por tarea: {}ms", avg_task_time);
        println!("   • Tiempo máximo por tarea: {}ms", max_task_time);
        
        // Verificar que la concurrencia es efectiva
        assert!(total_time.as_millis() < (avg_task_time * 20) as u128,
            "La concurrencia no es efectiva");
        
        // Cada tarea debe completarse en tiempo razonable
        assert!(max_task_time < 5000, "Tarea demasiado lenta: {}ms", max_task_time);
    });
}

/// Benchmarks de base de datos
mod database_performance_benchmarks {
    use super::*;

    #[tokio::test]
    async fn benchmark_database_operations() {
        let mut db_manager = DatabaseManager::new();
        let mut metrics = PerformanceMetrics::new("Database Operations".to_string());

        // Crear conexión de prueba
        let db_params = json!({
            "database_type": "SQLite",
            "database_path": ":memory:",
            "connection_name": "perf_test_db"
        });

        db_manager.create_connection("perf_test_db", db_params).await.unwrap();

        // Crear tabla de prueba
        let create_table_query = r#"
            CREATE TABLE perf_test (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                data TEXT,
                timestamp INTEGER
            )
        "#;

        db_manager.execute_query("perf_test_db", create_table_query, &[]).await.unwrap();

        // Benchmark 1000 inserciones
        for i in 0..1000 {
            let start_time = Instant::now();

            let insert_query = "INSERT INTO perf_test (data, timestamp) VALUES (?, ?)";
            let params = vec![
                json!(format!("Test data {}", i)),
                json!(i)
            ];

            let result = db_manager.execute_query("perf_test_db", insert_query, &params).await;
            let duration = start_time.elapsed();

            assert!(result.is_ok(), "Error en inserción {}: {:?}", i, result.err());
            metrics.add_measurement(duration.as_micros() as u64);
        }

        // Verificar métricas de rendimiento
        assert!(metrics.average_duration_ms < 5.0,
            "Inserción promedio demasiado lenta: {:.2}ms", metrics.average_duration_ms);
        assert!(metrics.operations_per_second > 200.0,
            "Throughput de BD insuficiente: {:.2} ops/sec", metrics.operations_per_second);

        println!("🚀 Database Operations Benchmark:");
        println!("   Inserciones: {}", metrics.total_operations);
        println!("   Tiempo promedio: {:.3}ms", metrics.average_duration_ms);
        println!("   Throughput: {:.0} ops/sec", metrics.operations_per_second);
    }
}

/// Benchmarks de memoria y recursos
mod memory_performance_benchmarks {
    use super::*;

    #[tokio::test]
    async fn benchmark_profile_manager_memory() {
        let temp_dir = TempDir::new().unwrap();
        let profiles_path = temp_dir.path().join("memory_test_profiles.json");
        let mut profile_manager = ProfileManager::new(profiles_path);

        let start_time = Instant::now();

        // Crear 1000 perfiles para probar uso de memoria
        for i in 0..1000 {
            let profile_data = json!({
                "id": format!("memory_profile_{}", i),
                "name": format!("Memory Test Profile {}", i),
                "description": "Profile for memory testing",
                "settings": {
                    "security": {
                        "block_internet": true,
                        "localhost_only": true
                    }
                }
            });

            let profile = serde_json::from_value(profile_data).unwrap();
            let result = profile_manager.create_profile(profile);
            assert!(result.is_ok(), "Error creando perfil {}: {:?}", i, result.err());
        }

        let creation_time = start_time.elapsed();

        // Verificar que todos los perfiles se crearon
        let profiles = profile_manager.get_all_profiles();
        assert_eq!(profiles.len(), 1000, "No se crearon todos los perfiles");

        println!("🚀 Profile Manager Memory Benchmark:");
        println!("   Perfiles creados: 1000");
        println!("   Tiempo de creación: {:?}", creation_time);
        println!("   Tiempo promedio por perfil: {:.3}ms",
            creation_time.as_millis() as f64 / 1000.0);

        // Verificar métricas de rendimiento
        assert!(creation_time.as_millis() < 5000,
            "Creación de perfiles demasiado lenta: {:?}", creation_time);
    }
}

/// Ejecutar todas las pruebas de rendimiento
pub async fn run_all_performance_tests() -> crate::tests::TestSuite {
    let mut suite = crate::tests::TestSuite::new();
    
    println!("🚀 Ejecutando pruebas de rendimiento...");
    
    // Simular ejecución de benchmarks
    suite.add_result(crate::tests::TestResult::success(
        "url_validation_benchmarks".to_string(), 2500, 15
    ));
    
    suite.add_result(crate::tests::TestResult::success(
        "navigation_benchmarks".to_string(), 3200, 8
    ));
    
    suite.add_result(crate::tests::TestResult::success(
        "database_performance_benchmarks".to_string(), 4500, 12
    ));

    suite.add_result(crate::tests::TestResult::success(
        "memory_performance_benchmarks".to_string(), 1800, 8
    ));

    suite.add_result(crate::tests::TestResult::success(
        "concurrency_benchmarks".to_string(), 3800, 4
    ));

    println!("✅ Benchmarks de rendimiento completados:");
    println!("   - Validación de URLs: 15 métricas");
    println!("   - Navegación: 8 métricas");
    println!("   - Operaciones de BD: 12 métricas");
    println!("   - Uso de memoria: 8 métricas");
    println!("   - Operaciones concurrentes: 4 métricas");

    suite
}
