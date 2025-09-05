// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/

use std::sync::Arc;
use std::time::Duration;
use tokio::sync::{Mutex, RwLock};
use tokio::time::interval;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, Runtime, State};
use tauri_plugin_geolocation::{GeolocationExt, Position, PositionOptions};

/// Represents a logged position with timestamp and metadata
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LoggedPosition {
    pub timestamp: DateTime<Utc>,
    pub position: Position,
    pub accuracy: f64,
    pub session_id: String,
}

/// Configuration for the location logger
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LocationLoggerConfig {
    /// Interval between location updates in seconds
    pub interval_seconds: u64,
    /// Whether to enable high accuracy GPS
    pub high_accuracy: bool,
    /// Timeout for each location request in milliseconds
    pub timeout_ms: u32,
    /// Maximum age of cached position in milliseconds
    pub max_age_ms: u32,
    /// Minimum accuracy threshold in meters (positions less accurate will be ignored)
    pub min_accuracy_meters: f64,
}

impl Default for LocationLoggerConfig {
    fn default() -> Self {
        Self {
            interval_seconds: 60, // Log every minute by default
            high_accuracy: true,
            timeout_ms: 15000,
            max_age_ms: 30000,
            min_accuracy_meters: 100.0, // Only accept positions accurate to within 100 meters
        }
    }
}

/// Status of the background location logger
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LocationLoggerStatus {
    pub is_running: bool,
    pub session_id: Option<String>,
    pub last_log_time: Option<DateTime<Utc>>,
    pub total_positions_logged: u32,
    pub config: LocationLoggerConfig,
}

/// Manages background location logging
#[derive(Clone)]
pub struct LocationLogger {
    pub status: Arc<RwLock<LocationLoggerStatus>>,
    pub positions: Arc<Mutex<Vec<LoggedPosition>>>,
    pub shutdown_tx: Arc<Mutex<Option<tokio::sync::oneshot::Sender<()>>>>,
    pub app_handle: Arc<Mutex<Option<AppHandle>>>,
    pub is_initialized: Arc<std::sync::atomic::AtomicBool>,
}

impl LocationLogger {
    pub fn new() -> Self {
        Self {
            status: Arc::new(RwLock::new(LocationLoggerStatus {
                is_running: false,
                session_id: None,
                last_log_time: None,
                total_positions_logged: 0,
                config: LocationLoggerConfig::default(),
            })),
            positions: Arc::new(Mutex::new(Vec::new())),
            shutdown_tx: Arc::new(Mutex::new(None)),
            app_handle: Arc::new(Mutex::new(None)),
            is_initialized: Arc::new(std::sync::atomic::AtomicBool::new(false)),
        }
    }

    /// Initialize the logger with app handle and check for auto-start
    pub async fn initialize<R: Runtime>(&self, app: AppHandle<R>) -> Result<(), String> {
        // Store app handle for later use (we'll store the untyped version)
        // *self.app_handle.lock().await = Some(app.clone());

        // Mark as initialized
        self.is_initialized.store(true, std::sync::atomic::Ordering::SeqCst);

        // Check if this is first startup and auto-start is enabled
        if self.should_auto_start(&app).await {
            log::info!("Auto-starting location logging on first startup");
            let default_config = LocationLoggerConfig {
                interval_seconds: 300, // 5 minutes for battery efficiency
                high_accuracy: false,  // Use network location for better battery
                timeout_ms: 20000,
                max_age_ms: 60000,
                min_accuracy_meters: 200.0,
            };

            if let Err(e) = self.start_logging(app, default_config).await {
                log::error!("Failed to auto-start location logging: {}", e);
            }
        }

        Ok(())
    }

    /// Check if location logging should auto-start
    async fn should_auto_start<R: Runtime>(&self, app: &AppHandle<R>) -> bool {
        // Check if auto-start is enabled in preferences
        match self.get_auto_start_preference(app).await {
            Ok(enabled) if enabled => {
                log::info!("Auto-start is enabled in preferences");
                true
            },
            Ok(_) => {
                log::info!("Auto-start is disabled in preferences");
                false
            },
            Err(_) => {
                // If no preference exists, this might be first run
                // Enable auto-start by default and save preference
                log::info!("No auto-start preference found, enabling by default");
                if let Err(e) = self.set_auto_start_preference(app, true).await {
                    log::error!("Failed to set auto-start preference: {}", e);
                }
                true
            }
        }
    }

