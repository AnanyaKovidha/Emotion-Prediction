// ---------------------------------------------------------------
// Config
// ---------------------------------------------------------------
const EMOTIONS = ["sadness", "joy", "love", "anger", "fear", "surprise"];
const EMOJIS = {
  sadness: "😢",
  joy: "😊",
  love: "❤️",
  anger: "😡",
  fear: "😨",
  surprise: "😲",
};
const COLORS = {
  sadness: "#5b7ca6",
  joy: "#e3a83b",
  love: "#d0607a",
  anger: "#c6553a",
  fear: "#8a76c4",
  surprise: "#3fab8f",
};

// small hand-built line/fill glyphs, one per emotion — not stock emoji
const ICONS = {
  sadness: `<path d="M12 2c-.3.5-1 1.6-1.8 3C8.2 8.5 5 13.7 5 16.5 5 20.1 8.1 23 12 23s7-2.9 7-6.5c0-2.8-3.2-8-5.2-11.5C13 3.6 12.3 2.5 12 2z" fill="currentColor"/>`,
  joy: `<circle cx="12" cy="12" r="5" fill="currentColor"/>
        <g stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
          <line x1="18" y1="12" x2="21" y2="12"/><line x1="16.24" y1="16.24" x2="18.36" y2="18.36"/>
          <line x1="12" y1="18" x2="12" y2="21"/><line x1="7.76" y1="16.24" x2="5.64" y2="18.36"/>
          <line x1="6" y1="12" x2="3" y2="12"/><line x1="7.76" y1="7.76" x2="5.64" y2="5.64"/>
          <line x1="12" y1="6" x2="12" y2="3"/><line x1="16.24" y1="7.76" x2="18.36" y2="5.64"/>
        </g>`,
  love: `<path d="M12 20.5c-.2 0-.4-.1-.6-.2C7.6 17.9 3 14.3 3 9.9 3 7.2 5.2 5 7.9 5c1.6 0 3 .8 3.9 2 .9-1.2 2.3-2 3.9-2 2.7 0 4.9 2.2 4.9 4.9 0 4.4-4.6 8-8.4 10.4-.2.1-.4.2-.6.2z" fill="currentColor"/>`,
  anger: `<path d="M13 2 4 14h6l-1 8 9-12h-6z" fill="currentColor"/>`,
  fear: `<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
          <path d="M1 7 q3 -5 6 0 t6 0 t6 0"/>
          <path d="M1 12.5 q3 -5 6 0 t6 0 t6 0"/>
          <path d="M1 18 q3 -5 6 0 t6 0 t6 0"/>
        </g>`,
  surprise: `<circle cx="12" cy="12" r="2" fill="currentColor"/>
        <g stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
          <line x1="15" y1="12" x2="22" y2="12"/><line x1="13.5" y1="14.6" x2="17" y2="20.6"/>
          <line x1="10.5" y1="14.6" x2="7" y2="20.6"/><line x1="9" y1="12" x2="2" y2="12"/>
          <line x1="10.5" y1="9.4" x2="7" y2="3.4"/><line x1="13.5" y1="9.4" x2="17" y2="3.4"/>
        </g>`,
};

// ---------------------------------------------------------------
// DOM refs
// ---------------------------------------------------------------
const textInput = document.getElementById("text-input");
const charCount = document.getElementById("char-count");
const submitBtn = document.getElementById("submit-btn");
const errorMsg = document.getElementById("error-msg");
const resultSection = document.getElementById("result");
const wash = document.getElementById("wash");
const statusDot = document.getElementById("status-dot");
const statusText = document.getElementById("status-text");

// ---------------------------------------------------------------
// Char counter
// ---------------------------------------------------------------
textInput.addEventListener("input", () => {
  charCount.textContent = `${textInput.value.length} / 2000`;
});

// ---------------------------------------------------------------
// Health check on load
// ---------------------------------------------------------------
(async function checkHealth() {
  try {
    const res = await fetch("/health");
    if (!res.ok) throw new Error("bad status");
    const data = await res.json();
    statusDot.dataset.live = data.model_loaded ? "true" : "false";
    statusText.textContent = data.model_loaded
      ? "Model loaded and listening."
      : "Server is up, but the model hasn't finished loading yet.";
  } catch {
    statusDot.dataset.live = "false";
    statusText.textContent = "Can't reach the server right now.";
  }
})();

// ---------------------------------------------------------------
// Submit flow
// ---------------------------------------------------------------
submitBtn.addEventListener("click", handleSubmit);
textInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSubmit();
});

async function handleSubmit() {
  const text = textInput.value.trim();
  hideError();

  if (!text) {
    showError("Type something first.");
    return;
  }

  setLoading(true);
  try {
    const res = await fetch("/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.detail || `Request failed (${res.status})`);
    }

    const data = await res.json();
    renderResult(data);
  } catch (err) {
    showError(err.message || "Something went wrong reading that.");
  } finally {
    setLoading(false);
  }
}

function setLoading(isLoading) {
  submitBtn.disabled = isLoading;
  submitBtn.dataset.loading = String(isLoading);
  submitBtn.querySelector(".btn-label").textContent = isLoading
    ? "Reading…"
    : "Read the signal";
}

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.hidden = false;
}
function hideError() {
  errorMsg.hidden = true;
}

