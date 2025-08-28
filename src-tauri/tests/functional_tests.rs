// Pruebas funcionales completas para el Navegador de Pruebas Locales
// Tests end-to-end que verifican funcionalidad real

use std::collections::HashMap;
use std::time::Duration;
use tokio::time::timeout;
use uuid::Uuid;

// Importar módulos de la aplicación
use app_lib::database::{DatabaseManager, DatabaseError, ConnectionPoolManager, PoolConfig};
use app_lib::security::{SecurityManager, NetworkSecurityValidator};
use app_lib::commands::{DatabaseType, ConnectionParams, QueryType, ConnectionProfile};
use app_lib::profiles::manager::ProfileManager;

// =============================================================================
// Tests Funcionales de Base de Datos
// =============================================================================

#[tokio::test]
async fn test_database_full_lifecycle() {
    let mut manager = DatabaseManager::new();
    
    // Crear parámetros de conexión para SQLite (más fácil de testear)
    let params = ConnectionParams {
        host: "".to_string(),
        port: 0,
        database: ":memory:".to_string(), // Base de datos en memoria
        username: None,
        password: None,
        ssl_mode: None,
        additional_params: HashMap::new(),
    };
    
    let connection_id = "test_sqlite_connection".to_string();
    
    // 1. Crear conexión
    let result = manager.create_connection(
        connection_id.clone(),
        DatabaseType::SQLite,
        params
    ).await;
    
    assert!(result.is_ok(), "Debería crear conexión SQLite exitosamente");
    
    // 2. Verificar que la conexión existe
    let connections = manager.get_active_connections().await;
    assert_eq!(connections.len(), 1, "Debería tener una conexión activa");
    assert!(connections.contains_key(&connection_id), "Debería contener nuestra conexión");
    
    // 3. Crear tabla de prueba
    let create_table_query = "CREATE TABLE test_users (id INTEGER PRIMARY KEY, name TEXT, email TEXT)";
    let result = manager.execute_query(&connection_id, create_table_query, vec![]).await;
    assert!(result.is_ok(), "Debería crear tabla exitosamente");
    
    let query_result = result.unwrap();
    assert_eq!(query_result.query_type, QueryType::Create);
    
    // 4. Insertar datos de prueba
    let insert_queries = vec![
        "INSERT INTO test_users (name, email) VALUES ('Juan Pérez', 'juan@test.com')",
        "INSERT INTO test_users (name, email) VALUES ('María García', 'maria@test.com')",
        "INSERT INTO test_users (name, email) VALUES ('Carlos López', 'carlos@test.com')",
    ];
    
    for query in insert_queries {
        let result = manager.execute_query(&connection_id, query, vec![]).await;
        assert!(result.is_ok(), "Debería insertar datos exitosamente");
        
        let query_result = result.unwrap();
        assert_eq!(query_result.query_type, QueryType::Insert);
        assert!(query_result.affected_rows > 0, "Debería afectar al menos una fila");
    }
    
    // 5. Consultar datos
    let select_query = "SELECT id, name, email FROM test_users ORDER BY id";
    let result = manager.execute_query(&connection_id, select_query, vec![]).await;
    assert!(result.is_ok(), "Debería consultar datos exitosamente");
    
    let query_result = result.unwrap();
    assert_eq!(query_result.query_type, QueryType::Select);
    assert_eq!(query_result.columns.len(), 3, "Debería tener 3 columnas");
    assert_eq!(query_result.rows.len(), 3, "Debería tener 3 filas");
    
    // Verificar nombres de columnas
    assert_eq!(query_result.columns[0], "id");
    assert_eq!(query_result.columns[1], "name");
    assert_eq!(query_result.columns[2], "email");
    
    // 6. Actualizar datos
    let update_query = "UPDATE test_users SET email = 'nuevo@test.com' WHERE name = 'Juan Pérez'";
    let result = manager.execute_query(&connection_id, update_query, vec![]).await;
    assert!(result.is_ok(), "Debería actualizar datos exitosamente");
    
    let query_result = result.unwrap();
    assert_eq!(query_result.query_type, QueryType::Update);
    assert_eq!(query_result.affected_rows, 1, "Debería afectar exactamente una fila");
    
    // 7. Verificar actualización
    let verify_query = "SELECT email FROM test_users WHERE name = 'Juan Pérez'";
    let result = manager.execute_query(&connection_id, verify_query, vec![]).await;
    assert!(result.is_ok(), "Debería verificar actualización exitosamente");
    
    let query_result = result.unwrap();
    assert_eq!(query_result.rows.len(), 1, "Debería encontrar exactamente un usuario");
    
    // 8. Eliminar datos
    let delete_query = "DELETE FROM test_users WHERE name = 'Carlos López'";
    let result = manager.execute_query(&connection_id, delete_query, vec![]).await;
    assert!(result.is_ok(), "Debería eliminar datos exitosamente");
    
    let query_result = result.unwrap();
    assert_eq!(query_result.query_type, QueryType::Delete);
    assert_eq!(query_result.affected_rows, 1, "Debería eliminar exactamente una fila");
    
    // 9. Verificar eliminación
    let count_query = "SELECT COUNT(*) as total FROM test_users";
    let result = manager.execute_query(&connection_id, count_query, vec![]).await;
    assert!(result.is_ok(), "Debería contar registros exitosamente");
    
    let query_result = result.unwrap();
    assert_eq!(query_result.rows.len(), 1, "Debería tener una fila de resultado");
    
    // 10. Obtener información de la base de datos
    let db_info = manager.get_database_info(&connection_id).await;
    assert!(db_info.is_ok(), "Debería obtener información de la BD exitosamente");
    
    let info = db_info.unwrap();
    assert_eq!(info.db_type, DatabaseType::SQLite);
    assert!(!info.name.is_empty(), "El nombre de la BD no debería estar vacío");
    
    // 11. Obtener tablas
    let tables = manager.get_collections_or_tables(&connection_id).await;
    assert!(tables.is_ok(), "Debería obtener lista de tablas exitosamente");
    
    let table_list = tables.unwrap();
    assert!(!table_list.is_empty(), "Debería tener al menos una tabla");
    
    // Verificar que nuestra tabla está en la lista
    let has_test_table = table_list.iter().any(|table| table.name == "test_users");
    assert!(has_test_table, "Debería encontrar la tabla test_users");
    
    // 12. Cerrar conexión
    let result = manager.close_connection(&connection_id).await;
    assert!(result.is_ok(), "Debería cerrar conexión exitosamente");
    
    // 13. Verificar que la conexión se cerró
    let connections = manager.get_active_connections().await;
    assert!(connections.is_empty(), "No debería tener conexiones activas después del cierre");
}