    /// Get auto-start preference from app data
    async fn get_auto_start_preference<R: Runtime>(&self, app: &AppHandle<R>) -> Result<bool, String> {
        let app_data_dir = app.path().app_data_dir()
            .map_err(|e| format!("Failed to get app data dir: {}", e))?;

        let config_path = app_data_dir.join("location_logger_config.json");

        if !config_path.exists() {
            return Err("Config file does not exist".to_string());
        }

        let config_content = std::fs::read_to_string(&config_path)
            .map_err(|e| format!("Failed to read config file: {}", e))?;

        let config: serde_json::Value = serde_json::from_str(&config_content)
            .map_err(|e| format!("Failed to parse config: {}", e))?;

        Ok(config.get("auto_start").and_then(|v| v.as_bool()).unwrap_or(false))
    }

    /// Set auto-start preference in app data
    async fn set_auto_start_preference<R: Runtime>(&self, app: &AppHandle<R>, enabled: bool) -> Result<(), String> {
        let app_data_dir = app.path().app_data_dir()
            .map_err(|e| format!("Failed to get app data dir: {}", e))?;

        // Create app data directory if it doesn't exist
        std::fs::create_dir_all(&app_data_dir)
            .map_err(|e| format!("Failed to create app data dir: {}", e))?;

        let config_path = app_data_dir.join("location_logger_config.json");

        // Read existing config or create new one
        let mut config = if config_path.exists() {
            let content = std::fs::read_to_string(&config_path)
                .map_err(|e| format!("Failed to read config: {}", e))?;
            serde_json::from_str(&content).unwrap_or_else(|_| serde_json::json!({}))
        } else {
            serde_json::json!({})
        };

        // Update auto_start setting
        config["auto_start"] = serde_json::Value::Bool(enabled);
        config["last_updated"] = serde_json::Value::String(chrono::Utc::now().to_rfc3339());

        // Write config back to file
        let config_content = serde_json::to_string_pretty(&config)
            .map_err(|e| format!("Failed to serialize config: {}", e))?;

        std::fs::write(&config_path, config_content)
            .map_err(|e| format!("Failed to write config: {}", e))?;

        log::info!("Updated auto-start preference to: {}", enabled);
        Ok(())
    }

    /// Start background location logging
    pub async fn start_logging<R: Runtime>(&self, app: AppHandle<R>, config: LocationLoggerConfig) -> Result<(), String> {
        let mut status = self.status.write().await;

        if status.is_running {
            return Err("Location logging is already running".to_string());
        }

        // Generate a new session ID
        let session_id = format!("session_{}", chrono::Utc::now().timestamp());

        // Create shutdown channel
        let (shutdown_tx, mut shutdown_rx) = tokio::sync::oneshot::channel::<()>();
        *self.shutdown_tx.lock().await = Some(shutdown_tx);

        // Update status
        status.is_running = true;
        status.session_id = Some(session_id.clone());
        status.config = config.clone();
        drop(status); // Release the lock

        // Clone necessary data for the background task
        let logger_status = Arc::clone(&self.status);
        let logger_positions = Arc::clone(&self.positions);

        // Spawn the background logging task
        tokio::spawn(async move {
            log::error!("Starting background location logging with session ID: {}", session_id);

            let mut interval_timer = interval(Duration::from_secs(config.interval_seconds));

            loop {
                tokio::select! {
                    // Check for shutdown signal
                    _ = &mut shutdown_rx => {
                        log::info!("Location logging shutdown requested");
                        break;
                    }
                    // Execute on interval
                    _ = interval_timer.tick() => {
                        if let Err(e) = Self::log_single_position(
                            &app,
                            &session_id,
                            &config,
                            &logger_status,
                            &logger_positions
                        ).await {
                            log::error!("Failed to log position: {}", e);
                        }
                    }
                }
            }

            // Update status when shutting down
            let mut status = logger_status.write().await;
            status.is_running = false;
            status.session_id = None;
            log::info!("Background location logging stopped");
        });

        Ok(())
    }

    /// Stop background location logging
    pub async fn stop_logging(&self) -> Result<(), String> {
        let mut status = self.status.write().await;

        if !status.is_running {
            return Err("Location logging is not running".to_string());
        }

        // Send shutdown signal
        if let Some(shutdown_tx) = self.shutdown_tx.lock().await.take() {
            let _ = shutdown_tx.send(()); // Ignore if receiver is dropped
        }

        status.is_running = false;
        status.session_id = None;

        Ok(())
    }

