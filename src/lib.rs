// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/

use std::sync::Arc;
use std::time::Duration;
use tokio::sync::{Mutex, RwLock};
use tokio::time::interval;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, Runtime, State};
use tauri_plugin_geolocation::{GeolocationExt, Position, PositionOptions};
use std::collections::HashMap;
use tauri_plugin_http::reqwest;
use tauri_plugin_notification::NotificationExt;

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
    /// HTTP server configuration for batch posting locations
    pub http_config: Option<HttpServerConfig>,
}

/// HTTP server configuration for posting locations
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HttpServerConfig {
    /// Server URL to post locations to (batch posting only)
    pub server_url: String,
    /// API key or token for authentication (optional)
    pub auth_token: Option<String>,
    /// Additional headers to include with requests
    pub headers: Option<HashMap<String, String>>,
    /// Timeout for HTTP requests in milliseconds
    pub request_timeout_ms: u64,
    /// Maximum batch size (number of positions per request)
    pub batch_size: usize,
    /// How often to send batched positions (in seconds)
    pub batch_interval_seconds: u64,
}

impl Default for LocationLoggerConfig {
    fn default() -> Self {
        Self {
            interval_seconds: 3, // Log every minute by default
            high_accuracy: true,
            timeout_ms: 15000,
            max_age_ms: 30000,
            min_accuracy_meters: 100.0, // Only accept positions accurate to within 100 meters
            http_config: Some(HttpServerConfig::default()),
            // http_config: None
        }
    }
}

