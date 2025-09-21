// Copyright 2019-2023 Tauri Programme within The Commons Conservancy
// SPDX-License-Identifier: Apache-2.0
// SPDX-License-Identifier: MIT

use tauri::{command, AppHandle, Runtime};

use crate::{GeolocationExt, PermissionStatus, PermissionType, Position, PositionOptions, Result};

#[command]
pub(crate) async fn get_current_position<R: Runtime>(
    app: AppHandle<R>,
    options: Option<PositionOptions>,
) -> Result<Position> {
    app.geolocation().get_current_position(options)
}



#[command]
pub(crate) async fn check_permissions<R: Runtime>(app: AppHandle<R>) -> Result<PermissionStatus> {
    app.geolocation().check_permissions()
}

#[command]
pub(crate) async fn request_permissions<R: Runtime>(
    app: AppHandle<R>,
    permissions: Option<Vec<PermissionType>>,
) -> Result<PermissionStatus> {
    app.geolocation().request_permissions(permissions)
}

#[command]
pub(crate) async fn start_background_location<R: Runtime>(
    app: AppHandle<R>,
    enable_high_accuracy: bool,
    interval_ms: u64,
) -> Result<()> {
    app.geolocation().start_background_location(enable_high_accuracy, interval_ms)
}

#[command]
pub(crate) async fn stop_background_location<R: Runtime>(
    app: AppHandle<R>,
) -> Result<()> {
    app.geolocation().stop_background_location()
}

#[derive(serde::Serialize)]
pub struct BackgroundLocationStatus {
    #[serde(rename = "isRunning")]
    pub is_running: bool,
}

#[command]
pub(crate) async fn is_background_location_running<R: Runtime>(
    app: AppHandle<R>,
) -> Result<BackgroundLocationStatus> {
    let is_running = app.geolocation().is_background_location_running()?;
    Ok(BackgroundLocationStatus { is_running })
}
