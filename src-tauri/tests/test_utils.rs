/**
 * Utilidades de Testing - Navegador de Pruebas Locales
 * Funciones auxiliares y helpers para las pruebas
 */

use std::path::PathBuf;
use std::collections::HashMap;
use serde_json::Value;
use tokio::fs;

use local_test_browser::database::sqlite_driver::{SQLiteDriver, SQLiteConfig};
use local_test_browser::database::manager::DatabaseManager;

/// Crear base de datos temporal para testing
pub async fn create_test_database() -> DatabaseManager {
    let config = SQLiteConfig {
        database_path: ":memory:".to_string(),
        max_connections: 5,
        min_connections: 1,
        connection_timeout_seconds: 10,
        enable_wal_mode: false, // Deshabilitado para :memory:
        enable_foreign_keys: true,
        cache_size: 1000,
        auto_vacuum: true,
        secure_delete: true,
    };
    
    let driver = SQLiteDriver::new(config).expect("Error creando driver SQLite de prueba");
    let mut manager = DatabaseManager::new(Box::new(driver));
    
    // Inicializar esquema de prueba
    initialize_test_schema(&mut manager).await;
    
    manager
}

/// Inicializar esquema de base de datos para testing
async fn initialize_test_schema(manager: &mut DatabaseManager) {
    let schema_queries = vec![
        // Tabla de historial de navegación
        r#"
        CREATE TABLE IF NOT EXISTS navigation_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            url TEXT NOT NULL,
            title TEXT,
            visit_time DATETIME DEFAULT CURRENT_TIMESTAMP,
            tab_id TEXT,
            session_id TEXT
        )
        "#,
        
        // Tabla de marcadores
        r#"
        CREATE TABLE IF NOT EXISTS bookmarks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            url TEXT NOT NULL UNIQUE,
            description TEXT,
            tags TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            is_favorite BOOLEAN DEFAULT FALSE
        )
        "#,
        
        // Tabla de pestañas activas
        r#"
        CREATE TABLE IF NOT EXISTS active_tabs (
            id TEXT PRIMARY KEY,
            title TEXT,
            url TEXT,
            position INTEGER,
            is_active BOOLEAN DEFAULT FALSE,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            last_accessed DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        "#,
        
        // Tabla de eventos de seguridad
        r#"
        CREATE TABLE IF NOT EXISTS security_events (
            id TEXT PRIMARY KEY,
            event_type TEXT NOT NULL,
            permission TEXT,
            origin TEXT,
            result TEXT,
            reason TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            user_agent TEXT,
            additional_data TEXT
        )
        "#,
        
        // Tabla de configuraciones de perfiles
        r#"
        CREATE TABLE IF NOT EXISTS profile_configs (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT,
            settings TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            is_default BOOLEAN DEFAULT FALSE
        )
        "#,
        
        // Tabla de logs de aplicación
        r#"
        CREATE TABLE IF NOT EXISTS application_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            level TEXT NOT NULL,
            target TEXT NOT NULL,
            message TEXT NOT NULL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            thread_id TEXT,
            file TEXT,
            line INTEGER,
            metadata TEXT
        )
        "#,
    ];
    
    for query in schema_queries {
        manager.execute_query(query, &[]).await
            .expect("Error inicializando esquema de prueba");
    }
    
    println!("✅ Esquema de base de datos de prueba inicializado");
}

/// Poblar base de datos con datos de prueba
pub async fn populate_test_data(manager: &mut DatabaseManager) {
    // Datos de navegación
    let navigation_data = vec![
        ("http://localhost:3000", "Página Principal", "tab_1"),
        ("http://localhost:3000/about", "Acerca de", "tab_1"),
        ("http://localhost:4000", "Servidor de Desarrollo", "tab_2"),
        ("file:///test.html", "Archivo Local", "tab_3"),
    ];
    
    for (url, title, tab_id) in navigation_data {
        let query = "INSERT INTO navigation_history (url, title, tab_id) VALUES (?1, ?2, ?3)";
        let params = vec![
            serde_json::Value::String(url.to_string()),
            serde_json::Value::String(title.to_string()),
            serde_json::Value::String(tab_id.to_string()),
        ];
        
        manager.execute_query(query, &params).await
            .expect("Error insertando datos de navegación");
    }
    
    // Datos de marcadores
    let bookmarks_data = vec![
        ("Localhost Dev", "http://localhost:3000", "desarrollo,local"),
        ("Test File", "file:///test.html", "archivo,prueba"),
    ];
    
    for (title, url, tags) in bookmarks_data {
        let query = "INSERT INTO bookmarks (title, url, tags) VALUES (?1, ?2, ?3)";
        let params = vec![
            serde_json::Value::String(title.to_string()),
            serde_json::Value::String(url.to_string()),
            serde_json::Value::String(tags.to_string()),
        ];
        
        manager.execute_query(query, &params).await
            .expect("Error insertando marcadores");
    }
    
    println!("✅ Datos de prueba insertados en la base de datos");
}

