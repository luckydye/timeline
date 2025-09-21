// Copyright 2019-2023 Tauri Programme within The Commons Conservancy
// SPDX-License-Identifier: Apache-2.0
// SPDX-License-Identifier: MIT

package app.tauri.geolocation

import android.annotation.SuppressLint
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.location.Location
import android.location.LocationManager
import android.os.IBinder
import android.os.SystemClock
import androidx.core.location.LocationManagerCompat
import app.tauri.Logger
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority


public class Geolocation(private val context: Context) {
    private var fusedLocationClient: FusedLocationProviderClient? = null
    private var locationCallback: LocationCallback? = null
    private var foregroundService: GeolocationForegroundService? = null
    private var serviceBound = false

    private val serviceConnection = object : ServiceConnection {
        override fun onServiceConnected(name: ComponentName?, service: IBinder?) {
            val binder = service as GeolocationForegroundService.GeolocationBinder
            foregroundService = binder.getService()
            serviceBound = true
        }

        override fun onServiceDisconnected(name: ComponentName?) {
            foregroundService = null
            serviceBound = false
        }
    }


    fun isLocationServicesEnabled(): Boolean {
        val lm = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
        return LocationManagerCompat.isLocationEnabled(lm)
    }

    @SuppressWarnings("MissingPermission")
    fun sendLocation(enableHighAccuracy: Boolean, successCallback: (location: Location) -> Unit, errorCallback: (error: String) -> Unit) {
        val resultCode = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context);
        if (resultCode == ConnectionResult.SUCCESS) {
            val lm = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager

            if (this.isLocationServicesEnabled()) {
                var networkEnabled = false

                try {
                    networkEnabled = lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
                } catch (_: Exception) {
                    Logger.error("isProviderEnabled failed")
                }

                val lowPrio = if (networkEnabled) Priority.PRIORITY_BALANCED_POWER_ACCURACY else Priority.PRIORITY_LOW_POWER
                val prio = if (enableHighAccuracy) Priority.PRIORITY_HIGH_ACCURACY else lowPrio

                Logger.error(prio.toString())

                LocationServices
                    .getFusedLocationProviderClient(context)
                    .getCurrentLocation(prio, null)
                    .addOnFailureListener { e -> e.message?.let { errorCallback(it) } }
                    .addOnSuccessListener { location ->
                        if (location == null) {
                            errorCallback("Location unavailable.")
                        } else {
                            successCallback(location)
                        }
                    }
            } else {
                errorCallback("Location disabled.")
            }
        } else {
            errorCallback("Google Play Services unavailable.")
        }
    }

    @SuppressLint("MissingPermission")
    fun requestLocationUpdates(enableHighAccuracy: Boolean, timeout: Long, successCallback: (location: Location) -> Unit, errorCallback: (error: String) -> Unit) {
        val resultCode = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context);
        if (resultCode == ConnectionResult.SUCCESS) {
            if (!this.isLocationServicesEnabled()) {
                errorCallback("Location disabled.")
                return
            }

            // Start foreground service for background location
            startForegroundService(enableHighAccuracy, successCallback, errorCallback)
        } else {
            errorCallback("Google Play Services not available.")
        }
    }

    private fun startForegroundService(enableHighAccuracy: Boolean, successCallback: (location: Location) -> Unit, errorCallback: (error: String) -> Unit) {
        if (!serviceBound) {
            val serviceIntent = Intent(context, GeolocationForegroundService::class.java).apply {
                action = GeolocationForegroundService.ACTION_START
            }

            context.startForegroundService(serviceIntent)
            context.bindService(serviceIntent, serviceConnection, Context.BIND_AUTO_CREATE)

            // Also start the Rust location logger for backend sync
            startRustLocationLogger()

            // Wait a bit for service to connect, then set up callbacks
            android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({
                setupServiceCallbacks(enableHighAccuracy, successCallback, errorCallback)
            }, 100)
        } else {
            setupServiceCallbacks(enableHighAccuracy, successCallback, errorCallback)
        }
    }

    private fun setupServiceCallbacks(enableHighAccuracy: Boolean, successCallback: (location: Location) -> Unit, errorCallback: (error: String) -> Unit) {
        foregroundService?.let { service ->
            service.setLocationUpdateListener { location ->
                // Location is already being logged by the foreground service
                // Just call the plugin callback
                successCallback(location)
            }
            service.setLocationErrorListener { error ->
                errorCallback(error)
            }
            service.startLocationUpdates(enableHighAccuracy)
        } ?: run {
            // Fallback to regular location updates if service isn't available
            requestRegularLocationUpdates(enableHighAccuracy, successCallback, errorCallback)
        }
    }

    @SuppressLint("MissingPermission")
    private fun requestRegularLocationUpdates(enableHighAccuracy: Boolean, successCallback: (location: Location) -> Unit, errorCallback: (error: String) -> Unit) {
        clearLocationUpdates()
        fusedLocationClient = LocationServices.getFusedLocationProviderClient(context)

        val lm = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
        var networkEnabled = false

        try {
            networkEnabled = lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
        } catch (_: Exception) {
            Logger.error("isProviderEnabled failed")
        }

        val lowPrio = if (networkEnabled) Priority.PRIORITY_BALANCED_POWER_ACCURACY else Priority.PRIORITY_LOW_POWER
        val prio = if (enableHighAccuracy) Priority.PRIORITY_HIGH_ACCURACY else lowPrio

        val locationRequest = LocationRequest.Builder(10000)
            .setMaxUpdateDelayMillis(60000)
            .setMinUpdateIntervalMillis(5000)
            .setPriority(prio)
            .build()

        locationCallback = object : LocationCallback() {
            override fun onLocationResult(locationResult: LocationResult) {
                val lastLocation = locationResult.lastLocation
                if (lastLocation == null) {
                    errorCallback("Location unavailable.")
                } else {
                    successCallback(lastLocation)
                }
            }
        }

        fusedLocationClient?.requestLocationUpdates(locationRequest, locationCallback!!, null)
    }

    fun clearLocationUpdates() {
        // Stop foreground service if running
        if (serviceBound) {
            foregroundService?.stopLocationUpdates()
            context.unbindService(serviceConnection)
            serviceBound = false

            val serviceIntent = Intent(context, GeolocationForegroundService::class.java).apply {
                action = GeolocationForegroundService.ACTION_STOP
            }
            context.startService(serviceIntent)

            // Also stop the Rust location logger
            stopRustLocationLogger()
        }

        // Clear regular location updates
        if (locationCallback != null) {
            fusedLocationClient?.removeLocationUpdates(locationCallback!!)
            locationCallback = null
        }
    }

    @SuppressLint("MissingPermission")
    fun getLastLocation(maximumAge: Long): Location? {
        var lastLoc: Location? = null
        val lm = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager

        for (provider in lm.allProviders) {
            val tmpLoc = lm.getLastKnownLocation(provider)
            if (tmpLoc != null) {
                val locationAge = SystemClock.elapsedRealtimeNanos() - tmpLoc.elapsedRealtimeNanos
                val maxAgeNano = maximumAge * 1000000L
                if (locationAge <= maxAgeNano && (lastLoc == null || lastLoc.elapsedRealtimeNanos > tmpLoc.elapsedRealtimeNanos)) {
                    lastLoc = tmpLoc
                }
            }
        }

        return lastLoc
    }

    // Interface with Rust location logger
    private fun startRustLocationLogger() {
        try {
            // Start the Rust location logger for backend synchronization
            Logger.info("Starting Rust location logger for backend sync")
            // TODO: This would ideally call a JNI method to start the Rust logger
            // For now, the service integration handles the actual logging
        } catch (e: Exception) {
            Logger.error("Failed to start Rust location logger: ${e.message}")
        }
    }

    private fun stopRustLocationLogger() {
        try {
            Logger.info("Stopping Rust location logger")
            // TODO: This would ideally call a JNI method to stop the Rust logger
        } catch (e: Exception) {
            Logger.error("Failed to stop Rust location logger: ${e.message}")
        }
    }
}
