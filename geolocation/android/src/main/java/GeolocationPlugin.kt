// Copyright 2019-2023 Tauri Programme within The Commons Conservancy
// SPDX-License-Identifier: Apache-2.0
// SPDX-License-Identifier: MIT

package app.tauri.geolocation

import android.Manifest
import android.app.Activity
import android.location.Location
import android.os.Build
import android.webkit.WebView
import app.tauri.Logger
import app.tauri.PermissionState
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.Permission
import app.tauri.annotation.PermissionCallback
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Channel
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin

@InvokeArg
class PositionOptions {
  var enableHighAccuracy: Boolean = false
  var maximumAge: Long = 0
  var timeout: Long = 10000
}

@InvokeArg
class WatchArgs {
    var options: PositionOptions = PositionOptions()
    lateinit var channel: Channel
}

@InvokeArg
class ClearWatchArgs {
    var channelId: Long = 0
}

@InvokeArg
class StartBackgroundLocationArgs {
    var enableHighAccuracy: Boolean = false
    var intervalMs: Long = 10000
}

@InvokeArg
class StopBackgroundLocationArgs {
    // No parameters needed
}

// TODO: Plugin does not ask user to enable google location services (like gmaps does)

const val ALIAS_LOCATION: String = "location"
const val ALIAS_COARSE_LOCATION: String = "coarseLocation"
const val ALIAS_BACKGROUND_LOCATION: String = "backgroundLocation"

@TauriPlugin(
    permissions = [
        Permission(strings = [
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION,
            Manifest.permission.ACCESS_BACKGROUND_LOCATION
        ],
            alias = ALIAS_LOCATION
        ),
        Permission(strings = [
            Manifest.permission.ACCESS_COARSE_LOCATION,
            Manifest.permission.ACCESS_BACKGROUND_LOCATION
        ],
            alias = ALIAS_COARSE_LOCATION
        ),
        Permission(strings = [
            Manifest.permission.ACCESS_BACKGROUND_LOCATION,
            Manifest.permission.FOREGROUND_SERVICE,
            Manifest.permission.FOREGROUND_SERVICE_LOCATION
        ],
            alias = ALIAS_BACKGROUND_LOCATION
        )
    ]
)
class GeolocationPlugin(private val activity: Activity): Plugin(activity) {
    private lateinit var implementation: Geolocation
    private var watchers = hashMapOf<Long, Pair<Invoke, WatchArgs>>()

    override fun load(webView: WebView) {
        super.load(webView)
        implementation = Geolocation(activity.applicationContext)
    }

    override fun onPause() {
        super.onPause()
        // Clear all location updates on pause to avoid possible background location calls
        // implementation.clearLocationUpdates()
    }

    override fun onResume() {
        super.onResume()
        // resume watchers
        for ((watcher, args) in watchers.values) {
            startWatch(watcher, args)
        }
    }

    @Command
    override fun checkPermissions(invoke: Invoke) {
        if (implementation.isLocationServicesEnabled()) {
            super.checkPermissions(invoke)
        } else {
            invoke.reject("Location services are disabled.")
        }
    }

    @Command
    override fun requestPermissions(invoke: Invoke) {
        if (implementation.isLocationServicesEnabled()) {
            super.requestPermissions(invoke)
        } else {
            invoke.reject("Location services are disabled.")
        }
    }

    @Command
    fun getCurrentPosition(invoke: Invoke) {
        val args = invoke.parseArgs(PositionOptions::class.java)

        val location = implementation.getLastLocation(args.maximumAge)
        if (location != null) {
            invoke.resolve(convertLocation(location))
        } else {
            implementation.sendLocation(args.enableHighAccuracy,
                { loc -> invoke.resolve(convertLocation(loc)) },
                { error -> invoke.reject(error) })
        }
    }

