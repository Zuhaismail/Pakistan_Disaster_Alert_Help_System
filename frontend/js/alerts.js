/* =========================
   GLOBALS (ADDED – SAFE)
========================= */
let geocoder = null;
let mainAlertMarkers = [];

/* =========================
   MAP INIT (MINIMAL CHANGE)
========================= */
function initPakistanMap() {
    const mapDiv = document.getElementById("pakistanMap");
    if (!mapDiv) return;

    // 🔴 Make map global
    window.alertMap = new google.maps.Map(mapDiv, {
        mapTypeId: "terrain",
        gestureHandling: "greedy",
        draggable: true,
        zoomControl: true,
        mapTypeControl: true,
        fullscreenControl: true,
        streetViewControl: false
    });

    const pakistanBounds = {
        north: 37.1,
        south: 23.6,
        west: 60.9,
        east: 77.8
    };

    alertMap.fitBounds(pakistanBounds);

    google.maps.event.addListenerOnce(alertMap, "idle", () => {
        alertMap.setZoom(alertMap.getZoom() + 1);
    });

    // Pakistan border
    alertMap.data.loadGeoJson(
        "https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson"
    );

    alertMap.data.setStyle(feature => {
        if (feature.getProperty("ADMIN") === "Pakistan") {
            return {
                fillColor: "#2e7d32",
                fillOpacity: 0.15,
                strokeColor: "#1b5e20",
                strokeWeight: 2
            };
        }
        return { visible: false };
    });

    /* 📍 LOCATION BUTTON */
    const locationBtn = document.createElement("button");
    locationBtn.innerHTML = "📍";
    locationBtn.style.cssText = `
        background:#fff;border:none;border-radius:50%;
        width:40px;height:40px;cursor:pointer;
        box-shadow:0 2px 6px rgba(0,0,0,.3);
        font-size:20px;margin:10px;
    `;

    alertMap.controls[google.maps.ControlPosition.RIGHT_BOTTOM].push(locationBtn);

    let userMarker = null;

    locationBtn.onclick = () => {
        navigator.geolocation?.getCurrentPosition(pos => {
            const userPos = {
                lat: pos.coords.latitude,
                lng: pos.coords.longitude
            };

            if (!userMarker) {
                userMarker = new google.maps.Marker({
                    position: userPos,
                    map: alertMap,
                    title: "Your Location",
                    icon: {
                        path: google.maps.SymbolPath.CIRCLE,
                        scale: 8,
                        fillColor: "#1976d2",
                        fillOpacity: 1,
                        strokeColor: "#fff",
                        strokeWeight: 2
                    }
                });
            } else {
                userMarker.setPosition(userPos);
            }

            alertMap.panTo(userPos);
            alertMap.setZoom(13);
        });
    };
}

/* =========================
   MAP HELPERS
========================= */
function clearMainAlertMarkers() {
    mainAlertMarkers.forEach(m => m.setMap(null));
    mainAlertMarkers = [];
}

// Helper to extract sub-places from alert detail
function extractPlaces(detail = "") {
    return detail
        .split(",")
        .map(p => p.trim())
        .filter(p => p.length > 0 && /[A-Za-z]/.test(p));
}



// =========================
// CHECK IF ALERT IS CURRENT OR UPCOMING
// =========================
function isCurrentOrUpcoming(alertDate) {
    if (!alertDate) return false;

    // Parse date as YYYY-MM-DD (works correctly)
    const alertDt = new Date(alertDate + "T00:00:00"); // avoid timezone shift
    if (isNaN(alertDt.getTime())) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    alertDt.setHours(0, 0, 0, 0);

    return alertDt >= today;
}

