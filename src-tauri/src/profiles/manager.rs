// Manager de Perfiles de Conexión
// Gestiona la creación, modificación, eliminación y persistencia de perfiles

use super::*;
use std::collections::HashMap;
use std::path::PathBuf;
use tokio::fs;
use tokio::sync::RwLock;
use std::sync::Arc;

/// Manager principal de perfiles de conexión
pub struct ProfileManager {
    profiles: Arc<RwLock<HashMap<String, ConnectionProfile>>>,
    groups: Arc<RwLock<HashMap<String, ConnectionGroup>>>,
    config: Arc<RwLock<ProfilesConfig>>,
    storage_path: PathBuf,
}

impl ProfileManager {
    pub fn new(storage_path: PathBuf) -> Self {
        Self {
            profiles: Arc::new(RwLock::new(HashMap::new())),
            groups: Arc::new(RwLock::new(HashMap::new())),
            config: Arc::new(RwLock::new(ProfilesConfig::default())),
            storage_path,
        }
    }
    
    /// Inicializa el manager cargando datos desde disco
    pub async fn initialize(&self) -> Result<(), ProfileError> {
        self.ensure_storage_directory().await?;
        self.load_profiles().await?;
        self.load_groups().await?;
        self.load_config().await?;
        
        log::info!("ProfileManager inicializado correctamente");
        Ok(())
    }
    
    // =============================================================================
    // GESTIÓN DE PERFILES
    // =============================================================================
    
    /// Crea un nuevo perfil de conexión
    pub async fn create_profile(&self, mut profile: ConnectionProfile) -> Result<String, ProfileError> {
        let mut profiles = self.profiles.write().await;
        
        // Validar que no exista un perfil con el mismo nombre
        if profiles.values().any(|p| p.name == profile.name) {
            return Err(ProfileError::DuplicateProfileName(profile.name));
        }
        
        // Validar el perfil
        let validation = self.validate_profile(&profile).await;
        if !validation.is_valid {
            return Err(ProfileError::ValidationError(validation.errors.join(", ")));
        }
        
        // Generar ID único si no tiene
        if profile.id.is_empty() {
            profile.id = Uuid::new_v4().to_string();
        }
        
        let profile_id = profile.id.clone();
        profiles.insert(profile_id.clone(), profile);
        
        // Guardar en disco
        self.save_profiles().await?;
        
        log::info!("Perfil creado: {} ({})", profile_id, profiles.get(&profile_id).unwrap().name);
        Ok(profile_id)
    }
    
    /// Obtiene un perfil por ID
    pub async fn get_profile(&self, profile_id: &str) -> Result<ConnectionProfile, ProfileError> {
        let profiles = self.profiles.read().await;
        profiles.get(profile_id)
            .cloned()
            .ok_or_else(|| ProfileError::ProfileNotFound(profile_id.to_string()))
    }
    
    /// Obtiene todos los perfiles
    pub async fn get_all_profiles(&self) -> Vec<ConnectionProfile> {
        let profiles = self.profiles.read().await;
        profiles.values().cloned().collect()
    }
    