    /// Log a single position
    async fn log_single_position<R: Runtime>(
        app: &AppHandle<R>,
        session_id: &str,
        config: &LocationLoggerConfig,
        status: &Arc<RwLock<LocationLoggerStatus>>,
        positions: &Arc<Mutex<Vec<LoggedPosition>>>,
    ) -> Result<(), String> {
        // Create position options
        let options = Some(PositionOptions {
            enable_high_accuracy: config.high_accuracy,
            timeout: config.timeout_ms,
            maximum_age: config.max_age_ms,
        });

        // Get current position
        match app.geolocation().get_current_position(options) {
            Ok(position) => {
                // Check if the position meets our accuracy requirements
                if position.coords.accuracy > config.min_accuracy_meters {
                    log::warn!(
                        "Position accuracy ({:.1}m) exceeds threshold ({:.1}m), skipping",
                        position.coords.accuracy,
                        config.min_accuracy_meters
                    );
                    return Ok(());
                }

                let logged_position = LoggedPosition {
                    timestamp: Utc::now(),
                    position: position.clone(),
                    accuracy: position.coords.accuracy,
                    session_id: session_id.to_string(),
                };

                // Store the position
                positions.lock().await.push(logged_position.clone());

                // Update status
                let mut status_guard = status.write().await;
                status_guard.last_log_time = Some(logged_position.timestamp);
                status_guard.total_positions_logged += 1;
                drop(status_guard);

                log::info!(
                    "Logged position: lat={:.6}, lon={:.6}, accuracy={:.1}m, session={}",
                    position.coords.latitude,
                    position.coords.longitude,
                    position.coords.accuracy,
                    session_id
                );

                Ok(())
            }
            Err(e) => {
                let error_msg = format!("Failed to get current position: {}", e);
                log::error!("{}", error_msg);
                Err(error_msg)
            }
        }
    }

    /// Get current status
    pub async fn get_status(&self) -> LocationLoggerStatus {
        self.status.read().await.clone()
    }

    /// Get all logged positions
    pub async fn get_positions(&self) -> Vec<LoggedPosition> {
        self.positions.lock().await.clone()
    }

    /// Get positions from a specific session
    pub async fn get_positions_by_session(&self, session_id: &str) -> Vec<LoggedPosition> {
        self.positions
            .lock()
            .await
            .iter()
            .filter(|pos| pos.session_id == session_id)
            .cloned()
            .collect()
    }

    /// Clear all logged positions
    pub async fn clear_positions(&self) -> usize {
        let mut positions = self.positions.lock().await;
        let count = positions.len();
        positions.clear();
        count
    }

    /// Export positions as JSON
    pub async fn export_positions_json(&self) -> Result<String, String> {
        let positions = self.get_positions().await;
        serde_json::to_string_pretty(&positions)
            .map_err(|e| format!("Failed to serialize positions: {}", e))
    }

    /// Get auto-start preference (simplified - we'll use a different approach)
    pub async fn get_auto_start_enabled(&self) -> Result<bool, String> {
        // For now, return false - this will be handled by the tauri command directly
        Ok(false)
    }

    /// Set auto-start preference (simplified - we'll use a different approach)
    pub async fn set_auto_start_enabled(&self, _enabled: bool) -> Result<(), String> {
        // For now, do nothing - this will be handled by the tauri command directly
        Ok(())
    }
}

// Tauri commands for controlling the location logger

#[tauri::command]
async fn start_location_logging(
    logger: State<'_, LocationLogger>,
    app: AppHandle,
    config: Option<LocationLoggerConfig>,
) -> Result<LocationLoggerStatus, String> {
    let config = config.unwrap_or_default();

    // Check permissions first
    match app.geolocation().check_permissions() {
        Ok(permissions) => {
            if permissions.location != tauri::plugin::PermissionState::Granted {
                // Try to request permissions
                match app.geolocation().request_permissions(None) {
                    Ok(new_permissions) => {
                        if new_permissions.location != tauri::plugin::PermissionState::Granted {
                            return Err("Location permission not granted".to_string());
                        }
                    }
                    Err(e) => return Err(format!("Failed to request permissions: {}", e)),
                }
            }
        }
        Err(e) => return Err(format!("Failed to check permissions: {}", e)),
    }

    logger.start_logging(app, config).await?;
    Ok(logger.get_status().await)
}

#[tauri::command]
async fn stop_location_logging(logger: State<'_, LocationLogger>) -> Result<LocationLoggerStatus, String> {
    logger.stop_logging().await?;
    Ok(logger.get_status().await)
}