// =============================================================================
// Tests Funcionales de Seguridad
// =============================================================================

#[tokio::test]
async fn test_security_comprehensive_validation() {
    let manager = SecurityManager::new();
    let validator = NetworkSecurityValidator::new();
    
    // Test 1: URLs locales válidas
    let valid_local_urls = vec![
        "http://localhost:3000",
        "http://127.0.0.1:8080",
        "http://localhost:3000/api/users",
        "http://127.0.0.1:5432/dashboard",
        "file:///home/user/project/index.html",
        "file:///C:/Users/User/Documents/app/index.html",
    ];
    
    for url in valid_local_urls {
        let result = manager.validate_navigation_url(url).await;
        assert!(result.is_ok(), "URL local válida debería ser aceptada: {}", url);
        
        let validation = result.unwrap();
        assert!(validation.is_valid, "URL debería ser marcada como válida: {}", url);
        assert!(!validation.normalized_url.is_empty(), "URL normalizada no debería estar vacía");
    }
    
    // Test 2: IPs privadas válidas
    let valid_private_ips = vec![
        "http://192.168.1.100:3000",
        "http://10.0.0.1:8080",
        "http://172.16.0.1:5000",
        "http://192.168.0.1:3000/app",
    ];
    
    for url in valid_private_ips {
        let result = manager.validate_navigation_url(url).await;
        assert!(result.is_ok(), "IP privada válida debería ser aceptada: {}", url);
        
        assert!(validator.is_private_ip_url(url), "Debería detectar como IP privada: {}", url);
    }
    
    // Test 3: URLs externas bloqueadas
    let blocked_external_urls = vec![
        "https://google.com",
        "http://facebook.com",
        "https://github.com",
        "http://8.8.8.8:80",
        "https://1.1.1.1:443",
        "ftp://external-server.com",
    ];
    
    for url in blocked_external_urls {
        let result = manager.validate_navigation_url(url).await;
        assert!(result.is_err(), "URL externa debería ser bloqueada: {}", url);
    }
    
    // Test 4: URLs sospechosas bloqueadas
    let suspicious_urls = vec![
        "javascript:alert('xss')",
        "data:text/html,<script>alert('xss')</script>",
        "vbscript:msgbox('xss')",
        "data:application/javascript,alert('xss')",
    ];
    
    for url in suspicious_urls {
        let result = manager.validate_navigation_url(url).await;
        assert!(result.is_err(), "URL sospechosa debería ser bloqueada: {}", url);
        
        assert!(validator.is_suspicious_url(url), "Debería detectar como sospechosa: {}", url);
    }
    
    // Test 5: Funciones de utilidad del validador
    assert!(validator.is_localhost_url("http://localhost:3000"));
    assert!(validator.is_localhost_url("http://127.0.0.1:8080"));
    assert!(!validator.is_localhost_url("http://google.com"));
    
    // Test 6: Sanitización de URLs para logging
    let sensitive_url = "http://user:password@localhost:3000/path";
    let sanitized = validator.sanitize_url_for_logging(sensitive_url);
    assert!(!sanitized.contains("password"), "URL sanitizada no debería contener contraseña");
    assert!(sanitized.contains("localhost"), "URL sanitizada debería mantener el host");
    
    // Test 7: Control de seguridad
    assert!(manager.is_security_enabled(), "Seguridad debería estar habilitada por defecto");
    
    manager.set_security_enabled(false).await.unwrap();
    assert!(!manager.is_security_enabled(), "Seguridad debería estar deshabilitada");
    
    manager.set_security_enabled(true).await.unwrap();
    assert!(manager.is_security_enabled(), "Seguridad debería estar habilitada nuevamente");
}