    /// Obtiene perfiles filtrados
    pub async fn get_filtered_profiles(&self, filter: &ProfileFilter) -> Vec<ConnectionProfile> {
        let profiles = self.profiles.read().await;
        let mut filtered: Vec<ConnectionProfile> = profiles.values().cloned().collect();
        
        // Filtrar por término de búsqueda
        if let Some(ref search_term) = filter.search_term {
            let search_lower = search_term.to_lowercase();
            filtered.retain(|p| {
                p.name.to_lowercase().contains(&search_lower) ||
                p.description.as_ref().map_or(false, |d| d.to_lowercase().contains(&search_lower)) ||
                p.tags.iter().any(|t| t.to_lowercase().contains(&search_lower))
            });
        }
        
        // Filtrar por tipos de BD
        if let Some(ref db_types) = filter.db_types {
            filtered.retain(|p| db_types.contains(&p.db_type));
        }
        
        // Filtrar por grupos
        if let Some(ref group_ids) = filter.group_ids {
            filtered.retain(|p| {
                p.group_id.as_ref().map_or(false, |g| group_ids.contains(g))
            });
        }
        
        // Filtrar por tags
        if let Some(ref tags) = filter.tags {
            filtered.retain(|p| {
                tags.iter().any(|tag| p.tags.contains(tag))
            });
        }
        
        // Filtrar por favoritos
        if let Some(is_favorite) = filter.is_favorite {
            filtered.retain(|p| p.is_favorite == is_favorite);
        }
        
        // Filtrar por auto-connect
        if let Some(auto_connect) = filter.auto_connect {
            filtered.retain(|p| p.auto_connect == auto_connect);
        }
        
        // Ordenar por uso reciente si se solicita
        if filter.recently_used.unwrap_or(false) {
            filtered.sort_by(|a, b| {
                b.last_used.unwrap_or(DateTime::<Utc>::MIN_UTC)
                    .cmp(&a.last_used.unwrap_or(DateTime::<Utc>::MIN_UTC))
            });
        }
        
        filtered
    }
    
    /// Actualiza un perfil existente
    pub async fn update_profile(&self, profile_id: &str, updated_profile: ConnectionProfile) -> Result<(), ProfileError> {
        let mut profiles = self.profiles.write().await;
        
        if !profiles.contains_key(profile_id) {
            return Err(ProfileError::ProfileNotFound(profile_id.to_string()));
        }
        
        // Validar que no haya conflicto de nombres (excepto consigo mismo)
        if profiles.values().any(|p| p.id != profile_id && p.name == updated_profile.name) {
            return Err(ProfileError::DuplicateProfileName(updated_profile.name));
        }
        
        // Validar el perfil actualizado
        let validation = self.validate_profile(&updated_profile).await;
        if !validation.is_valid {
            return Err(ProfileError::ValidationError(validation.errors.join(", ")));
        }
        
        profiles.insert(profile_id.to_string(), updated_profile);
        self.save_profiles().await?;
        
        log::info!("Perfil actualizado: {}", profile_id);
        Ok(())
    }
    
    /// Elimina un perfil
    pub async fn delete_profile(&self, profile_id: &str) -> Result<(), ProfileError> {
        let mut profiles = self.profiles.write().await;
        
        if profiles.remove(profile_id).is_none() {
            return Err(ProfileError::ProfileNotFound(profile_id.to_string()));
        }
        
        self.save_profiles().await?;
        log::info!("Perfil eliminado: {}", profile_id);
        Ok(())
    }
    
    /// Duplica un perfil existente
    pub async fn duplicate_profile(&self, profile_id: &str, new_name: String) -> Result<String, ProfileError> {
        let profiles = self.profiles.read().await;
        let original = profiles.get(profile_id)
            .ok_or_else(|| ProfileError::ProfileNotFound(profile_id.to_string()))?;
        
        let mut duplicated = original.clone();
        duplicated.id = Uuid::new_v4().to_string();
        duplicated.name = new_name;
        duplicated.created_at = Utc::now();
        duplicated.updated_at = Utc::now();
        duplicated.last_used = None;
        duplicated.use_count = 0;
        
        drop(profiles); // Liberar el lock de lectura
        
        self.create_profile(duplicated).await
    }
    
    /// Marca un perfil como usado recientemente
    pub async fn mark_profile_used(&self, profile_id: &str) -> Result<(), ProfileError> {
        let mut profiles = self.profiles.write().await;
        
        if let Some(profile) = profiles.get_mut(profile_id) {
            profile.update_last_used();
            drop(profiles); // Liberar el lock antes de guardar
            self.save_profiles().await?;
            Ok(())
        } else {
            Err(ProfileError::ProfileNotFound(profile_id.to_string()))
        }
    }
    
    // =============================================================================
    // GESTIÓN DE GRUPOS
    // =============================================================================
    
