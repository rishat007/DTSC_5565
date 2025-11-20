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
  // allow override via storage, but validate it points to port 8001
  const { localModelUrl } = await chrome.storage.local.get('localModelUrl');
  let endpoint = DEFAULT_LOCAL_ENDPOINT;
  
  // Only use stored URL if it's valid and points to port 8001 (ML server)
  if (localModelUrl && typeof localModelUrl === 'string') {
    // Validate that it's pointing to the ML server (port 8001)
    if (localModelUrl.includes(':8001') || localModelUrl.includes('localhost:8001') || localModelUrl.includes('127.0.0.1:8001')) {
      endpoint = localModelUrl;
    } else {
      // Stored URL is wrong (probably pointing to port 8000), use default
      console.warn('[LOCAL_CLASSIFY] Stored localModelUrl points to wrong port, using default:', localModelUrl);
      // Optionally fix it in storage
      await chrome.storage.local.set({ localModelUrl: DEFAULT_LOCAL_ENDPOINT });
    }
  }
  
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
        'studentName', 'studentId', 'schoolCode', 'classCode', 'classId', 'enableBackend', 'backendUrl'
      ]);

      // Local storage record (for extension history)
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

      // Submit to backend if enabled and we have required data
      if (cfg.enableBackend && cfg.backendUrl && cfg.studentId && cfg.classId) {
        try {
          // Map score to severity level
          const score = msg.payload?.score ?? 0;
          let severity_level = 'low';
          if (score >= 0.8) severity_level = 'critical';
          else if (score >= 0.6) severity_level = 'high';
          else if (score >= 0.4) severity_level = 'medium';

          // Format payload to match backend expectations
          const backendPayload = {
            student_id: parseInt(cfg.studentId),
            class_id: parseInt(cfg.classId),
            toxic_data: {
              text: msg.payload?.text || '',
              url: msg.payload?.url || sender?.tab?.url || '',
              timestamp: new Date().toISOString(),
              context: 'Browser extension detection',
              detected_by: 'browser_extension_v0.1.6',
              confidence_score: score,
              detection_method: 'ai_analysis',
              category: msg.payload?.category || 'Toxicity'
            },
            severity_level: severity_level
          };

          // Construct the full endpoint URL
          const backendEndpoint = `${cfg.backendUrl}/toxic-texts/browser-extension`;
          console.log('[TOXIC_EVENT] Submitting to backend:', backendEndpoint, backendPayload);
          
          const response = await fetch(backendEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(backendPayload)
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.error('[TOXIC_EVENT] Backend submission failed:', response.status, errorText);
          } else {
            const result = await response.json();
            console.log('[TOXIC_EVENT] Backend submission successful:', result);
          }
        } catch (e) {
          console.error('[TOXIC_EVENT] Backend submission error:', e);
          // backend is optional; ignore failures but log them
        }
      } else {
        if (!cfg.studentId || !cfg.classId) {
          console.warn('[TOXIC_EVENT] Cannot submit to backend: missing studentId or classId');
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