// ---------------------------------------------------------------
// Render result: dominant card, wash, breakdown list, hexagon
// ---------------------------------------------------------------
function renderResult(data) {
  const dominant = data.predicted_emotion;
  const color = COLORS[dominant] || "#9a9ca8";

  document.documentElement.style.setProperty("--accent", color);
  wash.style.background = `radial-gradient(720px 480px at 50% 8%, color-mix(in srgb, ${color} 16%, transparent), transparent 70%)`;

  document.getElementById("dominant-glyph").textContent = EMOJIS[dominant] || "🙂";
  document.getElementById("dominant-label").textContent = dominant;
  animateNumber(document.getElementById("dominant-confidence"), Math.round(data.confidence * 100));
  document.getElementById("quoted-text").textContent = `"${data.text}"`;

  renderBreakdown(data.all_probabilities, dominant);
  renderHexChart(data.all_probabilities, dominant, color);

  resultSection.hidden = false;
  // restart the reveal animation each time
  resultSection.style.animation = "none";
  void resultSection.offsetWidth;
  resultSection.style.animation = "";
  resultSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function renderBreakdown(probs, dominant) {
  const list = document.getElementById("breakdown");
  list.innerHTML = "";
  EMOTIONS.forEach((label) => {
    const pct = Math.round((probs[label] || 0) * 100);
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="bd-label ${label === dominant ? "is-dominant" : ""}">${label}</span>
      <span class="bd-track"><span class="bd-fill" style="--bar-color:${COLORS[label]}"></span></span>
      <span class="bd-pct">${pct}%</span>
    `;
    list.appendChild(li);
    requestAnimationFrame(() => {
      li.querySelector(".bd-fill").style.width = `${pct}%`;
    });
  });
}

function animateNumber(el, target) {
  const start = 0;
  const duration = 650;
  const t0 = performance.now();
  function tick(now) {
    const p = Math.min(1, (now - t0) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(start + (target - start) * eased);
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// ---------------------------------------------------------------
// Hexagon radial chart
// ---------------------------------------------------------------
function polar(cx, cy, r, angleDeg) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function renderHexChart(probs, dominant, color) {
  const svg = document.getElementById("hex-chart");
  const cx = 200, cy = 200, maxR = 148;
  const n = EMOTIONS.length;
  const angleStep = 360 / n;

  let defs = `<defs>
    <radialGradient id="sweepGradient">
      <stop offset="0%" stop-color="${color}" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
    </radialGradient>
  </defs>`;

  // grid rings
  let rings = "";
  [0.33, 0.66, 1].forEach((f) => {
    const pts = EMOTIONS.map((_, i) => polar(cx, cy, maxR * f, i * angleStep).join(",")).join(" ");
    rings += `<polygon class="hex-grid-ring" points="${pts}"/>`;
  });

  // axis lines + labels
  let axes = "";
  EMOTIONS.forEach((label, i) => {
    const [x, y] = polar(cx, cy, maxR, i * angleStep);
    axes += `<line class="hex-axis-line" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`;
    const [lx, ly] = polar(cx, cy, maxR + 22, i * angleStep);
    const anchor = Math.abs(lx - cx) < 4 ? "middle" : lx > cx ? "start" : "end";
    axes += `<text class="hex-axis-label ${label === dominant ? "is-dominant" : ""}" x="${lx}" y="${ly}" text-anchor="${anchor}" dominant-baseline="middle">${label}</text>`;
  });

  const sweep = `<circle class="hex-sweep" cx="${cx}" cy="${cy}" r="${maxR}" transform-origin="${cx} ${cy}"/>`;

  svg.innerHTML = defs + rings + axes + sweep +
    `<polygon class="hex-data-fill" id="hex-fill" points=""/>
     <polygon class="hex-data-stroke" id="hex-stroke" points=""/>
     <g id="hex-dots"></g>`;

  // trigger the scan sweep
  const sweepEl = svg.querySelector(".hex-sweep");
  sweepEl.classList.remove("is-sweeping");
  void sweepEl.offsetWidth;
  sweepEl.classList.add("is-sweeping");

  const dotsGroup = document.getElementById("hex-dots");
  dotsGroup.innerHTML = EMOTIONS.map((_, i) => `<circle class="hex-data-dot" r="4" cx="${cx}" cy="${cy}"/>`).join("");
  const dots = dotsGroup.querySelectorAll("circle");

  const targetVals = EMOTIONS.map((label) => probs[label] || 0);
  const fillEl = document.getElementById("hex-fill");
  const strokeEl = document.getElementById("hex-stroke");

  const duration = 750;
  const t0 = performance.now();

  function tick(now) {
    const p = Math.min(1, (now - t0) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    const pts = targetVals.map((v, i) => polar(cx, cy, maxR * v * eased, i * angleStep));
    const pointStr = pts.map((pt) => pt.join(",")).join(" ");
    fillEl.setAttribute("points", pointStr);
    strokeEl.setAttribute("points", pointStr);
    pts.forEach((pt, i) => {
      dots[i].setAttribute("cx", pt[0]);
      dots[i].setAttribute("cy", pt[1]);
    });
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
