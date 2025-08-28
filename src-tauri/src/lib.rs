// Módulos del proyecto
pub mod browser;
pub mod commands;
pub mod database;
pub mod logging;
pub mod network;
pub mod profiles;
pub mod security;
pub mod utils;
pub mod webview;
pub mod window;

use browser::{BrowserConfig, BrowserManager};
use commands::*;
use database::DatabaseManager;
use logging::{LogConfig, LogManager};
use network::{NetworkConfig, NetworkManager};
use profiles::manager::ProfileManager;
use security::SecurityManager;
use tauri::Manager;
use webview::WebViewManager;
use window::WindowManager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Inicializar logging
    env_logger::init();

    tauri::Builder::default()
        .plugin(tauri_plugin_log::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            // Comandos de navegación del navegador
            navigate_to_url,
            reload_page,
            go_back_in_history,
            go_forward_in_history,
            create_new_tab,
            close_tab,
            duplicate_tab,
            pin_tab,
            set_tab_zoom,
            mute_tab,
            validate_url_for_navigation,
            get_url_suggestions,
            // Comandos de sistema de archivos
            request_file_permission,
            open_file_dialog_with_permissions,
            save_file_dialog_with_permissions,
            read_file_with_permissions,
            write_file_with_permissions,
            pick_folder_with_permissions,
            list_directory_with_permissions,
            convert_file_to_url,
            // Comandos de gestor de descargas
            start_download,
            pause_download,
            resume_download,
            cancel_download,
            get_download_info,
            get_all_downloads,
            remove_download,
            open_download_folder,
            get_download_statistics,
            // Comandos de base de datos
            connect_database,
            execute_query,
            execute_nosql_operation,
            get_database_info,
            get_collections_or_tables,
            disconnect_database,
            test_connection,
            get_active_connections,
            get_connection_info,
            // Comandos de archivos
            open_file_dialog,
            validate_local_url,
            // Comandos de configuración
            get_config,
            save_config,
            // Comandos de logging
            log_info,
            log_warning,
            log_error,
            // Comandos de sistema
            get_system_info,
            // Comandos de seguridad
            validate_navigation_url,
            get_url_security_info,
            set_security_enabled,
            is_security_enabled,
            update_security_config,
            get_development_security_config,
            get_strict_security_config,
            validate_multiple_urls,
            is_suspicious_url,
            sanitize_url_for_logging,
            get_security_stats,
            emergency_disable_security,
            emergency_enable_max_security,
            test_local_connectivity,
            // Comandos de perfiles
            create_connection_profile,
            get_all_connection_profiles,
            get_connection_profile,
            get_filtered_connection_profiles,
            update_connection_profile,
            delete_connection_profile,
            duplicate_connection_profile,
            mark_profile_used,
            validate_connection_profile,
            create_profile_group,
            get_all_profile_groups,
            get_profile_group,
            delete_profile_group,
            get_profile_stats,
            get_profile_templates,
            export_profiles,
            import_profiles,
            search_profiles,
            get_favorite_profiles,
            get_recent_profiles,
            // Comandos de logging
            get_log_entries,
            get_log_stats,
            search_logs,
            cleanup_logs,
            export_logs,
            get_log_config,
            update_log_config,
            get_recent_logs,
            get_error_logs,
            // Comandos de ventanas
            create_window,
            close_window,
            focus_window,
            minimize_window,
            maximize_window,
            restore_window,
            get_window_state,
            get_all_windows,
            get_windows_by_type,
            update_window_state,
            get_window_config,
            update_window_config,
            is_url_allowed,
            sanitize_url,
            generate_window_label,
            calculate_center_position,
            validate_window_size,
            // Comandos de webview
            create_tab,
            close_tab,
            navigate_to,
            reload_tab,
            go_back,
            go_forward,
            set_active_tab,
            get_tab_info,
            get_all_tabs,
            get_active_tab,
            get_webview_config,
            update_webview_config,
            execute_javascript,
            set_zoom,
            validate_url,
            sanitize_webview_url,
            file_path_to_url,
            extract_filename_from_url,
            generate_tab_id,
            // Comandos de red
            validate_network_url,
            get_url_validation_result,
            is_localhost_ip,
            is_localhost_domain,
            extract_host_from_url,
            extract_port_from_url,
            get_network_config,
            update_network_config,
            toggle_internet_blocking,
            toggle_localhost_only,
            add_allowed_ip,
            remove_allowed_ip,
            add_allowed_domain,
            remove_allowed_domain,
            get_network_stats,
            get_recent_network_events,
            clear_network_stats,
            register_network_connection,
            close_network_connection,
            is_development_port,
            generate_network_security_report,
            test_network_connectivity,
            // Comandos de sandbox
            get_sandbox_stats,
            get_process_info,
            get_active_processes,
            cleanup_inactive_processes,
            update_sandbox_config,
            // Comandos de permisos
            validate_permission,
            is_permission_blocked,
            get_available_permissions,
            block_permission_for_tab,
            allow_permission_for_tab,
            clear_tab_permissions,
            get_permissions_config,
            update_permissions_config,
            toggle_permission_globally,
            toggle_strict_mode,
            get_permission_stats,
            generate_security_report,
            get_security_level,
            // Comandos SQLite
            create_sqlite_connection,
            close_sqlite_connection,
            get_sqlite_connection_info,
            list_sqlite_connections,
            sqlite_health_check,
            execute_sqlite_query,
            execute_sqlite_transaction,
            get_sqlite_schema,
            get_sqlite_tables,
            get_sqlite_table_columns,
            get_sqlite_stats,
            get_sqlite_config,
            optimize_sqlite_database,
            create_default_sqlite_config,
            validate_sqlite_config,
            get_sqlite_version,
            get_all_sqlite_stats,
            // Comandos de esquemas
            initialize_schema_manager,
            close_schema_manager,
            migrate_database,
            rollback_database,
            get_migration_status,
            get_schema_version,
            get_available_migrations,
            get_database_tables_info,
            get_table_info,
            list_database_tables,
            needs_migration,
            get_schema_statistics,
            validate_schema_integrity,
            list_schema_managers,
            // Comandos de políticas de seguridad
            get_all_security_policies,
            get_active_security_policy,
            set_active_security_policy,
            create_security_policy,
            update_security_policy,
            delete_security_policy,
            check_permission,
            check_multiple_permissions,
            get_all_permissions_status,
            get_security_events,
            get_security_statistics,
            get_security_summary,
            get_permission_config,
            update_permission_config,
            reset_policy_to_defaults,
            export_security_config,
            import_security_config,
            validate_security_config,
            get_security_performance_metrics,
            // Comandos de testing
            run_complete_test_suite,
            run_unit_tests,
            run_integration_tests,
            run_performance_tests,
            run_security_tests,
            get_default_test_configuration,
            validate_test_configuration,
            get_test_performance_metrics,
            cleanup_test_reports,
            // Comandos del navegador completo
            create_browser_tab,
            close_browser_tab,
            navigate_browser_tab,
            set_active_browser_tab,
            get_all_browser_tabs,
            get_active_browser_tab,
            add_bookmark,
            remove_bookmark,
            search_bookmarks,
            get_favorite_bookmarks,
            toggle_bookmark_favorite,
            create_bookmark_folder,
            search_history,
            get_recent_history,
            get_history_stats,
            clear_history,
            start_download,
            pause_download,
            cancel_download,
            get_download_progress,
            get_all_downloads,
            set_cookie,
            get_cookies_for_domain,
            set_local_storage,
            get_local_storage,
            get_storage_stats,
            add_console_message,
            get_console_messages,
            clear_console,
            log_network_request,
            get_network_requests,
            record_performance_metric,
            get_performance_metrics,
            install_extension,
            enable_extension,
            disable_extension,
            get_extension_stats,
            get_browser_stats,
            create_browser_session,
            set_tab_zoom,
            toggle_tab_mute,
            // Comandos del navegador nativo
            create_native_tab,
            close_native_tab,
            switch_native_tab,
            get_native_tabs,
            update_native_tab,
            validate_native_url,
            get_native_browser_config,
            create_tab_webview,
            get_main_window_info,
            setup_native_browser_window,
            open_local_file_native,
            get_native_browser_stats,
            set_native_zoom,
            get_native_system_info,
            get_default_browser_info,
            export_native_browser_config,
            import_native_browser_config
        ])
        .manage(tokio::sync::Mutex::new(DatabaseManager::new()))
        .manage(tokio::sync::Mutex::new(SecurityManager::new()))
        .manage(tokio::sync::Mutex::new(ProfileManager::new(
            std::env::current_dir().unwrap().join("profiles"),
        )))
        .manage(tokio::sync::Mutex::new(LogManager::new(
            LogConfig::default(),
        )))
        .manage(std::sync::Mutex::new(std::collections::HashMap::<
            String,
            crate::database::SQLiteDriver,
        >::new()))
        .manage(std::sync::Mutex::new(std::collections::HashMap::<
            String,
            crate::database::SchemaManager,
        >::new()))
        .manage(std::sync::Mutex::new(
            crate::security::SecurityPolicyManager::new(),
        ))
        .manage(std::sync::Mutex::new(std::collections::HashMap::<
            String,
            crate::database::SchemaManager,
        >::new()))
        .manage(std::sync::Arc::new(tokio::sync::RwLock::new(
            BrowserManager::new(BrowserConfig::default()),
        )))
        .manage(std::sync::Arc::new(std::sync::Mutex::new(
            crate::commands::native_browser::NativeBrowserState::default(),
        )))
        .manage(std::sync::Arc::new(std::sync::Mutex::new(
            std::collections::HashMap::<String, crate::commands::download_manager::Download>::new(),
        )))
        .setup(|app| {
            log::info!(
                "Iniciando Navegador de Pruebas Locales v{}",
                env!("CARGO_PKG_VERSION")
            );

            // Crear WindowManager y agregarlo al estado
            let window_manager = WindowManager::new(app.handle().clone());
            app.manage(tokio::sync::Mutex::new(window_manager));

            // Crear WebViewManager y agregarlo al estado
            let webview_manager = WebViewManager::new(app.handle().clone());
            app.manage(tokio::sync::Mutex::new(webview_manager));

            // Crear NetworkManager y agregarlo al estado
            let network_config = NetworkConfig::default();
            let network_manager = NetworkManager::new(network_config);
            app.manage(tokio::sync::Mutex::new(network_manager));

            // Crear BrowserManager y agregarlo al estado
            let browser_config = BrowserConfig::default();
            let browser_manager = BrowserManager::new(browser_config);
            app.manage(std::sync::Arc::new(tokio::sync::RwLock::new(
                browser_manager,
            )));

            // Inicializar configuración
            if let Err(e) = utils::config::init_config() {
                log::error!("Error inicializando configuración: {}", e);
            }

            // Inicializar gestores de base de datos
            database::manager::init_database_manager();

            // Inicializar ProfileManager
            let app_handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                let profile_manager_handle =
                    app_handle.state::<tokio::sync::Mutex<ProfileManager>>();
                let manager = profile_manager_handle.lock().await;
                if let Err(e) = manager.initialize().await {
                    log::error!("Error inicializando ProfileManager: {}", e);
                } else {
                    log::info!("ProfileManager inicializado correctamente");
                }
            });

            // Inicializar LogManager
            let app_handle_log = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                let log_manager_handle = app_handle_log.state::<tokio::sync::Mutex<LogManager>>();
                let manager = log_manager_handle.lock().await;
                if let Err(e) = manager.initialize().await {
                    log::error!("Error inicializando LogManager: {}", e);
                } else {
                    log::info!("LogManager inicializado correctamente");
                }
            });

            // Inicializar WindowManager
            let app_handle_window = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                let window_manager_handle =
                    app_handle_window.state::<tokio::sync::Mutex<WindowManager>>();
                let manager = window_manager_handle.lock().await;
                if let Err(e) = manager.initialize().await {
                    log::error!("Error inicializando WindowManager: {}", e);
                } else {
                    log::info!("WindowManager inicializado correctamente");
                }
            });

            // Inicializar WebViewManager
            let app_handle_webview = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                let webview_manager_handle =
                    app_handle_webview.state::<tokio::sync::Mutex<WebViewManager>>();
                let manager = webview_manager_handle.lock().await;
                if let Err(e) = manager.initialize().await {
                    log::error!("Error inicializando WebViewManager: {}", e);
                } else {
                    log::info!("WebViewManager inicializado correctamente");
                }
            });

            // Inicializar NetworkManager
            let app_handle_network = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                let network_manager_handle =
                    app_handle_network.state::<tokio::sync::Mutex<NetworkManager>>();
                let manager = network_manager_handle.lock().await;
                if let Err(e) = manager.initialize().await {
                    log::error!("Error inicializando NetworkManager: {}", e);
                } else {
                    log::info!("NetworkManager inicializado correctamente");
                }
            });

            log::info!("Aplicación iniciada correctamente");
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Error ejecutando la aplicación Tauri");
}
