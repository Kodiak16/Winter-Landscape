const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const skyMenu = document.getElementById("sky-menu");
const cabinMenu = document.getElementById("cabin-menu");

let width = 0;
let height = 0;
let previewHour = null; // null = use real local system time

// Resize canvas cleanly and scale active wildlife & snow tracks proportionally
function resize() {
  const prevWidth = width;
  const prevHeight = height;

  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;

  if (prevWidth > 0 && prevHeight > 0) {
    const scaleX = width / prevWidth;
    const scaleY = height / prevHeight;

    // Rescale fading snow tracks so they stay aligned with the ground
    if (typeof snowTracks !== "undefined") {
      snowTracks.forEach((tr) => {
        tr.x *= scaleX;
        tr.y *= scaleY;
      });
    }

    // Rescale whichever wildlife/visitor event is currently active
    if (typeof activeWildlife !== "undefined" && activeWildlife) {
      const ev = activeWildlife;

      if (ev.type === "birds") {
        ev.birds.forEach((b) => {
          b.x *= scaleX;
          b.y *= scaleY;
        });
      } else if (ev.type === "rabbits") {
        ev.playCenterX *= scaleX;
        ev.playCenterY *= scaleY;
        ev.exitX *= scaleX;
        ev.rabbits.forEach((r) => {
          r.x *= scaleX;
          r.y *= scaleY;
        });
      } else if (ev.type === "deer") {
        ev.members.forEach((elk) => {
          elk.x *= scaleX;
          elk.y *= scaleY;
          elk.stopX *= scaleX;
          elk.exitX *= scaleX;
        });
      } else if (ev.type === "wolves") {
        ev.wolves.forEach((w) => {
          w.x *= scaleX;
          w.y *= scaleY;
          w.napX *= scaleX;
          w.napY *= scaleY;
          w.exitX *= scaleX;
        });
      } else if (ev.type === "bobcat") {
        ev.x *= scaleX;
        ev.y *= scaleY;
        ev.stopX *= scaleX;
        ev.climbHeight *= scaleY;
        if (ev.targetTree) {
          ev.targetTree.x *= scaleX;
          ev.targetTree.y *= scaleY;
        }
      } else if (ev.type === "owl") {
        ev.x *= scaleX;
        ev.y *= scaleY;
      } else if (ev.type === "fox") {
        ev.x *= scaleX;
        ev.y *= scaleY;
        ev.stopX *= scaleX;
        ev.exitX *= scaleX;
        if (ev.pounceStartX !== undefined) ev.pounceStartX *= scaleX;
        ev.pounceHeight *= scaleY;
      } else if (ev.type === "santa") {
        ev.sleighX *= scaleX;
        ev.sleighY *= scaleY;
        ev.landX *= scaleX;
        ev.landY *= scaleY;
        ev.santaX *= scaleX;
        ev.santaY *= scaleY;
        ev.doorX *= scaleX;
        ev.doorY *= scaleY;
        ev.distantX *= scaleX;
        ev.distantY *= scaleY;
      }
    }
  }
}
window.addEventListener("resize", resize);
resize();



// Live hitboxes updated every frame so clicking the Sun, Moon, or Cabin works at any hour/screen size
const hotspots = {
  celestial: { x: 0, y: 0, r: 42 },
  cabin: { x: 0, y: 0, w: 0, h: 0 }
};

function closeAllMenus() {
  skyMenu.classList.add("hidden");
  cabinMenu.classList.add("hidden");
}

function toggleFullScreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else if (document.exitFullscreen) {
    document.exitFullscreen();
  }
  closeAllMenus();
}

// Keep button label synced if user exits full screen with Esc
document.addEventListener("fullscreenchange", () => {
  const btn = document.getElementById("fullscreen-btn");
  if (btn) {
    btn.textContent = document.fullscreenElement ? "Exit Full Screen" : "Enter Full Screen";
  }
});

// Press 'F' anytime to toggle full screen quickly
document.addEventListener("keydown", (e) => {
  if (e.key === "f" || e.key === "F") toggleFullScreen();
});


function positionMenuNear(menuEl, targetX, targetY) {
  closeAllMenus();
  menuEl.classList.remove("hidden");
  const rect = menuEl.getBoundingClientRect();
  const left = Math.min(Math.max(16, targetX - rect.width / 2), width - rect.width - 16);
  const top = Math.min(Math.max(16, targetY + 24), height - rect.height - 16);
  menuEl.style.left = `${left}px`;
  menuEl.style.top = `${top}px`;
}

function selectTime(hour) {
  previewHour = hour;
  closeAllMenus();
}

function selectMoonPhase(phase) {
  previewMoonPhase = phase;
  // Automatically switch to night if user picks a moon phase during daytime so they can see it!
  if (phase !== null) {
    const h = getCurrentDecimalHour();
    if (h > 6 && h < 18.5) previewHour = 23;
  }
  closeAllMenus();
}

function summonVisitor(type) {
  if (type === "birds") activeWildlife = createBirdsEvent();
  else if (type === "rabbits") activeWildlife = createRabbitsEvent();
  else if (type === "deer") activeWildlife = createDeerEvent();
  else if (type === "fox") activeWildlife = createFoxEvent();
  else if (type === "wolves") activeWildlife = createWolvesEvent();
  else if (type === "bobcat") activeWildlife = createBobcatEvent();
  else if (type === "owl") activeWildlife = createOwlEvent();
  else if (type === "santa") activeWildlife = createSantaEvent();
  closeAllMenus();
}

function isPointInHotspots(mx, my) {
  const distCelestial = Math.hypot(mx - hotspots.celestial.x, my - hotspots.celestial.y);
  if (distCelestial <= hotspots.celestial.r) return "celestial";

  const c = hotspots.cabin;
  if (mx >= c.x && mx <= c.x + c.w && my >= c.y && my <= c.y + c.h) return "cabin";

  return null;
}

canvas.addEventListener("mousemove", (e) => {
  const hit = isPointInHotspots(e.clientX, e.clientY);
  canvas.style.cursor = hit ? "pointer" : "default";
});

canvas.addEventListener("click", (e) => {
  const hit = isPointInHotspots(e.clientX, e.clientY);
  if (hit === "celestial") {
    positionMenuNear(skyMenu, hotspots.celestial.x, hotspots.celestial.y + 18);
  } else if (hit === "cabin") {
    positionMenuNear(cabinMenu, hotspots.cabin.x + hotspots.cabin.w / 2, hotspots.cabin.y - 40);
  } else {
    closeAllMenus();
  }
});


// Get current hour as a decimal (e.g., 14.5 = 2:30 PM)
function getCurrentDecimalHour() {
  if (previewHour !== null) return previewHour;
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
}

let previewMoonPhase = null; // null = real-time lunar cycle (0..1, where 0 = New Moon, 0.5 = Full Moon)

// Calculate the real-time lunar phase (0.0 to 1.0) from a known New Moon anchor
function getMoonPhase() {
  if (previewMoonPhase !== null) return previewMoonPhase;
  const knownNewMoonMs = Date.UTC(2000, 0, 6, 18, 14, 0); // Jan 6, 2000 New Moon
  const synodicMonthDays = 29.53058867;
  const daysSince = (Date.now() - knownNewMoonMs) / (1000 * 60 * 60 * 24);
  const phase = ((daysSince % synodicMonthDays) + synodicMonthDays) % synodicMonthDays;
  return phase / synodicMonthDays; // 0 = New, 0.25 = First Quarter, 0.5 = Full, 0.75 = Last Quarter
}


