window.onload = function () {
    loadComponent("components/navbar.html", "navbar");
    loadComponent("components/sidebar.html", "sidebar");
    loadComponent("components/footer.html", "footer");
};

function loadComponent(file, targetId) {
    fetch(file)
        .then(res => res.text())
        .then(data => {
            document.getElementById(targetId).innerHTML = data;
            lucide.createIcons();
        });
}

function goToDashboard() {
    window.location.href = "dashboard.html";
}

function logout() {
    window.location.href = "login.html";
}

function welcome(){
    window.location.href = "index.html";
}

/* ======================
   SINGLE PAGE NAVIGATION
====================== */
function loadPage(page, el) {
    document.querySelectorAll('.sidebar li')
        .forEach(li => li.classList.remove('active'));

    if (el) el.classList.add('active');

    fetch(`pages/${page}.html`)
        .then(res => res.text())
        .then(html => {
            document.getElementById("content").innerHTML = html;

            /* WEATHER */
            if (page === "weather") {
                loadCSS("css/weather.css");
                loadScript("js/weather.js", initWeatherPage);
            }

            /* HOSPITAL */
            if (page === "hospital") {
                loadCSS("css/hospital.css");
                loadScript("js/hospitals.js", () => {
                    loadGoogleMaps(() => initMap());
                });
            }



            if (page === "alerts") {
                loadCSS("css/alerts.css");
                loadScript("js/alerts.js", () => {
                    loadGoogleMaps(initPakistanMap);

                    initAlertTabs();   // ✅ THIS IS THE FIX
                    loadMainAlerts();  // default tab
                });
            }




            /* RESCUE */
            if (page === "rescue") {
                loadCSS("css/rescue.css");
                loadScript("js/rescue.js");
            }
        });
}


/* ======================
   LOAD CSS (ONCE)
====================== */
function loadCSS(file) {
    if (!document.querySelector(`link[href="${file}"]`)) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = file;
        document.head.appendChild(link);
    }
}

/* ======================
   LOAD JS (ONCE)
====================== */
function loadScript(src, callback) {
    if (document.querySelector(`script[src="${src}"]`)) {
        callback && callback();
        return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.defer = true;
    script.onload = callback;
    document.body.appendChild(script);
}

async function loadGoogleMaps(callback) {
    if (window.google && google.maps) {
        callback();
        return;
    }

    const res = await fetch("http://127.0.0.1:8000/maps-key");
    const data = await res.json();

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${data.key}`;
    script.async = true;
    script.defer = true;
    script.onload = callback;

    document.body.appendChild(script);
}





