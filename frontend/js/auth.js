const API_BASE = "http://127.0.0.1:8000/auth";

/* ==========================
   SIGNUP
========================== */
const signupForm = document.getElementById("signupForm");

if (signupForm) {
    signupForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const full_name = document.getElementById("signup-name").value;
        const email = document.getElementById("signup-email").value;
        const password = document.getElementById("signup-password").value;
        const confirm = document.getElementById("signup-confirm").value;

        if (password !== confirm) {
            alert("Passwords do not match");
            return;
        }

        try {
            const res = await fetch(`${API_BASE}/signup`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ full_name, email, password })
            });

            const data = await res.json();

            if (!res.ok) {
                alert(data.detail || "Signup failed");
                return;
            }

            alert("Signup successful! Please login.");
            window.location.href = "login.html";

        } catch (err) {
            console.error(err);
            alert("Server error");
        }
    });
}

/* ==========================
   LOGIN
========================== */
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const email = document.getElementById("login-email").value;
        const password = document.getElementById("login-password").value;

        try {
            const res = await fetch(`${API_BASE}/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });

            const data = await res.json();

            if (!res.ok) {
                alert(data.detail || "Login failed");
                return;
            }

            // Save JWT
            localStorage.setItem("token", data.access_token);


            window.location.href = "dashboard.html";

        } catch (err) {
            console.error(err);
            alert("Server error");
        }
    });
}