    /// Crea un nuevo grupo
    pub async fn create_group(&self, mut group: ConnectionGroup) -> Result<String, ProfileError> {
        let mut groups = self.groups.write().await;
        
        // Validar que no exista un grupo con el mismo nombre
        if groups.values().any(|g| g.name == group.name) {
            return Err(ProfileError::DuplicateGroupName(group.name));
        }
        
        // Generar ID único si no tiene
        if group.id.is_empty() {
            group.id = Uuid::new_v4().to_string();
        }
        
        let group_id = group.id.clone();
        groups.insert(group_id.clone(), group);
        
        self.save_groups().await?;
        log::info!("Grupo creado: {} ({})", group_id, groups.get(&group_id).unwrap().name);
        Ok(group_id)
    }
    
    /// Obtiene todos los grupos
    pub async fn get_all_groups(&self) -> Vec<ConnectionGroup> {
        let groups = self.groups.read().await;
        groups.values().cloned().collect()
    }
    
    /// Obtiene un grupo por ID
    pub async fn get_group(&self, group_id: &str) -> Result<ConnectionGroup, ProfileError> {
        let groups = self.groups.read().await;
        groups.get(group_id)
            .cloned()
            .ok_or_else(|| ProfileError::GroupNotFound(group_id.to_string()))
    }
    
    /// Elimina un grupo (solo si no tiene perfiles asociados)
    pub async fn delete_group(&self, group_id: &str) -> Result<(), ProfileError> {
        // Verificar que no hay perfiles asociados
        let profiles = self.profiles.read().await;
        let has_profiles = profiles.values().any(|p| p.group_id.as_ref() == Some(&group_id.to_string()));
        
        if has_profiles {
            return Err(ProfileError::GroupHasProfiles(group_id.to_string()));
        }
        
        drop(profiles);
        
        let mut groups = self.groups.write().await;
        if groups.remove(group_id).is_none() {
            return Err(ProfileError::GroupNotFound(group_id.to_string()));
        }
        
        self.save_groups().await?;
        log::info!("Grupo eliminado: {}", group_id);
        Ok(())
    }
    
    // =============================================================================
    // UTILIDADES
    // =============================================================================
    
    /// Valida un perfil de conexión
    pub async fn validate_profile(&self, profile: &ConnectionProfile) -> ProfileValidationResult {
        let mut result = ProfileValidationResult::new();
        
        // Validar nombre
        if profile.name.trim().is_empty() {
            result.add_error("El nombre del perfil no puede estar vacío".to_string());
        }
        
        // Validar parámetros de conexión según el tipo de BD
        match profile.db_type {
            DatabaseType::SQLite => {
                if profile.connection_params.database.is_empty() {
                    result.add_error("La ruta del archivo SQLite es requerida".to_string());
                }
            }
            DatabaseType::PostgreSQL | DatabaseType::MySQL => {
                if profile.connection_params.host.is_empty() {
                    result.add_error("El host es requerido".to_string());
                }
                if profile.connection_params.database.is_empty() {
                    result.add_error("El nombre de la base de datos es requerido".to_string());
                }
                if profile.connection_params.port == 0 {
                    result.add_warning("Puerto no especificado, se usará el puerto por defecto".to_string());
                }
            }
            _ => {
                result.add_warning("Tipo de base de datos no completamente soportado".to_string());
            }
        }
        
        // Validar grupo si está especificado
        if let Some(ref group_id) = profile.group_id {
            let groups = self.groups.read().await;
            if !groups.contains_key(group_id) {
                result.add_error(format!("El grupo especificado no existe: {}", group_id));
            }
        }
        
        // Sugerencias
        if profile.description.is_none() || profile.description.as_ref().unwrap().is_empty() {
            result.add_suggestion("Considera agregar una descripción al perfil".to_string());
        }
        
        if profile.tags.is_empty() {
            result.add_suggestion("Agregar tags puede ayudar a organizar mejor los perfiles".to_string());
        }
        
        result
    }
    