impl Default for HttpServerConfig {
    fn default() -> Self {
        Self {
            server_url: "https://api.luckydye.de/api/location".to_string(),
            auth_token: None,
            headers: None,
            request_timeout_ms: 10000, // 10 seconds
            batch_size: 10,
            batch_interval_seconds: 3,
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
    pub http_client: Arc<reqwest::Client>,
    pub pending_posts: Arc<Mutex<Vec<LoggedPosition>>>,
    pub batch_shutdown_tx: Arc<Mutex<Option<tokio::sync::oneshot::Sender<()>>>>,
    pub auth_token: Arc<RwLock<Option<String>>>,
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
            http_client: Arc::new(reqwest::Client::new()),
            pending_posts: Arc::new(Mutex::new(Vec::new())),
            batch_shutdown_tx: Arc::new(Mutex::new(None)),
            auth_token: Arc::new(RwLock::new(None)),
        }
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

        // Start HTTP batch posting if configured
        if config.http_config.is_some() {
            self.start_http_batch_posting(config.clone()).await?;
        }

        // Spawn the background logging task
        tokio::spawn(async move {
            log::info!("Starting background location logging with session ID: {}", session_id);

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

        // Send shutdown signal for main logging
        if let Some(shutdown_tx) = self.shutdown_tx.lock().await.take() {
            let _ = shutdown_tx.send(()); // Ignore if receiver is dropped
        }

        // Send shutdown signal for batch posting
        if let Some(batch_shutdown_tx) = self.batch_shutdown_tx.lock().await.take() {
            let _ = batch_shutdown_tx.send(()); // Ignore if receiver is dropped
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

                // app.notification()
                //     .builder()
                //     .title("Position")
                //     .body(format!("Pos: {}, {}", position.clone().coords.longitude, position.clone().coords.latitude))
                //     .show()
                //     .unwrap();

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

    /// Get count of positions pending HTTP post
    pub async fn get_pending_posts_count(&self) -> usize {
        self.pending_posts.lock().await.len()
    }

    /// Clear all pending HTTP posts (important for batch posting management)
    pub async fn clear_pending_posts(&self) -> usize {
        let mut pending = self.pending_posts.lock().await;
        let count = pending.len();
        pending.clear();
        count
    }

    /// Start HTTP batch posting task (batch posting is the only posting method)
    async fn start_http_batch_posting(&self, config: LocationLoggerConfig) -> Result<(), String> {
        let http_config = config.http_config.as_ref().ok_or("No HTTP config provided")?;

        let (batch_shutdown_tx, mut batch_shutdown_rx) = tokio::sync::oneshot::channel::<()>();
        *self.batch_shutdown_tx.lock().await = Some(batch_shutdown_tx);

        let positions = Arc::clone(&self.positions);
        let pending_posts = Arc::clone(&self.pending_posts);
        let http_client = Arc::clone(&self.http_client);
        let auth_token = Arc::clone(&self.auth_token);
        let http_config = http_config.clone();

        tokio::spawn(async move {
            log::info!("Starting HTTP batch posting task");

            let mut interval_timer = interval(Duration::from_secs(http_config.batch_interval_seconds));

            loop {
                tokio::select! {
                    _ = &mut batch_shutdown_rx => {
                        log::info!("HTTP batch posting shutdown requested");
                        break;
                    }
                    _ = interval_timer.tick() => {
                        if let Err(e) = Self::send_batch_positions(
                            &positions,
                            &pending_posts,
                            &http_client,
                            &auth_token,
                            &http_config
                        ).await {
                            log::error!("Failed to send batch positions: {}", e);
                        }
                    }
                }
            }

            log::info!("HTTP batch posting stopped");
        });

        Ok(())
    }

    /// Send batched positions to HTTP server
    async fn send_batch_positions(
        positions: &Arc<Mutex<Vec<LoggedPosition>>>,
        pending_posts: &Arc<Mutex<Vec<LoggedPosition>>>,
        http_client: &reqwest::Client,
        auth_token: &Arc<RwLock<Option<String>>>,
        http_config: &HttpServerConfig,
    ) -> Result<(), String> {
        // Get positions to send (up to batch_size from pending + new positions)
        let mut positions_to_send = Vec::new();

        // Add pending positions first
        {
            let mut pending = pending_posts.lock().await;
            positions_to_send.extend(pending.drain(..));
        }

        // Add new positions up to batch size
        {
            let mut positions_vec = positions.lock().await;
            let take_count = std::cmp::min(
                http_config.batch_size.saturating_sub(positions_to_send.len()),
                positions_vec.len()
            );

            if take_count > 0 {
                let new_positions: Vec<_> = positions_vec.drain(0..take_count).collect();
                positions_to_send.extend(new_positions);
            }
        }

        if positions_to_send.is_empty() {
            return Ok(()); // Nothing to send
        }

        // Extract latest position for URL parameters (use the most recent one)
        let latest_position = &positions_to_send[positions_to_send.len() - 1];
        let lat = latest_position.position.coords.latitude;
        let lng = latest_position.position.coords.longitude;
        let accuracy = latest_position.position.coords.accuracy;
        let altitude = latest_position.position.coords.altitude.unwrap_or(0.0);

        // Build URL with lat/lng parameters
        let url_with_params = format!(
            "{}?lat={:.6}&lng={:.6}&accuracy={:.2}&altitude={:.2}",
            http_config.server_url, lat, lng, accuracy, altitude
        );

        // Prepare HTTP request
        let json_body = serde_json::to_string(&positions_to_send)
            .map_err(|e| format!("Failed to serialize positions: {}", e))?;

        let mut request_builder = http_client
            .post(&url_with_params)
            .timeout(Duration::from_millis(http_config.request_timeout_ms))
            .header("Content-Type", "application/json")
            .body(json_body);

        // Add authentication from stored token (prioritize over config token)
        let token_guard = auth_token.read().await;
        if let Some(token) = token_guard.as_ref() {
            request_builder = request_builder.bearer_auth(token);
        } else if let Some(config_token) = &http_config.auth_token {
            request_builder = request_builder.bearer_auth(config_token);
        }

        // Add custom headers if provided
        if let Some(headers) = &http_config.headers {
            for (key, value) in headers {
                request_builder = request_builder.header(key, value);
            }
        }

        // Send the request
        match request_builder.send().await {
            Ok(response) => {
                if response.status().is_success() {
                    log::info!(
                        "Successfully posted {} positions to server (status: {})",
                        positions_to_send.len(),
                        response.status()
                    );
                    Ok(())
                } else {
                    let error_msg = format!(
                        "Server returned error status {}: {}",
                        response.status(),
                        response.text().await.unwrap_or_default()
                    );
                    log::error!("{}", error_msg);

                    // Add positions back to pending queue for retry
                    pending_posts.lock().await.extend(positions_to_send);

                    Err(error_msg)
                }
            }
            Err(e) => {
                let error_msg = format!("Failed to send HTTP request: {}", e);
                log::error!("{}", error_msg);

                // Add positions back to pending queue for retry
                pending_posts.lock().await.extend(positions_to_send);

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

    /// Set authentication token for HTTP requests
    pub async fn set_auth_token(&self, token: Option<String>) -> Result<(), String> {
        let mut token_guard = self.auth_token.write().await;
        *token_guard = token;
        log::info!("Authentication token updated for location logging");
        Ok(())
    }

    /// Get current authentication token
    pub async fn get_auth_token(&self) -> Option<String> {
        self.auth_token.read().await.clone()
    }
}

// Tauri commands for controlling the location logger

#[tauri::command]
async fn get_logged_positions(logger: State<'_, LocationLogger>) -> Result<Vec<LoggedPosition>, String> {
    Ok(logger.get_positions().await)
}

async fn initialize_location_logger(
    logger: LocationLogger,
    app: AppHandle,
) -> Result<(), String> {
    log::info!("Auto-starting location logging");
    let default_config = LocationLoggerConfig::default();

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

#[tauri::command]
async fn set_auth_token(logger: State<'_, LocationLogger>, token: Option<String>) -> Result<(), String> {
    logger.set_auth_token(token).await
}

#[tauri::command]
async fn get_auth_token(logger: State<'_, LocationLogger>) -> Result<Option<String>, String> {
    Ok(logger.get_auth_token().await)
}

#[tauri::command]
async fn start_location_logging(
    logger: State<'_, LocationLogger>,
    app: AppHandle,
    config: Option<LocationLoggerConfig>,
    auth_token: Option<String>,
) -> Result<(), String> {
    // Set auth token if provided
    if let Some(token) = auth_token {
        logger.set_auth_token(Some(token)).await?;
    }

    let config = config.unwrap_or_default();
    logger.start_logging(app, config).await
}

#[tauri::command]
async fn stop_location_logging(logger: State<'_, LocationLogger>) -> Result<(), String> {
    logger.stop_logging().await
}

#[tauri::command]
async fn get_location_logger_status(logger: State<'_, LocationLogger>) -> Result<LocationLoggerStatus, String> {
    Ok(logger.get_status().await)
}

#[tauri::command]
async fn clear_logged_positions(logger: State<'_, LocationLogger>) -> Result<usize, String> {
    Ok(logger.clear_positions().await)
}

#[tauri::command]
async fn export_positions_json(logger: State<'_, LocationLogger>) -> Result<String, String> {
    logger.export_positions_json().await
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Initialize logging
    env_logger::init();

    let logger = LocationLogger::new();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_geolocation::init())
        .plugin(tauri_plugin_notification::init())
        .manage(logger)
        .invoke_handler(tauri::generate_handler![
            get_logged_positions,
            get_current_position,
            set_auth_token,
            get_auth_token,
            start_location_logging,
            stop_location_logging,
            get_location_logger_status,
            clear_logged_positions,
            export_positions_json,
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
