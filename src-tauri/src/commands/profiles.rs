// Comandos de perfiles de conexión para el Navegador de Pruebas Locales

use crate::profiles::{
    ProfileManager, ConnectionProfile, ConnectionGroup, ProfileFilter, 
    ProfileStats, ProfileValidationResult, ProfileTemplates
};
use tauri::State;

/// Tipo de estado para el ProfileManager
pub type ProfileManagerState<'a> = State<'a, tokio::sync::Mutex<ProfileManager>>;

// =============================================================================
// COMANDOS DE PERFILES
// =============================================================================

/// Crea un nuevo perfil de conexión
#[tauri::command]
pub async fn create_connection_profile(
    profile: ConnectionProfile,
    profile_manager: ProfileManagerState<'_>,
) -> Result<String, String> {
    log::info!("Creando nuevo perfil: {}", profile.name);
    
    let manager = profile_manager.lock().await;
    
    match manager.create_profile(profile).await {
        Ok(profile_id) => {
            log::info!("Perfil creado exitosamente: {}", profile_id);
            Ok(profile_id)
        }
        Err(e) => {
            log::error!("Error creando perfil: {}", e);
            Err(format!("Error creando perfil: {}", e))
        }
    }
}

/// Obtiene todos los perfiles de conexión
#[tauri::command]
pub async fn get_all_connection_profiles(
    profile_manager: ProfileManagerState<'_>,
) -> Result<Vec<ConnectionProfile>, String> {
    log::info!("Obteniendo todos los perfiles");
    
    let manager = profile_manager.lock().await;
    let profiles = manager.get_all_profiles().await;
    
    log::info!("Perfiles obtenidos: {}", profiles.len());
    Ok(profiles)
}

/// Obtiene un perfil específico por ID
#[tauri::command]
pub async fn get_connection_profile(
    profile_id: String,
    profile_manager: ProfileManagerState<'_>,
) -> Result<ConnectionProfile, String> {
    log::info!("Obteniendo perfil: {}", profile_id);
    
    let manager = profile_manager.lock().await;
    
    match manager.get_profile(&profile_id).await {
        Ok(profile) => {
            log::info!("Perfil obtenido: {}", profile.name);
            Ok(profile)
        }
        Err(e) => {
            log::error!("Error obteniendo perfil {}: {}", profile_id, e);
            Err(format!("Error obteniendo perfil: {}", e))
        }
    }
}

/// Obtiene perfiles filtrados
#[tauri::command]
pub async fn get_filtered_connection_profiles(
    filter: ProfileFilter,
    profile_manager: ProfileManagerState<'_>,
) -> Result<Vec<ConnectionProfile>, String> {
    log::info!("Obteniendo perfiles filtrados");
    
    let manager = profile_manager.lock().await;
    let profiles = manager.get_filtered_profiles(&filter).await;
    
    log::info!("Perfiles filtrados obtenidos: {}", profiles.len());
    Ok(profiles)
}

/// Actualiza un perfil existente
#[tauri::command]
pub async fn update_connection_profile(
    profile_id: String,
    profile: ConnectionProfile,
    profile_manager: ProfileManagerState<'_>,
) -> Result<(), String> {
    log::info!("Actualizando perfil: {}", profile_id);
    
    let manager = profile_manager.lock().await;
    
    match manager.update_profile(&profile_id, profile).await {
        Ok(()) => {
            log::info!("Perfil actualizado exitosamente: {}", profile_id);
            Ok(())
        }
        Err(e) => {
            log::error!("Error actualizando perfil {}: {}", profile_id, e);
            Err(format!("Error actualizando perfil: {}", e))
        }
    }
}

/// Elimina un perfil
#[tauri::command]
pub async fn delete_connection_profile(
    profile_id: String,
    profile_manager: ProfileManagerState<'_>,
) -> Result<(), String> {
    log::info!("Eliminando perfil: {}", profile_id);
    
    let manager = profile_manager.lock().await;
    
    match manager.delete_profile(&profile_id).await {
        Ok(()) => {
            log::info!("Perfil eliminado exitosamente: {}", profile_id);
            Ok(())
        }
        Err(e) => {
            log::error!("Error eliminando perfil {}: {}", profile_id, e);
            Err(format!("Error eliminando perfil: {}", e))
        }
    }
}

/// Duplica un perfil existente
#[tauri::command]
pub async fn duplicate_connection_profile(
    profile_id: String,
    new_name: String,
    profile_manager: ProfileManagerState<'_>,
) -> Result<String, String> {
    log::info!("Duplicando perfil: {} -> {}", profile_id, new_name);
    
    let manager = profile_manager.lock().await;
    
    match manager.duplicate_profile(&profile_id, new_name).await {
        Ok(new_profile_id) => {
            log::info!("Perfil duplicado exitosamente: {}", new_profile_id);
            Ok(new_profile_id)
        }
        Err(e) => {
            log::error!("Error duplicando perfil {}: {}", profile_id, e);
            Err(format!("Error duplicando perfil: {}", e))
        }
    }
}