// =========================
// PLOT ALERTS ON MAP
// =========================
function plotMainAlertOnMap(alert) {
    if (!window.alertMap) return;
    if (!geocoder) geocoder = new google.maps.Geocoder();

    const subPlaces = extractPlaces(alert.detail || alert.report);
    const placesToPlot = subPlaces.length ? subPlaces : [alert.place];

    placesToPlot.forEach(place => {
        geocoder.geocode({ address: `${place}, Pakistan` }, (results, status) => {
            if (status !== "OK" || !results[0]) return;

            // ✅ Determine pin color based on alert date
            const isUpcoming = isCurrentOrUpcoming(alert.alert_date);
            const pinColor = isUpcoming ? "#2e7d32" : "#ff5252"; // green if today/future, red if past

            console.log(alert.alert_date, isUpcoming, pinColor); // debug: check color

            const marker = new google.maps.Marker({
                map: alertMap,
                position: results[0].geometry.location,
                title: `${alert.alert_type} – ${place}`,
                icon: {
                    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="60" viewBox="0 0 48 60">
                            <path d="M24 0C14 0 6 8 6 18c0 12 18 42 18 42s18-30 18-42c0-10-8-18-18-18z" fill="${pinColor}"/>
                            <text x="50%" y="32" dominant-baseline="middle" text-anchor="middle" font-size="24">
                                ${getAlertEmoji(alert.alert_type)}
                            </text>
                        </svg>
                    `)}`,
                    scaledSize: new google.maps.Size(48, 60)
                }
            });

            mainAlertMarkers.push(marker);
        });
    });
}



/* =========================
   MAIN ALERTS (MAP + UI)
========================= */
async function loadMainAlerts() {
    const container = document.getElementById("mainAlertsContainer");
    if (!container) return;

    container.innerHTML = "Loading alerts...";

    try {
        const res = await fetch("http://127.0.0.1:8000/district-alerts-db");
        const data = await res.json();

        container.innerHTML = "";
        clearMainAlertMarkers();

        if (!Array.isArray(data) || data.length === 0) {
            container.innerHTML = "<p>No alerts available</p>";
            return;
        }

        data.forEach(alert => {
            const card = createAlertCard(alert, "main");
            container.appendChild(card);

            // 📍 MAIN ALERTS → MAP
            plotMainAlertOnMap(alert);
        });

    } catch (err) {
        console.error(err);
        container.innerHTML = "<p>Error loading alerts</p>";
    }
}

/* =========================
   DISTRICT ALERTS (UI ONLY)
========================= */
async function loadDistrictAlerts() {
    const container = document.getElementById("mainAlertsContainer");
    if (!container) return;

    container.innerHTML = "Loading district alerts...";

    try {
        const res = await fetch("http://127.0.0.1:8000/district-alerts-json");
        const data = await res.json();

        container.innerHTML = "";

        const alerts = Array.isArray(data) ? data : data.alerts;

        if (!Array.isArray(alerts) || alerts.length === 0) {
            container.innerHTML = "<p>No district alerts available</p>";
            return;
        }

        // 🔽 Sort district alerts by date (latest first)
        alerts.sort((a, b) => {
            const dateA = new Date(a.alert_date || a.date);
            const dateB = new Date(b.alert_date || b.date);
            return dateB - dateA; // recent → top
        });

        // Render sorted alerts
        alerts.forEach(alert => {
            const card = createAlertCard(alert, "district");
            container.appendChild(card);
        });


    } catch (err) {
        console.error(err);
        container.innerHTML = "<p>Error loading district alerts</p>";
    }
}

/* =========================
   CARD BUILDER
========================= */
function createAlertCard(alert, type) {
    const card = document.createElement("div");
    card.className = `alert-card ${type}-alert`;

    const icon = document.createElement("div");
    icon.className = "alert-icon";
    icon.textContent = getAlertEmoji(alert.alert_type);

    const info = document.createElement("div");
    info.className = "alert-info";

    info.innerHTML = `
        <div class="alert-title">
            ${alert.alert_type} – ${alert.place}
        </div>
        <div class="alert-date">
            ${formatDate(alert.alert_date || alert.date)}
        </div>
        <div class="alert-detail">
            ${alert.detail || alert.report}
        </div>
    `;

    card.appendChild(icon);
    card.appendChild(info);

    return card;
}

/* =========================
   TAB HANDLING
========================= */
function setActiveTab(activeId) {
    document.querySelectorAll(".alert-tab").forEach(tab => {
        tab.classList.toggle("active", tab.id === activeId);
    });
}

