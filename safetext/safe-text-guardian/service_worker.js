// ===============================
// SafeText Guardian — service_worker.js
// ===============================
//
// Daily stats in chrome.storage.local
//   statsByDate: { "YYYY-MM-DD": { scanned: number, toxic: number } }
//   today: "YYYY-MM-DD"
//   detections: []  (detailed records)
//
// Messages handled:
//   SCAN_EVENT                     -> increments 'scanned' for today
//   TOXIC_EVENT {payload:{...}}    -> increments 'toxic' + store detection (+ optional backend POST)
//   GET_TODAY_STATS                -> { ok, stats: {date, scanned, toxic, percent} }
//   GET_HISTORY                    -> last 14 days (excluding today)
//   CLOSE_THIS_TAB                 -> close the sender tab (used by Sync page)
//   LOCAL_CLASSIFY {text}          -> classify text via local HTTP model (returns {category, score} | null)
//
// To override the local model endpoint, set chrome.storage.local.localModelUrl
// e.g. "http://127.0.0.1:8001/classify" (default below)

// ---------- Config ----------
const DEFAULT_LOCAL_ENDPOINT = 'http://localhost:8001/classify';

// ---------- Date helpers ----------
function todayStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${da}`;
}

async function ensureToday() {
  const now = todayStr();
  const { today, statsByDate = {} } = await chrome.storage.local.get(['today', 'statsByDate']);
  if (today !== now) {
    if (!statsByDate[now]) statsByDate[now] = { scanned: 0, toxic: 0 };
    await chrome.storage.local.set({ today: now, statsByDate });
  } else if (!statsByDate[now]) {
    statsByDate[now] = { scanned: 0, toxic: 0 };
    await chrome.storage.local.set({ statsByDate });
  }
  return now;
}

function clampPercent(scanned, toxic) {
  if (!scanned) return 0;
  const p = toxic / scanned;
  return Math.min(Math.max(p, 0), 1); // 0..1
}

async function inc(key) {
  const date = await ensureToday();
  const { statsByDate = {} } = await chrome.storage.local.get('statsByDate');
  const s = statsByDate[date] || { scanned: 0, toxic: 0 };
  s[key] = (s[key] || 0) + 1;
  statsByDate[date] = s;
  await chrome.storage.local.set({ statsByDate });
  return { date, ...s, percent: clampPercent(s.scanned, s.toxic) };
}

async function getToday() {
  const date = await ensureToday();
  const { statsByDate = {} } = await chrome.storage.local.get('statsByDate');
  const s = statsByDate[date] || { scanned: 0, toxic: 0 };
  return { date, ...s, percent: clampPercent(s.scanned, s.toxic) };
}

// ---------- Local model (HTTP) ----------
async function callLocalModel(text) {
  // allow override via storage
  const { localModelUrl } = await chrome.storage.local.get('localModelUrl');
  const endpoint = (localModelUrl && typeof localModelUrl === 'string')
    ? localModelUrl : DEFAULT_LOCAL_ENDPOINT;
  console.log('[LOCAL_CLASSIFY] fetch ->', endpoint);
  
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text })
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`Local model HTTP ${res.status}: ${errorText}`);
    }
    // expected response shape: { result: {category, score} | null }
    const data = await res.json();
    console.log('[LOCAL_CLASSIFY] Response:', data);
    return data?.result ?? null;
  } catch (err) {
    console.error('[LOCAL_CLASSIFY] Fetch error:', err);
    // Check if server is running
    if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
      console.error('[LOCAL_CLASSIFY] Server may not be running at', endpoint);
      console.error('[LOCAL_CLASSIFY] Make sure the server is started: python safetext/server.py');
    }
    throw err;
  }
}

// ---------- Message Router ----------
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    // ---- Stats events ----
    if (msg?.type === 'SCAN_EVENT') {
      const stats = await inc('scanned');
      sendResponse({ ok: true, stats });
      return;
    }

    if (msg?.type === 'TOXIC_EVENT') {
      const stats = await inc('toxic');

      // Persist detection record
      const cfg = await chrome.storage.local.get([
        'studentName', 'studentId', 'schoolCode', 'classCode', 'enableBackend', 'backendUrl'
      ]);

      const record = {
        studentName: cfg.studentName || '',
        studentId:   cfg.studentId   || '',
        schoolCode:  cfg.schoolCode  || '',
        classCode:   cfg.classCode   || '',
        toxic_line:  msg.payload?.text || '',
        category:    msg.payload?.category || '',
        score:       msg.payload?.score ?? null,
        url:         msg.payload?.url || sender?.tab?.url || '',
        date:        new Date().toLocaleDateString(),
        time:        new Date().toLocaleTimeString()
      };

      const { detections = [] } = await chrome.storage.local.get('detections');
      detections.push(record);
      await chrome.storage.local.set({ detections });

      if (cfg.enableBackend && cfg.backendUrl) {
        try {
          await fetch(cfg.backendUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(record)
          });
        } catch (e) {
          // backend is optional; ignore failures
        }
      }

      sendResponse({ ok: true, stats });
      return;
    }

    if (msg?.type === 'GET_TODAY_STATS') {
      const stats = await getToday();
      sendResponse({ ok: true, stats });
      return;
    }

    if (msg?.type === 'GET_HISTORY') {
      const { statsByDate = {}, today } = await chrome.storage.local.get(['statsByDate', 'today']);
      const list = Object.entries(statsByDate)
        .filter(([d]) => d !== today)
        .sort(([a], [b]) => (a < b ? 1 : -1))
        .map(([d, s]) => ({
          date: d,
          scanned: s.scanned || 0,
          toxic: s.toxic || 0,
          percent: clampPercent(s.scanned || 0, s.toxic || 0)
        }));
      sendResponse({ ok: true, days: list.slice(0, 14) });
      return;
    }

    // ---- UI helper ----
    if (msg?.type === 'CLOSE_THIS_TAB') {
      try {
        if (sender?.tab?.id) {
          await chrome.tabs.remove(sender.tab.id);
          sendResponse({ ok: true });
          return;
        }
      } catch (e) {
        // ignore
      }
      sendResponse({ ok: false });
      return;
    }

    // ---- Local AI model ----
    if (msg?.type === 'LOCAL_CLASSIFY') {
      try {
        const text = msg.text || '';
        if (!text.trim()) { 
          console.log('[LOCAL_CLASSIFY] Empty text');
          sendResponse({ ok: true, result: null }); 
          return; 
        }
        console.log('[LOCAL_CLASSIFY] Classifying text:', text.substring(0, 50) + '...');
        const result = await callLocalModel(text);
        console.log('[LOCAL_CLASSIFY] Result:', result);
        // Expected: result is {category, score} or null; pass through
        sendResponse({ ok: true, result });
      } catch (err) {
        console.error('[LOCAL_CLASSIFY] Error:', err);
        sendResponse({ ok: false, error: String(err) });
      }
      return;
    }

    // Unknown
    sendResponse({ ok: false, error: 'UNKNOWN_MESSAGE' });
  })();

  return true; // keep channel open for async
});