// =============================================================================
// Tests Funcionales de Perfiles
// =============================================================================

#[tokio::test]
async fn test_profile_management_complete_workflow() {
    let temp_dir = std::env::temp_dir().join(format!("test_profiles_{}", Uuid::new_v4()));
    let manager = ProfileManager::new(temp_dir.clone());
    
    // 1. Inicializar manager
    let result = manager.initialize().await;
    assert!(result.is_ok(), "Profile manager debería inicializarse exitosamente");
    
    // 2. Crear múltiples perfiles de prueba
    let profiles = vec![
        create_test_profile("PostgreSQL Local", DatabaseType::PostgreSQL, "localhost", 5432, "postgres"),
        create_test_profile("MySQL Local", DatabaseType::MySQL, "localhost", 3306, "mysql"),
        create_test_profile("SQLite File", DatabaseType::SQLite, "", 0, "test.db"),
    ];
    
    let mut created_ids = Vec::new();
    
    for profile in profiles {
        let result = manager.create_profile(profile.clone()).await;
        assert!(result.is_ok(), "Debería crear perfil exitosamente: {}", profile.name);
        created_ids.push(profile.id.clone());
    }
    
    // 3. Verificar que todos los perfiles fueron creados
    let all_profiles = manager.get_all_profiles().await;
    assert!(all_profiles.is_ok(), "Debería obtener todos los perfiles exitosamente");
    
    let profile_list = all_profiles.unwrap();
    assert_eq!(profile_list.len(), 3, "Debería tener exactamente 3 perfiles");
    
    // 4. Buscar perfiles por tipo de base de datos
    let postgres_profiles = manager.get_filtered_profiles(Some(DatabaseType::PostgreSQL), None).await;
    assert!(postgres_profiles.is_ok(), "Debería filtrar perfiles PostgreSQL exitosamente");
    assert_eq!(postgres_profiles.unwrap().len(), 1, "Debería encontrar 1 perfil PostgreSQL");
    
    // 5. Obtener perfil específico
    let profile_id = &created_ids[0];
    let profile = manager.get_profile(profile_id).await;
    assert!(profile.is_ok(), "Debería obtener perfil específico exitosamente");
    
    let retrieved_profile = profile.unwrap();
    assert_eq!(retrieved_profile.id, *profile_id, "ID del perfil debería coincidir");
    
    // 6. Actualizar perfil
    let mut updated_profile = retrieved_profile.clone();
    updated_profile.name = "PostgreSQL Local Actualizado".to_string();
    updated_profile.is_favorite = true;
    
    let result = manager.update_profile(updated_profile.clone()).await;
    assert!(result.is_ok(), "Debería actualizar perfil exitosamente");
    
    // 7. Verificar actualización
    let updated = manager.get_profile(profile_id).await.unwrap();
    assert_eq!(updated.name, "PostgreSQL Local Actualizado");
    assert!(updated.is_favorite, "Perfil debería estar marcado como favorito");
    
    // 8. Marcar perfil como usado
    let result = manager.mark_profile_used(profile_id).await;
    assert!(result.is_ok(), "Debería marcar perfil como usado exitosamente");
    
    // 9. Obtener perfiles favoritos
    let favorites = manager.get_favorite_profiles().await;
    assert!(favorites.is_ok(), "Debería obtener favoritos exitosamente");
    assert_eq!(favorites.unwrap().len(), 1, "Debería tener 1 perfil favorito");
    
    // 10. Obtener perfiles recientes
    let recent = manager.get_recent_profiles(5).await;
    assert!(recent.is_ok(), "Debería obtener perfiles recientes exitosamente");
    assert!(!recent.unwrap().is_empty(), "Debería tener perfiles recientes");
    
    // 11. Duplicar perfil
    let duplicate_result = manager.duplicate_profile(profile_id, "Copia de PostgreSQL").await;
    assert!(duplicate_result.is_ok(), "Debería duplicar perfil exitosamente");
    
    // 12. Verificar duplicación
    let all_after_duplicate = manager.get_all_profiles().await.unwrap();
    assert_eq!(all_after_duplicate.len(), 4, "Debería tener 4 perfiles después de duplicar");
    
    // 13. Eliminar perfil
    let delete_result = manager.delete_profile(&created_ids[2]).await;
    assert!(delete_result.is_ok(), "Debería eliminar perfil exitosamente");
    
    // 14. Verificar eliminación
    let all_after_delete = manager.get_all_profiles().await.unwrap();
    assert_eq!(all_after_delete.len(), 3, "Debería tener 3 perfiles después de eliminar");
    
    // 15. Limpiar directorio de prueba
    if temp_dir.exists() {
        std::fs::remove_dir_all(&temp_dir).ok();
    }
}

