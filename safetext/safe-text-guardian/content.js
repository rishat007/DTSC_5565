// ==============================
// SafeText Guardian — content.js
// ==============================
//
// Requires:
// - lib/toxicity-client.js exposes window.STG_classify(text) -> Promise<{category, score} | null>
// - service_worker.js handles SCAN_EVENT, TOXIC_EVENT, GET_TODAY_STATS
// - content.css provides styles for .stg-highlight, .stg-tooltip, #stg-index-badge
//

let observer = null;
let seenHashes = new Set();   // ensure each sentence is only counted once per page (scanned)
let toxicHashes = new Set();  // ensure each toxic sentence is only counted once (toxic)
let running = false;

// ---------- Config ----------
const MIN_SENTENCE_CHARS = 12;        // ignore tiny fragments
const RESCAN_DEBOUNCE_MS = 400;       // DOM rescan debounce
const TOOLTIP_LIFETIME_MS = 2500;     // tooltip autohide
const MAX_NODE_TEXT_LEN = 4000;       // skip very long nodes (perf)

// ---------- Utilities ----------
function splitSentences(text) {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  return clean.match(/[^.!?]+[.!?]?/g) || [];
}

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h << 5) - h + s.charCodeAt(i);
    h |= 0;
  }
  return String(h);
}