#[tauri::command]
async fn get_location_logger_status(logger: State<'_, LocationLogger>) -> Result<LocationLoggerStatus, String> {
    Ok(logger.get_status().await)
}

#[tauri::command]
async fn get_logged_positions(logger: State<'_, LocationLogger>) -> Result<Vec<LoggedPosition>, String> {
    Ok(logger.get_positions().await)
}

#[tauri::command]
async fn get_positions_by_session(
    logger: State<'_, LocationLogger>,
    session_id: String,
) -> Result<Vec<LoggedPosition>, String> {
    Ok(logger.get_positions_by_session(&session_id).await)
}

#[tauri::command]
async fn clear_logged_positions(logger: State<'_, LocationLogger>) -> Result<usize, String> {
    Ok(logger.clear_positions().await)
}

#[tauri::command]
async fn export_positions_json(logger: State<'_, LocationLogger>) -> Result<String, String> {
    logger.export_positions_json().await
}

#[tauri::command]
async fn get_auto_start_enabled(app: AppHandle) -> Result<bool, String> {
    let app_data_dir = app.path().app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {}", e))?;

    let config_path = app_data_dir.join("location_logger_config.json");

    if !config_path.exists() {
        return Ok(false);
    }

    let config_content = std::fs::read_to_string(&config_path)
        .map_err(|e| format!("Failed to read config file: {}", e))?;

    let config: serde_json::Value = serde_json::from_str(&config_content)
        .map_err(|e| format!("Failed to parse config: {}", e))?;

    Ok(config.get("auto_start").and_then(|v| v.as_bool()).unwrap_or(false))
}

#[tauri::command]
async fn set_auto_start_enabled(
    app: AppHandle,
    enabled: bool,
) -> Result<(), String> {
    let app_data_dir = app.path().app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {}", e))?;

    std::fs::create_dir_all(&app_data_dir)
        .map_err(|e| format!("Failed to create app data dir: {}", e))?;

    let config_path = app_data_dir.join("location_logger_config.json");

    let mut config = if config_path.exists() {
        let content = std::fs::read_to_string(&config_path)
            .map_err(|e| format!("Failed to read config: {}", e))?;
        serde_json::from_str(&content).unwrap_or_else(|_| serde_json::json!({}))
    } else {
        serde_json::json!({})
    };

    config["auto_start"] = serde_json::Value::Bool(enabled);
    config["last_updated"] = serde_json::Value::String(chrono::Utc::now().to_rfc3339());

    let config_content = serde_json::to_string_pretty(&config)
        .map_err(|e| format!("Failed to serialize config: {}", e))?;

    std::fs::write(&config_path, config_content)
        .map_err(|e| format!("Failed to write config: {}", e))?;

    Ok(())
}

async fn initialize_location_logger(
    logger: LocationLogger,
    app: AppHandle,
) -> Result<(), String> {
  log::info!("Auto-starting location logging");
  let default_config = LocationLoggerConfig {
      interval_seconds: 1,
      high_accuracy: true,
      timeout_ms: 20000,
      max_age_ms: 60000,
      min_accuracy_meters: 200.0,
  };

  if let Err(e) = logger.start_logging(app, default_config).await {
      log::error!("Failed to auto-start location logging: {}", e);
  }

  Ok(())
}

#[tauri::command]
async fn get_current_position(app: AppHandle) -> Result<Position, String> {
    let options = Some(PositionOptions {
        enable_high_accuracy: true,
        timeout: 15000,
        maximum_age: 30000,
    });

    app.geolocation()
        .get_current_position(options)
        .map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Initialize logging
    env_logger::init();

    let logger = LocationLogger::new();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_geolocation::init())
        .manage(logger)
        .invoke_handler(tauri::generate_handler![
            start_location_logging,
            stop_location_logging,
            get_location_logger_status,
            get_logged_positions,
            get_positions_by_session,
            clear_logged_positions,
            export_positions_json,
            get_current_position,
            get_auto_start_enabled,
            set_auto_start_enabled
        ])
        .setup(|app| {
            // Initialize the location logger with auto-start check
            let app_handle = app.handle().clone();
            let logger_state = app.state::<LocationLogger>();
            let logger = logger_state.inner().clone();

            tauri::async_runtime::spawn(async move {
                if let Err(e) = initialize_location_logger(logger, app_handle).await {
                    log::error!("Failed to initialize location logger: {}", e);
                }
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
