// ============================================
// PLAYER MANAGEMENT & FILTERING ENGINE
// ============================================

let allDrivers = [];

// ============================================
// INITIALIZATION - Load Players Data
// ============================================

fetch("players.json")
  .then((response) => response.json())
  .then((data) => {
    // Merge with backend leaderboard data if available
    allDrivers = data || [];
    applyFilters(); // Initial render
  })
  .catch((error) => console.error("Error loading players:", error));

// ============================================
// FILTER & SEARCH ENGINE
// ============================================

function applyFilters() {
  const searchName = document
    .getElementById("searchName")
    ?.value.toLowerCase()
    .trim();
  const filterGame = document.getElementById("filterGame")?.value || "all";
  const filterRank = document.getElementById("filterRank")?.value || "all";
  const filterScoreMin =
    parseInt(document.getElementById("filterScoreMin")?.value) || 0;

  // Filter array dataset conditionally
  let filtered = allDrivers.filter((player) => {
    const matchesName = !searchName || player.name.toLowerCase().includes(searchName);
    const matchesGame = filterGame === "all" || player.game === filterGame;
    const matchesRank = filterRank === "all" || player.rank === filterRank;
    const matchesScore = (player.score || 0) >= filterScoreMin;

    return matchesName && matchesGame && matchesRank && matchesScore;
  });

  // REQUIREMENT: Top ranked players shown first (highest scores)
  filtered.sort((a, b) => (b.score || 0) - (a.score || 0));

  // Update results counter
  const resultCount = document.getElementById("resultCount");
  if (resultCount) {
    resultCount.innerText = `${filtered.length} drivers found`;
  }

  renderPlayerCards(filtered);
}

// ============================================
// LIVE SEARCH EVENT LISTENERS
// ============================================

const searchInput = document.getElementById("searchName");
const gameFilter = document.getElementById("filterGame");
const rankFilter = document.getElementById("filterRank");
const scoreFilter = document.getElementById("filterScoreMin");

if (searchInput) {
  searchInput.addEventListener("input", applyFilters);
  // Real-time search as user types
  searchInput.addEventListener("keyup", (e) => {
    if (e.key === "Enter") {
      applyFilters();
    }
  });
}

if (gameFilter) gameFilter.addEventListener("change", applyFilters);
if (rankFilter) rankFilter.addEventListener("change", applyFilters);
if (scoreFilter) scoreFilter.addEventListener("input", applyFilters);

// ============================================
// PLAYER CARD RENDERING
// ============================================