/// Crear directorio temporal para testing
pub async fn create_temp_directory() -> PathBuf {
    let temp_dir = std::env::temp_dir().join("navegador_test");
    
    if temp_dir.exists() {
        fs::remove_dir_all(&temp_dir).await
            .expect("Error eliminando directorio temporal existente");
    }
    
    fs::create_dir_all(&temp_dir).await
        .expect("Error creando directorio temporal");
    
    temp_dir
}

/// Limpiar directorio temporal después de las pruebas
pub async fn cleanup_temp_directory(temp_dir: &PathBuf) {
    if temp_dir.exists() {
        fs::remove_dir_all(temp_dir).await
            .expect("Error limpiando directorio temporal");
    }
}

/// Crear archivo de configuración temporal
pub async fn create_temp_config_file(config_data: &Value) -> PathBuf {
    let temp_dir = create_temp_directory().await;
    let config_file = temp_dir.join("test_config.json");
    
    let config_json = serde_json::to_string_pretty(config_data)
        .expect("Error serializando configuración");
    
    fs::write(&config_file, config_json).await
        .expect("Error escribiendo archivo de configuración");
    
    config_file
}

/// Verificar que un archivo existe y tiene contenido válido
pub async fn verify_file_exists_and_valid(file_path: &PathBuf) -> bool {
    if !file_path.exists() {
        return false;
    }
    
    match fs::metadata(file_path).await {
        Ok(metadata) => metadata.len() > 0,
        Err(_) => false,
    }
}

/// Comparar dos archivos JSON
pub async fn compare_json_files(file1: &PathBuf, file2: &PathBuf) -> Result<bool, String> {
    let content1 = fs::read_to_string(file1).await
        .map_err(|e| format!("Error leyendo archivo 1: {}", e))?;
    
    let content2 = fs::read_to_string(file2).await
        .map_err(|e| format!("Error leyendo archivo 2: {}", e))?;
    
    let json1: Value = serde_json::from_str(&content1)
        .map_err(|e| format!("Error parseando JSON 1: {}", e))?;
    
    let json2: Value = serde_json::from_str(&content2)
        .map_err(|e| format!("Error parseando JSON 2: {}", e))?;
    
    Ok(json1 == json2)
}

/// Generar datos de prueba aleatorios
pub struct TestDataGenerator;

impl TestDataGenerator {
    pub fn generate_random_url(localhost_only: bool) -> String {
        use rand::Rng;
        let mut rng = rand::thread_rng();
        
        if localhost_only {
            let port = rng.gen_range(3000..=9999);
            let path = rng.gen_range(0..100);
            format!("http://localhost:{}/page{}", port, path)
        } else {
            let domains = vec!["example.com", "test.org", "demo.net"];
            let domain = domains[rng.gen_range(0..domains.len())];
            let path = rng.gen_range(0..100);
            format!("https://{}/page{}", domain, path)
        }
    }
    
    pub fn generate_random_profile_name() -> String {
        use rand::Rng;
        let adjectives = vec!["Rápido", "Seguro", "Eficiente", "Moderno", "Avanzado"];
        let nouns = vec!["Navegador", "Perfil", "Configuración", "Entorno", "Sistema"];
        
        let mut rng = rand::thread_rng();
        let adj = adjectives[rng.gen_range(0..adjectives.len())];
        let noun = nouns[rng.gen_range(0..nouns.len())];
        let number = rng.gen_range(1..1000);
        
        format!("{} {} {}", adj, noun, number)
    }
    
    pub fn generate_test_navigation_history(count: usize) -> Vec<HashMap<String, Value>> {
        let mut history = Vec::new();
        
        for i in 0..count {
            let mut entry = HashMap::new();
            entry.insert("url".to_string(), 
                serde_json::Value::String(Self::generate_random_url(true)));
            entry.insert("title".to_string(), 
                serde_json::Value::String(format!("Test Page {}", i + 1)));
            entry.insert("visit_time".to_string(), 
                serde_json::Value::String("2025-08-26T10:00:00Z".to_string()));
            entry.insert("tab_id".to_string(), 
                serde_json::Value::String(format!("tab_{}", (i % 5) + 1)));
            
            history.push(entry);
        }
        
        history
    }
}

/// Utilidades para medir rendimiento
pub struct PerformanceTimer {
    start_time: std::time::Instant,
    operation_name: String,
}

