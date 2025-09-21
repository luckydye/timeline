// Copyright 2019-2023 Tauri Programme within The Commons Conservancy
// SPDX-License-Identifier: Apache-2.0
// SPDX-License-Identifier: MIT

use serde::de::DeserializeOwned;
use tauri::{
    plugin::PluginApi,
    AppHandle, Runtime,
};

use crate::models::*;

pub fn init<R: Runtime, C: DeserializeOwned>(
    app: &AppHandle<R>,
    _api: PluginApi<R, C>,
) -> crate::Result<Geolocation<R>> {
    Ok(Geolocation(app.clone()))
}

/// Access to the geolocation APIs.
pub struct Geolocation<R: Runtime>(AppHandle<R>);

impl<R: Runtime> Geolocation<R> {
    pub fn get_current_position(
        &self,
        _options: Option<PositionOptions>,
    ) -> crate::Result<Position> {
        Ok(Position::default())
    }



    pub fn check_permissions(&self) -> crate::Result<PermissionStatus> {
        use tauri::plugin::PermissionState;
        Ok(PermissionStatus {
            location: PermissionState::Granted,
            coarse_location: PermissionState::Granted,
            background_location: PermissionState::Granted,
        })
    }

    pub fn request_permissions(
        &self,
        _permissions: Option<Vec<PermissionType>>,
    ) -> crate::Result<PermissionStatus> {
        use tauri::plugin::PermissionState;
        Ok(PermissionStatus {
            location: PermissionState::Granted,
            coarse_location: PermissionState::Granted,
            background_location: PermissionState::Granted,
        })
    }

    pub fn start_background_location(
        &self,
        _enable_high_accuracy: bool,
        _interval_ms: u64,
    ) -> crate::Result<()> {
        // Desktop background location not implemented - return Ok for compatibility
        Ok(())
    }

    pub fn stop_background_location(&self) -> crate::Result<()> {
        // Desktop background location not implemented - return Ok for compatibility
        Ok(())
    }

    pub fn is_background_location_running(&self) -> crate::Result<bool> {
        // Desktop background location not implemented
        Ok(false)
    }
}
