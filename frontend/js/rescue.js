console.log("🚑 Loading Ambulance & Rescue services...");

const ambulanceList = document.getElementById("ambulance-list");
const rescueList = document.getElementById("rescue-list");
const searchInput = document.getElementById("search-input");

let allData = [];

async function loadRescueData() {
  try {
    const res = await fetch("http://127.0.0.1:8000/rescue");
    allData = await res.json();

    console.log("✅ API Data:", allData);
    renderLists(allData);

  } catch (err) {
    console.error("🔥 API error:", err);
    ambulanceList.innerHTML = "Failed to load ambulance services.";
    rescueList.innerHTML = "Failed to load rescue services.";
  }
}

function renderLists(data) {
  let ambulanceHTML = "";
  let rescueHTML = "";

  data.forEach(item => {
    if (!item.active || !item.verified) return;

    const phone = item.phone
      ? `<a href="tel:${item.phone}">${item.phone}</a>`
      : "N/A";

    const email = item.email
      ? `<a href="mailto:${item.email}">${item.email}</a>`
      : "N/A";

    const emergencyBadge = item.is_emergency
      ? `<span class="badge emergency">EMERGENCY</span>`
      : "";

    const card = `
      <div class="card">
        ${emergencyBadge}
        <h3>${item.name}</h3>
        <p><strong>Province:</strong> ${item.province}</p>
        <p><strong>City:</strong> ${item.city}</p>
        <p><strong>Services:</strong> ${item.services.join(", ")}</p>
        <p><strong>📞</strong> ${phone}</p>
        <p><strong>✉️</strong> ${email}</p>
      </div>
    `;

    /* 🚑 Ambulance */
    if (item.services.includes("ambulance")) {
      ambulanceHTML += card;
    }

    /* 🛟 Rescue / Disaster */
    if (
      item.services.includes("rescue") ||
      item.services.includes("fire") ||
      item.services.includes("flood") ||
      item.services.includes("earthquake") ||
      item.services.includes("landslide")
    ) {
      rescueHTML += card;
    }
  });

  ambulanceList.innerHTML =
    ambulanceHTML || "<p>No ambulance services found.</p>";

  rescueList.innerHTML =
    rescueHTML || "<p>No rescue services found.</p>";
}

/* 🔎 Live search */
searchInput.addEventListener("input", e => {
  const q = e.target.value.toLowerCase();

  const filtered = allData.filter(item =>
    item.name.toLowerCase().includes(q) ||
    item.city.toLowerCase().includes(q) ||
    item.province.toLowerCase().includes(q)
  );

  renderLists(filtered);
});

loadRescueData();