document.getElementById("mainAlertTab")?.addEventListener("click", () => {
    setActiveTab("mainAlertTab");
    loadMainAlerts();
});

document.getElementById("districtAlertTab")?.addEventListener("click", () => {
    setActiveTab("districtAlertTab");
    loadDistrictAlerts();
});

/* =========================
   HELPERS
========================= */
function getAlertEmoji(type = "") {
    const t = type.toLowerCase();
    if (t.includes("rain")) return "🌧️";
    if (t.includes("flood")) return "🌊";
    if (t.includes("heat")) return "🌡️";
    if (t.includes("sun")) return "☀️";
    if (t.includes("storm")) return "⛈️";
    if (t.includes("snow")) return "☃️";
    if (t.includes("cold")) return "❄️";
    if (t.includes("wind")) return "🌬️";
    if (t.includes("frost")) return "🥶";
    if (t.includes("fog")) return "😶‍🌫";
    if (t.includes("land")) return "🏔️";
    if (t.includes("weather")) return "☁️";
    return "⚠️";
}

function formatDate(dateStr) {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

/* =========================
   INIT TABS
========================= */
function initAlertTabs() {
    const mainTab = document.getElementById("mainAlertTab");
    const districtTab = document.getElementById("districtAlertTab");

    if (mainTab) {
        mainTab.onclick = () => {
            setActiveTab("mainAlertTab");
            loadMainAlerts();
        };
    }

    if (districtTab) {
        districtTab.onclick = () => {
            setActiveTab("districtAlertTab");
            loadDistrictAlerts();
        };
    }
}

// Auto-init
initAlertTabs();


/* =========================
   SEARCH FUNCTIONALITY
========================= */
async function searchAlerts() {
    const query = document.getElementById("alertsSearchInput").value.trim().toLowerCase();
    if (!query) {
        // If empty, reload default
        if (document.getElementById("mainAlertTab").classList.contains("active")) {
            loadMainAlerts();
        } else {
            loadDistrictAlerts();
        }
        return;
    }

    const container = document.getElementById("mainAlertsContainer");
    if (!container) return;

    const isMain = document.getElementById("mainAlertTab").classList.contains("active");

    container.innerHTML = "Searching...";
    clearMainAlertMarkers();

    try {
        let data = [];
        if (isMain) {
            const res = await fetch("http://127.0.0.1:8000/district-alerts-db");
            data = await res.json();
        } else {
            const res = await fetch("http://127.0.0.1:8000/district-alerts-json");
            const resData = await res.json();
            data = Array.isArray(resData) ? resData : resData.alerts;
        }

        // Filter alerts by city or province
        const filtered = data.filter(alert => {
            const placeField = (alert.place || "").toLowerCase();
            const detailField = (alert.detail || alert.report || "").toLowerCase();

            // Extract sub-places from detail
            const subPlaces = extractPlaces(alert.detail || alert.report).map(p => p.toLowerCase());

            // Match if query is province (place) OR city (sub-place)
            return placeField.includes(query) || subPlaces.includes(query);
        });

        container.innerHTML = "";

        if (filtered.length === 0) {
            container.innerHTML = "<p>No alerts found for your search</p>";
            return;
        }

        // Track first city for zoom
        let zoomCity = null;

        filtered.forEach(alert => {
            const card = createAlertCard(alert, isMain ? "main" : "district");
            container.appendChild(card);

            if (isMain) {
                plotMainAlertOnMap(alert);

                // Check if query matches a city in detail
                const subPlaces = extractPlaces(alert.detail || alert.report).map(p => p.toLowerCase());
                if (subPlaces.includes(query)) {
                    zoomCity = query;
                }
            }
        });

        // Zoom map to first matching city
        if (zoomCity && isMain && geocoder && window.alertMap) {
            geocoder.geocode({ address: `${zoomCity}, Pakistan` }, (results, status) => {
                if (status === "OK" && results[0]) {
                    alertMap.setCenter(results[0].geometry.location);
                    alertMap.setZoom(8);
                }
            });
        }

    } catch (err) {
        console.error(err);
        container.innerHTML = "<p>Error searching alerts</p>";
    }
}

