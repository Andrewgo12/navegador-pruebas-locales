use super::*;
use crate::utils::config;

/// Obtiene la configuración de la aplicación
#[tauri::command]
pub async fn get_config() -> Result<AppConfig, String> {
    log::info!("Obteniendo configuración de la aplicación");
    
    match config::load_config() {
        Ok(config) => {
            log::info!("Configuración cargada exitosamente");
            Ok(config)
        }
        Err(e) => {
            log::error!("Error cargando configuración: {}", e);
            Err(e.to_string())
        }
    }
}

/// Guarda la configuración de la aplicación
#[tauri::command]
pub async fn save_config(config: AppConfig) -> Result<(), String> {
    log::info!("Guardando configuración de la aplicación");
    
    match config::save_config(&config) {
        Ok(_) => {
            log::info!("Configuración guardada exitosamente");
            Ok(())
        }
        Err(e) => {
            log::error!("Error guardando configuración: {}", e);
            Err(e.to_string())
        }
    }
}
