// SafeText Guardian — popup.js (status + synced state shown in green/red)

function getState(cb) {
  chrome.storage.local.get(
    ['studentName','studentId','schoolCode','classCode','profileComplete','isActive'],
    (s) => cb(s || {})
  );
}

function setIdx(pctText){ const el = document.getElementById('idx'); if (el) el.textContent = pctText; }

function paintStatus(isActive){
  const st = document.getElementById('status');
  if (st) {
    if (isActive) {
      st.textContent = 'Monitoring: ON';
      st.classList.remove('off'); st.classList.add('on');
    } else {
      st.textContent = 'Monitoring: OFF';
      st.classList.remove('on'); st.classList.add('off');
    }
  }
}

function paintSyncState(isSynced){
  const ss = document.getElementById('syncState');
  if (ss) {
    if (isSynced) {
      ss.textContent = 'Synced';
      ss.classList.remove('unsynced'); ss.classList.add('synced');
    } else {
      ss.textContent = 'Not Synced';
      ss.classList.remove('synced'); ss.classList.add('unsynced');
    }
  }
}

function paintButtons({ isSynced, isActive }) {
  const toggle = document.getElementById('toggle');
  const syncT  = document.getElementById('syncToggle');
  const hint   = document.getElementById('hint');

  hint.textContent = '';

  // Start/Stop button
  if (isActive) {
    toggle.textContent = 'Stop';
    toggle.classList.remove('green'); toggle.classList.add('red');
    toggle.disabled = false;
  } else {
    toggle.textContent = 'Start';
    toggle.classList.remove('red'); toggle.classList.add('green');
    toggle.disabled = !isSynced;
  }

  // Sync / Un-sync button
  if (isSynced) {
    syncT.textContent = 'Un-sync';
    syncT.classList.remove('green'); syncT.classList.add('red');
    syncT.disabled = false;
  } else {
    syncT.textContent = 'Sync';
    syncT.classList.remove('red'); syncT.classList.add('green');
    syncT.disabled = false;
    hint.textContent = 'Complete Sync to enable monitoring.';
  }
}

function refresh(){
  chrome.runtime.sendMessage({ type: 'GET_TODAY_STATS' }, (res) => {
    const stats = res?.stats;
    if (stats) {
      const pct = Math.round((stats.percent || 0) * 100);
      setIdx(`${pct}%`);
    }
  });

  getState((s) => {
    const isSynced = !!(s.studentName && s.studentId && s.schoolCode && s.classCode && s.profileComplete);
    const isActive = !!s.isActive;
    paintStatus(isActive);
    paintSyncState(isSynced);
    paintButtons({ isSynced, isActive });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('toggle');
  const syncT  = document.getElementById('syncToggle');

  toggle.addEventListener('click', () => {
    getState((s) => {
      const isSynced = !!(s.studentName && s.studentId && s.schoolCode && s.classCode && s.profileComplete);
      if (!isSynced) {
        if (chrome.runtime.openOptionsPage) chrome.runtime.openOptionsPage();
        return;
      }
      chrome.storage.local.set({ isActive: !s.isActive }, () => refresh());
    });
  });

  syncT.addEventListener('click', () => {
    getState((s) => {
      const isSynced = !!(s.studentName && s.studentId && s.schoolCode && s.classCode && s.profileComplete);
      if (isSynced) {
        // Un-sync (logout): clear profile + stop monitoring
        chrome.storage.local.set({
          studentName: '',
          studentId: '',
          schoolCode: '',
          classCode: '',
          profileComplete: false,
          isActive: false
        }, () => refresh());
      } else {
        // Sync (login): open Options page
        if (chrome.runtime.openOptionsPage) chrome.runtime.openOptionsPage();
      }
    });
  });

  refresh();
});

chrome.storage.onChanged.addListener((changes) => {
  if ('isActive' in changes || 'profileComplete' in changes || 'statsByDate' in changes) {
    refresh();
  }
});