    @PermissionCallback
    private fun positionPermissionCallback(invoke: Invoke) {
        val permissionsResultJSON = JSObject()
        permissionsResultJSON.put("location", getPermissionState(ALIAS_LOCATION))
        permissionsResultJSON.put("coarseLocation", getPermissionState(ALIAS_COARSE_LOCATION))
        permissionsResultJSON.put("backgroundLocation", getPermissionState(ALIAS_BACKGROUND_LOCATION))
        invoke.resolve(permissionsResultJSON)
    }

    @Command
    fun watchPosition(invoke: Invoke) {
        val args = invoke.parseArgs(WatchArgs::class.java)
        startWatch(invoke, args)
    }

    private fun startWatch(invoke: Invoke, args: WatchArgs) {
        implementation.requestLocationUpdates(
            args.options.enableHighAccuracy,
            args.options.timeout,
            { location -> args.channel.send(convertLocation(location)) },
            { error -> args.channel.sendObject(error) })

        watchers[args.channel.id] = Pair(invoke, args)
    }

    @Command
    fun clearWatch(invoke: Invoke) {
        val args = invoke.parseArgs(ClearWatchArgs::class.java)

        watchers.remove(args.channelId)

        if (watchers.isEmpty()) {
            implementation.clearLocationUpdates()
        }

        invoke.resolve()
    }

    @Command
    fun startBackgroundLocation(invoke: Invoke) {
        val args = invoke.parseArgs(StartBackgroundLocationArgs::class.java)

        // Check if we have the necessary permissions
        val backgroundPermission = getPermissionState(ALIAS_BACKGROUND_LOCATION)
        if (backgroundPermission != PermissionState.GRANTED) {
            invoke.reject("Background location permission not granted")
            return
        }

        try {
            // Start coordinated background location logging
            startCoordinatedLocationLogging(args, invoke)
        } catch (e: Exception) {
            invoke.reject("Failed to start background location: ${e.message}")
        }
    }

    private fun startCoordinatedLocationLogging(args: StartBackgroundLocationArgs, invoke: Invoke) {
        // First, start the Rust location logger for backend sync
        try {
            Logger.info("Starting coordinated location logging system")

            // Start Android foreground service for reliable location collection
            implementation.requestLocationUpdates(
                args.enableHighAccuracy,
                args.intervalMs,
                { location ->
                    // Location is automatically sent to backend by foreground service integration
                    Logger.info("Background location logged: ${location.latitude}, ${location.longitude}")
                },
                { error ->
                    Logger.error("Background location error: $error")
                }
            )

            Logger.info("Background location logging started successfully")
            invoke.resolve()

        } catch (e: Exception) {
            Logger.error("Failed to start coordinated location logging: ${e.message}")
            throw e
        }
    }

    @Command
    fun stopBackgroundLocation(invoke: Invoke) {
        try {
            // Stop the coordinated location logging system
            stopCoordinatedLocationLogging()
            invoke.resolve()
        } catch (e: Exception) {
            invoke.reject("Failed to stop background location: ${e.message}")
        }
    }

    private fun stopCoordinatedLocationLogging() {
        try {
            Logger.info("Stopping coordinated location logging system")

            // Stop Android foreground service and location updates
            implementation.clearLocationUpdates()

            Logger.info("Background location logging stopped successfully")

        } catch (e: Exception) {
            Logger.error("Failed to stop coordinated location logging: ${e.message}")
            throw e
        }
    }

    @Command
    fun isBackgroundLocationRunning(invoke: Invoke) {
        val isRunning = GeolocationForegroundService.isRunning()
        val ret = JSObject()
        ret.put("isRunning", isRunning)
        invoke.resolve(ret)
    }

    private fun convertLocation(location: Location): JSObject {
        val ret = JSObject()
        val coords = JSObject()

        coords.put("latitude", location.latitude)
        coords.put("longitude", location.longitude)
        coords.put("accuracy", location.accuracy)
        coords.put("altitude", location.altitude)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            coords.put("altitudeAccuracy", location.verticalAccuracyMeters)
        }
        coords.put("speed", location.speed)
        coords.put("heading", location.bearing)
        ret.put("timestamp", location.time)
        ret.put("coords", coords)

        return ret
    }
}
