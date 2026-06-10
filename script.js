// ============================================
// GLOBAL CONFIGURATION & API BASE
// ============================================

const API_BASE = "http://localhost:3000/api";

// Tournament grid state management
let tournamentGrid = JSON.parse(localStorage.getItem("tournamentGrid")) || [];
let currentUser = null;
let lastViewedPlayer = JSON.parse(localStorage.getItem("lastViewedPlayer")) || null;

// ============================================
// PAGE INITIALIZATION
// ============================================

function nextPage() {
  window.location.href = "menu.html";
}

function exitGame() {
  let confirmExit = confirm(
    "Are you sure you want to exit Horizon Festival?"
  );

  if (confirmExit) {
    // Attempt to logout from backend
    fetch(`${API_BASE}/logout`)
      .then(() => {
        window.location.href = "index.html";
      })
      .catch(() => {
        window.location.href = "index.html";
      });
  }
}

// Initialize on page load
document.addEventListener("DOMContentLoaded", function () {
  displayParticipants(); // For tournament page
  loadUserProfile(); // Check if user is logged in
});

// ============================================
// AUTHENTICATION FUNCTIONS
// ============================================

// Signup handler
async function handleSignup(event) {
  event?.preventDefault();

  const username = document.getElementById("signupUsername")?.value.trim();
  const email = document.getElementById("signupEmail")?.value.trim();
  const password = document.getElementById("signupPassword")?.value;
  const confirmPassword = document.getElementById("signupConfirmPassword")?.value;

  // Validation
  let isValid = true;
  if (!username || username.length < 2 || username.length > 20) {
    showError("usernameError", "Username must be 2-20 characters");
    isValid = false;
  }
  if (!email || !email.includes("@")) {
    showError("emailError", "Valid email is required");
    isValid = false;
  }
  if (!password || password.length < 6) {
    showError("passwordError", "Password must be at least 6 characters");
    isValid = false;
  }
  if (password !== confirmPassword) {
    showError("confirmError", "Passwords do not match");
    isValid = false;
  }

  if (!isValid) return;

  try {
    const response = await fetch(`${API_BASE}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, email, password, confirmPassword }),
    });

    const data = await response.json();

    if (!response.ok) {
      alert(`❌ ${data.error}`);
      return;
    }

    alert(`✅ ${data.message}`);
    window.location.href = "menu.html";
  } catch (error) {
    alert("❌ Signup failed: " + error.message);
  }
}

// Login handler
async function handleLogin(event) {
  event?.preventDefault();

  const email = document.getElementById("loginEmail")?.value.trim();
  const password = document.getElementById("loginPassword")?.value;

  if (!email || !password) {
    alert("❌ Email and password are required");
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      document.getElementById("loginError")?.innerText !== undefined
        ? (document.getElementById("loginError").innerText = `❌ ${data.error}`)
        : alert(`❌ ${data.error}`);
      return;
    }

    alert(`✅ ${data.message}`);
    window.location.href = "menu.html";
  } catch (error) {
    alert("❌ Login failed: " + error.message);
  }
}

// Load user profile info
async function loadUserProfile() {
  try {
    const response = await fetch(`${API_BASE}/profile`, {
      credentials: "include",
    });

    if (response.ok) {
      currentUser = await response.json();

      // Update UI if profile elements exist
      const profileDisplay = document.getElementById("userProfileDisplay");
      if (profileDisplay) {
        profileDisplay.innerHTML = `
          <div style="color: #00f0ff; padding: 10px; background: rgba(0,240,255,0.1); border-radius: 8px;">
            <strong>🏁 ${currentUser.username}</strong> (${currentUser.role})
          </div>
        `;
      }
    }
  } catch (error) {
    console.log("User not authenticated");
  }
}

// Logout handler
async function handleLogout() {
  try {
    await fetch(`${API_BASE}/logout`, {
      credentials: "include",
    });
    currentUser = null;
    window.location.href = "index.html";
  } catch (error) {
    alert("❌ Logout failed");
  }
}

// ============================================
// TOURNAMENT REGISTRATION
// ============================================

async function registerPlayer() {
  // Check if using backend or localStorage
  const useBackend = false; // Set to true when backend is fully ready

  if (useBackend && currentUser) {
    // Backend registration with payment
    const carModel = document.getElementById("carModel")?.value.trim();
    const paymentMethod = document.getElementById("paymentMethod")?.value;
    const tournamentId = document.getElementById("tournamentId")?.value;

    if (!carModel || !tournamentId) {
      alert("🚨 Car model and tournament selection are required");
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/register-tournament`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          tournamentId,
          carModel,
          paymentMethod: paymentMethod || "JazzCash",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(`❌ ${data.error}`);
        return;
      }

      alert(`✅ ${data.message}`);
      displayParticipants();
    } catch (error) {
      alert("❌ Registration failed: " + error.message);
    }
  } else {
    // LocalStorage-based registration (original implementation)
    let name = document.getElementById("playerRegName")?.value.trim();
    let gid = document.getElementById("gameId")?.value.trim();
    let team = document.getElementById("teamName")?.value.trim();

    if (name === "" || gid === "" || team === "") {
      alert("🚨 Error: All fields are mandatory to secure a grid spot!");
      return;
    }

    // CRITICAL REQUIREMENT: Limit tournament setup to 10 players maximum
    if (tournamentGrid.length >= 10) {
      alert(
        "🚫 Grid Full! The tournament has reached its maximum limit of 10 drivers."
      );
      return;
    }

    let participant = {
      name: name,
      gameId: gid,
      teamName: team,
    };

    tournamentGrid.push(participant);
    localStorage.setItem("tournamentGrid", JSON.stringify(tournamentGrid));

    document.getElementById("playerRegName").value = "";
    document.getElementById("gameId").value = "";
    document.getElementById("teamName").value = "";

    displayParticipants();
  }
}

