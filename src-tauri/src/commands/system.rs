use super::*;

/// Obtiene información del sistema
#[tauri::command]
pub async fn get_system_info() -> Result<SystemInfo, String> {
    log::info!("Obteniendo información del sistema");
    
    let info = SystemInfo {
        platform: std::env::consts::OS.to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        arch: std::env::consts::ARCH.to_string(),
        rust_version: env!("CARGO_PKG_RUST_VERSION").to_string(),
        tauri_version: "2.8.0".to_string(), // Versión de Tauri
    };
    
    log::info!("Sistema: {} {} en {}", info.platform, info.version, info.arch);
    Ok(info)
}
