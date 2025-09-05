import {
  checkPermissions,
  requestPermissions,
  getCurrentPosition,
  watchPosition,
} from "@tauri-apps/plugin-geolocation";

async function init() {
  console.log("Init geolocation");

  let permissions = await checkPermissions();
  if (
    permissions.location === "prompt" ||
    permissions.location === "prompt-with-rationale"
  ) {
    permissions = await requestPermissions(["location"]);
  }

  if (permissions.location === "granted") {
    const pos = await getCurrentPosition();

    await watchPosition(
      { enableHighAccuracy: true, timeout: 1000, maximumAge: 0 },
      (pos) => {
        console.log(pos);
      },
    );
  }
}

init();