// ============================================
// PARTICIPANT DISPLAY & MANAGEMENT
// ============================================

function displayParticipants() {
  let container = document.getElementById("participantsList");
  let counterLabel = document.getElementById("totalCount");

  if (!container) return; // Skip if element doesn't exist

  container.innerHTML = "";

  if (counterLabel) {
    counterLabel.innerText = tournamentGrid.length;
  }

  if (tournamentGrid.length === 0) {
    container.innerHTML = `<p style="color: rgba(255,255,255,0.3); text-align:center; padding: 20px 0;">No drivers registered yet. Grid open!</p>`;
    return;
  }

  for (let i = 0; i < tournamentGrid.length; i++) {
    let div = document.createElement("div");
    div.className = "participant-item-card";

    div.innerHTML = `
      <div class="slot-badge">#${String(i + 1).padStart(2, "0")}</div>
      <div class="driver-info">
        <strong>${tournamentGrid[i].name}</strong> <span style="color: #00f0ff;">(${tournamentGrid[i].gameId})</span>
        <br><small>Team: ${tournamentGrid[i].teamName}</small>
      </div>
      <div class="delete-icon">❌</div>
    `;

    div.onclick = function () {
      if (
        confirm(`Remove "${tournamentGrid[i].name}" from this tournament layout?`)
      ) {
        tournamentGrid.splice(i, 1);
        localStorage.setItem("tournamentGrid", JSON.stringify(tournamentGrid));
        displayParticipants();
      }
    };

    container.appendChild(div);
  }
}

function clearTournament() {
  if (
    confirm(
      "Are you sure you want to completely reset and wipe all tournament grid positions?"
    )
  ) {
    localStorage.removeItem("tournamentGrid");
    tournamentGrid = [];
    displayParticipants();
  }
}

// ============================================
// CONTACT FORM HANDLING
// ============================================