function isSkippableElement(el) {
  if (!el) return true;
  const tag = el.tagName?.toLowerCase();
  if (!tag) return true;
  if (["script","style","noscript","input","textarea","select","svg","canvas","iframe"].includes(tag)) return true;
  if (el.closest("#stg-index-badge")) return true;
  const cs = getComputedStyle(el);
  if (cs && (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0")) return true;
  return false;
}

// ---------- Badge ----------
function ensureBadge() {
  let b = document.getElementById("stg-index-badge");
  if (!b) {
    b = document.createElement("div");
    b.id = "stg-index-badge";
    document.documentElement.appendChild(b);
  }
  return b;
}

function updateBadge() {
  ensureBadge();
  chrome.runtime.sendMessage({ type: "GET_TODAY_STATS" }, (res) => {
    const stats = res?.stats;
    if (!stats) return;
    const pct = Math.round((stats.percent || 0) * 100);
    const b = document.getElementById("stg-index-badge");
    if (b) b.textContent = `Toxicity Today: ${pct}% (${stats.toxic}/${stats.scanned})`;
    chrome.storage.local.set({ pageIndex: pct }); // mirror to popup
  });
}

// ---------- Highlight & Tooltip ----------
function makeTooltip(target, category, score) {
  const tip = document.createElement("div");
  tip.className = "stg-tooltip";
  tip.textContent = `${category} • score ${Math.round(score * 100)}%`;

  const container = target.closest(".stg-highlight") || target;
  if (getComputedStyle(container).position === "static") {
    container.style.position = "relative";
  }
  container.appendChild(tip);
  setTimeout(() => tip.remove(), TOOLTIP_LIFETIME_MS);
}

/**
 * Wrap one occurrence of `sentence` inside element HTML.
 * (Simple string replace; upgrade to Range-based wrapping if needed.)
 */
function highlightNodeText(el, sentence, category, score) {
  try {
    const html = el.innerHTML;
    const lower = html.toLowerCase();
    const target = sentence.toLowerCase();
    const idx = lower.indexOf(target);
    if (idx === -1) return false;

    const before = html.slice(0, idx);
    const match  = html.slice(idx, idx + sentence.length);
    const after  = html.slice(idx + sentence.length);

    const wrapper = `<span class="stg-highlight" data-stg-cat="${encodeURIComponent(category)}" data-stg-score="${score}">${match}</span>`;
    el.innerHTML = before + wrapper + after;

    const span = el.querySelector(".stg-highlight");
    if (span) makeTooltip(span, category, score);
    return true;
  } catch {
    return false;
  }
}

// ---------- Scanning ----------
function scanNode(el) {
  if (!el || el.nodeType !== Node.ELEMENT_NODE) return;
  if (isSkippableElement(el)) return;

  if (el.children.length === 0) {
    let text = el.innerText || "";
    text = text.trim();

    if (text && text.length >= MIN_SENTENCE_CHARS && text.length <= MAX_NODE_TEXT_LEN) {
      const sentences = splitSentences(text);
      for (const s of sentences) {
        const compact = s.trim();
        if (!compact || compact.length < MIN_SENTENCE_CHARS) continue;

        const h = hash(compact);

        if (!seenHashes.has(h)) {
          // Count as scanned (unique per page)
          seenHashes.add(h);
          chrome.runtime.sendMessage({ type: "SCAN_EVENT" }, () => {
            updateBadge();
          });

          // ===== ASYNC CLASSIFICATION =====
          const classify = (typeof window.STG_classify === "function") ? window.STG_classify : null;
          if (classify) {
            // Log that we're attempting classification
            console.log('[CONTENT] Attempting to classify text:', compact.substring(0, 50) + '...');
            classify(compact).then((res) => {
              console.log('[CONTENT] Classification result:', res);
              if (res && res.category && typeof res.score === 'number') {
                console.log('[CONTENT] Toxic content detected:', { category: res.category, score: res.score, text: compact.substring(0, 50) });
                // Highlight in DOM
                const didWrap = highlightNodeText(el, compact, res.category, res.score);

                // Only increment toxic ONCE per unique sentence per page
                if (didWrap && !toxicHashes.has(h)) {
                  toxicHashes.add(h);
                  chrome.runtime.sendMessage({
                    type: "TOXIC_EVENT",
                    payload: { text: compact, category: res.category, score: res.score, url: location.href }
                  }, () => { updateBadge(); });
                }
              } else {
                console.log('[CONTENT] Classification returned non-toxic result or invalid format:', res);
              }
            }).catch((err) => { 
              console.error('[CONTENT] Classification error:', err);
            });
          } else {
            console.warn('[CONTENT] STG_classify function not available. Is the model loaded?');
            console.warn('[CONTENT] window.STG_classify type:', typeof window.STG_classify);
          }
          // =================================
          // Note: We intentionally do not "break" here since classification is async.
        }
      }
    }
  } else {
    for (const child of el.children) scanNode(child);
  }
}

let scanTimer = null;
function debounceScan() {
  clearTimeout(scanTimer);
  scanTimer = setTimeout(() => {
    if (!running) return;
    try { scanNode(document.body); } catch {}
  }, RESCAN_DEBOUNCE_MS);
}

// ---------- Lifecycle ----------
function startMonitoring() {
  if (running) return;
  running = true;
  // reset per-session dedupe sets
  seenHashes.clear();
  toxicHashes.clear();

  updateBadge();
  debounceScan();
  observer = new MutationObserver(() => debounceScan());
  observer.observe(document.body, { childList: true, subtree: true });
}

function stopMonitoring() {
  running = false;
  if (observer) { observer.disconnect(); observer = null; }
  const b = document.getElementById('stg-index-badge');
  if (b) b.remove();
  // Optional: clear dedupe sets when stopping
  seenHashes.clear();
  toxicHashes.clear();
}

chrome.storage.onChanged.addListener((changes) => {
  if ('isActive' in changes) {
    const active = changes.isActive.newValue;
    if (active) { startMonitoring(); }
    else { stopMonitoring(); }
  }
});

(async function init(){
  try {
    const cfg = await new Promise((resolve) =>
      chrome.storage.local.get(['isActive'], resolve)
    );
    // Default: enable monitoring if not explicitly set
    if (typeof cfg.isActive === 'undefined') {
      await chrome.storage.local.set({ isActive: true });
      startMonitoring();
    } else if (cfg.isActive) {
      startMonitoring();
    }
  } catch {
    // ignore
  }
})();