// Color interpolation helpers for smooth transitions
function hexToRgb(hex) {
  const num = parseInt(hex.slice(1), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(hexA, hexB, t) {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(lerp(r1, r2, t));
  const g = Math.round(lerp(g1, g2, t));
  const b = Math.round(lerp(b1, b2, t));
  return `rgb(${r}, ${g}, ${b})`;
}

// Keyframes across a 24-hour day (soft, cozy pastel & twilight palette)
const SKY_KEYFRAMES = [
  { hour: 0,  top: "#090d1e", bottom: "#16213e", stars: 1.0, aurora: 0.85, snow: 0.05 }, // Midnight
  { hour: 5,  top: "#0f172a", bottom: "#273459", stars: 0.8, aurora: 0.4,  snow: 0.15 }, // Pre-dawn
  { hour: 6.5,top: "#3b426b", bottom: "#f4a28c", stars: 0.1, aurora: 0.0,  snow: 0.25 }, // Sunrise
  { hour: 9,  top: "#74a5d6", bottom: "#d9ecff", stars: 0.0, aurora: 0.0,  snow: 0.25 }, // Morning (light snow)
  { hour: 14, top: "#6898c9", bottom: "#cfe2f3", stars: 0.0, aurora: 0.0,  snow: 1.0  }, // Afternoon (heavy snow)
  { hour: 17.5,top:"#465685", bottom: "#f29b7e", stars: 0.1, aurora: 0.0,  snow: 0.3  }, // Sunset (light snow)
  { hour: 19.5,top:"#161e3d", bottom: "#3b3a63", stars: 0.7, aurora: 0.5,  snow: 0.1  }, // Dusk
  { hour: 24, top: "#090d1e", bottom: "#16213e", stars: 1.0, aurora: 0.85, snow: 0.05 }  // Midnight wrap
];

function getSkyState(hour) {
  for (let i = 0; i < SKY_KEYFRAMES.length - 1; i++) {
    const curr = SKY_KEYFRAMES[i];
    const next = SKY_KEYFRAMES[i + 1];
    if (hour >= curr.hour && hour <= next.hour) {
      const t = (hour - curr.hour) / (next.hour - curr.hour);
      return {
        topColor: lerpColor(curr.top, next.top, t),
        bottomColor: lerpColor(curr.bottom, next.bottom, t),
        starAlpha: lerp(curr.stars, next.stars, t),
        auroraAlpha: lerp(curr.aurora, next.aurora, t),
        snowIntensity: lerp(curr.snow, next.snow, t)
      };
    }
  }
  return SKY_KEYFRAMES[0];
}

// Create evenly distributed twinkling stars (jittered grid prevents empty gaps)
const STAR_COLORS = ["#fff6cc", "#ffe8a3", "#e0f2fe"]; // Warm gold, soft amber, faint ice-blue
const STAR_COLS = 18;
const STAR_ROWS = 8;
const stars = [];

for (let row = 0; row < STAR_ROWS; row++) {
  for (let col = 0; col < STAR_COLS; col++) {
    stars.push({
      x: (col + 0.15 + Math.random() * 0.7) / STAR_COLS,
      y: ((row + 0.15 + Math.random() * 0.7) / STAR_ROWS) * 0.62,
      radius: Math.random() * 1.4 + 0.6,
      color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
      isSparkle: Math.random() > 0.65,
      twinkleSpeed: Math.random() * 2 + 1,
      phase: Math.random() * Math.PI * 2
    });
  }
}

// ==========================================
// MILESTONE 2: MOUNTAINS, HILLS & PINE TREES
// ==========================================

// Color palettes for landscape elements across the 24-hour cycle
const LANDSCAPE_KEYFRAMES = [
  { hour: 0,    mtnFar: "#141d38", mtnNear: "#1b284a", mtnSnow: "#475d8a", hillBack: "#1e2c4f", hillFront: "#26375e", treeDark: "#0e1a2b", treeLight: "#16263d", treeSnow: "#526996" },
  { hour: 5,    mtnFar: "#1d294a", mtnNear: "#27375e", mtnSnow: "#627ba8", hillBack: "#293a61", hillFront: "#334773", treeDark: "#122136", treeLight: "#1b2f4a", treeSnow: "#6d86b5" },
  { hour: 6.5,  mtnFar: "#5c5478", mtnNear: "#73638a", mtnSnow: "#ffd5c2", hillBack: "#7d6d8c", hillFront: "#9e8ca8", treeDark: "#243042", treeLight: "#334359", treeSnow: "#ffe2d4" },
  { hour: 9,    mtnFar: "#7ba3cc", mtnNear: "#92b8de", mtnSnow: "#f8fbff", hillBack: "#d8e8f7", hillFront: "#edf5fc", treeDark: "#264653", treeLight: "#335c67", treeSnow: "#ffffff" },
  { hour: 14,   mtnFar: "#749bc2", mtnNear: "#8ab0d6", mtnSnow: "#f2f7fc", hillBack: "#cfe0f0", hillFront: "#e4effa", treeDark: "#24424e", treeLight: "#305661", treeSnow: "#f7fbff" },
  { hour: 17.5, mtnFar: "#59557a", mtnNear: "#70628a", mtnSnow: "#ffc8b0", hillBack: "#78698a", hillFront: "#9685a3", treeDark: "#222d40", treeLight: "#2f3e54", treeSnow: "#ffd8c7" },
  { hour: 19.5, mtnFar: "#1b2442", mtnNear: "#233054", mtnSnow: "#556c99", hillBack: "#253459", hillFront: "#2f416b", treeDark: "#101c2e", treeLight: "#182940", treeSnow: "#5f77a6" },
  { hour: 24,   mtnFar: "#141d38", mtnNear: "#1b284a", mtnSnow: "#475d8a", hillBack: "#1e2c4f", hillFront: "#26375e", treeDark: "#0e1a2b", treeLight: "#16263d", treeSnow: "#526996" }
];

function getLandscapePalette(hour) {
  for (let i = 0; i < LANDSCAPE_KEYFRAMES.length - 1; i++) {
    const curr = LANDSCAPE_KEYFRAMES[i];
    const next = LANDSCAPE_KEYFRAMES[i + 1];
    if (hour >= curr.hour && hour <= next.hour) {
      const t = (hour - curr.hour) / (next.hour - curr.hour);
      return {
        mtnFar: lerpColor(curr.mtnFar, next.mtnFar, t),
        mtnNear: lerpColor(curr.mtnNear, next.mtnNear, t),
        mtnSnow: lerpColor(curr.mtnSnow, next.mtnSnow, t),
        hillBack: lerpColor(curr.hillBack, next.hillBack, t),
        hillFront: lerpColor(curr.hillFront, next.hillFront, t),
        treeDark: lerpColor(curr.treeDark, next.treeDark, t),
        treeLight: lerpColor(curr.treeLight, next.treeLight, t),
        treeSnow: lerpColor(curr.treeSnow, next.treeSnow, t)
      };
    }
  }
  return LANDSCAPE_KEYFRAMES[0];
}

// Fixed mountain peak layout (ratios of screen width & height)
const FAR_PEAKS = [
  { x: -0.05, y: 0.62 },
  { x: 0.14,  y: 0.43 },
  { x: 0.30,  y: 0.54 },
  { x: 0.48,  y: 0.40 },
  { x: 0.66,  y: 0.53 },
  { x: 0.84,  y: 0.42 },
  { x: 1.05,  y: 0.60 }
];

const NEAR_PEAKS = [
  { x: -0.05, y: 0.66 },
  { x: 0.08,  y: 0.50 },
  { x: 0.24,  y: 0.61 },
  { x: 0.39,  y: 0.48 },
  { x: 0.57,  y: 0.59 },
  { x: 0.74,  y: 0.47 },
  { x: 0.92,  y: 0.58 },
  { x: 1.05,  y: 0.66 }
];

// Pine tree placements framing the clearing (kept open in center-left/center for cabin & campfire)
const PINE_TREES = [
  // Distant treeline along the back hill
  { x: 0.04, y: 0.66, scale: 0.52, layer: "back" },
  { x: 0.11, y: 0.65, scale: 0.58, layer: "back" },
  { x: 0.19, y: 0.66, scale: 0.48, layer: "back" },
  { x: 0.27, y: 0.67, scale: 0.44, layer: "back" },
  { x: 0.71, y: 0.66, scale: 0.46, layer: "back" },
  { x: 0.79, y: 0.65, scale: 0.56, layer: "back" },
  { x: 0.87, y: 0.66, scale: 0.50, layer: "back" },
  { x: 0.95, y: 0.65, scale: 0.60, layer: "back" },

  // Midground framing trees (left and right of the cabin clearing)
  { x: 0.03, y: 0.75, scale: 0.92, layer: "mid" },
  { x: 0.10, y: 0.73, scale: 0.82, layer: "mid" },
  { x: 0.17, y: 0.71, scale: 0.70, layer: "mid" },
  { x: 0.81, y: 0.72, scale: 0.74, layer: "mid" },
  { x: 0.88, y: 0.74, scale: 0.88, layer: "mid" },
  { x: 0.96, y: 0.76, scale: 0.95, layer: "mid" },

  // Foreground edge pines (tall, cozy framing — the right one will be great for the bobcat!)
  { x: 0.02, y: 0.88, scale: 1.25, layer: "front" },
  { x: 0.08, y: 0.83, scale: 1.05, layer: "front" },
  { x: 0.91, y: 0.84, scale: 1.12, layer: "front" },
  { x: 0.97, y: 0.90, scale: 1.32, layer: "front" }
];

function drawMountainRange(peaks, bodyColor, snowColor, baseLineY) {
  // Mountain silhouette
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.moveTo(peaks[0].x * width, baseLineY);
  for (let i = 0; i < peaks.length; i++) {
    ctx.lineTo(peaks[i].x * width, peaks[i].y * height);
  }
  ctx.lineTo(peaks[peaks.length - 1].x * width, baseLineY);
  ctx.closePath();
  ctx.fill();

  // Soft snow caps on the upper ~36% of each peak
  ctx.fillStyle = snowColor;
  for (let i = 1; i < peaks.length - 1; i += 2) {
    const prev = peaks[i - 1];
    const peak = peaks[i];
    const next = peaks[i + 1];

    const px = peak.x * width;
    const py = peak.y * height;
    const leftX = lerp(px, prev.x * width, 0.36);
    const leftY = lerp(py, prev.y * height, 0.36);
    const rightX = lerp(px, next.x * width, 0.36);
    const rightY = lerp(py, next.y * height, 0.36);

    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(rightX, rightY);
    // Scalloped soft snowline
    ctx.quadraticCurveTo(lerp(px, rightX, 0.45), rightY - 8, px, lerp(py, (leftY + rightY) / 2, 0.78));
    ctx.quadraticCurveTo(lerp(px, leftX, 0.45), leftY - 6, leftX, leftY);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSoftPineTree(x, y, scale, palette) {
  const treeH = 125 * scale;
  const baseW = 68 * scale;

  ctx.save();
  ctx.translate(x, y);

  // Soft ground shadow beneath tree
  ctx.fillStyle = "rgba(15, 23, 42, 0.14)";
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, baseW * 0.48, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tree trunk
  ctx.fillStyle = "#3b2c25";
  ctx.fillRect(-5 * scale, -14 * scale, 10 * scale, 16 * scale);

  // 3 soft, rounded evergreen tiers (bottom to top)
  const tiers = [
    { yBottom: -12 * scale, height: treeH * 0.46, width: baseW },
    { yBottom: -treeH * 0.36, height: treeH * 0.42, width: baseW * 0.78 },
    { yBottom: -treeH * 0.64, height: treeH * 0.38, width: baseW * 0.54 }
  ];

  tiers.forEach((tier) => {
    const topY = tier.yBottom - tier.height;
    const halfW = tier.width * 0.5;

    // Main foliage (rounded cozy boughs)
    ctx.fillStyle = palette.treeDark;
    ctx.beginPath();
    ctx.moveTo(0, topY);
    ctx.quadraticCurveTo(halfW * 0.75, topY + tier.height * 0.55, halfW, tier.yBottom - 4 * scale);
    ctx.quadraticCurveTo(0, tier.yBottom + 6 * scale, -halfW, tier.yBottom - 4 * scale);
    ctx.quadraticCurveTo(-halfW * 0.75, topY + tier.height * 0.55, 0, topY);
    ctx.closePath();
    ctx.fill();

    // Lighter sunlit/moonlit left-side highlight for soft depth
    ctx.fillStyle = palette.treeLight;
    ctx.beginPath();
    ctx.moveTo(0, topY);
    ctx.quadraticCurveTo(-halfW * 0.75, topY + tier.height * 0.55, -halfW, tier.yBottom - 4 * scale);
    ctx.quadraticCurveTo(-halfW * 0.25, tier.yBottom + 2 * scale, 0, tier.yBottom - 2 * scale);
    ctx.closePath();
    ctx.fill();

    // Fluffy snow blanket resting on the upper half of each tier
    ctx.fillStyle = palette.treeSnow;
    ctx.beginPath();
    ctx.moveTo(0, topY);
    ctx.quadraticCurveTo(halfW * 0.45, topY + tier.height * 0.32, halfW * 0.62, topY + tier.height * 0.48);
    ctx.quadraticCurveTo(halfW * 0.25, topY + tier.height * 0.38, 0, topY + tier.height * 0.46);
    ctx.quadraticCurveTo(-halfW * 0.25, topY + tier.height * 0.38, -halfW * 0.62, topY + tier.height * 0.48);
    ctx.quadraticCurveTo(-halfW * 0.45, topY + tier.height * 0.32, 0, topY);
    ctx.closePath();
    ctx.fill();
  });

  ctx.restore();
}

// Draws only the foliage boughs of a pine tree (lets the climbing bobcat tuck behind branches naturally)
function drawPineBoughsOnly(x, y, scale, palette) {
  const treeH = 125 * scale;
  const baseW = 68 * scale;

  ctx.save();
  ctx.translate(x, y);

  const tiers = [
    { yBottom: -12 * scale, height: treeH * 0.46, width: baseW },
    { yBottom: -treeH * 0.36, height: treeH * 0.42, width: baseW * 0.78 },
    { yBottom: -treeH * 0.64, height: treeH * 0.38, width: baseW * 0.54 }
  ];

  tiers.forEach((tier) => {
    const topY = tier.yBottom - tier.height;
    const halfW = tier.width * 0.5;

    ctx.fillStyle = palette.treeDark;
    ctx.beginPath();
    ctx.moveTo(0, topY);
    ctx.quadraticCurveTo(halfW * 0.75, topY + tier.height * 0.55, halfW, tier.yBottom - 4 * scale);
    ctx.quadraticCurveTo(0, tier.yBottom + 6 * scale, -halfW, tier.yBottom - 4 * scale);
    ctx.quadraticCurveTo(-halfW * 0.75, topY + tier.height * 0.55, 0, topY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.treeLight;
    ctx.beginPath();
    ctx.moveTo(0, topY);
    ctx.quadraticCurveTo(-halfW * 0.75, topY + tier.height * 0.55, -halfW, tier.yBottom - 4 * scale);
    ctx.quadraticCurveTo(-halfW * 0.25, tier.yBottom + 2 * scale, 0, tier.yBottom - 2 * scale);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.treeSnow;
    ctx.beginPath();
    ctx.moveTo(0, topY);
    ctx.quadraticCurveTo(halfW * 0.45, topY + tier.height * 0.32, halfW * 0.62, topY + tier.height * 0.48);
    ctx.quadraticCurveTo(halfW * 0.25, topY + tier.height * 0.38, 0, topY + tier.height * 0.46);
    ctx.quadraticCurveTo(-halfW * 0.25, topY + tier.height * 0.38, -halfW * 0.62, topY + tier.height * 0.48);
    ctx.quadraticCurveTo(-halfW * 0.45, topY + tier.height * 0.32, 0, topY);
    ctx.closePath();
    ctx.fill();
  });

  ctx.restore();
}


function drawLandscape(hour) {
  const pal = getLandscapePalette(hour);

  // 1. Distant & near mountain ranges
  drawMountainRange(FAR_PEAKS, pal.mtnFar, pal.mtnSnow, height * 0.72);
  drawMountainRange(NEAR_PEAKS, pal.mtnNear, pal.mtnSnow, height * 0.74);

  // 2. Back trees (tucked behind the rolling midground hill)
  PINE_TREES.filter((t) => t.layer === "back").forEach((t) => {
    drawSoftPineTree(t.x * width, t.y * height, t.scale, pal);
  });

  // 3. Soft rolling midground hill
  ctx.fillStyle = pal.hillBack;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.67);
  ctx.bezierCurveTo(
    width * 0.28, height * 0.62,
    width * 0.65, height * 0.71,
    width, height * 0.65
  );
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // 4. Foreground snow clearing (gentle slope where cabin, campfire & animals sit)
  ctx.fillStyle = pal.hillFront;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.73);
  ctx.bezierCurveTo(
    width * 0.35, height * 0.76,
    width * 0.72, height * 0.70,
    width, height * 0.74
  );
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // 5. Midground pine trees
  PINE_TREES.filter((t) => t.layer === "mid").forEach((t) => {
    drawSoftPineTree(t.x * width, t.y * height, t.scale, pal);
  });
}

function drawInnerForegroundTrees(hour) {
  const pal = getLandscapePalette(hour);
  PINE_TREES.filter((t) => t.layer === "front" && t.y < 0.86).forEach((t) => {
    drawSoftPineTree(t.x * width, t.y * height, t.scale, pal);
  });
}

function drawOuterForegroundTrees(hour) {
  const pal = getLandscapePalette(hour);
  PINE_TREES.filter((t) => t.layer === "front" && t.y >= 0.86).forEach((t) => {
    drawSoftPineTree(t.x * width, t.y * height, t.scale, pal);
  });
}

// ==========================================
// MILESTONE 3A: WARMTH, SMOKE & CAMPFIRE
// ==========================================

function getNightWarmthFactor(hour) {
  if (hour >= 18.5 || hour <= 5.5) return 1.0;
  if (hour > 17.0 && hour < 18.5) return (hour - 17.0) / 1.5;
  if (hour > 5.5 && hour < 7.0) return 1.0 - (hour - 5.5) / 1.5;
  return 0.0;
}

const smokeParticles = Array.from({ length: 24 }, (_, i) => ({
  age: i / 24,
  xOffset: (Math.random() - 0.5) * 5,
  wobblePhase: Math.random() * Math.PI * 2
}));

const fireEmbers = Array.from({ length: 16 }, () => ({
  age: Math.random(),
  xDrift: (Math.random() - 0.5) * 26,
  speed: Math.random() * 0.45 + 0.35,
  size: Math.random() * 1.8 + 0.8
}));

function drawChimneySmoke(chimneyX, chimneyTopY, timeSec, dt) {
  ctx.save();
  smokeParticles.forEach((p) => {
    p.age += dt * 0.14;
    if (p.age >= 1) {
      p.age = 0;
      p.xOffset = (Math.random() - 0.5) * 5;
    }

    const px = chimneyX + p.xOffset + Math.sin(timeSec * 1.1 + p.wobblePhase + p.age * 3) * (6 + p.age * 15) + p.age * 22;
    const py = chimneyTopY - p.age * 92;
    const radius = 5 + p.age * 15;
    const alpha = Math.sin(p.age * Math.PI) * 0.16;

    const grad = ctx.createRadialGradient(px, py, 1, px, py, radius);
    grad.addColorStop(0, `rgba(235, 240, 248, ${alpha})`);
    grad.addColorStop(1, "rgba(235, 240, 248, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawCampfire(hour, timeSec, dt) {
  const warmth = getNightWarmthFactor(hour);
  const fx = width * 0.52;
  const fy = height * 0.835;
  const s = Math.min(width, height) / 760;

  ctx.save();

  // Warm firelight pool on the snow (dusk to dawn)
  if (warmth > 0.02) {
    const pulse = 0.92 + 0.08 * Math.sin(timeSec * 7.2) * Math.cos(timeSec * 4.3);
    const snowGlow = ctx.createRadialGradient(fx, fy + 4 * s, 4 * s, fx, fy + 4 * s, 115 * s * pulse);
    snowGlow.addColorStop(0, `rgba(255, 165, 60, ${0.38 * warmth})`);
    snowGlow.addColorStop(0.5, `rgba(255, 120, 40, ${0.15 * warmth})`);
    snowGlow.addColorStop(1, "rgba(255, 120, 40, 0)");

    ctx.save();
    ctx.translate(fx, fy + 4 * s);
    ctx.scale(1.45, 0.52);
    ctx.fillStyle = snowGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 115 * s * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Charred logs
  ctx.strokeStyle = warmth > 0.2 ? "#3b2316" : "#2b2523";
  ctx.lineWidth = 5.5 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(fx - 15 * s, fy + 2 * s);
  ctx.lineTo(fx + 14 * s, fy - 6 * s);
  ctx.moveTo(fx + 15 * s, fy + 2 * s);
  ctx.lineTo(fx - 13 * s, fy - 6 * s);
  ctx.stroke();

  if (warmth > 0.05) {
    ctx.fillStyle = `rgba(255, 100, 30, ${0.85 * warmth})`;
    ctx.beginPath();
    ctx.ellipse(fx, fy - 1 * s, 11 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stone ring
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const sx = fx + Math.cos(ang) * 21 * s;
    const sy = fy + Math.sin(ang) * 8.5 * s;
    ctx.fillStyle = i % 2 === 0 ? "#64748b" : "#475569";
    ctx.beginPath();
    ctx.ellipse(sx, sy, 5.2 * s, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flames & rising embers when lit
  if (warmth > 0.05) {
    const flames = [
      { offsetX: -5 * s, h: 26 * s, w: 9 * s, speed: 6.5, phase: 0, color: "#f97316" },
      { offsetX: 5 * s,  h: 24 * s, w: 8 * s, speed: 7.2, phase: 1.8, color: "#fb923c" },
      { offsetX: 0,      h: 32 * s, w: 10 * s, speed: 5.8, phase: 0.9, color: "#facc15" }
    ];

    flames.forEach((fl) => {
      const sway = Math.sin(timeSec * fl.speed + fl.phase) * 4 * s;
      const stretch = 0.88 + 0.2 * Math.cos(timeSec * (fl.speed * 1.3) + fl.phase);
      const fh = fl.h * stretch * warmth;

      ctx.globalAlpha = 0.88 * warmth;
      ctx.fillStyle = fl.color;
      ctx.beginPath();
      ctx.moveTo(fx + fl.offsetX - fl.w / 2, fy - 1 * s);
      ctx.quadraticCurveTo(fx + fl.offsetX - fl.w * 0.6, fy - fh * 0.55, fx + fl.offsetX + sway, fy - fh);
      ctx.quadraticCurveTo(fx + fl.offsetX + fl.w * 0.6, fy - fh * 0.55, fx + fl.offsetX + fl.w / 2, fy - 1 * s);
      ctx.closePath();
      ctx.fill();
    });

    fireEmbers.forEach((em) => {
      em.age += dt * em.speed;
      if (em.age >= 1) em.age = 0;

      const ex = fx + em.xDrift * em.age + Math.sin(timeSec * 4 + em.age * 10) * 3 * s;
      const ey = fy - 12 * s - em.age * 46 * s;
      ctx.fillStyle = `rgba(254, 215, 102, ${(1 - em.age) * warmth * 0.9})`;
      ctx.beginPath();
      ctx.arc(ex, ey, em.size * s, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  ctx.restore();
}

// ==========================================
// MILESTONE 3B: LOG CABIN & PORCH LIGHTS
// ==========================================

let cabinDoorOpen = 0; // 0 = closed, 1 = fully open

function drawCabin(hour, timeSec, dt) {
  const warmth = getNightWarmthFactor(hour);

  const cx = width * 0.40;
  const groundY = height * 0.755;
  const s = Math.min(width, height) / 760;

  const cabinW = 195 * s;
  const wallH = 92 * s;
  const roofH = 74 * s;
  const porchW = 248 * s;
  const porchDeckH = 11 * s;
  const porchFloorY = groundY - 12 * s;
  const wallBottomY = porchFloorY;
  const wallTopY = wallBottomY - wallH;

  hotspots.cabin = {
    x: cx - porchW * 0.52,
    y: wallTopY - roofH,
    w: porchW * 1.04,
    h: roofH + wallH + 12 * s
  };

  ctx.save();

  // 1. Soft snow shadow beneath porch
  ctx.fillStyle = "rgba(15, 23, 42, 0.20)";
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 3 * s, porchW * 0.54, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Back Chimney & Rising Smoke
  const chimneyX = cx + cabinW * 0.24;
  const chimneyW = 22 * s;
  const chimneyTopY = wallTopY - roofH - 14 * s;
  const chimneyBottomY = wallTopY - roofH * 0.35;

  drawChimneySmoke(chimneyX, chimneyTopY, timeSec, dt);

  ctx.fillStyle = "#5c5358";
  ctx.fillRect(chimneyX - chimneyW / 2, chimneyTopY, chimneyW, chimneyBottomY - chimneyTopY);
  ctx.fillStyle = "#453e42";
  ctx.fillRect(chimneyX - chimneyW * 0.62, chimneyTopY - 4 * s, chimneyW * 1.24, 5 * s);
  ctx.fillStyle = "#f1f5f9";
  ctx.beginPath();
  ctx.ellipse(chimneyX, chimneyTopY - 5 * s, chimneyW * 0.62, 3.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3. Wrap-around porch deck & support posts
  ctx.fillStyle = "#4a2c18";
  ctx.fillRect(cx - porchW / 2, porchFloorY, porchW, porchDeckH);
  ctx.fillStyle = "#361f10";
  [-0.46, -0.22, 0.22, 0.46].forEach((offset) => {
    ctx.fillRect(cx + porchW * offset - 3 * s, porchFloorY + porchDeckH, 6 * s, 11 * s);
  });

  // 4. Horizontal Log Walls
  const logCount = 8;
  const singleLogH = wallH / logCount;
  for (let i = 0; i < logCount; i++) {
    const ly = wallTopY + i * singleLogH;
    ctx.fillStyle = i % 2 === 0 ? "#6e4226" : "#633a20";
    ctx.beginPath();
    ctx.roundRect(cx - cabinW / 2 - 4 * s, ly, cabinW + 8 * s, singleLogH + 1, 4 * s);
    ctx.fill();

    ctx.strokeStyle = "rgba(32, 17, 8, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - cabinW / 2, ly + singleLogH);
    ctx.lineTo(cx + cabinW / 2, ly + singleLogH);
    ctx.stroke();

    // Rounded log ends on corners
    ctx.fillStyle = "#8c5837";
    ctx.beginPath();
    ctx.arc(cx - cabinW / 2 - 2 * s, ly + singleLogH / 2, singleLogH * 0.44, 0, Math.PI * 2);
    ctx.arc(cx + cabinW / 2 + 2 * s, ly + singleLogH / 2, singleLogH * 0.44, 0, Math.PI * 2);
    ctx.fill();
  }

    // 5. Front Door & Festive Wreath (swings open when Santa enters/exits!)
  const doorW = 32 * s;
  const doorH = 56 * s;
  const doorX = cx - doorW / 2;
  const doorY = wallBottomY - doorH;

  // Door frame
  ctx.fillStyle = "#3d2211";
  ctx.fillRect(doorX - 3 * s, doorY - 3 * s, doorW + 6 * s, doorH + 3 * s);

  // Warm firelit interior visible behind the open door
  if (cabinDoorOpen > 0.01) {
    ctx.fillStyle = "#ffbe55";
    ctx.fillRect(doorX, doorY, doorW, doorH);

    // Warm golden light spilling out onto the porch deck & steps
    const doorSpill = ctx.createRadialGradient(
      cx, wallBottomY, 4 * s,
      cx, wallBottomY + 12 * s, 48 * s
    );
    doorSpill.addColorStop(0, `rgba(255, 224, 140, ${0.55 * cabinDoorOpen})`);
    doorSpill.addColorStop(1, "rgba(255, 190, 85, 0)");
    ctx.fillStyle = doorSpill;
    ctx.beginPath();
    ctx.arc(cx, wallBottomY + 8 * s, 48 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Swinging Door Leaf (hinged on the left edge, narrows smoothly in perspective as it opens)
  const openRatio = Math.max(0.12, 1 - cabinDoorOpen * 0.88);
  const visibleDoorW = doorW * openRatio;

  ctx.fillStyle = "#522f18";
  ctx.fillRect(doorX, doorY, visibleDoorW, doorH);

  // Brass doorknob (scales horizontally with door swing)
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.arc(doorX + visibleDoorW - 6 * s * openRatio, doorY + doorH * 0.54, 2.2 * s * openRatio, 0, Math.PI * 2);
  ctx.fill();

  // Pine wreath with red berries & bow (perspectively foreshortens as door swings open!)
  ctx.save();
  ctx.translate(doorX + visibleDoorW * 0.5, doorY + doorH * 0.36);
  ctx.scale(openRatio, 1);

  const wreathR = 8.5 * s;
  ctx.strokeStyle = "#1e4d2b";
  ctx.lineWidth = 4.2 * s;
  ctx.beginPath();
  ctx.arc(0, 0, wreathR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#dc2626";
  [0, 1.3, 2.6, 3.9, 5.2].forEach((ang) => {
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * wreathR, Math.sin(ang) * wreathR, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.beginPath();
  ctx.arc(-2.5 * s, wreathR + 1 * s, 2.2 * s, 0, Math.PI * 2);
  ctx.arc(2.5 * s, wreathR + 1 * s, 2.2 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();


  // 6. Warm Glowing Windows
  const flicker = 0.92 + 0.08 * Math.sin(timeSec * 5.5) * Math.cos(timeSec * 3.1);
  const windowPositions = [cx - cabinW * 0.29, cx + cabinW * 0.29];
  const winW = 34 * s;
  const winH = 34 * s;
  const winY = wallTopY + 26 * s;

  windowPositions.forEach((wx) => {
    if (warmth > 0.02) {
      const winHalo = ctx.createRadialGradient(wx, winY + winH / 2, 4 * s, wx, winY + winH / 2, 56 * s);
      winHalo.addColorStop(0, `rgba(255, 198, 107, ${0.42 * warmth * flicker})`);
      winHalo.addColorStop(1, "rgba(255, 180, 80, 0)");
      ctx.fillStyle = winHalo;
      ctx.beginPath();
      ctx.arc(wx, winY + winH / 2, 56 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#381f0f";
    ctx.fillRect(wx - winW / 2 - 3 * s, winY - 3 * s, winW + 6 * s, winH + 6 * s);

    ctx.fillStyle = lerpColor("#2b3d52", "#ffbe55", warmth * flicker);
    ctx.fillRect(wx - winW / 2, winY, winW, winH);

    if (warmth > 0.05) {
      const innerGlow = ctx.createRadialGradient(wx, winY + winH * 0.65, 2 * s, wx, winY + winH * 0.5, winW * 0.75);
      innerGlow.addColorStop(0, `rgba(255, 243, 196, ${0.85 * warmth * flicker})`);
      innerGlow.addColorStop(1, "rgba(255, 166, 43, 0)");
      ctx.fillStyle = innerGlow;
      ctx.fillRect(wx - winW / 2, winY, winW, winH);
    }

    // Window cross-panes
    ctx.strokeStyle = "#381f0f";
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(wx, winY);
    ctx.lineTo(wx, winY + winH);
    ctx.moveTo(wx - winW / 2, winY + winH / 2);
    ctx.lineTo(wx + winW / 2, winY + winH / 2);
    ctx.stroke();
  });

  // 7. Triangular Snow-Topped Roof
  const roofPeakY = wallTopY - roofH;
  const roofLeftX = cx - porchW * 0.53;
  const roofRightX = cx + porchW * 0.53;
  const roofEaveY = wallTopY + 6 * s;

  ctx.fillStyle = "#54311b";
  ctx.beginPath();
  ctx.moveTo(cx, roofPeakY);
  ctx.lineTo(roofRightX, roofEaveY);
  ctx.lineTo(roofLeftX, roofEaveY);
  ctx.closePath();
  ctx.fill();

  // Attic round window
  const atticY = roofPeakY + roofH * 0.48;
  ctx.fillStyle = "#381f0f";
  ctx.beginPath();
  ctx.arc(cx, atticY, 10 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lerpColor("#2b3d52", "#ffbe55", warmth * flicker);
  ctx.beginPath();
  ctx.arc(cx, atticY, 7.5 * s, 0, Math.PI * 2);
  ctx.fill();

  // Snow blanket on roof
  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 11 * s;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(roofLeftX - 2 * s, roofEaveY);
  ctx.lineTo(cx, roofPeakY);
  ctx.lineTo(roofRightX + 2 * s, roofEaveY);
  ctx.stroke();

  // 8. Porch Pillars, Railings & Steps
  const pillarXs = [cx - porchW * 0.47, cx - porchW * 0.16, cx + porchW * 0.16, cx + porchW * 0.47];
  ctx.fillStyle = "#5c361e";
  pillarXs.forEach((px) => {
    ctx.fillRect(px - 3 * s, roofEaveY, 6 * s, porchFloorY - roofEaveY);
  });

  const railTopY = porchFloorY - 22 * s;
  ctx.strokeStyle = "#6e4226";
  ctx.lineWidth = 3 * s;

  const railSpans = [
    [pillarXs[0], pillarXs[1]],
    [pillarXs[2], pillarXs[3]]
  ];

  railSpans.forEach(([xStart, xEnd]) => {
    ctx.beginPath();
    ctx.moveTo(xStart, railTopY);
    ctx.lineTo(xEnd, railTopY);
    ctx.moveTo(xStart, porchFloorY - 4 * s);
    ctx.lineTo(xEnd, porchFloorY - 4 * s);
    ctx.stroke();

    ctx.lineWidth = 1.6 * s;
    for (let sx = xStart + 8 * s; sx < xEnd; sx += 9 * s) {
      ctx.beginPath();
      ctx.moveTo(sx, railTopY);
      ctx.lineTo(sx, porchFloorY - 4 * s);
      ctx.stroke();
    }
    ctx.lineWidth = 3 * s;
  });

  // Steps
  const stepW = 46 * s;
  ctx.fillStyle = "#5c361e";
  ctx.fillRect(cx - stepW / 2, porchFloorY + 4 * s, stepW, 6 * s);
  ctx.fillStyle = "#4a2c18";
  ctx.fillRect(cx - (stepW + 8 * s) / 2, porchFloorY + 10 * s, stepW + 8 * s, 6 * s);

  // 9. Porch String Lights (lit dusk-to-dawn)
  const swagSegments = 5;
  const totalSpan = roofRightX - roofLeftX - 12 * s;
  const segW = totalSpan / swagSegments;
  const wireStartX = roofLeftX + 6 * s;
  const wireY = roofEaveY + 3 * s;

  ctx.strokeStyle = "rgba(30, 27, 24, 0.7)";
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  for (let i = 0; i < swagSegments; i++) {
    const x1 = wireStartX + i * segW;
    const x2 = x1 + segW;
    ctx.moveTo(x1, wireY);
    ctx.quadraticCurveTo((x1 + x2) / 2, wireY + 9 * s, x2, wireY);
  }
  ctx.stroke();

  for (let i = 0; i < swagSegments; i++) {
    const x1 = wireStartX + i * segW;
    const x2 = x1 + segW;
    for (let b = 1; b <= 4; b++) {
      const t = b / 5;
      const bx = lerp(x1, x2, t);
      const by = wireY + 4 * t * (1 - t) * (9 * s);
      const bulbTwinkle = 0.8 + 0.2 * Math.sin(timeSec * 3.5 + i * 2 + b);

      if (warmth > 0.05) {
        const bGlow = ctx.createRadialGradient(bx, by, 0.5, bx, by, 10 * s);
        bGlow.addColorStop(0, `rgba(255, 232, 150, ${0.85 * warmth * bulbTwinkle})`);
        bGlow.addColorStop(1, "rgba(255, 200, 90, 0)");
        ctx.fillStyle = bGlow;
        ctx.beginPath();
        ctx.arc(bx, by, 10 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = warmth > 0.05 ? "#fff7cc" : "rgba(226, 232, 240, 0.55)";
      ctx.beginPath();
      ctx.arc(bx, by + 1.5 * s, 2.1 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

// Create snowflakes pool
const MAX_SNOWFLAKES = 260;
const snowflakes = Array.from({ length: MAX_SNOWFLAKES }, (_, i) => ({
  index: i,
  x: Math.random() * window.innerWidth,
  y: Math.random() * window.innerHeight,
  radius: Math.random() * 2.6 + 1.0,
  speedY: Math.random() * 0.9 + 0.4,
  drift: Math.random() * 0.6 - 0.3,
  wobble: Math.random() * Math.PI * 2
}));

function drawSky(state, hour, timeSec) {
  // Gradient background
  const grad = ctx.createLinearGradient(0, 0, 0, height * 0.8);
  grad.addColorStop(0, state.topColor);
  grad.addColorStop(1, state.bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

    // Stars
  if (state.starAlpha > 0.01) {
    stars.forEach((star) => {
      const twinkle = 0.55 + 0.45 * Math.sin(timeSec * star.twinkleSpeed + star.phase);
      const alpha = state.starAlpha * twinkle;
      const sx = star.x * width;
      const sy = star.y * height;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = star.color;
      ctx.strokeStyle = star.color;

      // Soft glowing center dot
      ctx.beginPath();
      ctx.arc(sx, sy, star.radius, 0, Math.PI * 2);
      ctx.fill();

      // Delicate 4-point sparkle flare on brighter stars
      if (star.isSparkle) {
        const flareSize = star.radius * 3.8 * twinkle;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(sx - flareSize, sy);
        ctx.lineTo(sx + flareSize, sy);
        ctx.moveTo(sx, sy - flareSize);
        ctx.lineTo(sx, sy + flareSize);
        ctx.stroke();
      }

      ctx.restore();
    });
  }


  // Northern Lights (Aurora Borealis) at night
  if (state.auroraAlpha > 0.01) {
    drawAurora(state.auroraAlpha, timeSec);
  }

  // Sun (visible ~6:00 AM to 6:30 PM)
  if (hour >= 6 && hour <= 18.5) {
    const sunProgress = (hour - 6) / 12.5; // 0 to 1 across the sky
    const sunX = lerp(width * 0.12, width * 0.88, sunProgress);
    const sunY = height * 0.62 - Math.sin(sunProgress * Math.PI) * (height * 0.46);
    hotspots.celestial = { x: sunX, y: sunY, r: 44 };
    const sunFade = Math.sin(sunProgress * Math.PI);

    // Soft warm glow
    const glow = ctx.createRadialGradient(sunX, sunY, 5, sunX, sunY, 110);
    glow.addColorStop(0, `rgba(255, 245, 214, ${0.9 * sunFade})`);
    glow.addColorStop(0.35, `rgba(255, 214, 153, ${0.35 * sunFade})`);
    glow.addColorStop(1, "rgba(255, 214, 153, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 110, 0, Math.PI * 2);
    ctx.fill();

    // Sun core
    ctx.fillStyle = `rgba(255, 250, 235, ${Math.min(1, sunFade * 1.4)})`;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 22, 0, Math.PI * 2);
    ctx.fill();
  }

   // Moon (visible ~6:30 PM to 6:00 AM, shaped to the real-time lunar phase!)
  if (hour >= 18.5 || hour <= 6) {
    const moonHour = hour >= 18.5 ? hour - 18.5 : hour + 5.5;
    const moonProgress = moonHour / 11.5;
    const moonX = lerp(width * 0.15, width * 0.85, moonProgress);
    const moonY = height * 0.58 - Math.sin(moonProgress * Math.PI) * (height * 0.42);
    hotspots.celestial = { x: moonX, y: moonY, r: 44 };
    const moonFade = Math.sin(moonProgress * Math.PI);
    const phase = getMoonPhase(); // 0 = New, 0.5 = Full, 1 = New
    const illumination = 1 - Math.abs(phase - 0.5) * 2; // 0 at New Moon, 1 at Full Moon
    const r = 18;

    // Soft lunar halo scales in brightness with how full the moon is
    const haloIntensity = (0.12 + 0.36 * illumination) * moonFade;
    const halo = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 85);
    halo.addColorStop(0, `rgba(226, 238, 255, ${haloIntensity})`);
    halo.addColorStop(1, "rgba(226, 238, 255, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 85, 0, Math.PI * 2);
    ctx.fill();

    // Draw phase-accurate moon onto a small offscreen canvas so shadow cutouts never erase the stars/sky
    const moonSize = r * 2 + 8;
    const mCanvas = document.createElement("canvas");
    mCanvas.width = moonSize;
    mCanvas.height = moonSize;
    const mCtx = mCanvas.getContext("2d");
    const cx = moonSize / 2;
    const cy = moonSize / 2;

    // 1. Faint earthshine silhouette of the dark lunar disc
    mCtx.fillStyle = `rgba(200, 215, 240, ${0.14 * moonFade})`;
    mCtx.beginPath();
    mCtx.arc(cx, cy, r, 0, Math.PI * 2);
    mCtx.fill();

    // 2. Lit portion of the moon (uses destination-out cutout for crisp crescent/gibbous terminator)
    if (illumination > 0.02) {
      mCtx.fillStyle = `rgba(248, 250, 255, ${Math.min(1, moonFade * 1.5)})`;
      mCtx.beginPath();
      mCtx.arc(cx, cy, r, 0, Math.PI * 2);
      mCtx.fill();

      // Carve out the unlit shadow side using an elliptical terminator
      mCtx.globalCompositeOperation = "destination-out";
      mCtx.fillStyle = "rgba(0, 0, 0, 1)";
      const isWaxing = phase < 0.5;
      // Offset shifts from +2r (New) -> 0 (Quarter) -> -2r (Full)
      const k = Math.cos(phase * Math.PI * 2); // +1 at New, 0 at Quarter, -1 at Full
      const shadowOffsetX = (isWaxing ? -1 : 1) * r * (1 - k);

      mCtx.beginPath();
      mCtx.arc(cx + shadowOffsetX, cy, r * 1.02, 0, Math.PI * 2);
      mCtx.fill();
    }

    ctx.drawImage(mCanvas, moonX - cx, moonY - cy);
  }
}

function drawAurora(alpha, timeSec) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";

  const curtains = [
    {
      yBase: 0.34,
      heightRatio: 0.28,
      amp: 26,
      freq: 0.0035,
      speed: 0.45,
      phase: 0,
      lowColor: "52, 211, 153",   // Vibrant emerald green
      midColor: "45, 212, 191",   // Luminous teal
      highColor: "168, 85, 247",  // Soft violet crown
      opacity: 0.20
    },
    {
      yBase: 0.27,
      heightRatio: 0.24,
      amp: 20,
      freq: 0.005,
      speed: -0.32,
      phase: 2.1,
      lowColor: "74, 222, 128",   // Bright mint-green
      midColor: "56, 189, 248",   // Arctic cyan
      highColor: "192, 132, 252", // Lavender glow
      opacity: 0.16
    }
  ];

  curtains.forEach((c) => {
    const step = 16;
    const beamRadiusX = 48; // Wide horizontal feathering eliminates all vertical seams
    const maxPillarH = height * c.heightRatio;

    for (let x = -beamRadiusX; x <= width + beamWidthSafe(beamRadiusX); x += step) {
      const waveY =
        Math.sin(x * c.freq + timeSec * c.speed + c.phase) * c.amp +
        Math.cos(x * (c.freq * 2.1) - timeSec * (c.speed * 0.7)) * (c.amp * 0.45);

      const baseY = height * c.yBase + waveY;

      // Broad, slow-rolling brightness swells (no narrow vertical striping!)
      const broadSwell =
        0.72 +
        0.28 * Math.sin(x * 0.0045 + timeSec * 0.7 + c.phase) *
        Math.cos(x * 0.003 - timeSec * 0.45);

      const pillarH = maxPillarH * (0.7 + 0.35 * broadSwell);
      const localAlpha = alpha * c.opacity * broadSwell;

      if (localAlpha > 0.005) {
        const centerY = baseY - pillarH * 0.48;
        const radiusY = pillarH * 0.56;

        // Transform space so a circular radial gradient stretches into a soft vertical plume
        ctx.save();
        ctx.translate(x, centerY);
        ctx.scale(beamRadiusX, radiusY);

        const grad = ctx.createRadialGradient(0, 0.25, 0.05, 0, 0, 1);
        grad.addColorStop(0, `rgba(${c.lowColor}, ${localAlpha})`);
        grad.addColorStop(0.45, `rgba(${c.midColor}, ${localAlpha * 0.6})`);
        grad.addColorStop(0.78, `rgba(${c.highColor}, ${localAlpha * 0.25})`);
        grad.addColorStop(1, `rgba(${c.highColor}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  });

  // Soft ambient horizon glow beneath the curtains
  const ambientGlow = ctx.createRadialGradient(
    width * 0.5, height * 0.3, 20,
    width * 0.5, height * 0.3, width * 0.55
  );
  ambientGlow.addColorStop(0, `rgba(52, 211, 153, ${0.14 * alpha})`);
  ambientGlow.addColorStop(0.6, `rgba(139, 92, 246, ${0.07 * alpha})`);
  ambientGlow.addColorStop(1, "rgba(15, 23, 42, 0)");
  ctx.fillStyle = ambientGlow;
  ctx.fillRect(0, 0, width, height * 0.6);

  ctx.restore();
}

function beamWidthSafe(r) {
  return r;
}


function drawSnow(intensity, timeSec) {
  const activeCount = Math.floor(MAX_SNOWFLAKES * intensity);

  for (let i = 0; i < snowflakes.length; i++) {
    const flake = snowflakes[i];
    flake.y += flake.speedY * (0.7 + intensity * 0.6);
    flake.x += flake.drift + Math.sin(timeSec + flake.wobble) * 0.35;

    if (flake.y > height) {
      flake.y = -5;
      flake.x = Math.random() * width;
    }
    if (flake.x > width) flake.x = 0;
    if (flake.x < 0) flake.x = width;

    // Only draw flakes up to the current time-of-day density
    if (i < activeCount) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ==========================================
// MILESTONE 3C: THE SNOWMAN FAMILY
// ==========================================

function drawSingleSnowman(x, y, scale, scarfColor, hatColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft snow shadow
  ctx.fillStyle = "rgba(15, 23, 42, 0.16)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stick arms
  ctx.strokeStyle = "#4a2c18";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-11, -24);
  ctx.lineTo(-24, -32);
  ctx.moveTo(-20, -29);
  ctx.lineTo(-23, -36);
  ctx.moveTo(11, -24);
  ctx.lineTo(24, -31);
  ctx.moveTo(20, -29);
  ctx.lineTo(24, -35);
  ctx.stroke();

  // 3 Stacked Snowballs
  [
    { cy: -11, r: 14 },
    { cy: -27, r: 10.5 },
    { cy: -40, r: 7.8 }
  ].forEach((b) => {
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(0, b.cy, b.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  });

  // Coal buttons
  ctx.fillStyle = "#1e293b";
  [-24, -29].forEach((by) => {
    ctx.beginPath();
    ctx.arc(0, by, 1.4, 0, Math.PI * 2);
    ctx.fill();
  });

  // Scarf & hanging tail
  ctx.fillStyle = scarfColor;
  ctx.beginPath();
  ctx.roundRect(-8.5, -34.5, 17, 4.2, 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(3, -32, 4.2, 11, 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(-2.6, -41.5, 1.2, 0, Math.PI * 2);
  ctx.arc(2.6, -41.5, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Carrot nose
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.moveTo(0, -39.5);
  ctx.lineTo(6.5, -38.5);
  ctx.lineTo(0, -37.6);
  ctx.closePath();
  ctx.fill();

  // Winter beanie & pom-pom
  ctx.fillStyle = hatColor;
  ctx.beginPath();
  ctx.arc(0, -44.5, 7.2, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#f1f5f9";
  ctx.beginPath();
  ctx.roundRect(-7.8, -46, 15.6, 2.8, 1.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -52.5, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSnowmanFamily() {
  const s = Math.min(width, height) / 760;
  const baseX = width * 0.61;
  const baseY = height * 0.765;

  drawSingleSnowman(baseX, baseY, 1.05 * s, "#dc2626", "#991b1b");
  drawSingleSnowman(baseX + 27 * s, baseY + 5 * s, 0.72 * s, "#f59e0b", "#d97706");
  drawSingleSnowman(baseX + 54 * s, baseY + 2 * s, 0.96 * s, "#059669", "#065f46");
}

// ==========================================
// MILESTONE 4A: FADING SNOW TRACKS & BIRDS
// ==========================================

const snowTracks = []; // Stores { x, y, type, age, maxAge }
let activeWildlife = null; // Holds the currently active animal event
let nextEventTimer = 2.5;  // Seconds until next animal event starts

// Stamp a footprint in the snow
function addSnowTrack(x, y, type) {
  snowTracks.push({
    x,
    y,
    type, // "rabbit", "deer", "wolf", "bobcat"
    age: 0,
    maxAge: 34 // Gradually covered by snow over ~34 seconds
  });
}

function updateAndDrawTracks(dt, snowIntensity) {
  // Heavier snow covers tracks slightly faster
  const ageRate = 1 + snowIntensity * 0.65;

  for (let i = snowTracks.length - 1; i >= 0; i--) {
    const tr = snowTracks[i];
    tr.age += dt * ageRate;

    if (tr.age >= tr.maxAge) {
      snowTracks.splice(i, 1);
      continue;
    }

    const alpha = (1 - tr.age / tr.maxAge) * 0.34;
    ctx.fillStyle = `rgba(30, 48, 80, ${alpha})`;

    if (tr.type === "rabbit") {
      // Tiny paired hind-foot prints
      ctx.beginPath();
      ctx.ellipse(tr.x - 2, tr.y, 2.2, 1.1, 0.2, 0, Math.PI * 2);
      ctx.ellipse(tr.x + 2, tr.y + 1, 2.2, 1.1, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (tr.type === "deer") {
      // Split cloven hoofprint
      ctx.beginPath();
      ctx.ellipse(tr.x, tr.y - 1.2, 3.0, 1.2, 0, 0, Math.PI * 2);
      ctx.ellipse(tr.x, tr.y + 1.2, 3.0, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Soft rounded paw print (wolf / bobcat)
      ctx.beginPath();
      ctx.ellipse(tr.x, tr.y, 2.8, 1.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// --- SKY BIRDS ---
function createBirdsEvent() {
  const fromLeft = Math.random() > 0.35;
  const count = Math.floor(Math.random() * 3) + 3; // 3 to 5 birds
  const baseY = height * (0.14 + Math.random() * 0.16);
  const dir = fromLeft ? 1 : -1;

  return {
    type: "birds",
    dir,
    birds: Array.from({ length: count }, (_, i) => ({
      x: (fromLeft ? -0.06 : 1.06) * width - dir * i * 32,
      y: baseY + Math.abs(i - Math.floor(count / 2)) * 14 + (Math.random() - 0.5) * 8,
      speed: (58 + Math.random() * 14) * dir,
      flapPhase: i * 1.1
    }))
  };
}

function updateAndDrawBirds(ev, dt, timeSec) {
  let anyOnScreen = false;

  ctx.save();
  ctx.strokeStyle = "rgba(30, 41, 59, 0.65)";
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";

  ev.birds.forEach((b) => {
    b.x += b.speed * dt;
    b.y += Math.sin(timeSec * 2 + b.flapPhase) * 0.15;

    if ((ev.dir === 1 && b.x < width + 60) || (ev.dir === -1 && b.x > -60)) {
      anyOnScreen = true;
    }

    const wingY = Math.sin(timeSec * 7.5 + b.flapPhase) * 5.5;
    ctx.beginPath();
    ctx.moveTo(b.x - 7, b.y + wingY);
    ctx.quadraticCurveTo(b.x - 3, b.y - 3, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 3, b.y - 3, b.x + 7, b.y + wingY);
    ctx.stroke();
  });

  ctx.restore();
  return anyOnScreen;
}

// ==========================================
// MILESTONE 4B: SNOW RABBITS, DEER & SCHEDULER
// ==========================================

// --- SNOW RABBITS (Hop in, chase each other in circles, dart off) ---
function createRabbitsEvent() {
  const fromLeft = Math.random() > 0.5;
  const startX = fromLeft ? -40 : width + 40;
  const playCenterX = width * (0.28 + Math.random() * 0.42);
  const playCenterY = height * 0.875;

  return {
    type: "rabbits",
    state: "enter", // "enter" -> "play" -> "exit"
    timer: 0,
    playCenterX,
    playCenterY,
    exitX: fromLeft ? width + 60 : -60,
    rabbits: [
      { x: startX, y: playCenterY, vx: 0, vy: 0, hopPhase: 0, stepDist: 0, dir: fromLeft ? 1 : -1, color: "#f8fafc" },
      { x: startX - (fromLeft ? 34 : -34), y: playCenterY + 6, vx: 0, vy: 0, hopPhase: 1.6, stepDist: 0, dir: fromLeft ? 1 : -1, color: "#e2e8f0" }
    ]
  };
}

function drawRabbitSprite(r, timeSec, s) {
  const hopHeight = Math.abs(Math.sin(r.hopPhase)) * 9 * s;
  ctx.save();
  ctx.translate(r.x, r.y - hopHeight);
  ctx.scale(r.dir * s * 1.15, s * 1.15);

  // Stronger ground shadow directly underneath to anchor the rabbit
  ctx.fillStyle = "rgba(15, 23, 42, 0.26)";
  ctx.beginPath();
  ctx.ellipse(0, hopHeight + 2, 11, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();

  const outlineColor = "rgba(51, 65, 85, 0.55)";
  ctx.lineWidth = 1.2;

  // Back ear (slightly shaded for depth)
  ctx.fillStyle = "#e2e8f0";
  ctx.strokeStyle = outlineColor;
  ctx.beginPath();
  ctx.ellipse(8.2, -17.5, 1.8, 5.5, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Fluffy cotton tail
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-10, -5, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft white body with subtle outline
  ctx.fillStyle = r.color;
  ctx.beginPath();
  ctx.ellipse(-1, -6, 9.8, 7.0, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle warm-taupe back shading so the fur has volume
  ctx.fillStyle = "rgba(148, 163, 184, 0.22)";
  ctx.beginPath();
  ctx.ellipse(-2, -8.5, 7.2, 3.2, -0.12, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = r.color;
  ctx.beginPath();
  ctx.arc(7.5, -10.5, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Front long ear
  ctx.beginPath();
  ctx.ellipse(5.5, -18, 1.9, 6.0, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Authentic snowshoe-hare dark ear tips (makes ears pop against white snow!)
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.arc(4.3, -23.2, 1.4, 0, Math.PI * 2);
  ctx.arc(8.9, -22.5, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Pink inner ear & dark eye + tiny pink nose
  ctx.fillStyle = "#fda4af";
  ctx.beginPath();
  ctx.ellipse(5.5, -17.5, 0.8, 3.4, -0.22, 0, Math.PI * 2);
  ctx.arc(12.6, -10.2, 1.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(9.4, -11.4, 1.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}


function updateAndDrawRabbits(ev, dt, timeSec) {
  const s = Math.min(width, height) / 760;
  ev.timer += dt;

  if (ev.state === "enter" && ev.timer > 3.6) {
    ev.state = "play";
    ev.timer = 0;
  } else if (ev.state === "play" && ev.timer > 7.5) {
    ev.state = "exit";
    ev.timer = 0;
  }

  let anyVisible = false;

  ev.rabbits.forEach((r, idx) => {
    let targetX = ev.playCenterX;
    let targetY = ev.playCenterY;

    if (ev.state === "enter") {
      targetX = ev.playCenterX + (idx === 0 ? -18 : 18);
      targetY = ev.playCenterY + (idx === 0 ? -4 : 5);
    } else if (ev.state === "play") {
      // Playful figure-eight tag chase around the clearing
      const angle = ev.timer * 2.1 + idx * Math.PI;
      targetX = ev.playCenterX + Math.cos(angle) * 58 * s;
      targetY = ev.playCenterY + Math.sin(angle * 2) * 14 * s;
    } else {
      targetX = ev.exitX;
      targetY = ev.playCenterY + (idx === 0 ? -6 : 6);
    }

    const dx = targetX - r.x;
    const dy = targetY - r.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 3) {
      const speed = ev.state === "play" ? 95 * s : 78 * s;
      const moveX = (dx / dist) * speed * dt;
      const moveY = (dy / dist) * speed * 0.6 * dt;
      r.x += moveX;
      r.y += moveY;
      r.dir = moveX >= 0 ? 1 : -1;
      r.hopPhase += dt * 13;
      r.stepDist += Math.hypot(moveX, moveY);

      if (r.stepDist > 22 * s) {
        addSnowTrack(r.x, r.y + 2, "rabbit");
        r.stepDist = 0;
      }
    } else {
      r.hopPhase = 0;
    }

    if (r.x > -55 && r.x < width + 55) anyVisible = true;
    drawRabbitSprite(r, timeSec, s);
  });

  return ev.state !== "exit" || anyVisible;
}

// --- DEER / ELK HERD (Bull & Cows stroll in, smoothly graze & look around, walk off) ---
function createDeerEvent() {
  const fromLeft = Math.random() > 0.5;
  const dir = fromLeft ? 1 : -1;
  const herdSize = Math.random() > 0.35 ? 3 : 2; // 2 or 3 elk together
  const baseStopX = width * (0.36 + Math.random() * 0.28);
  const baseY = height * 0.875; // Clean foreground path well in front of campfire & inner trees

  const members = Array.from({ length: herdSize }, (_, i) => {
    const isBull = i === 0;
    const xSpacing = -dir * (i * 56 + (Math.random() - 0.5) * 12);
    // Keep all 3 following the same narrow trail (tiny ±3px offset so nobody hits fire or trees)
    const yOffset = i === 0 ? 0 : (i === 1 ? 3 : -2);

    return {
      x: (fromLeft ? -80 : width + 80) + xSpacing,
      y: baseY + yOffset,
      stopX: baseStopX + xSpacing,
      exitX: (fromLeft ? width + 90 : -90) + xSpacing,
      dir,
      state: "walkIn",
      timer: 0,
      pauseDuration: 5.5 + Math.random() * 1.6,
      walkPhase: i * 1.7,
      stepDist: 0,
      hasAntlers: isBull,
      scaleMult: isBull ? 1.18 : 1.02,
      coatColor: isBull ? "#7c5236" : "#8c6244",
      headAngle: 0,
      targetHeadAngle: 0,
      headActionTimer: 0.5 + i * 0.7
    };
  });

  return {
    type: "deer",
    members
  };
}


function drawSingleElk(elk, s) {
  const isWalking = elk.state === "walkIn" || elk.state === "walkOut";
  const legSwing = isWalking ? Math.sin(elk.walkPhase) * 6 : 0;
  const sc = s * elk.scaleMult;

  ctx.save();
  ctx.translate(elk.x, elk.y);
  ctx.scale(elk.dir * sc, sc);

  // Soft snow shadow
  ctx.fillStyle = "rgba(15, 23, 42, 0.18)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 22, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Slender legs
  ctx.strokeStyle = "#5c3d28";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  [
    { x: -11, swing: legSwing },
    { x: -7,  swing: -legSwing },
    { x: 9,   swing: -legSwing },
    { x: 13,  swing: legSwing }
  ].forEach((leg) => {
    ctx.beginPath();
    ctx.moveTo(leg.x, -18);
    ctx.lineTo(leg.x + leg.swing, 0);
    ctx.stroke();
  });

  // Torso
  ctx.fillStyle = elk.coatColor;
  ctx.beginPath();
  ctx.ellipse(0, -23, 17, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cream belly & white rump patch/tail
  ctx.fillStyle = "#d6bfa9";
  ctx.beginPath();
  ctx.ellipse(1, -18, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(-17, -26, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Neck & Head (uses smoothly interpolated headAngle — zero snapping!)
  ctx.save();
  ctx.translate(13, -27);
  ctx.rotate(elk.headAngle);

  ctx.fillStyle = elk.coatColor;
  ctx.beginPath();
  ctx.roundRect(-3.5, -16, 7.5, 18, 3.5);
  ctx.fill();

  // Snout
  ctx.beginPath();
  ctx.ellipse(4, -17, 7.5, 4.8, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Ear
  ctx.beginPath();
  ctx.ellipse(-2, -21, 2.2, 4.5, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Eye & dark nose
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(4.5, -18, 1.2, 0, Math.PI * 2);
  ctx.arc(10.8, -16.5, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Bull Elk Antlers (cows have none)
  if (elk.hasAntlers) {
    ctx.strokeStyle = "#d6c7b2";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-1, -21);
    ctx.lineTo(-4, -33);
    ctx.lineTo(1, -38);
    ctx.moveTo(-2.5, -27);
    ctx.lineTo(3, -30);
    ctx.moveTo(-3.5, -31);
    ctx.lineTo(-8, -35);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

function updateAndDrawDeer(ev, dt) {
  const s = Math.min(width, height) / 760;
  let anyActive = false;

  // Sort back-to-front by Y so nearer elk overlap farther elk naturally
  const sortedMembers = [...ev.members].sort((a, b) => a.y - b.y);

  ev.members.forEach((elk) => {
    elk.timer += dt;

    if (elk.state === "walkIn") {
      anyActive = true;
      elk.targetHeadAngle = 0.04 * Math.sin(elk.walkPhase * 0.5); // Gentle natural walking bob
      const move = elk.dir * 38 * s * dt;
      elk.x += move;
      elk.walkPhase += dt * 7;
      elk.stepDist += Math.abs(move);

      if (elk.stepDist > 24 * s) {
        addSnowTrack(elk.x, elk.y + 1, "deer");
        elk.stepDist = 0;
      }

      if ((elk.dir === 1 && elk.x >= elk.stopX) || (elk.dir === -1 && elk.x <= elk.stopX)) {
        elk.state = "lookAround";
        elk.timer = 0;
        elk.headActionTimer = 0.4;
      }
    } else if (elk.state === "lookAround") {
      anyActive = true;
      elk.headActionTimer -= dt;

            // Pick a new natural head pose every ~1.8s (alert look up vs. grazing all the way down to the snow)
      if (elk.headActionTimer <= 0) {
        const poses = [-0.14, 0.04, 1.62, 1.68]; // Alert up, neutral, or nose all the way down in the snow
        elk.targetHeadAngle = poses[Math.floor(Math.random() * poses.length)];
        elk.headActionTimer = 1.6 + Math.random() * 1.1;
      }


      if (elk.timer >= elk.pauseDuration) {
        elk.state = "prepareWalk";
        elk.targetHeadAngle = 0; // Smoothly lift head back to neutral before stepping off
      }
    } else if (elk.state === "prepareWalk") {
      anyActive = true;
      elk.targetHeadAngle = 0;
      // Wait until head glides smoothly back to neutral before starting to walk
      if (Math.abs(elk.headAngle) < 0.04) {
        elk.state = "walkOut";
        elk.timer = 0;
      }
    } else if (elk.state === "walkOut") {
      elk.targetHeadAngle = 0.04 * Math.sin(elk.walkPhase * 0.5);
      const move = elk.dir * 42 * s * dt;
      elk.x += move;
      elk.walkPhase += dt * 7.5;
      elk.stepDist += Math.abs(move);

      if (elk.stepDist > 24 * s) {
        addSnowTrack(elk.x, elk.y + 1, "deer");
        elk.stepDist = 0;
      }

      if ((elk.dir === 1 && elk.x <= elk.exitX) || (elk.dir === -1 && elk.x >= elk.exitX)) {
        anyActive = true;
      }
    }

    // Smoothly ease current headAngle toward targetHeadAngle every frame (eliminates robotic snapping)
    elk.headAngle += (elk.targetHeadAngle - elk.headAngle) * Math.min(1, dt * 3.2);
  });

  sortedMembers.forEach((elk) => drawSingleElk(elk, s));
  return anyActive;
}


// ==========================================
// MILESTONE 5A: FIRE-NAPPING WOLVES
// ==========================================

// ==========================================
// MILESTONE 5A: FIRE-NAPPING WOLVES
// ==========================================

function createWolvesEvent() {
  const fromLeft = Math.random() > 0.45;
  const count = Math.floor(Math.random() * 3) + 1; // 1 to 3 wolves
  const fireX = width * 0.52;
  const fireY = height * 0.855;
  const startX = fromLeft ? -70 : width + 70;
  const exitX = fromLeft ? width + 80 : -80;

  // Cozy resting spots around the campfire
  const napSpots = [
    { x: fireX - 58, y: fireY + 6 },
    { x: fireX + 62, y: fireY + 8 },
    { x: fireX - 38, y: fireY + 20 }
  ];

  return {
    type: "wolves",
    state: "trotIn", // "trotIn" -> "lookAround" -> "lieDown" -> "nap" -> "standUp" -> "trotOut"
    timer: 0,
    wolves: Array.from({ length: count }, (_, i) => ({
      x: startX - (fromLeft ? i * 42 : -i * 42),
      y: napSpots[i].y,
      napX: napSpots[i].x,
      napY: napSpots[i].y,
      exitX,
      dir: fromLeft ? 1 : -1,
      walkPhase: i * 1.4,
      stepDist: 0,
      sleepProgress: 0, // 0 = standing, 1 = fully curled up & asleep
      coatColor: i === 1 ? "#64748b" : "#475569"
    }))
  };
}

function drawWolfSprite(w, state, timer, timeSec, s) {
  // Smooth ease-in-out curve for lying down and standing up
  const t = w.sleepProgress * w.sleepProgress * (3 - 2 * w.sleepProgress);
  const breath = t > 0.8 ? Math.sin(timeSec * 2.2) * 0.6 * ((t - 0.8) / 0.2) : 0;

  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.scale(w.dir * s * 1.05, s * 1.05);

  // Soft snow shadow widens slightly as wolf lies down
  ctx.fillStyle = "rgba(15, 23, 42, 0.20)";
  ctx.beginPath();
  ctx.ellipse(0, 2, lerp(20, 18, t), 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const isMoving = state === "trotIn" || state === "trotOut";
  const legSwing = isMoving ? Math.sin(w.walkPhase) * 5.5 : 0;

  // 1. Legs (fold smoothly beneath the body as t -> 1)
  if (t < 0.92) {
    ctx.save();
    ctx.globalAlpha = 1 - t * 0.85;
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    const legTopY = lerp(-12, -3, t);
    const legFootXShift = t * 4; // Paws tuck inward as legs fold
    [
      { x: -10, swing: legSwing, tuck: legFootXShift },
      { x: -6,  swing: -legSwing, tuck: legFootXShift },
      { x: 8,   swing: -legSwing, tuck: -legFootXShift },
      { x: 12,  swing: legSwing, tuck: -legFootXShift }
    ].forEach((leg) => {
      ctx.beginPath();
      ctx.moveTo(leg.x, legTopY);
      ctx.lineTo(leg.x + leg.swing + leg.tuck, 0);
      ctx.stroke();
    });
    ctx.restore();
  }

  // 2. Bushy tail (swings smoothly around to curl over paws as t -> 1)
  const tailX = lerp(-18, -4, t);
  const tailY = lerp(-12, -3, t);
  const tailRx = lerp(8.5, 11, t);
  const tailRy = lerp(3.4, 3.8, t);
  const tailRot = lerp(-0.45, -0.15, t);

  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.ellipse(tailX, tailY, tailRx, tailRy, tailRot, 0, Math.PI * 2);
  ctx.fill();

  // 3. Torso (lowers smoothly from y = -15 to y = -6)
  const bodyY = lerp(-15, -6, t) - breath * 0.3;
  const bodyRy = lerp(7.8, 8.2, t) + breath * 0.4;

  ctx.fillStyle = w.coatColor;
  ctx.beginPath();
  ctx.ellipse(0, bodyY, 15.5, bodyRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lighter silver chest/underbelly fur
  ctx.fillStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.ellipse(lerp(10, 3, t), lerp(-14, -4, t), lerp(6.5, 10, t), lerp(6.2, 4.5, t), lerp(0.2, 0.1, t), 0, Math.PI * 2);
  ctx.fill();

  // 4. Head & Snout (lowers from y = -19 to y = -7 and tucks gently)
  const headX = lerp(14, 11, t);
  const headY = lerp(-19, -7, t);
  const headTurn = state === "lookAround" ? Math.sin(timer * 2.2) * 0.22 : lerp(0, 0.25, t);

  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(headTurn);

  ctx.fillStyle = w.coatColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, lerp(6.4, 6.8, t), lerp(6.4, 5.2, t), 0, 0, Math.PI * 2);
  ctx.fill();

  // Snout
  ctx.beginPath();
  ctx.ellipse(lerp(6.5, 5.2, t), lerp(1, 1.2, t), lerp(5.5, 4.8, t), lerp(3.2, 2.8, t), 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Pointed ears
  ctx.beginPath();
  ctx.moveTo(-3, -4);
  ctx.lineTo(-4, -11);
  ctx.lineTo(1, -5);
  ctx.moveTo(0, -4);
  ctx.lineTo(1, -11);
  ctx.lineTo(4, -4);
  ctx.fill();

  // Eye (open amber when awake -> softly closed curved lid when asleep)
  if (t < 0.65) {
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(2.5, -1.2, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(2.2, -0.5, 2, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  // Dark nose tip
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(lerp(11.5, 9.5, t), lerp(0.5, 1.2, t), 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

function updateAndDrawWolves(ev, dt, timeSec) {
  const s = Math.min(width, height) / 760;
  ev.timer += dt;

  if (ev.state === "trotIn") {
    let allArrived = true;
    ev.wolves.forEach((w) => {
      const dx = w.napX - w.x;
      if (Math.abs(dx) > 4) {
        allArrived = false;
        const step = Math.sign(dx) * 58 * s * dt;
        w.x += step;
        w.dir = Math.sign(dx);
        w.walkPhase += dt * 9;
        w.stepDist += Math.abs(step);
        if (w.stepDist > 24 * s) {
          addSnowTrack(w.x, w.y + 1, "wolf");
          w.stepDist = 0;
        }
      }
    });
    if (allArrived) {
      ev.state = "lookAround";
      ev.timer = 0;
    }
  } else if (ev.state === "lookAround") {
    if (ev.timer > 2.6) {
      ev.state = "lieDown";
      ev.timer = 0;
    }
  } else if (ev.state === "lieDown") {
    // Smoothly curl down over ~1.4 seconds (staggered slightly per wolf so they don't move like robots)
    let allDown = true;
    ev.wolves.forEach((w, idx) => {
      const delay = idx * 0.35;
      if (ev.timer > delay) {
        w.sleepProgress = Math.min(1, w.sleepProgress + dt * 0.72);
      }
      if (w.sleepProgress < 1) allDown = false;
    });
    if (allDown) {
      ev.state = "nap";
      ev.timer = 0;
    }
  } else if (ev.state === "nap") {
    if (ev.timer > 10.0) {
      ev.state = "standUp";
      ev.timer = 0;
    }
  } else if (ev.state === "standUp") {
    // Smoothly rise back up over ~1.4 seconds before trotting away
    let allUp = true;
    ev.wolves.forEach((w, idx) => {
      const delay = idx * 0.3;
      if (ev.timer > delay) {
        w.sleepProgress = Math.max(0, w.sleepProgress - dt * 0.75);
      }
      if (w.sleepProgress > 0) allUp = false;
    });
    if (allUp) {
      ev.state = "trotOut";
      ev.timer = 0;
    }
  } else if (ev.state === "trotOut") {
    let anyVisible = false;
    ev.wolves.forEach((w) => {
      const dx = w.exitX - w.x;
      const step = Math.sign(dx) * 64 * s * dt;
      w.x += step;
      w.dir = Math.sign(dx);
      w.walkPhase += dt * 9.5;
      w.stepDist += Math.abs(step);
      if (w.stepDist > 24 * s) {
        addSnowTrack(w.x, w.y + 1, "wolf");
        w.stepDist = 0;
      }
      if (w.x > -75 && w.x < width + 75) anyVisible = true;
    });
    if (!anyVisible) return false;
  }

  ev.wolves.forEach((w) => drawWolfSprite(w, ev.state, ev.timer, timeSec, s));
  return true;
}



// ==========================================
// MILESTONE 5B: BOBCAT, OWL & FULL SCHEDULER
// ==========================================

// --- TREE-CLIMBING BOBCAT (Enters off-screen, looks around, paws on trunk, leaps into boughs) ---
function createBobcatEvent() {
  const fromLeft = Math.random() > 0.5;
  const dir = fromLeft ? 1 : -1;
  const targetTree = fromLeft
    ? { x: width * 0.91, y: height * 0.84, scale: 1.12 }
    : { x: width * 0.08, y: height * 0.83, scale: 1.05 };

  return {
    type: "bobcat",
    x: fromLeft ? -55 : width + 55,
    y: height * 0.865,
    stopX: width * (fromLeft ? 0.36 : 0.64),
    targetTree,
    dir,
    state: "enter", // "enter" -> "lookAround" -> "stalkToTree" -> "braceOnTree" -> "climb"
    timer: 0,
    walkPhase: 0,
    stepDist: 0,
    climbHeight: 0,
    braceProgress: 0 // 0 = on all fours -> 1 = front paws reared up on tree trunk
  };
}

function drawBobcatSprite(ev, s) {
  ctx.save();
  ctx.translate(ev.x, ev.y - ev.climbHeight);

  if (ev.state === "braceOnTree") {
    // Tilt body upward as front paws reach up onto the trunk
    const tilt = ev.braceProgress * Math.PI * 0.34;
    ctx.rotate(ev.dir === 1 ? -tilt : tilt);
  } else if (ev.state === "climb") {
    // Full vertical climbing angle up the trunk
    ctx.rotate(ev.dir === 1 ? -Math.PI * 0.45 : Math.PI * 0.45);
  }
  ctx.scale(ev.dir * s * 1.08, s * 1.08);

  // Ground shadow (only while on snow)
  if (ev.state !== "climb") {
    ctx.fillStyle = "rgba(15, 23, 42, 0.20)";
    ctx.beginPath();
    ctx.ellipse(0, 2, lerp(16, 10, ev.braceProgress), 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const isMoving = ev.state === "enter" || ev.state === "stalkToTree" || ev.state === "climb";
  const legSwing = isMoving ? Math.sin(ev.walkPhase) * 5.2 : 0;

  // Padded paws & legs (front legs reach forward onto the trunk during braceOnTree)
  ctx.strokeStyle = "#8c6244";
  ctx.lineWidth = 2.9;
  ctx.lineCap = "round";

  const frontReach = ev.state === "braceOnTree" ? ev.braceProgress * 5 : 0;
  [
    { x: -8, swing: legSwing, reach: 0 },
    { x: -4, swing: -legSwing, reach: 0 },
    { x: 7,  swing: -legSwing, reach: frontReach },
    { x: 10, swing: legSwing, reach: frontReach }
  ].forEach((leg) => {
    ctx.beginPath();
    ctx.moveTo(leg.x, -10);
    ctx.lineTo(leg.x + leg.swing + leg.reach, -leg.reach * 0.4);
    ctx.stroke();
  });

  // Short bobbed tail with dark tip
  ctx.fillStyle = "#8c6244";
  ctx.beginPath();
  ctx.ellipse(-13.5, -13.5, 4.5, 2.6, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#291d16";
  ctx.beginPath();
  ctx.arc(-16.5, -15.5, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Tawny spotted torso
  ctx.fillStyle = "#a47551";
  ctx.beginPath();
  ctx.ellipse(0, -13, 13.5, 7.0, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lighter cream chest/belly
  ctx.fillStyle = "#e6d5c3";
  ctx.beginPath();
  ctx.ellipse(2, -9.5, 9.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle dark bobcat spots
  ctx.fillStyle = "rgba(62, 39, 24, 0.45)";
  [
    [-4, -14], [1, -12], [5, -14], [-2, -11], [3, -15]
  ].forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.arc(sx, sy, 1.1, 0, Math.PI * 2);
    ctx.fill();
  });

  // Natural Feline Head & Cheek Ruffs
  const headTilt = ev.state === "lookAround" ? Math.sin(ev.timer * 2.4) * 0.18 : 0;
  ctx.save();
  ctx.translate(12, -16.5);
  ctx.rotate(headTilt);

  // Back ear
  ctx.fillStyle = "#8c6244";
  ctx.beginPath();
  ctx.moveTo(-1, -4.5);
  ctx.lineTo(0.5, -10.5);
  ctx.lineTo(4.2, -4.2);
  ctx.closePath();
  ctx.fill();

  // Fluffy cheek ruffs
  ctx.fillStyle = "#b88762";
  ctx.beginPath();
  ctx.ellipse(-0.5, 1.5, 6.4, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Round feline head
  ctx.fillStyle = "#a47551";
  ctx.beginPath();
  ctx.ellipse(1, -0.5, 6.2, 5.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front triangular cat ear + pink inner ear
  ctx.fillStyle = "#a47551";
  ctx.beginPath();
  ctx.moveTo(-4.2, -3.5);
  ctx.lineTo(-2.8, -10.5);
  ctx.lineTo(1.5, -4.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#e5a9a9";
  ctx.beginPath();
  ctx.moveTo(-3.2, -4.2);
  ctx.lineTo(-2.4, -8.8);
  ctx.lineTo(0.4, -4.8);
  ctx.closePath();
  ctx.fill();

  // Tiny dark lynx tufts attached to ear tips
  ctx.strokeStyle = "#291d16";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-2.8, -10.2);
  ctx.lineTo(-3.2, -12.2);
  ctx.moveTo(0.5, -10.2);
  ctx.lineTo(0.2, -12.2);
  ctx.stroke();

  // Golden-amber cat eye & pink nose
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.ellipse(3.6, -1.2, 1.4, 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(3.8, -1.2, 0.65, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f472b6";
  ctx.beginPath();
  ctx.arc(6.8, 0.6, 1.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

function updateAndDrawBobcat(ev, dt, hour) {
  const s = Math.min(width, height) / 760;
  ev.timer += dt;

  if (ev.state === "enter") {
    const move = ev.dir * 52 * s * dt;
    ev.x += move;
    ev.walkPhase += dt * 9;
    ev.stepDist += Math.abs(move);
    if (ev.stepDist > 20 * s) {
      addSnowTrack(ev.x, ev.y + 1, "bobcat");
      ev.stepDist = 0;
    }
    if ((ev.dir === 1 && ev.x >= ev.stopX) || (ev.dir === -1 && ev.x <= ev.stopX)) {
      ev.state = "lookAround";
      ev.timer = 0;
    }
  } else if (ev.state === "lookAround") {
    if (ev.timer > 2.6) {
      ev.state = "stalkToTree";
      ev.timer = 0;
    }
  } else if (ev.state === "stalkToTree") {
    // Stop right at the base of the trunk (offset slightly toward the side it approaches from)
    const trunkTouchX = ev.targetTree.x - ev.dir * (8 * ev.targetTree.scale);
    const trunkTouchY = ev.targetTree.y;
    const dx = trunkTouchX - ev.x;
    const dy = trunkTouchY - ev.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 4) {
      const moveX = (dx / dist) * 58 * s * dt;
      const moveY = (dy / dist) * 58 * s * dt;
      ev.x += moveX;
      ev.y += moveY;
      ev.walkPhase += dt * 10;
      ev.stepDist += Math.hypot(moveX, moveY);
      if (ev.stepDist > 20 * s) {
        addSnowTrack(ev.x, ev.y + 1, "bobcat");
        ev.stepDist = 0;
      }
    } else {
      ev.state = "braceOnTree";
      ev.timer = 0;
    }
  } else if (ev.state === "braceOnTree") {
    // Rear front paws up onto the pine trunk for ~0.55s before jumping up
    ev.braceProgress = Math.min(1, ev.timer / 0.45);
    if (ev.timer >= 0.6) {
      ev.state = "climb";
      ev.timer = 0;
    }
  } else if (ev.state === "climb") {
    // Leap/scramble upward directly behind the wide lower pine boughs
    ev.x += (ev.targetTree.x - ev.x) * Math.min(1, dt * 8);
    ev.climbHeight += 68 * s * dt;
    ev.walkPhase += dt * 18;

    // Stop right inside the widest, densest boughs (y = -46 * scale) so it vanishes completely hidden inside the tree!
    const denseBoughThreshold = 46 * ev.targetTree.scale;
    if (ev.climbHeight >= denseBoughThreshold) {
      return false;
    }
  }

  drawBobcatSprite(ev, s);

  // Redraw pine boughs over top so the bobcat climbs physically behind the branches
  if (ev.state === "braceOnTree" || ev.state === "climb") {
    const pal = getLandscapePalette(hour);
    drawPineBoughsOnly(ev.targetTree.x, ev.targetTree.y, ev.targetTree.scale, pal);
  }

  return true;
}

// --- SWOOPING OWL (Dives down from upper corner, glides low over clearing, soars up) ---
function createOwlEvent() {
  const fromLeft = Math.random() > 0.5;
  return {
    type: "owl",
    fromLeft,
    progress: 0, // 0 -> 1 parabolic swoop across the sky & clearing
    duration: 6.5,
    x: fromLeft ? -40 : width + 40,
    y: height * 0.14
  };
}

function drawOwlSprite(ev, timeSec, s) {
  const dir = ev.fromLeft ? 1 : -1;
  // Flap briskly when climbing out, glide smoothly during dive
  const isDiving = ev.progress < 0.55;
  const wingAngle = isDiving
    ? Math.sin(timeSec * 3) * 0.15
    : Math.sin(timeSec * 12) * 0.65;

  ctx.save();
  ctx.translate(ev.x, ev.y);
  ctx.scale(dir * s * 1.1, s * 1.1);

  // Back wing
  ctx.fillStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.ellipse(-2, -6 + wingAngle * 14, 15, 5, -0.25 + wingAngle, 0, Math.PI * 2);
  ctx.fill();

  // Barn/Snowy owl plump body
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 7.5, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Subtle barred feather speckles
  ctx.fillStyle = "#94a3b8";
  [
    [-4, 1], [0, 2], [4, 0], [-2, -2]
  ].forEach(([fx, fy]) => {
    ctx.beginPath();
    ctx.arc(fx, fy, 1.1, 0, Math.PI * 2);
    ctx.fill();
  });

  // Front sweeping wing
  ctx.fillStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.ellipse(-1, -4 - wingAngle * 16, 17, 5.8, 0.2 - wingAngle, 0, Math.PI * 2);
  ctx.fill();

  // Owl head & glowing golden eyes
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(10, -2, 5.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.arc(12.2, -2.5, 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(12.5, -2.5, 0.7, 0, Math.PI * 2);
  ctx.fill();

  // Tiny curved beak
  ctx.fillStyle = "#475569";
  ctx.beginPath();
  ctx.moveTo(15, -2);
  ctx.lineTo(17.5, -0.5);
  ctx.lineTo(15, 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function updateAndDrawOwl(ev, dt, timeSec) {
  const s = Math.min(width, height) / 760;
  ev.progress += dt / ev.duration;
  if (ev.progress >= 1) return false;

  const startX = ev.fromLeft ? -50 : width + 50;
  const endX = ev.fromLeft ? width + 50 : -50;
  ev.x = lerp(startX, endX, ev.progress);

  // Graceful U-shaped swoop down to height * 0.64 and back up into the sky
  const diveCurve = Math.sin(ev.progress * Math.PI);
  ev.y = lerp(height * 0.14, height * 0.65, Math.pow(diveCurve, 1.35));

  drawOwlSprite(ev, timeSec, s);
  return true;
}

// ==========================================
// STEP A: RED FOX (Trots in, listens, snow-pounces & trots off)
// ==========================================

function createFoxEvent() {
  const fromLeft = Math.random() > 0.5;
  const dir = fromLeft ? 1 : -1;
  return {
    type: "fox",
    x: fromLeft ? -60 : width + 60,
    y: height * 0.87,
    stopX: width * (0.35 + Math.random() * 0.30),
    exitX: fromLeft ? width + 75 : -75,
    dir,
    state: "trotIn", // "trotIn" -> "listen" -> "pounce" -> "shake" -> "trotOut"
    timer: 0,
    walkPhase: 0,
    stepDist: 0,
    pounceHeight: 0,
    pouncePitch: 0
  };
}

function drawFoxSprite(ev, timeSec, s) {
  ctx.save();

  // If submerged in snow, clip everything below ground level (ev.y + 1) so the front half disappears into the snowbank!
  if (ev.state === "submerged" || ev.state === "emerge") {
    ctx.beginPath();
    ctx.rect(0, 0, width, ev.y + 1);
    ctx.clip();
  }

  ctx.translate(ev.x, ev.y - ev.pounceHeight);
  ctx.rotate(ev.dir * ev.pouncePitch);
  ctx.scale(ev.dir * s * 1.05, s * 1.05);

  // Soft snow shadow (only when above ground)
  if (ev.pounceHeight >= -2) {
    const shadowScale = Math.max(0.42, 1 - Math.max(0, ev.pounceHeight) / 45);
    ctx.fillStyle = "rgba(15, 23, 42, 0.20)";
    ctx.beginPath();
    ctx.ellipse(0, ev.pounceHeight + 2, 16 * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const isMoving = ev.state === "trotIn" || ev.state === "trotOut";
  const isJumping = ev.state === "pounce";
  const legSwing = isMoving ? Math.sin(ev.walkPhase) * 5.5 : 0;

  // Slender black-stockinged legs
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";

  const backKick = isJumping ? -ev.airborneFactor * 6.5 : (ev.state === "submerged" ? Math.sin(timeSec * 14) * 2.5 : 0);
  const frontReach = isJumping ? ev.airborneFactor * 6.5 : 0;
  const pawLift = isJumping ? -ev.airborneFactor * 3.0 : 0;

  [
    { x: -8, swing: legSwing + backKick, lift: pawLift },
    { x: -4, swing: -legSwing + backKick * 0.7, lift: pawLift },
    { x: 7,  swing: -legSwing + frontReach * 0.7, lift: pawLift },
    { x: 10, swing: legSwing + frontReach, lift: pawLift }
  ].forEach((leg) => {
    ctx.beginPath();
    ctx.moveTo(leg.x, -11);
    ctx.lineTo(leg.x + leg.swing, leg.lift);
    ctx.stroke();
  });

  // Rich earthy russet-auburn coat colors
  const coatMain = "#b84a27";
  const coatDark = "#94371a";

  // Big fluffy russet tail with bright white tip
  const tailWag = isJumping ? -0.25 : Math.sin(timeSec * 6) * 0.1;
  ctx.save();
  ctx.translate(-12, -13);
  ctx.rotate(-0.35 + tailWag);
  ctx.fillStyle = coatMain;
  ctx.beginPath();
  ctx.ellipse(-7, 0, 9.5, 4.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.ellipse(-14, 0, 4.2, 3.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Russet torso
  ctx.fillStyle = coatMain;
  ctx.beginPath();
  ctx.ellipse(0, -14, 13.5, 6.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle darker dorsal ridge shading
  ctx.fillStyle = coatDark;
  ctx.beginPath();
  ctx.ellipse(-1, -17.2, 9.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // White chest bib
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.ellipse(9, -12.5, 5.5, 4.8, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Head & pointed snout
  let headTilt = 0;
  if (ev.state === "listen") headTilt = Math.sin(ev.timer * 4.5) * 0.24;
  if (ev.state === "shake") headTilt = Math.sin(ev.timer * 26) * 0.28;

  ctx.save();
  ctx.translate(12, -18);
  ctx.rotate(headTilt);

  // Back dark-backed ear
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.moveTo(-1, -4);
  ctx.lineTo(0, -12);
  ctx.lineTo(4, -4);
  ctx.closePath();
  ctx.fill();

  // Russet head & white lower cheeks
  ctx.fillStyle = coatMain;
  ctx.beginPath();
  ctx.arc(0, 0, 5.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.ellipse(2.5, 1.8, 4.8, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Long pointed fox muzzle
  ctx.fillStyle = coatMain;
  ctx.beginPath();
  ctx.moveTo(3, -2);
  ctx.lineTo(11.5, 0.5);
  ctx.lineTo(3, 2);
  ctx.closePath();
  ctx.fill();

  // Front pointed ear
  ctx.fillStyle = coatMain;
  ctx.beginPath();
  ctx.moveTo(-4, -3.5);
  ctx.lineTo(-2.5, -12);
  ctx.lineTo(1.5, -4);
  ctx.closePath();
  ctx.fill();

  // Dark eye & black nose tip
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(2.8, -1.2, 1.1, 0, Math.PI * 2);
  ctx.arc(11.5, 0.5, 1.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();

  // Draw snow spray puffs on dive impact & climb-out!
  if (ev.snowPuffs && ev.snowPuffs.length > 0) {
    ctx.save();
    ev.snowPuffs.forEach((puff) => {
      const alpha = Math.max(0, 1 - puff.age / puff.maxAge) * 0.85;
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(puff.x, puff.y, puff.radius * s, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
}

function spawnFoxSnowPuff(ev, x, y, s) {
  if (!ev.snowPuffs) ev.snowPuffs = [];
  for (let i = 0; i < 12; i++) {
    const angle = -Math.PI * (0.15 + Math.random() * 0.7); // Spray upward in a fan
    const speed = (28 + Math.random() * 42) * s;
    ev.snowPuffs.push({
      x: x + (Math.random() - 0.5) * 10 * s,
      y: y - 2 * s,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 2.2 + Math.random() * 2.5,
      age: 0,
      maxAge: 0.45 + Math.random() * 0.25
    });
  }
}

function updateAndDrawFox(ev, dt, timeSec) {
  const s = Math.min(width, height) / 760;
  ev.timer += dt;
  ev.airborneFactor = 0;

  // Update any active snow puff particles
  if (ev.snowPuffs) {
    for (let i = ev.snowPuffs.length - 1; i >= 0; i--) {
      const p = ev.snowPuffs[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 95 * s * dt; // Gravity pulls snow spray back down
      if (p.age >= p.maxAge) ev.snowPuffs.splice(i, 1);
    }
  }

  if (ev.state === "trotIn") {
    const move = ev.dir * 56 * s * dt;
    ev.x += move;
    ev.walkPhase += dt * 10;
    ev.stepDist += Math.abs(move);
    if (ev.stepDist > 21 * s) {
      addSnowTrack(ev.x, ev.y + 1, "wolf");
      ev.stepDist = 0;
    }
    if ((ev.dir === 1 && ev.x >= ev.stopX) || (ev.dir === -1 && ev.x <= ev.stopX)) {
      ev.state = "listen";
      ev.timer = 0;
    }
  } else if (ev.state === "listen") {
    if (ev.timer >= 1.5) {
      ev.state = "pounce";
      ev.timer = 0;
      ev.pounceStartX = ev.x;
    }
  } else if (ev.state === "pounce") {
    // High parabolic leap directly into a steep nose-first snow dive
    const duration = 0.85;
    const p = Math.min(1, ev.timer / duration);
    const arc = Math.sin(p * Math.PI);

    ev.airborneFactor = arc;
    ev.pounceHeight = arc * 34 * s;
    ev.x = ev.pounceStartX + ev.dir * (42 * s) * p;
    // Angles up (-0.45) on takeoff, smoothly rotates steep nose-down (+1.15) into the snow!
    ev.pouncePitch = lerp(-0.45, 1.15, p * p);

    if (p >= 1) {
      // Splash into the snow!
      ev.pounceHeight = -11 * s; // Front half buried below snowline, hind legs & tail sticking up
      ev.pouncePitch = 1.18;
      ev.airborneFactor = 0;
      spawnFoxSnowPuff(ev, ev.x + ev.dir * 6 * s, ev.y, s);
      addSnowTrack(ev.x + ev.dir * 6 * s, ev.y + 2, "wolf");
      ev.state = "submerged";
      ev.timer = 0;
    }
  } else if (ev.state === "submerged") {
    // Head buried in snow hunting for ~1.1s with hind legs/tail kicking slightly
    if (ev.timer >= 1.1) {
      spawnFoxSnowPuff(ev, ev.x, ev.y, s); // Puff of snow as it climbs back out!
      ev.state = "emerge";
      ev.timer = 0;
    }
  } else if (ev.state === "emerge") {
    // Smoothly climbs/backs out of the snowbank onto all fours over 0.55s
    const p = Math.min(1, ev.timer / 0.55);
    const smooth = p * p * (3 - 2 * p);
    ev.pounceHeight = lerp(-11 * s, 0, smooth);
    ev.pouncePitch = lerp(1.18, 0, smooth);
    ev.x -= ev.dir * 12 * s * dt;

    if (p >= 1) {
      ev.pounceHeight = 0;
      ev.pouncePitch = 0;
      ev.state = "shake";
      ev.timer = 0;
    }
  } else if (ev.state === "shake") {
    if (ev.timer >= 1.0) {
      ev.state = "trotOut";
      ev.timer = 0;
    }
  } else if (ev.state === "trotOut") {
    const move = ev.dir * 62 * s * dt;
    ev.x += move;
    ev.walkPhase += dt * 11;
    ev.stepDist += Math.abs(move);
    if (ev.stepDist > 21 * s) {
      addSnowTrack(ev.x, ev.y + 1, "wolf");
      ev.stepDist = 0;
    }
    if ((ev.dir === 1 && ev.x > ev.exitX) || (ev.dir === -1 && ev.x < ev.exitX)) {
      return false;
    }
  }

  drawFoxSprite(ev, timeSec, s);
  return true;
}

// ==========================================
// STEP C-1: SANTA, SLEIGH & REINDEER SPRITES
// ==========================================

function drawReindeerTeam(x, y, dir, timeSec, isFlying, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * s, s);

  // 3 Reindeer spaced forward from the sleigh (back pair, middle, Rudolph in front)
  const team = [
    { rx: 36, ry: 0,  isRudolph: false, phase: 0 },
    { rx: 64, ry: -2, isRudolph: false, phase: 1.4 },
    { rx: 92, ry: -4, isRudolph: true,  phase: 2.8 }
  ];

  // Golden leather harness traces connecting sleigh to reindeer
  ctx.strokeStyle = "rgba(251, 191, 36, 0.7)";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(16, -10);
  ctx.lineTo(92, -13);
  ctx.stroke();

  team.forEach((deer) => {
    const gallop = isFlying ? Math.sin(timeSec * 12 + deer.phase) * 6 : 0;
    const bob = isFlying ? Math.cos(timeSec * 12 + deer.phase) * 2.5 : 0;

    ctx.save();
    ctx.translate(deer.rx, deer.ry + bob);

    // Legs (galloping in air or standing neatly in snow)
    ctx.strokeStyle = "#4a2e1b";
    ctx.lineWidth = 2.1;
    ctx.lineCap = "round";
    [
      { lx: -7, sw: gallop },
      { lx: -4, sw: -gallop * 0.7 },
      { lx: 6,  sw: -gallop },
      { lx: 9,  sw: gallop * 0.7 }
    ].forEach((leg) => {
      ctx.beginPath();
      ctx.moveTo(leg.lx, -10);
      ctx.lineTo(leg.lx + leg.sw, isFlying ? -2 : 0);
      ctx.stroke();
    });

    // Reindeer body
    ctx.fillStyle = "#6e472b";
    ctx.beginPath();
    ctx.ellipse(0, -13, 11, 5.8, isFlying ? -0.15 : 0, 0, Math.PI * 2);
    ctx.fill();

    // Neck & Head
    ctx.beginPath();
    ctx.roundRect(7, -23, 5, 11, 2.5);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(11, -24, 5.5, 3.4, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Antlers
    ctx.strokeStyle = "#d6c7b2";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(8, -26);
    ctx.lineTo(6, -34);
    ctx.moveTo(7, -30);
    ctx.lineTo(11, -32);
    ctx.stroke();

    // Rudolph's glowing red nose!
    if (deer.isRudolph) {
      const noseGlow = ctx.createRadialGradient(16.5, -23.5, 0.5, 16.5, -23.5, 9);
      noseGlow.addColorStop(0, "rgba(248, 113, 113, 0.95)");
      noseGlow.addColorStop(1, "rgba(239, 68, 68, 0)");
      ctx.fillStyle = noseGlow;
      ctx.beginPath();
      ctx.arc(16.5, -23.5, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(16.5, -23.5, 2.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(16, -23.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  });

  ctx.restore();
}

function drawSleighSprite(x, y, dir, hasSantaInside, hasToySack, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * s, s);

  // Soft snow shadow underneath sleigh
  ctx.fillStyle = "rgba(15, 23, 42, 0.24)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 26, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Toy sack sitting in back of sleigh (when Santa hasn't carried it out yet)
  if (hasToySack) {
    ctx.fillStyle = "#92400e";
    ctx.beginPath();
    ctx.arc(-8, -17, 8.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Santa seated inside sleigh
  if (hasSantaInside) {
    // Red coat torso
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(3, -16, 7.5, 0, Math.PI * 2);
    ctx.fill();
    // Fluffy white beard & face
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(5, -23, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(6.5, -21, 4.2, 0, Math.PI);
    ctx.fill();
    // Red Santa hat & white pom-pom
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(1, -25);
    ctx.lineTo(9, -25);
    ctx.lineTo(2, -32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(1.5, -32, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Classic crimson & gold sleigh body
  ctx.fillStyle = "#b91c1c";
  ctx.beginPath();
  ctx.moveTo(-20, -16);
  ctx.quadraticCurveTo(-18, -4, 14, -4);
  ctx.quadraticCurveTo(22, -4, 20, -14);
  ctx.lineTo(8, -14);
  ctx.quadraticCurveTo(4, -9, -6, -9);
  ctx.lineTo(-12, -18);
  ctx.closePath();
  ctx.fill();

  // Gold trim along top edge
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Curved golden sleigh runners
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(18, 0);
  ctx.quadraticCurveTo(25, 0, 24, -6);
  // Runner struts
  ctx.moveTo(-12, -5);
  ctx.lineTo(-12, 0);
  ctx.moveTo(10, -4);
  ctx.lineTo(10, 0);
  ctx.stroke();

  ctx.restore();
}

function drawWalkingSanta(x, y, dir, walkPhase, sackFull, s) {
  const legSwing = Math.sin(walkPhase) * 4.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * s, s);

  // Ground shadow
  ctx.fillStyle = "rgba(15, 23, 42, 0.22)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 10, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Black boots
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-2, -8);
  ctx.lineTo(-2 + legSwing, 0);
  ctx.moveTo(2, -8);
  ctx.lineTo(2 - legSwing, 0);
  ctx.stroke();

  // Toy sack slung over Santa's shoulder (bulging on way in, flat/empty on way back!)
  ctx.fillStyle = "#92400e";
  ctx.beginPath();
  if (sackFull) {
    ctx.ellipse(-9, -18, 8.5, 10.5, -0.25, 0, Math.PI * 2);
  } else {
    ctx.ellipse(-7, -13, 3.2, 7.5, -0.35, 0, Math.PI * 2);
  }
  ctx.fill();

  // Jolly red coat & black belt
  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.ellipse(0, -14, 7.8, 9.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(-7.5, -14, 15, 2.6);
  ctx.fillStyle = "#fbbf24";
  ctx.fillRect(1, -14.5, 3.2, 3.6);

  // Head, white beard & Santa hat
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(1, -25, 4.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(2.5, -23.5, 4.4, 0, Math.PI);
  ctx.fill();

  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.moveTo(-3.5, -27.5);
  ctx.lineTo(5.5, -27.5);
  ctx.lineTo(-2, -34.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(-2.5, -34.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawDistantSantaSilhouette(x, y, dir, timeSec, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * s * 0.34, s * 0.34); // Tiny distant perspective high in the night sky
  ctx.globalAlpha = 0.72;

  // Dark silhouette of sleigh + 3 reindeer gliding across the stars/aurora
  ctx.fillStyle = "#090d1e";
  ctx.strokeStyle = "#090d1e";
  ctx.lineWidth = 2;

  // Sleigh & Santa silhouette
  ctx.beginPath();
  ctx.ellipse(0, -8, 18, 8, 0, 0, Math.PI);
  ctx.arc(-2, -16, 6, 0, Math.PI * 2);
  ctx.fill();

  // Reins
  ctx.beginPath();
  ctx.moveTo(14, -10);
  ctx.lineTo(88, -14);
  ctx.stroke();

  // 3 Reindeer silhouettes + faint red glow for Rudolph
  [36, 62, 88].forEach((rx, idx) => {
    const bob = Math.sin(timeSec * 10 + idx) * 3;
    ctx.beginPath();
    ctx.ellipse(rx, -12 + bob, 9, 4.5, -0.15, 0, Math.PI * 2);
    ctx.arc(rx + 9, -18 + bob, 4, 0, Math.PI * 2);
    ctx.fill();

    if (idx === 2) {
      ctx.fillStyle = "rgba(239, 68, 68, 0.85)";
      ctx.beginPath();
      ctx.arc(rx + 14, -18 + bob, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#090d1e";
    }
  });

  ctx.restore();
}

// ==========================================
// STEP C-2: SANTA'S NIGHTTIME VISIT TIMELINE
// ==========================================

function createSantaEvent() {
  const landX = width * 0.73;
  const landY = height * 0.855;
  const doorX = width * 0.40;
  const doorY = height * 0.765;

  return {
    type: "santa",
    state: "glideIn", // "glideIn" -> "walkToDoor" -> "insideCabin" -> "walkToSleigh" -> "flyAway" -> "pause" -> "distantFlyby"
    timer: 0,
    sleighX: width + 140,
    sleighY: height * 0.16,
    landX,
    landY,
    sleighDir: -1, // Faces left toward the cabin while landing & parked
    santaX: landX,
    santaY: landY,
    santaDir: -1,
    doorX,
    doorY,
    walkPhase: 0,
    stepDist: 0,
    distantX: -120,
    distantY: height * 0.21
  };
}

function updateAndDrawSanta(ev, dt, timeSec) {
  const s = Math.min(width, height) / 760;
  ev.timer += dt;

  // Target door openness (opens as Santa approaches/exits the porch threshold)
  let targetDoorOpen = 0;

  if (ev.state === "glideIn") {
    const p = Math.min(1, ev.timer / 3.2);
    const ease = 1 - Math.pow(1 - p, 3);
    ev.sleighX = lerp(width + 140, ev.landX, ease);
    ev.sleighY = lerp(height * 0.16, ev.landY, ease);

    drawReindeerTeam(ev.sleighX, ev.sleighY, ev.sleighDir, timeSec, p < 0.96, s);
    drawSleighSprite(ev.sleighX, ev.sleighY, ev.sleighDir, true, true, s);

    if (p >= 1) {
      ev.state = "walkToDoor";
      ev.timer = 0;
      ev.santaX = ev.landX - 10 * s;
      ev.santaY = ev.landY;
      ev.santaDir = -1;
    }
  } else if (ev.state === "walkToDoor") {
    drawReindeerTeam(ev.sleighX, ev.sleighY, ev.sleighDir, timeSec, false, s);
    drawSleighSprite(ev.sleighX, ev.sleighY, ev.sleighDir, false, false, s);

    const dx = ev.doorX - ev.santaX;
    const dy = ev.doorY - ev.santaY;
    const dist = Math.hypot(dx, dy);

    // Start swinging the door open as Santa reaches the porch steps!
    if (dist < 42 * s) targetDoorOpen = 1;

    if (dist > 4) {
      const moveX = (dx / dist) * 52 * s * dt;
      const moveY = (dy / dist) * 52 * s * dt;
      ev.santaX += moveX;
      ev.santaY += moveY;
      ev.walkPhase += dt * 10;
      ev.stepDist += Math.hypot(moveX, moveY);

      if (ev.stepDist > 18 * s) {
        addSnowTrack(ev.santaX, ev.santaY + 1, "wolf");
        ev.stepDist = 0;
      }
      drawWalkingSanta(ev.santaX, ev.santaY, ev.santaDir, ev.walkPhase, true, s);
    } else {
      ev.state = "enterDoor";
      ev.timer = 0;
    }
  } else if (ev.state === "enterDoor") {
    // Santa steps across the warm glowing threshold into the cabin (~0.55s)
    targetDoorOpen = 1;
    drawReindeerTeam(ev.sleighX, ev.sleighY, ev.sleighDir, timeSec, false, s);
    drawSleighSprite(ev.sleighX, ev.sleighY, ev.sleighDir, false, false, s);

    const p = Math.min(1, ev.timer / 0.55);
    ctx.save();
    ctx.globalAlpha = 1 - p;
    drawWalkingSanta(ev.doorX, ev.doorY - p * 4 * s, -1, ev.walkPhase + p * 4, true, s * (1 - p * 0.15));
    ctx.restore();

    if (p >= 1) {
      ev.state = "insideCabin";
      ev.timer = 0;
    }
  } else if (ev.state === "insideCabin") {
    // Door closes behind Santa while he leaves presents inside (~2.6s)
    targetDoorOpen = 0;
    drawReindeerTeam(ev.sleighX, ev.sleighY, ev.sleighDir, timeSec, false, s);
    drawSleighSprite(ev.sleighX, ev.sleighY, ev.sleighDir, false, false, s);

    if (ev.timer >= 2.6) {
      ev.state = "exitDoor";
      ev.timer = 0;
    }
  } else if (ev.state === "exitDoor") {
    // Front door swings open again and Santa steps back out onto the porch with empty sack (~0.6s)
    targetDoorOpen = 1;
    drawReindeerTeam(ev.sleighX, ev.sleighY, ev.sleighDir, timeSec, false, s);
    drawSleighSprite(ev.sleighX, ev.sleighY, ev.sleighDir, false, false, s);

    const p = Math.min(1, ev.timer / 0.6);
    ctx.save();
    ctx.globalAlpha = p;
    drawWalkingSanta(ev.doorX, ev.doorY - (1 - p) * 4 * s, 1, p * 4, false, s * (0.85 + p * 0.15));
    ctx.restore();

    if (p >= 1) {
      ev.state = "walkToSleigh";
      ev.timer = 0;
      ev.santaX = ev.doorX;
      ev.santaY = ev.doorY;
      ev.santaDir = 1;
    }
  } else if (ev.state === "walkToSleigh") {
    drawReindeerTeam(ev.sleighX, ev.sleighY, ev.sleighDir, timeSec, false, s);
    drawSleighSprite(ev.sleighX, ev.sleighY, ev.sleighDir, false, false, s);

    const targetX = ev.landX - 10 * s;
    const targetY = ev.landY;
    const dx = targetX - ev.santaX;
    const dy = targetY - ev.santaY;
    const dist = Math.hypot(dx, dy);

    // Keep door open until Santa steps down off the porch steps, then swing shut
    if (Math.hypot(ev.santaX - ev.doorX, ev.santaY - ev.doorY) < 28 * s) {
      targetDoorOpen = 1;
    }

    if (dist > 6) {
      const moveX = (dx / dist) * 55 * s * dt;
      const moveY = (dy / dist) * 55 * s * dt;
      ev.santaX += moveX;
      ev.santaY += moveY;
      ev.walkPhase += dt * 10.5;
      ev.stepDist += Math.hypot(moveX, moveY);

      if (ev.stepDist > 18 * s) {
        addSnowTrack(ev.santaX, ev.santaY + 1, "wolf");
        ev.stepDist = 0;
      }
      drawWalkingSanta(ev.santaX, ev.santaY, ev.santaDir, ev.walkPhase, false, s);
    } else {
      ev.state = "flyAway";
      ev.timer = 0;
    }
  } else if (ev.state === "flyAway") {
    const p = Math.min(1, ev.timer / 3.0);
    const ease = p * p;
    ev.sleighX = lerp(ev.landX, -180, ease);
    ev.sleighY = lerp(ev.landY, height * 0.12, ease);

    drawReindeerTeam(ev.sleighX, ev.sleighY, ev.sleighDir, timeSec, true, s);
    drawSleighSprite(ev.sleighX, ev.sleighY, ev.sleighDir, true, false, s);

    if (p >= 1) {
      ev.state = "pause";
      ev.timer = 0;
    }
  } else if (ev.state === "pause") {
    if (ev.timer >= 2.5) {
      ev.state = "distantFlyby";
      ev.timer = 0;
      ev.distantX = -100;
      ev.distantY = height * 0.21;
    }
  } else if (ev.state === "distantFlyby") {
    ev.distantX += 115 * s * dt;
    ev.distantY = height * 0.21 - Math.sin((ev.distantX / width) * Math.PI) * (height * 0.05);
    drawDistantSantaSilhouette(ev.distantX, ev.distantY, 1, timeSec, s);

    if (ev.distantX > width + 120) {
      cabinDoorOpen = 0;
      return false;
    }
  }

  // Smoothly animate front door swinging open & closed
  cabinDoorOpen += (targetDoorOpen - cabinDoorOpen) * Math.min(1, dt * 6.5);

  return true;
}



// --- COMPLETE TIME-OF-DAY WEIGHTED WILDLIFE PICKER ---
function spawnRandomWildlife(hour) {
  let pool = [];

  if (hour >= 7 && hour < 16.5) {
    // Daytime: birds & playful rabbits most common, occasional surprise deer/bobcat/owl
    pool = ["birds", "birds", "rabbits", "rabbits", "fox", "deer", "bobcat", "owl"];
  } else if ((hour >= 5.5 && hour < 7) || (hour >= 16.5 && hour < 19.5)) {
    // Dawn & Dusk: deer, rabbits, bobcat & wolves starting to appear, plus occasional birds/owl
    pool = ["deer", "deer", "fox", "fox","rabbits", "bobcat", "wolves", "birds", "owl"];
  } else {
    // Night: fire-napping wolves, swooping owl & stealthy bobcat most common, plus occasional deer/rabbits
    pool = ["wolves", "wolves", "owl", "owl", "bobcat", "fox","deer", "rabbits" ,"santa"];
  }

  const choice = pool[Math.floor(Math.random() * pool.length)];
  if (choice === "birds") return createBirdsEvent();
  if (choice === "rabbits") return createRabbitsEvent();
  if (choice === "deer") return createDeerEvent();
  if (choice === "wolves") return createWolvesEvent();
  if (choice === "bobcat") return createBobcatEvent();
  if (choice === "fox") return createFoxEvent();
  if (choice === "santa") return createSantaEvent();
  return createOwlEvent();
}

function updateAndDrawWildlife(hour, dt, timeSec, snowIntensity) {
  updateAndDrawTracks(dt, snowIntensity);

  if (!activeWildlife) {
    nextEventTimer -= dt;
    if (nextEventTimer <= 0) {
      activeWildlife = spawnRandomWildlife(hour);
    }
    return;
  }

  let stillActive = false;
  if (activeWildlife.type === "birds") {
    stillActive = updateAndDrawBirds(activeWildlife, dt, timeSec);
  } else if (activeWildlife.type === "rabbits") {
    stillActive = updateAndDrawRabbits(activeWildlife, dt, timeSec);
  } else if (activeWildlife.type === "deer") {
    stillActive = updateAndDrawDeer(activeWildlife, dt);
  } else if (activeWildlife.type === "wolves") {
    stillActive = updateAndDrawWolves(activeWildlife, dt, timeSec);
  } else if (activeWildlife.type === "bobcat") {
    stillActive = updateAndDrawBobcat(activeWildlife, dt, hour);
  } else if (activeWildlife.type === "fox") {
    stillActive = updateAndDrawFox(activeWildlife, dt, timeSec);
  } else if (activeWildlife.type === "owl") {
    stillActive = updateAndDrawOwl(activeWildlife, dt, timeSec);
  } else if (activeWildlife.type === "santa") {
    stillActive = updateAndDrawSanta(activeWildlife, dt, timeSec);
  }

  if (!stillActive) {
    activeWildlife = null;
    nextEventTimer = 4 + Math.random() * 5;
  }
}


let lastTimestamp = 0;

function animate(timestamp) {
  const dt = lastTimestamp ? Math.min(0.05, (timestamp - lastTimestamp) * 0.001) : 0.016;
  lastTimestamp = timestamp;

  const timeSec = timestamp * 0.001;
  const hour = getCurrentDecimalHour();
  const skyState = getSkyState(hour);

  drawSky(skyState, hour, timeSec);
  drawLandscape(hour);
  drawCabin(hour, timeSec, dt);
  drawSnowmanFamily();
  drawCampfire(hour, timeSec, dt);
  drawInnerForegroundTrees(hour);
  updateAndDrawWildlife(hour, dt, timeSec, skyState.snowIntensity);
  drawOuterForegroundTrees(hour);
  drawSnow(skyState.snowIntensity, timeSec);

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);