/// Marca un perfil como usado recientemente
#[tauri::command]
pub async fn mark_profile_used(
    profile_id: String,
    profile_manager: ProfileManagerState<'_>,
) -> Result<(), String> {
    log::info!("Marcando perfil como usado: {}", profile_id);
    
    let manager = profile_manager.lock().await;
    
    match manager.mark_profile_used(&profile_id).await {
        Ok(()) => {
            log::info!("Perfil marcado como usado: {}", profile_id);
            Ok(())
        }
        Err(e) => {
            log::error!("Error marcando perfil como usado {}: {}", profile_id, e);
            Err(format!("Error marcando perfil como usado: {}", e))
        }
    }
}

/// Valida un perfil de conexión
#[tauri::command]
pub async fn validate_connection_profile(
    profile: ConnectionProfile,
    profile_manager: ProfileManagerState<'_>,
) -> Result<ProfileValidationResult, String> {
    log::info!("Validando perfil: {}", profile.name);
    
    let manager = profile_manager.lock().await;
    let result = manager.validate_profile(&profile).await;
    
    log::info!("Validación completada - Válido: {}", result.is_valid);
    Ok(result)
}

// =============================================================================
// COMANDOS DE GRUPOS
// =============================================================================

/// Crea un nuevo grupo de perfiles
#[tauri::command]
pub async fn create_profile_group(
    group: ConnectionGroup,
    profile_manager: ProfileManagerState<'_>,
) -> Result<String, String> {
    log::info!("Creando nuevo grupo: {}", group.name);
    
    let manager = profile_manager.lock().await;
    
    match manager.create_group(group).await {
        Ok(group_id) => {
            log::info!("Grupo creado exitosamente: {}", group_id);
            Ok(group_id)
        }
        Err(e) => {
            log::error!("Error creando grupo: {}", e);
            Err(format!("Error creando grupo: {}", e))
        }
    }
}

/// Obtiene todos los grupos
#[tauri::command]
pub async fn get_all_profile_groups(
    profile_manager: ProfileManagerState<'_>,
) -> Result<Vec<ConnectionGroup>, String> {
    log::info!("Obteniendo todos los grupos");
    
    let manager = profile_manager.lock().await;
    let groups = manager.get_all_groups().await;
    
    log::info!("Grupos obtenidos: {}", groups.len());
    Ok(groups)
}

/// Obtiene un grupo específico por ID
#[tauri::command]
pub async fn get_profile_group(
    group_id: String,
    profile_manager: ProfileManagerState<'_>,
) -> Result<ConnectionGroup, String> {
    log::info!("Obteniendo grupo: {}", group_id);
    
    let manager = profile_manager.lock().await;
    
    match manager.get_group(&group_id).await {
        Ok(group) => {
            log::info!("Grupo obtenido: {}", group.name);
            Ok(group)
        }
        Err(e) => {
            log::error!("Error obteniendo grupo {}: {}", group_id, e);
            Err(format!("Error obteniendo grupo: {}", e))
        }
    }
}

/// Elimina un grupo
#[tauri::command]
pub async fn delete_profile_group(
    group_id: String,
    profile_manager: ProfileManagerState<'_>,
) -> Result<(), String> {
    log::info!("Eliminando grupo: {}", group_id);
    
    let manager = profile_manager.lock().await;
    
    match manager.delete_group(&group_id).await {
        Ok(()) => {
            log::info!("Grupo eliminado exitosamente: {}", group_id);
            Ok(())
        }
        Err(e) => {
            log::error!("Error eliminando grupo {}: {}", group_id, e);
            Err(format!("Error eliminando grupo: {}", e))
        }
    }
}

// =============================================================================
// COMANDOS DE UTILIDADES
// =============================================================================

/// Obtiene estadísticas de uso de perfiles
#[tauri::command]
pub async fn get_profile_stats(
    profile_manager: ProfileManagerState<'_>,
) -> Result<ProfileStats, String> {
    log::info!("Obteniendo estadísticas de perfiles");
    
    let manager = profile_manager.lock().await;
    let stats = manager.get_stats().await;
    
    log::info!("Estadísticas obtenidas - Perfiles: {}, Grupos: {}", 
              stats.total_profiles, stats.total_groups);
    Ok(stats)
}

/// Obtiene plantillas de perfiles predefinidas
#[tauri::command]
pub async fn get_profile_templates() -> Result<Vec<ConnectionProfile>, String> {
    log::info!("Obteniendo plantillas de perfiles");
    
    let templates = ProfileTemplates::get_all_templates();
    
    log::info!("Plantillas obtenidas: {}", templates.len());
    Ok(templates)
}

