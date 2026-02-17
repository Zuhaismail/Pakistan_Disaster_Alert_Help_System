function initWeatherPage() {
    const searchInput = document.getElementById("searchInput");
    const searchBtn = document.getElementById("searchBtn");
    const locationBtn = document.getElementById("locationBtn");

    // -------------------- Search functionality --------------------
    searchBtn.addEventListener("click", () => {
        const city = searchInput.value.trim();
        if(city) fetchWeatherByCity(city);
    });

    searchInput.addEventListener("keypress", (e) => {
        if(e.key === "Enter") {
            const city = searchInput.value.trim();
            if(city) fetchWeatherByCity(city);
        }
    });

    // -------------------- Use My Location --------------------
    locationBtn.addEventListener("click", () => {
        if(navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude),
                () => fetchWeatherByCity("Karachi") // fallback
            );
        } else {
            fetchWeatherByCity("Karachi");
        }
    });

    // -------------------- Weather Card Update --------------------
    function updateWeatherCard(today) {
        document.getElementById("cardCity").innerText = today.city;
        document.getElementById("cardTemp").innerText = `${today.temp}°C`;
        document.getElementById("cardCondition").innerText = `Condition: ${today.condition}`;
        document.getElementById("cardWind").innerText = `Wind: ${today.wind} m/s`;
        document.getElementById("cardHumidity").innerText = `Humidity: ${today.humidity}%`;
        document.getElementById("cardDate").innerText = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        document.getElementById("cardIcon").src = `https://openweathermap.org/img/wn/${today.icon}@2x.png`;
    }

    // -------------------- Weather Chart Update --------------------
    let weatherChart;
    function updateWeatherChart(hourlyData) {
        const ctx = document.getElementById("weatherChart").getContext("2d");
        const labels = hourlyData.map(item => item.time);
        const temps = hourlyData.map(item => item.temp);

        if(weatherChart) weatherChart.destroy();

        weatherChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Temperature (°C)',
                    data: temps,
                    fill: true,
                    backgroundColor: 'rgba(123, 220, 181, 0.2)',
                    borderColor: '#7BDCB5',
                    tension: 0.3,
                    pointBackgroundColor: '#FF66B2',
                    pointRadius: 4
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: false },
                    x: { ticks: { maxRotation: 0, minRotation: 0 } }
                }
            }
        });
    }

    // -------------------- Hourly Forecast Table --------------------
    function updateHourlyForecast(hourlyData) {
        const tbody = document.querySelector("#hourlyTable tbody");
        tbody.innerHTML = ""; // clear previous rows

        hourlyData.forEach(hour => {
            const tr = document.createElement("tr");

            tr.innerHTML = `
                <td>${hour.time}</td>
                <td>${hour.temp}°C</td>
                <td>
                    <img src="https://openweathermap.org/img/wn/${hour.icon}@2x.png" alt="icon">
                    ${hour.condition}
                </td>
                <td>💧 ${hour.humidity}%</td>
                <td>🌬 ${hour.wind} m/s</td>
            `;

            tbody.appendChild(tr);
        });
    }

    // -------------------- 5-Day Forecast Cards --------------------
    function updateForecastCards(forecastData, todayData) {
        const container = document.getElementById("forecastCardsContainer");
        container.innerHTML = ""; // clear previous cards

        // Today card first
        const todayCard = document.createElement("div");
        todayCard.classList.add("forecast-card", "today");

        const todayName = new Date().toLocaleDateString('en-US', { weekday: 'short' });

        todayCard.innerHTML = `
            <h3>${todayName}</h3>
            <img src="https://openweathermap.org/img/wn/${todayData.icon}@2x.png" alt="icon">
            <p>${todayData.temp}°C</p>
            <p>${todayData.condition}</p>
        `;
        container.appendChild(todayCard);

        // Next 5-day forecast cards
        forecastData.slice(0,5).forEach(day => {
            const dayCard = document.createElement("div");
            dayCard.classList.add("forecast-card");

            const dayName = new Date(day.dt * 1000).toLocaleDateString('en-US', { weekday: 'short' });

            dayCard.innerHTML = `
                <h3>${dayName}</h3>
                <img src="https://openweathermap.org/img/wn/${day.icon}@2x.png" alt="icon">
                <p>${day.temp.day}°C</p>
                <p>${day.condition}</p>
            `;
            container.appendChild(dayCard);
        });
    }