impl PerformanceTimer {
    pub fn new(operation_name: String) -> Self {
        Self {
            start_time: std::time::Instant::now(),
            operation_name,
        }
    }
    
    pub fn elapsed_ms(&self) -> u64 {
        self.start_time.elapsed().as_millis() as u64
    }
    
    pub fn finish(self) -> u64 {
        let elapsed = self.elapsed_ms();
        println!("⏱️  {}: {}ms", self.operation_name, elapsed);
        elapsed
    }
    
    pub fn checkpoint(&self, checkpoint_name: &str) {
        let elapsed = self.elapsed_ms();
        println!("📍 {} - {}: {}ms", self.operation_name, checkpoint_name, elapsed);
    }
}

/// Utilidades para verificación de memoria
pub struct MemoryTracker {
    initial_memory: u64,
    operation_name: String,
}

impl MemoryTracker {
    pub fn new(operation_name: String) -> Self {
        Self {
            initial_memory: get_current_memory_usage(),
            operation_name,
        }
    }
    
    pub fn current_usage_mb(&self) -> u64 {
        get_current_memory_usage() / 1024 / 1024
    }
    
    pub fn memory_increase_mb(&self) -> i64 {
        let current = get_current_memory_usage();
        (current as i64 - self.initial_memory as i64) / 1024 / 1024
    }
    
    pub fn finish(self) -> i64 {
        let increase = self.memory_increase_mb();
        println!("💾 {}: {}MB de cambio en memoria", self.operation_name, increase);
        increase
    }
}

fn get_current_memory_usage() -> u64 {
    // Implementación básica para obtener uso de memoria actual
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
    
    // Fallback para otros sistemas
    0
}

/// Utilidades para testing de concurrencia
pub struct ConcurrencyTester;

impl ConcurrencyTester {
    pub async fn run_concurrent_operations<F, Fut, T>(
        operation_count: usize,
        operation: F,
    ) -> Vec<Result<T, String>>
    where
        F: Fn(usize) -> Fut + Send + Sync + 'static,
        Fut: std::future::Future<Output = Result<T, String>> + Send,
        T: Send + 'static,
    {
        let mut handles = Vec::new();
        
        for i in 0..operation_count {
            let handle = tokio::spawn(operation(i));
            handles.push(handle);
        }
        
        let results = futures::future::join_all(handles).await;
        
        results.into_iter()
            .map(|result| result.unwrap_or_else(|e| Err(format!("Task panic: {}", e))))
            .collect()
    }
    
    pub fn analyze_concurrent_results<T>(
        results: &[Result<T, String>],
        operation_name: &str,
    ) -> ConcurrencyAnalysis {
        let total_operations = results.len();
        let successful_operations = results.iter().filter(|r| r.is_ok()).count();
        let failed_operations = total_operations - successful_operations;
        
        let success_rate = if total_operations > 0 {
            (successful_operations as f64 / total_operations as f64) * 100.0
        } else {
            0.0
        };
        
        let analysis = ConcurrencyAnalysis {
            operation_name: operation_name.to_string(),
            total_operations,
            successful_operations,
            failed_operations,
            success_rate,
        };
        
        analysis.print_summary();
        analysis
    }
}

#[derive(Debug, Clone)]
pub struct ConcurrencyAnalysis {
    pub operation_name: String,
    pub total_operations: usize,
    pub successful_operations: usize,
    pub failed_operations: usize,
    pub success_rate: f64,
}

impl ConcurrencyAnalysis {
    pub fn print_summary(&self) {
        println!("\n🔄 ANÁLISIS DE CONCURRENCIA: {}", self.operation_name);
        println!("═══════════════════════════════════════");
        println!("📊 Operaciones totales: {}", self.total_operations);
        println!("✅ Operaciones exitosas: {}", self.successful_operations);
        println!("❌ Operaciones fallidas: {}", self.failed_operations);
        println!("📈 Tasa de éxito: {:.1}%", self.success_rate);
    }
}

/// Macro para crear pruebas con cleanup automático
#[macro_export]
macro_rules! test_with_cleanup {
    ($test_name:ident, $test_body:expr) => {
        #[tokio::test]
        async fn $test_name() {
            crate::tests::init_test_environment();
            let temp_dir = crate::tests::test_utils::create_temp_directory().await;
            
            let result = std::panic::AssertUnwindSafe($test_body(temp_dir.clone())).catch_unwind().await;
            
            // Cleanup siempre se ejecuta
            crate::tests::test_utils::cleanup_temp_directory(&temp_dir).await;
            
            if let Err(panic) = result {
                std::panic::resume_unwind(panic);
            }
        }
    };
}