// =============================================================================
// Tests de Rendimiento
// =============================================================================

#[tokio::test]
async fn test_performance_multiple_connections() {
    let mut manager = DatabaseManager::new();
    let start_time = std::time::Instant::now();
    
    // Crear múltiples conexiones SQLite en paralelo
    let mut tasks = Vec::new();
    
    for i in 0..10 {
        let connection_id = format!("perf_test_{}", i);
        let params = ConnectionParams {
            host: "".to_string(),
            port: 0,
            database: ":memory:".to_string(),
            username: None,
            password: None,
            ssl_mode: None,
            additional_params: HashMap::new(),
        };
        
        let task = manager.create_connection(connection_id, DatabaseType::SQLite, params);
        tasks.push(task);
    }
    
    // Esperar a que todas las conexiones se creen
    let results = futures::future::join_all(tasks).await;
    
    // Verificar que todas fueron exitosas
    for (i, result) in results.into_iter().enumerate() {
        assert!(result.is_ok(), "Conexión {} debería crearse exitosamente", i);
    }
    
    let creation_time = start_time.elapsed();
    println!("Tiempo de creación de 10 conexiones: {:?}", creation_time);
    
    // Verificar que todas las conexiones están activas
    let connections = manager.get_active_connections().await;
    assert_eq!(connections.len(), 10, "Debería tener 10 conexiones activas");
    
    // El tiempo no debería exceder 5 segundos para 10 conexiones
    assert!(creation_time < Duration::from_secs(5), "Creación debería ser rápida");
}

// =============================================================================
// Helper Functions
// =============================================================================

fn create_test_profile(name: &str, db_type: DatabaseType, host: &str, port: u16, database: &str) -> ConnectionProfile {
    ConnectionProfile {
        id: Uuid::new_v4().to_string(),
        name: name.to_string(),
        database_type: db_type,
        connection_params: ConnectionParams {
            host: host.to_string(),
            port,
            database: database.to_string(),
            username: Some("test_user".to_string()),
            password: Some("test_pass".to_string()),
            ssl_mode: None,
            additional_params: HashMap::new(),
        },
        created_at: chrono::Utc::now().to_rfc3339(),
        last_connected: None,
        is_favorite: false,
    }
}
