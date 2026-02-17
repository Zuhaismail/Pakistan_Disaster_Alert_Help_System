let map;
/* ======================
   GOOGLE MAP
====================== */
function initMap(lat = 24.8607, lng = 67.0011) {
  const location = { lat, lng };

  map = new google.maps.Map(document.getElementById("map"), {
    zoom: 13,
    center: location
  });

  marker = new google.maps.Marker({
    position: location,
    map,
    draggable: true
  });

  marker.addListener("dragend", () => {
    const pos = marker.getPosition();
    fetchHospitals(pos.lat(), pos.lng());
  });

  fetchHospitals(lat, lng);
}

/* ======================
   USE GPS
====================== */
function useMyLocation() {
  if (!navigator.geolocation) {
    alert("Geolocation not supported");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    pos => initMap(pos.coords.latitude, pos.coords.longitude),
    () => alert("Location permission denied")
  );
}

/* ======================
   MANUAL SEARCH
====================== */
async function searchByLocation() {
  const place = document.getElementById("locationInput").value.trim();
  if (!place) {
    alert("Please enter a location");
    return;
  }

  try {
    const res = await fetch(
      `http://127.0.0.1:8000/geocode?address=${encodeURIComponent(place)}`
    );

    const data = await res.json();
    if (data.error) {
      alert(data.error);
      return;
    }

    initMap(data.lat, data.lng);

  } catch (err) {
    console.error(err);
    alert("Failed to fetch location");
  }
}

/* ======================
   FETCH HOSPITALS
====================== */
async function fetchHospitals(lat, lng) {
  const list = document.getElementById("hospitalList");
  list.innerHTML = "Loading hospitals...";

  try {
    const res = await fetch(
      `http://127.0.0.1:8000/api/hospitals?lat=${lat}&lng=${lng}`
    );

    const data = await res.json();
    list.innerHTML = "";

    if (!data.hospitals.length) {
      list.innerHTML = "No hospitals found nearby.";
      return;
    }

    data.hospitals.forEach(h => {
      const div = document.createElement("div");
      div.className = "hospital-card";

      const directionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${h.lat},${h.lng}`;

      div.innerHTML = `
        <h3>${h.name}</h3>
        <p>${h.address}</p>
        <p>⭐ ${h.rating}</p>
        <a href="${directionsUrl}" target="_blank" class="directions-btn">
          🧭 Get Directions
        </a>
      `;

      list.appendChild(div);
    });

  } catch (err) {
    console.error(err);
    list.innerHTML = "Failed to load hospitals.";
  }
}
document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("locationInput");

  if (input) {
    input.addEventListener("keydown", e => {
      if (e.key === "Enter") {
        searchByLocation();
      }
    });
  }
});