    /// Obtiene estadísticas de uso
    pub async fn get_stats(&self) -> ProfileStats {
        let profiles = self.profiles.read().await;
        let groups = self.groups.read().await;
        
        let total_profiles = profiles.len();
        let total_groups = groups.len();
        let favorites_count = profiles.values().filter(|p| p.is_favorite).count();
        
        // Perfil más usado
        let most_used_profile = profiles.values()
            .max_by_key(|p| p.use_count)
            .map(|p| p.id.clone());
        
        // Perfiles usados recientemente (últimos 10)
        let mut recently_used: Vec<_> = profiles.values()
            .filter(|p| p.last_used.is_some())
            .collect();
        recently_used.sort_by(|a, b| {
            b.last_used.unwrap_or(DateTime::<Utc>::MIN_UTC)
                .cmp(&a.last_used.unwrap_or(DateTime::<Utc>::MIN_UTC))
        });
        let recently_used: Vec<String> = recently_used
            .into_iter()
            .take(10)
            .map(|p| p.id.clone())
            .collect();
        
        // Distribución por tipo de BD
        let mut db_type_distribution = HashMap::new();
        for profile in profiles.values() {
            *db_type_distribution.entry(profile.db_type.clone()).or_insert(0) += 1;
        }
        
        // Uso de tags
        let mut tags_usage = HashMap::new();
        for profile in profiles.values() {
            for tag in &profile.tags {
                *tags_usage.entry(tag.clone()).or_insert(0) += 1;
            }
        }
        
        ProfileStats {
            total_profiles,
            total_groups,
            favorites_count,
            most_used_profile,
            recently_used,
            db_type_distribution,
            tags_usage,
        }
    }
    
    // =============================================================================
    // PERSISTENCIA
    // =============================================================================
    
    async fn ensure_storage_directory(&self) -> Result<(), ProfileError> {
        if !self.storage_path.exists() {
            fs::create_dir_all(&self.storage_path).await?;
        }
        Ok(())
    }
    
    async fn save_profiles(&self) -> Result<(), ProfileError> {
        let profiles = self.profiles.read().await;
        let profiles_path = self.storage_path.join("profiles.json");
        let json = serde_json::to_string_pretty(&*profiles)?;
        fs::write(profiles_path, json).await?;
        Ok(())
    }
    
    async fn load_profiles(&self) -> Result<(), ProfileError> {
        let profiles_path = self.storage_path.join("profiles.json");
        if profiles_path.exists() {
            let json = fs::read_to_string(profiles_path).await?;
            let loaded_profiles: HashMap<String, ConnectionProfile> = serde_json::from_str(&json)?;
            *self.profiles.write().await = loaded_profiles;
        }
        Ok(())
    }
    
    async fn save_groups(&self) -> Result<(), ProfileError> {
        let groups = self.groups.read().await;
        let groups_path = self.storage_path.join("groups.json");
        let json = serde_json::to_string_pretty(&*groups)?;
        fs::write(groups_path, json).await?;
        Ok(())
    }
    
    async fn load_groups(&self) -> Result<(), ProfileError> {
        let groups_path = self.storage_path.join("groups.json");
        if groups_path.exists() {
            let json = fs::read_to_string(groups_path).await?;
            let loaded_groups: HashMap<String, ConnectionGroup> = serde_json::from_str(&json)?;
            *self.groups.write().await = loaded_groups;
        }
        Ok(())
    }
    
    async fn save_config(&self) -> Result<(), ProfileError> {
        let config = self.config.read().await;
        let config_path = self.storage_path.join("config.json");
        let json = serde_json::to_string_pretty(&*config)?;
        fs::write(config_path, json).await?;
        Ok(())
    }
    
    async fn load_config(&self) -> Result<(), ProfileError> {
        let config_path = self.storage_path.join("config.json");
        if config_path.exists() {
            let json = fs::read_to_string(config_path).await?;
            let loaded_config: ProfilesConfig = serde_json::from_str(&json)?;
            *self.config.write().await = loaded_config;
        }
        Ok(())
    }
}