function renderPlayerCards(playersList) {
  const container = document.getElementById("playersContainer");
  if (!container) return;

  container.innerHTML = ""; // Clear previous results

  if (playersList.length === 0) {
    container.innerHTML = `
      <div style="color: rgba(255,255,255,0.4); text-align:center; grid-column: span 3; padding: 40px 0;">
        <h3>❌ No drivers match your filter parameters</h3>
        <p style="font-size: 13px; margin-top: 10px;">Try adjusting your search criteria</p>
      </div>
    `;
    return;
  }

  playersList.forEach((player, index) => {
    // Create flip card structure
    let flipCard = document.createElement("div");
    flipCard.className = "flip-card";

    // Badge assignment logic
    let badgeHTML = "";
    let badgeStyle = "";

    if (player.rank === "Grandmaster" || index === 0) {
      badgeHTML = `<span class="diamond-badge">💎 DIAMOND ELITE</span>`;
      badgeStyle =
        "background: linear-gradient(135deg, rgba(255,215,0,0.2), rgba(255,215,0,0.1));";
    } else if (player.rank === "Master") {
      badgeHTML = `<span class="diamond-badge" style="background: rgba(192,192,192,0.3); color: #c0c0c0;">🥈 PLATINUM</span>`;
    } else if (player.rank === "Diamond") {
      badgeHTML = `<span class="diamond-badge" style="background: rgba(0,240,255,0.2); color: #00f0ff;">💠 DIAMOND</span>`;
    }

    flipCard.innerHTML = `
      <div class="flip-card-inner" style="${badgeStyle} border-radius: 12px; overflow: hidden;">
        <!-- FRONT SIDE - Player Info -->
        <div class="flip-card-front player-card">
          ${badgeHTML}
          
          <div class="card-img-holder" style="font-size: 48px; margin: 15px 0;">
            ${getPlayerEmoji(player.game)}
          </div>
          
          <h3 style="color: #00f0ff; margin: 10px 0; font-size: 16px;">
            ${player.name}
          </h3>
          
          <p class="rank" style="color: #ffff00; font-weight: bold; margin: 5px 0;">
            ${player.rank || "Unranked"}
          </p>
          
          <p style="color: rgba(255,255,255,0.6); font-size: 12px;">
            ${player.team || "Solo Driver"}
          </p>
          
          <div style="margin-top: 12px; display: flex; gap: 5px; justify-content: center; flex-wrap: wrap;">
            <span style="background: rgba(0,240,255,0.2); color: #00f0ff; padding: 4px 8px; border-radius: 4px; font-size: 11px;">
              🎮 ${player.game}
            </span>
          </div>
        </div>

        <!-- BACK SIDE - Stats -->
        <div class="flip-card-back player-card">
          <h3 style="color:#00f0ff; margin: 0 0 15px 0; font-size: 14px;">
            ⚙️ STATS ENGINE
          </h3>
          
          <div style="background: rgba(255,255,255,0.05); padding: 10px; border-radius: 8px; margin: 10px 0;">
            <p style="font-size: 12px; margin: 5px 0; color: #fff;">
              <strong>🏎️ GAME:</strong> <span style="color: #ff0055;">${
      player.game
    }</span>
            </p>
            <p style="font-size: 12px; margin: 5px 0; color: #fff;">
              <strong>🏅 TIER:</strong> <span style="color: #ffff00;">${
      player.rank || "N/A"
    }</span>
            </p>
            <p style="font-size: 12px; margin: 5px 0; color: #fff;">
              <strong>⏱️ BEST LAP:</strong> <span style="color: #00f0ff;">${
      player.bestLap || "—"
    }</span>
            </p>
          </div>

          <div class="score-badge" style="
            margin-top: 15px; 
            display: inline-block;
            background: linear-gradient(135deg, #ffff00, #ff0055);
            color: #000;
            padding: 8px 12px;
            border-radius: 6px;
            font-weight: bold;
            font-size: 14px;
          ">
            ${(player.score || 0).toLocaleString()} PTS
          </div>

          <button 
            onclick="viewPlayerProfile('${player._id || index}', '${
      player.name
    }')"
            style="
              margin-top: 15px;
              width: 100%;
              padding: 8px;
              background: #00f0ff;
              color: #000;
              border: none;
              border-radius: 6px;
              font-weight: bold;
              cursor: pointer;
              transition: all 0.2s;
            "
            onmouseover="this.style.background='#ff0055'; this.style.color='#fff';"
            onmouseout="this.style.background='#00f0ff'; this.style.color='#000';"
          >
            VIEW PROFILE →
          </button>
        </div>
      </div>
    `;

    container.appendChild(flipCard);
  });
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function getPlayerEmoji(game) {
  const emojiMap = {
    "Forza Horizon 5": "🏁",
    "Forza Motorsport": "🏎️",
    "Need for Speed": "⚡",
    "Gran Turismo": "🚗",
    "Project Cars": "🏆",
  };
  return emojiMap[game] || "🎮";
}

function viewPlayerProfile(playerId, playerName) {
  // Save player to cache
  const player = allDrivers.find((p) => p._id === playerId || p.name === playerName);
  if (player) {
    localStorage.setItem("lastViewedPlayer", JSON.stringify(player));
  }

  alert(`👤 ${playerName}'s profile loaded\n(Profile page feature ready)`);
}

// ============================================
// ADVANCED FILTERING OPTIONS
// ============================================

function toggleAdvancedFilters() {
  const advancedSection = document.getElementById("advancedFilters");
  if (advancedSection) {
    advancedSection.style.display =
      advancedSection.style.display === "none" ? "block" : "none";
  }
}

function resetFilters() {
  // Reset all filter inputs
  const searchInput = document.getElementById("searchName");
  const gameFilter = document.getElementById("filterGame");
  const rankFilter = document.getElementById("filterRank");
  const scoreFilter = document.getElementById("filterScoreMin");

  if (searchInput) searchInput.value = "";
  if (gameFilter) gameFilter.value = "all";
  if (rankFilter) rankFilter.value = "all";
  if (scoreFilter) scoreFilter.value = "0";

  applyFilters();
}

function sortByScore() {
  allDrivers.sort((a, b) => (b.score || 0) - (a.score || 0));
  applyFilters();
}

function sortByName() {
  allDrivers.sort((a, b) => a.name.localeCompare(b.name));
  applyFilters();
}

// ============================================
// EXPORT PLAYER LIST (for admin purposes)
// ============================================

function exportPlayersAsJSON() {
  const dataStr = JSON.stringify(allDrivers, null, 2);
  const dataBlob = new Blob([dataStr], { type: "application/json" });
  const url = URL.createObjectURL(dataBlob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "players_export.json";
  link.click();
}

// ============================================
// STATISTICS DASHBOARD
// ============================================

function displayPlayerStats() {
  if (allDrivers.length === 0) return;

  const totalDrivers = allDrivers.length;
  const avgScore =
    allDrivers.reduce((sum, p) => sum + (p.score || 0), 0) / totalDrivers;
  const topDriver = allDrivers[0];

  const statsDiv = document.getElementById("playerStats");
  if (statsDiv) {
    statsDiv.innerHTML = `
      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 15px; padding: 20px; background: rgba(0,240,255,0.1); border-radius: 12px; border: 1px solid #00f0ff;">
        <div style="text-align: center;">
          <p style="color: #00f0ff; font-size: 12px; margin: 0;">TOTAL DRIVERS</p>
          <p style="color: #ffff00; font-size: 24px; font-weight: bold; margin: 5px 0;">${totalDrivers}</p>
        </div>
        <div style="text-align: center;">
          <p style="color: #00f0ff; font-size: 12px; margin: 0;">AVG SCORE</p>
          <p style="color: #ffff00; font-size: 24px; font-weight: bold; margin: 5px 0;">${Math.round(
            avgScore
          )}</p>
        </div>
        <div style="text-align: center;">
          <p style="color: #00f0ff; font-size: 12px; margin: 0;">TOP DRIVER</p>
          <p style="color: #ffff00; font-size: 18px; font-weight: bold; margin: 5px 0;">${topDriver.name}</p>
        </div>
      </div>
    `;
  }
}

// Initialize stats on load
document.addEventListener("DOMContentLoaded", displayPlayerStats);