/// Exporta perfiles y grupos
#[tauri::command]
pub async fn export_profiles(
    profile_manager: ProfileManagerState<'_>,
) -> Result<serde_json::Value, String> {
    log::info!("Exportando perfiles y grupos");
    
    let manager = profile_manager.lock().await;
    let profiles = manager.get_all_profiles().await;
    let groups = manager.get_all_groups().await;
    
    let export_data = serde_json::json!({
        "version": "1.0",
        "exported_at": chrono::Utc::now().to_rfc3339(),
        "profiles": profiles,
        "groups": groups,
        "metadata": {
            "total_profiles": profiles.len(),
            "total_groups": groups.len(),
            "exported_by": "Navegador de Pruebas Locales"
        }
    });
    
    log::info!("Exportación completada - Perfiles: {}, Grupos: {}", 
              profiles.len(), groups.len());
    Ok(export_data)
}

/// Importa perfiles y grupos desde datos exportados
#[tauri::command]
pub async fn import_profiles(
    import_data: serde_json::Value,
    merge_existing: bool,
    profile_manager: ProfileManagerState<'_>,
) -> Result<serde_json::Value, String> {
    log::info!("Importando perfiles y grupos - Merge: {}", merge_existing);
    
    let manager = profile_manager.lock().await;
    
    // Parsear datos de importación
    let profiles: Vec<ConnectionProfile> = serde_json::from_value(
        import_data.get("profiles").unwrap_or(&serde_json::Value::Array(vec![])).clone()
    ).map_err(|e| format!("Error parseando perfiles: {}", e))?;
    
    let groups: Vec<ConnectionGroup> = serde_json::from_value(
        import_data.get("groups").unwrap_or(&serde_json::Value::Array(vec![])).clone()
    ).map_err(|e| format!("Error parseando grupos: {}", e))?;
    
    let mut imported_profiles = 0;
    let mut imported_groups = 0;
    let mut errors = Vec::new();
    
    // Importar grupos primero
    for group in groups {
        match manager.create_group(group.clone()).await {
            Ok(_) => imported_groups += 1,
            Err(e) => {
                if merge_existing {
                    log::warn!("Grupo ya existe, omitiendo: {}", group.name);
                } else {
                    errors.push(format!("Error importando grupo '{}': {}", group.name, e));
                }
            }
        }
    }
    
    // Importar perfiles
    for profile in profiles {
        match manager.create_profile(profile.clone()).await {
            Ok(_) => imported_profiles += 1,
            Err(e) => {
                if merge_existing {
                    log::warn!("Perfil ya existe, omitiendo: {}", profile.name);
                } else {
                    errors.push(format!("Error importando perfil '{}': {}", profile.name, e));
                }
            }
        }
    }
    
    let result = serde_json::json!({
        "imported_profiles": imported_profiles,
        "imported_groups": imported_groups,
        "errors": errors,
        "success": errors.is_empty()
    });
    
    log::info!("Importación completada - Perfiles: {}, Grupos: {}, Errores: {}", 
              imported_profiles, imported_groups, errors.len());
    
    Ok(result)
}

/// Busca perfiles por texto
#[tauri::command]
pub async fn search_profiles(
    search_term: String,
    profile_manager: ProfileManagerState<'_>,
) -> Result<Vec<ConnectionProfile>, String> {
    log::info!("Buscando perfiles: '{}'", search_term);
    
    let filter = ProfileFilter {
        search_term: Some(search_term),
        ..Default::default()
    };
    
    let manager = profile_manager.lock().await;
    let profiles = manager.get_filtered_profiles(&filter).await;
    
    log::info!("Perfiles encontrados: {}", profiles.len());
    Ok(profiles)
}

/// Obtiene perfiles favoritos
#[tauri::command]
pub async fn get_favorite_profiles(
    profile_manager: ProfileManagerState<'_>,
) -> Result<Vec<ConnectionProfile>, String> {
    log::info!("Obteniendo perfiles favoritos");
    
    let filter = ProfileFilter {
        is_favorite: Some(true),
        ..Default::default()
    };
    
    let manager = profile_manager.lock().await;
    let profiles = manager.get_filtered_profiles(&filter).await;
    
    log::info!("Perfiles favoritos obtenidos: {}", profiles.len());
    Ok(profiles)
}

/// Obtiene perfiles usados recientemente
#[tauri::command]
pub async fn get_recent_profiles(
    limit: Option<usize>,
    profile_manager: ProfileManagerState<'_>,
) -> Result<Vec<ConnectionProfile>, String> {
    log::info!("Obteniendo perfiles recientes - Límite: {:?}", limit);
    
    let filter = ProfileFilter {
        recently_used: Some(true),
        ..Default::default()
    };
    
    let manager = profile_manager.lock().await;
    let mut profiles = manager.get_filtered_profiles(&filter).await;
    
    // Aplicar límite si se especifica
    if let Some(limit) = limit {
        profiles.truncate(limit);
    }
    
    log::info!("Perfiles recientes obtenidos: {}", profiles.len());
    Ok(profiles)
}
