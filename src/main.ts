// import { createApp } from "vue";
// import App from "./App.vue";
import "@sv/elements";
import "./components/drawer.js";

// createApp(App).mount("#app");

let map;
let locationData = [];
let markersLayer;
let pathLayer;

// Initialize the map
function initMap() {
  map = L.map("map").setView([50.4356, 7.8092], 13);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap contributors",
  }).addTo(map);

  markersLayer = L.layerGroup().addTo(map);
  pathLayer = L.layerGroup().addTo(map);
}

// Helper function to calculate distance between two points in meters
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

// Load location data from JSON file
async function loadLocationData() {
  const form = controls;
  const data = new FormData(form);

  const params = {
    from: data.get("dateFrom"),
    to: data.get("dateTo"),
  };

  try {
    const oldDate = new Date();
    oldDate.setDate(new Date().getDate() - 1);
    const fromDate = params.from ? new Date(params.from) : oldDate;
    const toDate = params.to ? new Date(params.to) : new Date();

    stats.innerHTML = `From ${fromDate.toLocaleDateString()} to ${toDate.toLocaleDateString()}`;

    console.log(fromDate, toDate);

    const response = await fetch(
      `https://home.luckydye.de/api/history/period/${fromDate.toISOString()}?end_time=${toDate.toISOString()}&filter_entity_id=device_tracker.a065`,
      {
        headers: {
          Authorization: `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiIyNzcwODFkYmM4Njg0MzFmOGM5NmFhNDQwNDY5MDFhNyIsImlhdCI6MTc1NTM0MDU1NiwiZXhwIjoyMDcwNzAwNTU2fQ.JsPma4v5Yg3FMrtbaeyKhEJuEjkIQjabDzi0GVSneGA`,
          "Content-Type": "application/json",
        },
      },
    );
    const data = await response.json();

    // Flatten the nested array structure
    locationData = data.flat().map((item) => ({
      timestamp: item.last_updated,
      lat: item.attributes.latitude,
      lng: item.attributes.longitude,
      altitude: item.attributes.altitude,
    }));

    updateMap();

    document.getElementById("loading").classList.add("hidden");
  } catch (error) {
    console.error("Error loading location data:", error);
    document.body.innerHTML += `<div class="bg-red-500 text-white p-4 text-center m-4 rounded">Error loading location data: ${error.message}</div>`;
    document.getElementById("loading").classList.add("hidden");
  }
}

function updateMap() {
  const total = locationData.length;

  clearMap();

  const filteredData = locationData
    .filter((point) => point.lat && point.lng)
    .filter((point, index, array) => {
      if (index === 0) return true; // Always keep the first point

      const prevPoint = array[index - 1];
      const currentTime = new Date(point.timestamp);
      const prevTime = new Date(prevPoint.timestamp);
      const timeDiffMs = currentTime - prevTime;
      const timeDiffHours = timeDiffMs / (1000 * 60 * 30);

      // if (timeDiffMs <= 0) return false; // Skip invalid time sequences

      const distance = calculateDistance(
        prevPoint.lat,
        prevPoint.lng,
        point.lat,
        point.lng,
      );

      // Filter out points that travel more than 1km in less than an hour
      if (distance > 500 && timeDiffHours < 0.2) {
        return false;
      }

      // Filter out points that travel less than 10m in 30min
      if (distance < 30 && timeDiffMs < 25 * 60 * 1000) {
        return false;
      }

      return true;
    });

  const coordinates = filteredData.map((point) => [point.lat, point.lng]);

  const polyline = L.polyline(coordinates, {
    color: "#e74c3c",
    weight: 10,
    opacity: 1,
  });
  pathLayer.addLayer(polyline);
}

function fitToData() {
  const bounds = L.latLngBounds(
    locationData.map((point) => [point.lat, point.lng]),
  );
  map.fitBounds(bounds, { padding: [20, 20] });
}

function clearMap() {
  markersLayer.clearLayers();
  pathLayer.clearLayers();
}

// Initialize everything when page loads
window.onload = () => {
  initMap();
  loadLocationData();
};

controls.addEventListener("change", loadLocationData);