// -------------------- Forecast Detail Table --------------------
function updateForecastDetailTable(forecastData, todayData) {
    const container = document.getElementById("forecastDetailContainer");
    container.innerHTML = ""; // Clear previous content

    // Heading
    const heading = document.createElement("h2");
    heading.innerText = "Forecast Detail";
    heading.style.textAlign = "center";
    heading.style.color = "#333"; // Blue heading
    heading.style.marginBottom = "10px";
    heading.style.marginTop = "30px";
    container.appendChild(heading);

    // Create table
    const table = document.createElement("table");
    table.classList.add("forecast-detail-table");

    // Table header
    table.innerHTML = `
        <thead>
            <tr>
                <th>Day</th>
                <th>Min/Max Temp (°C)</th>
                <th>Condition</th>
                <th>Precip</th>
                <th>Humidity</th>
                <th>Wind</th>
            </tr>
        </thead>
        <tbody></tbody>
    `;

    // Combine today + next 5 days
    const allDays = [todayData, ...forecastData.slice(0,5)];

    // Compute highest temp
    let highestTemp = Math.max(...allDays.map(d => {
        // If it's todayData, temp is a number
        if(typeof d.temp === "number") return d.temp;
        // Else forecast day, temp.day is the value
        return d.temp?.max || d.temp?.day || 0;
    }));

    const tbody = table.querySelector("tbody");

    allDays.forEach(day => {
        const tr = document.createElement("tr");

        const dayName = day.dt 
            ? new Date(day.dt * 1000).toLocaleDateString('en-US', { weekday: 'short' }) 
            : new Date().toLocaleDateString('en-US', { weekday: 'short' });

        // Temp values
        const tempMax = typeof day.temp === "number" ? day.temp : (day.temp?.max || day.temp?.day || 0);
        const tempMin = typeof day.temp === "number" ? day.temp : (day.temp?.min || day.temp?.day || 0);

        // Highlight whole row if this day has highest temp
        if(tempMax === highestTemp){
            tr.classList.add("highlight-row");
        }

        tr.innerHTML = `
            <td>${dayName}</td>
            <td>${tempMin} / ${tempMax}</td>
            <td>
                <img src="https://openweathermap.org/img/wn/${day.icon}@2x.png" alt="icon" style="width:24px;height:24px;vertical-align:middle;margin-right:5px;">
                ${day.condition}
            </td>
            <td>${day.precip || 0}</td>
            <td>${day.humidity}%</td>
            <td>${day.wind_speed || day.wind} m/s</td>
        `;

        tbody.appendChild(tr);
    });

    container.appendChild(table);
}
    // -------------------- Fetch Functions --------------------
    async function fetchWeatherByCity(city) {
        try {
            const res = await fetch(`http://127.0.0.1:8000/weather/location?city=${city}`);
            const data = await res.json();
            if(data.today && data.forecast) {
                // Update main card
                updateWeatherCard(data.today);

                // Update hourly table & chart
                const hourlyData = generateHourlyData(data.forecast.daily[0]);
                updateHourlyForecast(hourlyData);
                updateWeatherChart(hourlyData);

                // Update forecast cards
                updateForecastCards(data.forecast.daily, data.today);
                // Update forecast detail table
                updateForecastDetailTable(data.forecast.daily, data.today);
            }
        } catch(err) {
            console.log("Error fetching city weather:", err);
        }
    }

    async function fetchWeatherByCoords(lat, lon) {
        try {
            const res = await fetch(`http://127.0.0.1:8000/weather/location?lat=${lat}&lon=${lon}`);
            const data = await res.json();
            if(data.today && data.forecast) {
                // Update main card
                updateWeatherCard(data.today);

                // Update hourly table & chart
                const hourlyData = generateHourlyData(data.forecast.daily[0]);
                updateHourlyForecast(hourlyData);
                updateWeatherChart(hourlyData);

                // Update forecast cards
                updateForecastCards(data.forecast.daily, data.today);

                // Update forecast detail table
                updateForecastDetailTable(data.forecast.daily, data.today);
            }
        } catch(err) {
            console.log("Error fetching location weather:", err);
        }
    }

    // -------------------- Generate 24-hour data --------------------
    function generateHourlyData(daily) {
        const hours = [];
        const step = (daily.temp.max - daily.temp.min) / 24;
        for(let i = 0; i < 24; i++){
            hours.push({
                time: `${i}:00`,
                temp: (daily.temp.min + step * i).toFixed(1),
                condition: daily.condition || "Clear",
                icon: daily.icon || "01d",
                humidity: daily.humidity || 50,
                wind: daily.wind_speed || 3
            });
        }
        return hours;
    }

    // -------------------- Initialize default weather --------------------
    if(navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude),
            () => fetchWeatherByCity("Karachi")
        );
    } else {
        fetchWeatherByCity("Karachi");
    }
}