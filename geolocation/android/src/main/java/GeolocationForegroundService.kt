// Copyright 2019-2023 Tauri Programme within The Commons Conservancy
// SPDX-License-Identifier: Apache-2.0
// SPDX-License-Identifier: MIT

package app.tauri.geolocation

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.location.Location
import android.os.Binder
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import app.tauri.Logger

class GeolocationForegroundService : Service() {

    companion object {
        const val CHANNEL_ID = "GeolocationServiceChannel"
        const val NOTIFICATION_ID = 12345
        const val ACTION_START = "START_LOCATION_SERVICE"
        const val ACTION_STOP = "STOP_LOCATION_SERVICE"

        private var isServiceRunning = false

        fun isRunning(): Boolean = isServiceRunning
    }

    private val binder = GeolocationBinder()
    private var fusedLocationClient: FusedLocationProviderClient? = null
    private var locationCallback: LocationCallback? = null
    private var locationUpdateListener: ((Location) -> Unit)? = null
    private var locationErrorListener: ((String) -> Unit)? = null
    private var rustLocationLogger: RustLocationLogger? = null

    inner class GeolocationBinder : Binder() {
        fun getService(): GeolocationForegroundService = this@GeolocationForegroundService
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        fusedLocationClient = LocationServices.getFusedLocationProviderClient(this)
        rustLocationLogger = RustLocationLogger()
        isServiceRunning = true
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START -> {
                startForeground(NOTIFICATION_ID, createNotification())
            }
            ACTION_STOP -> {
                stopLocationUpdates()
                stopForeground(true)
                stopSelf()
            }
        }
        return START_NOT_STICKY
    }

    override fun onBind(intent: Intent?): IBinder = binder

    override fun onDestroy() {
        super.onDestroy()
        stopLocationUpdates()
        isServiceRunning = false
    }

    fun setLocationUpdateListener(listener: (Location) -> Unit) {
        locationUpdateListener = listener
    }

    fun setLocationErrorListener(listener: (String) -> Unit) {
        locationErrorListener = listener
    }

    @SuppressLint("MissingPermission")
    fun startLocationUpdates(enableHighAccuracy: Boolean, intervalMs: Long = 10000) {
        stopLocationUpdates()

        val priority = if (enableHighAccuracy) {
            Priority.PRIORITY_HIGH_ACCURACY
        } else {
            Priority.PRIORITY_BALANCED_POWER_ACCURACY
        }

        val locationRequest = LocationRequest.Builder(intervalMs)
            .setMinUpdateIntervalMillis(5000)
            .setPriority(priority)
            .build()

        locationCallback = object : LocationCallback() {
            override fun onLocationResult(locationResult: LocationResult) {
                locationResult.lastLocation?.let { location ->
                    // Send to Rust location logger for backend sync
                    rustLocationLogger?.logLocation(location)

                    // Also call the listener for plugin callbacks
                    locationUpdateListener?.invoke(location)
                } ?: run {
                    locationErrorListener?.invoke("Location unavailable")
                }
            }
        }

        try {
            fusedLocationClient?.requestLocationUpdates(
                locationRequest,
                locationCallback!!,
                null
            )
        } catch (e: SecurityException) {
            locationErrorListener?.invoke("Location permission denied: ${e.message}")
        } catch (e: Exception) {
            locationErrorListener?.invoke("Failed to start location updates: ${e.message}")
        }
    }

    fun stopLocationUpdates() {
        locationCallback?.let { callback ->
            fusedLocationClient?.removeLocationUpdates(callback)
        }
        locationCallback = null
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val serviceChannel = NotificationChannel(
                CHANNEL_ID,
                "Geolocation Service Channel",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Channel for geolocation foreground service"
                setSound(null, null)
                enableVibration(false)
            }

            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(serviceChannel)
        }
    }

    private fun createNotification(): Notification {
        val stopIntent = Intent(this, GeolocationForegroundService::class.java).apply {
            action = ACTION_STOP
        }
        val stopPendingIntent = PendingIntent.getService(
            this, 0, stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Location Tracking")
            .setContentText("Tracking your location in the background")
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setOngoing(true)
            .setSilent(true)
            .addAction(
                android.R.drawable.ic_menu_close_clear_cancel,
                "Stop",
                stopPendingIntent
            )
            .build()
    }

    // Helper class to interface with Rust location logger
    private class RustLocationLogger {
        fun logLocation(location: Location) {
            try {
                // Convert Android Location to format expected by Rust
                val locationData = mapOf(
                    "latitude" to location.latitude,
                    "longitude" to location.longitude,
                    "accuracy" to location.accuracy.toDouble(),
                    "altitude" to if (location.hasAltitude()) location.altitude else null,
                    "speed" to if (location.hasSpeed()) location.speed.toDouble() else null,
                    "bearing" to if (location.hasBearing()) location.bearing.toDouble() else null,
                    "timestamp" to location.time
                )

                Logger.info("Logging location to Rust backend: ${location.latitude}, ${location.longitude}")

                // TODO: Call Rust function to log location
                // This would ideally be a JNI call to the Rust location logger
                // For now, we'll rely on the existing Rust location logger running separately

            } catch (e: Exception) {
                Logger.error("Failed to log location to Rust backend: ${e.message}")
            }
        }
    }
}