async function handleContactSubmit(event) {
  event?.preventDefault();

  const name = document.getElementById("contactName")?.value.trim();
  const email = document.getElementById("contactEmail")?.value.trim();
  const message = document.getElementById("contactMessage")?.value.trim();

  // Validation
  let isValid = true;
  const errors = {};

  if (!name || name.length < 2) {
    errors.name = "❌ Name must be at least 2 characters";
    isValid = false;
  }

  if (!email || !isValidEmail(email)) {
    errors.email = "❌ Valid email address is required";
    isValid = false;
  }

  if (!message || message.length < 10) {
    errors.message = "❌ Message must be at least 10 characters";
    isValid = false;
  }

  // Display validation errors
  document.getElementById("contactNameError").innerText =
    errors.name || "";
  document.getElementById("contactEmailError").innerText =
    errors.email || "";
  document.getElementById("contactMessageError").innerText =
    errors.message || "";

  if (!isValid) return;

  try {
    const response = await fetch(`${API_BASE}/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, message }),
    });

    const data = await response.json();

    if (!response.ok) {
      alert(`❌ ${data.error}`);
      return;
    }

    alert(`✅ ${data.message}`);

    // Clear form
    document.getElementById("contactForm").reset?.();
    document.getElementById("contactNameError").innerText = "";
    document.getElementById("contactEmailError").innerText = "";
    document.getElementById("contactMessageError").innerText = "";
  } catch (error) {
    alert("❌ Failed to submit contact form: " + error.message);
  }
}

// ============================================
// LEADERBOARD FUNCTIONS
// ============================================

async function loadLeaderboard(tournamentId = null) {
  try {
    const endpoint = tournamentId
      ? `${API_BASE}/leaderboard/${tournamentId}`
      : `${API_BASE}/leaderboard`;

    const response = await fetch(endpoint, {
      credentials: "include",
    });

    if (!response.ok) throw new Error("Failed to fetch leaderboard");

    const leaderboard = await response.json();
    displayLeaderboard(leaderboard);
  } catch (error) {
    console.error("Leaderboard loading error:", error);
    const container = document.getElementById("leaderboardContainer");
    if (container) {
      container.innerHTML =
        '<p style="color: #ff0055;">Failed to load leaderboard</p>';
    }
  }
}

function displayLeaderboard(leaderboard) {
  const container = document.getElementById("leaderboardContainer");
  if (!container) return;

  container.innerHTML = "";

  if (leaderboard.length === 0) {
    container.innerHTML =
      '<p style="color: rgba(255,255,255,0.4); text-align:center;">No racers on leaderboard yet</p>';
    return;
  }

  const table = document.createElement("table");
  table.className = "leaderboard-table";
  table.innerHTML = `
    <thead>
      <tr style="border-bottom: 2px solid #00f0ff; color: #00f0ff;">
        <th>Rank</th>
        <th>Driver</th>
        <th>Score</th>
        <th>Car</th>
        <th>Position</th>
      </tr>
    </thead>
    <tbody>
      ${leaderboard
        .map(
          (racer, idx) => `
        <tr style="border-bottom: 1px solid rgba(0,240,255,0.2); ${
            idx === 0
              ? "background: rgba(255,215,0,0.1);"
              : "background: rgba(255,255,255,0.02);"
          }">
          <td style="color: ${idx === 0 ? "#ffd700" : "#00f0ff"}; font-weight: bold;">
            ${idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : ""}
            #${racer.rank}
          </td>
          <td style="color: #fff; font-weight: 500;">${racer.username}</td>
          <td style="color: #ffff00; font-weight: bold;">${racer.score}</td>
          <td style="color: #ff0055; font-size: 13px;">${racer.carModel}</td>
          <td style="color: #00f0ff;">${racer.finishPosition || "—"}</td>
        </tr>
      `
        )
        .join("")}
    </tbody>
  `;

  container.appendChild(table);
}

// ============================================
// PLAYER PROFILE CACHING
// ============================================

function saveLastViewedPlayer(player) {
  lastViewedPlayer = player;
  localStorage.setItem("lastViewedPlayer", JSON.stringify(player));
}

function getLastViewedPlayer() {
  return lastViewedPlayer;
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function isValidEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

function showError(elementId, message) {
  const elem = document.getElementById(elementId);
  if (elem) {
    elem.innerText = message;
    elem.style.color = "#ff0055";
  }
}

function clearErrors(...elementIds) {
  elementIds.forEach((id) => {
    const elem = document.getElementById(id);
    if (elem) elem.innerText = "";
  });
}

// ============================================
// MAP API INTEGRATION (MOCK)
// ============================================

function initializeMap() {
  const mapContainer = document.getElementById("mapContainer");
  if (!mapContainer) return;

  mapContainer.innerHTML = `
    <div style="width: 100%; height: 400px; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 12px; display: flex; align-items: center; justify-content: center; color: #00f0ff; border: 2px solid #ff0055; font-size: 18px; font-weight: bold;">
      🗺️ Horizon Festival Track Map - Mexico Live View
      <p style="font-size: 12px; margin-top: 10px; color: rgba(255,255,255,0.5);">
        (Mock Map Container - Ready for Google Maps / Leaflet integration)
      </p>
    </div>
  `;
}

// Initialize map on page load if container exists
document.addEventListener("DOMContentLoaded", initializeMap);
