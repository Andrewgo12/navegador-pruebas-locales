/**
 * Sistema de Sincronización - Navegador de Pruebas Locales
 * Backup y sincronización de datos del navegador
 */

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use chrono::{DateTime, Utc};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackupData {
    pub id: String,
    pub created_at: DateTime<Utc>,
    pub version: String,
    pub bookmarks: Vec<crate::browser::bookmarks::Bookmark>,
    pub history: Vec<crate::browser::history::HistoryEntry>,
    pub settings: crate::browser::settings::BrowserSettings,
    pub extensions: Vec<String>, // Extension IDs
    pub profiles: Vec<String>, // Profile IDs
    pub size_bytes: u64,
    pub checksum: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackupMetadata {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub created_at: DateTime<Utc>,
    pub file_path: PathBuf,
    pub size_bytes: u64,
    pub checksum: String,
    pub version: String,
    pub auto_backup: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SyncStatus {
    pub last_backup: Option<DateTime<Utc>>,
    pub last_restore: Option<DateTime<Utc>>,
    pub total_backups: usize,
    pub backup_size_total: u64,
    pub auto_backup_enabled: bool,
    pub next_auto_backup: Option<DateTime<Utc>>,
}

/// Manager de sincronización y backup
pub struct SyncManager {
    backups: HashMap<String, BackupMetadata>,
    backup_directory: PathBuf,
    auto_backup_enabled: bool,
    auto_backup_interval_hours: u32,
    max_backups: usize,
    compression_enabled: bool,
}

impl SyncManager {
    pub fn new(backup_directory: PathBuf, max_backups: usize) -> Self {
        Self {
            backups: HashMap::new(),
            backup_directory,
            auto_backup_enabled: true,
            auto_backup_interval_hours: 24,
            max_backups,
            compression_enabled: true,
        }
    }

    /// Crear backup completo
    pub async fn create_backup(
        &mut self,
        name: String,
        description: Option<String>,
        include_history: bool,
        include_settings: bool,
    ) -> Result<String, String> {
        let id = Uuid::new_v4().to_string();
        let now = Utc::now();

        // Recopilar datos para backup
        let backup_data = self.collect_backup_data(include_history, include_settings).await?;
        
        // Calcular checksum
        let content = serde_json::to_string(&backup_data)
            .map_err(|e| format!("Error serializando backup: {}", e))?;
        let checksum = self.calculate_checksum(&content);

        // Comprimir si está habilitado
        let final_content = if self.compression_enabled {
            self.compress_data(&content)?
        } else {
            content.into_bytes()
        };

        // Crear archivo de backup
        let filename = format!("backup_{}_{}.json{}", 
            now.format("%Y%m%d_%H%M%S"), 
            &id[..8],
            if self.compression_enabled { ".gz" } else { "" }
        );
        let file_path = self.backup_directory.join(&filename);

        // Crear directorio si no existe
        tokio::fs::create_dir_all(&self.backup_directory).await
            .map_err(|e| format!("Error creando directorio de backup: {}", e))?;

        // Escribir archivo
        tokio::fs::write(&file_path, &final_content).await
            .map_err(|e| format!("Error escribiendo backup: {}", e))?;

        // Crear metadata
        let metadata = BackupMetadata {
            id: id.clone(),
            name: name.clone(),
            description,
            created_at: now,
            file_path,
            size_bytes: final_content.len() as u64,
            checksum,
            version: env!("CARGO_PKG_VERSION").to_string(),
            auto_backup: false,
        };

        self.backups.insert(id.clone(), metadata);

        // Limpiar backups antiguos si excede el límite
        self.cleanup_old_backups().await?;

        log::info!("Backup creado: {} ({})", name, id);
        Ok(id)
    }

    /// Restaurar desde backup
    pub async fn restore_backup(&self, backup_id: &str, restore_options: RestoreOptions) -> Result<(), String> {
        let metadata = self.backups.get(backup_id)
            .ok_or("Backup no encontrado")?;

        // Leer archivo de backup
        let content = tokio::fs::read(&metadata.file_path).await
            .map_err(|e| format!("Error leyendo backup: {}", e))?;

        // Descomprimir si es necesario
        let json_content = if metadata.file_path.extension().and_then(|s| s.to_str()) == Some("gz") {
            self.decompress_data(&content)?
        } else {
            String::from_utf8(content)
                .map_err(|e| format!("Error decodificando backup: {}", e))?
        };

        // Verificar checksum
        let calculated_checksum = self.calculate_checksum(&json_content);
        if calculated_checksum != metadata.checksum {
            return Err("Checksum del backup no coincide - archivo corrupto".to_string());
        }

        // Deserializar datos
        let backup_data: BackupData = serde_json::from_str(&json_content)
            .map_err(|e| format!("Error parseando backup: {}", e))?;

        // Restaurar datos según opciones
        self.apply_backup_data(backup_data, restore_options).await?;

        log::info!("Backup restaurado: {}", backup_id);
        Ok(())
    }

    /// Obtener lista de backups
    pub fn get_backups(&self) -> Vec<&BackupMetadata> {
        let mut backups: Vec<&BackupMetadata> = self.backups.values().collect();
        backups.sort_by(|a, b| b.created_at.cmp(&a.created_at));
        backups
    }

    /// Eliminar backup
    pub async fn delete_backup(&mut self, backup_id: &str) -> Result<(), String> {
        if let Some(metadata) = self.backups.remove(backup_id) {
            // Eliminar archivo
            if metadata.file_path.exists() {
                tokio::fs::remove_file(&metadata.file_path).await
                    .map_err(|e| format!("Error eliminando archivo de backup: {}", e))?;
            }
            
            log::info!("Backup eliminado: {}", backup_id);
            Ok(())
        } else {
            Err("Backup no encontrado".to_string())
        }
    }

    /// Configurar auto-backup
    pub fn configure_auto_backup(&mut self, enabled: bool, interval_hours: u32) -> Result<(), String> {
        if interval_hours < 1 || interval_hours > 168 { // 1 hora a 1 semana
            return Err("Intervalo de auto-backup debe estar entre 1 y 168 horas".to_string());
        }

        self.auto_backup_enabled = enabled;
        self.auto_backup_interval_hours = interval_hours;

        log::info!("Auto-backup configurado: {} (cada {} horas)", enabled, interval_hours);
        Ok(())
    }

    /// Verificar si es necesario hacer auto-backup
    pub fn should_auto_backup(&self) -> bool {
        if !self.auto_backup_enabled {
            return false;
        }

        // Buscar el último auto-backup
        let last_auto_backup = self.backups
            .values()
            .filter(|b| b.auto_backup)
            .max_by_key(|b| b.created_at);

        if let Some(last_backup) = last_auto_backup {
            let hours_since = Utc::now()
                .signed_duration_since(last_backup.created_at)
                .num_hours();
            
            hours_since >= self.auto_backup_interval_hours as i64
        } else {
            true // Nunca se ha hecho auto-backup
        }
    }

    /// Ejecutar auto-backup
    pub async fn perform_auto_backup(&mut self) -> Result<String, String> {
        let name = format!("Auto-backup {}", Utc::now().format("%Y-%m-%d %H:%M"));
        let description = Some("Backup automático del navegador".to_string());
        
        let backup_id = self.create_backup(name, description, true, true).await?;
        
        // Marcar como auto-backup
        if let Some(metadata) = self.backups.get_mut(&backup_id) {
            metadata.auto_backup = true;
        }

        log::info!("Auto-backup completado: {}", backup_id);
        Ok(backup_id)
    }

    /// Obtener estado de sincronización
    pub fn get_sync_status(&self) -> SyncStatus {
        let last_backup = self.backups
            .values()
            .max_by_key(|b| b.created_at)
            .map(|b| b.created_at);

        let backup_size_total = self.backups
            .values()
            .map(|b| b.size_bytes)
            .sum();

        let next_auto_backup = if self.auto_backup_enabled {
            if let Some(last_auto) = self.backups.values().filter(|b| b.auto_backup).max_by_key(|b| b.created_at) {
                Some(last_auto.created_at + chrono::Duration::hours(self.auto_backup_interval_hours as i64))
            } else {
                Some(Utc::now() + chrono::Duration::hours(self.auto_backup_interval_hours as i64))
            }
        } else {
            None
        };

        SyncStatus {
            last_backup,
            last_restore: None, // TODO: Implementar tracking de restore
            total_backups: self.backups.len(),
            backup_size_total,
            auto_backup_enabled: self.auto_backup_enabled,
            next_auto_backup,
        }
    }

    // Métodos privados
    async fn collect_backup_data(&self, include_history: bool, include_settings: bool) -> Result<BackupData, String> {
        // En una implementación real, esto recopilaría datos de los managers
        // Por ahora, crear datos de ejemplo
        
        let backup_data = BackupData {
            id: Uuid::new_v4().to_string(),
            created_at: Utc::now(),
            version: env!("CARGO_PKG_VERSION").to_string(),
            bookmarks: Vec::new(), // TODO: Obtener de BookmarkManager
            history: if include_history { Vec::new() } else { Vec::new() }, // TODO: Obtener de HistoryManager
            settings: crate::browser::settings::BrowserSettings::default(), // TODO: Obtener de SettingsManager
            extensions: Vec::new(), // TODO: Obtener de ExtensionManager
            profiles: Vec::new(), // TODO: Obtener de ProfileManager
            size_bytes: 0,
            checksum: String::new(),
        };

        Ok(backup_data)
    }

    async fn apply_backup_data(&self, _backup_data: BackupData, _options: RestoreOptions) -> Result<(), String> {
        // TODO: Implementar restauración real
        log::info!("Aplicando datos de backup...");
        Ok(())
    }

    async fn cleanup_old_backups(&mut self) -> Result<(), String> {
        if self.backups.len() <= self.max_backups {
            return Ok(());
        }

        // Obtener backups ordenados por fecha (más antiguos primero)
        let mut backup_list: Vec<(String, BackupMetadata)> = self.backups.iter().map(|(k, v)| (k.clone(), v.clone())).collect();
        backup_list.sort_by(|a, b| a.1.created_at.cmp(&b.1.created_at));

        // Eliminar los más antiguos (excepto auto-backups recientes)
        let to_remove = backup_list.len() - self.max_backups;
        for (backup_id, metadata) in backup_list.into_iter().take(to_remove) {
            // No eliminar auto-backups de los últimos 7 días
            if metadata.auto_backup {
                let days_old = Utc::now().signed_duration_since(metadata.created_at).num_days();
                if days_old < 7 {
                    continue;
                }
            }

            // Eliminar archivo
            if metadata.file_path.exists() {
                tokio::fs::remove_file(&metadata.file_path).await
                    .map_err(|e| format!("Error eliminando backup antiguo: {}", e))?;
            }

            self.backups.remove(&backup_id);
            log::debug!("Backup antiguo eliminado: {}", backup_id);
        }

        Ok(())
    }

    fn calculate_checksum(&self, content: &str) -> String {
        use sha2::{Sha256, Digest};
        let mut hasher = Sha256::new();
        hasher.update(content.as_bytes());
        format!("{:x}", hasher.finalize())
    }

    fn compress_data(&self, data: &str) -> Result<Vec<u8>, String> {
        use flate2::write::GzEncoder;
        use flate2::Compression;
        use std::io::Write;

        let mut encoder = GzEncoder::new(Vec::new(), Compression::default());
        encoder.write_all(data.as_bytes())
            .map_err(|e| format!("Error comprimiendo datos: {}", e))?;
        
        encoder.finish()
            .map_err(|e| format!("Error finalizando compresión: {}", e))
    }

    fn decompress_data(&self, data: &[u8]) -> Result<String, String> {
        use flate2::read::GzDecoder;
        use std::io::Read;

        let mut decoder = GzDecoder::new(data);
        let mut decompressed = String::new();
        
        decoder.read_to_string(&mut decompressed)
            .map_err(|e| format!("Error descomprimiendo datos: {}", e))?;
        
        Ok(decompressed)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RestoreOptions {
    pub restore_bookmarks: bool,
    pub restore_history: bool,
    pub restore_settings: bool,
    pub restore_extensions: bool,
    pub restore_profiles: bool,
    pub merge_with_existing: bool,
}

impl Default for RestoreOptions {
    fn default() -> Self {
        Self {
            restore_bookmarks: true,
            restore_history: true,
            restore_settings: true,
            restore_extensions: false, // Por seguridad
            restore_profiles: true,
            merge_with_existing: true,
        }
    }
}

impl Default for SyncManager {
    fn default() -> Self {
        let backup_dir = dirs::data_dir()
            .unwrap_or_else(|| std::env::current_dir().unwrap())
            .join("Navegador Pruebas Locales")
            .join("backups");
        
        Self::new(backup_dir, 10) // Máximo 10 backups
    }
}
