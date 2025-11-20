// Dynamic Sync form with cascading dropdowns
// School -> Class -> Student (auto-fills Student ID)

(function(){
  const $ = (id) => document.getElementById(id);
  const form = $('profileForm');
  const saveBtn = $('saveBtn');
  const saveState = $('saveState');
  
  // API base URL - should be configurable
  const API_BASE = 'http://localhost:8000';

  function storageGet(keys, cb){
    try { chrome.storage.local.get(keys, (data) => cb(chrome.runtime.lastError, data||{})); }
    catch(e){ cb(e, {}); }
  }
  
  function storageSet(obj, cb){
    try { chrome.storage.local.set(obj, () => cb && cb(chrome.runtime.lastError)); }
    catch(e){ cb && cb(e); }
  }

  // Fetch schools from API
  async function fetchSchools() {
    try {
      console.log('[OPTIONS] Fetching schools from:', `${API_BASE}/extension/schools`);
      const response = await fetch(`${API_BASE}/extension/schools`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        mode: 'cors'
      });
      
      console.log('[OPTIONS] Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('[OPTIONS] HTTP Error:', response.status, errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      const schools = await response.json();
      console.log('[OPTIONS] Schools fetched:', schools);
      console.log('[OPTIONS] Schools count:', schools ? schools.length : 0);
      console.log('[OPTIONS] Schools type:', typeof schools);
      
      if (!Array.isArray(schools)) {
        console.error('[OPTIONS] Schools is not an array:', schools);
        return [];
      }
      
      return schools;
    } catch (error) {
      console.error('[OPTIONS] Error fetching schools:', error);
      const errorMsg = error.message || 'Unknown error';
      saveState.textContent = `Error loading schools: ${errorMsg}. Make sure backend is running on ${API_BASE}`;
      saveState.style.color = '#c00';
      return [];
    }
  }

  // Fetch classes for a school
  async function fetchClasses(schoolCode) {
    try {
      const url = schoolCode 
        ? `${API_BASE}/extension/classes?school_code=${encodeURIComponent(schoolCode)}`
        : `${API_BASE}/extension/classes`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const classes = await response.json();
      return classes;
    } catch (error) {
      console.error('Error fetching classes:', error);
      return [];
    }
  }

  // Fetch students for a class
  async function fetchStudents(classId) {
    try {
      const response = await fetch(`${API_BASE}/extension/students/${classId}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const students = await response.json();
      return students;
    } catch (error) {
      console.error('Error fetching students:', error);
      return [];
    }
  }

  // Populate dropdown
  function populateDropdown(selectId, options, valueField, labelField, placeholder = '-- Select --') {
    const select = $(selectId);
    if (!select) return;
    
    select.innerHTML = `<option value="">${placeholder}</option>`;
    
    options.forEach(option => {
      const opt = document.createElement('option');
      opt.value = option[valueField];
      opt.textContent = option[labelField];
      select.appendChild(opt);
    });
  }

  // Initialize schools dropdown
  async function initSchools() {
    saveState.textContent = 'Loading schools...';
    saveState.style.color = '#666';
    const schools = await fetchSchools();
    
    if (schools.length === 0) {
      saveState.textContent = 'No schools found. Make sure backend is running and schools are created.';
      saveState.style.color = '#c00';
      return;
    }
    
    populateDropdown('schoolCode', schools, 'school_code', 'school_name', '-- Select School --');
    saveState.textContent = '';
    
    // Pre-select if already saved
    storageGet(['schoolCode'], (err, cfg) => {
      if (!err && cfg.schoolCode) {
        $('schoolCode').value = cfg.schoolCode;
        // Trigger class loading
        onSchoolChange();
      }
    });
  }

  // Handle school selection
  async function onSchoolChange() {
    const schoolCode = $('schoolCode').value;
    const classSelect = $('classCode');
    const studentSelect = $('studentName');
    
    // Reset class and student dropdowns
    classSelect.disabled = true;
    classSelect.innerHTML = '<option value="">-- Select Class --</option>';
    studentSelect.disabled = true;
    studentSelect.innerHTML = '<option value="">-- Select Student --</option>';
    $('studentId').value = '';
    
    if (!schoolCode) return;
    
    // Load classes for selected school
    saveState.textContent = 'Loading classes...';
    const classes = await fetchClasses(schoolCode);
    populateDropdown('classCode', classes, 'class_id', 'class_name', '-- Select Class --');
    classSelect.disabled = false;
    saveState.textContent = '';
    
    // Pre-select if already saved (check both classCode and classId)
    storageGet(['classCode', 'classId'], (err, cfg) => {
      if (!err) {
        let classObj = null;
        // Try to find by classId first (more reliable)
        if (cfg.classId) {
          classObj = classes.find(c => c.class_id === parseInt(cfg.classId));
        }
        // Fallback to classCode if classId not found
        if (!classObj && cfg.classCode) {
          classObj = classes.find(c => c.class_code === cfg.classCode);
        }
        if (classObj) {
          classSelect.value = classObj.class_id;
          onClassChange();
        }
      }
    });
  }

  // Handle class selection
  async function onClassChange() {
    const classId = $('classCode').value;
    const studentSelect = $('studentName');
    
    // Reset student dropdown
    studentSelect.disabled = true;
    studentSelect.innerHTML = '<option value="">-- Select Student --</option>';
    $('studentId').value = '';
    
    if (!classId) return;
    
    // Load students for selected class
    saveState.textContent = 'Loading students...';
    const students = await fetchStudents(classId);
    populateDropdown('studentName', students, 'student_id', 'student_name', '-- Select Student --');
    studentSelect.disabled = false;
    saveState.textContent = '';
    
    // Pre-select if already saved
    storageGet(['studentId'], (err, cfg) => {
      if (!err && cfg.studentId) {
        const studentId = parseInt(cfg.studentId);
        const student = students.find(s => s.student_id === studentId);
        if (student) {
          studentSelect.value = student.student_id;
          onStudentChange();
        }
      }
    });
  }

  // Handle student selection
  function onStudentChange() {
    const studentId = $('studentName').value;
    $('studentId').value = studentId || '';
  }

  // Pre-fill form if already saved
  function load() {
    storageGet(['studentName','studentId','schoolCode','classCode'], (err, cfg) => {
      if (err) return;
      // Initialize schools first, then cascade
      initSchools();
    });
  }

  // Form submission
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    saveBtn.disabled = true;
    saveState.textContent = 'Saving…';

    const schoolCode = $('schoolCode').value.trim();
    const classId = $('classCode').value;
    const studentId = $('studentId').value.trim();
    const studentName = $('studentName').selectedOptions[0]?.textContent || '';
    
    // Get class code from selected class
    const classes = await fetchClasses(schoolCode);
    const selectedClass = classes.find(c => c.class_id === parseInt(classId));
    const actualClassCode = selectedClass?.class_code || '';
    const actualClassId = selectedClass?.class_id || classId;

    const payload = {
      studentName: studentName,
      studentId: studentId,
      classId: actualClassId, // Store class_id for backend submission
      schoolCode: schoolCode,
      classCode: actualClassCode,
      backendUrl: API_BASE, // Main backend base URL (port 8000) - endpoint path is appended in service worker
      localModelUrl: 'http://localhost:8001/classify', // ML server URL (port 8001) for toxicity classification
      enableBackend: true, // Enable backend submission
      isActive: true,
      profileComplete: true,
      lastSyncedAt: Date.now()
    };

    storageSet(payload, (err) => {
      if (err) {
        saveState.textContent = 'Save failed';
        saveBtn.disabled = false;
        return;
      }
      saveState.textContent = 'Saved ✓';

      // Ask background to close this tab
      chrome.runtime.sendMessage({ type: 'CLOSE_THIS_TAB' }, (res) => {
        setTimeout(() => {
          try { window.close(); } catch {}
          location.href = 'chrome://newtab/';
        }, 150);
      });
    });
  });

  // Event listeners
  $('schoolCode')?.addEventListener('change', onSchoolChange);
  $('classCode')?.addEventListener('change', onClassChange);
  $('studentName')?.addEventListener('change', onStudentChange);

  // Test backend connection on load
  async function testConnection() {
    try {
      const response = await fetch(`${API_BASE}/health`, { method: 'GET', mode: 'cors' });
      if (response.ok) {
        console.log('[OPTIONS] Backend connection OK');
        return true;
      }
    } catch (error) {
      console.error('[OPTIONS] Backend connection test failed:', error);
    }
    return false;
  }

  // Initialize on load
  async function initialize() {
    // Safe logo load without inline onerror (CSP compliant)
    const logo = $('brandLogo');
    if (logo) {
      // If custom logo fails, fallback to icon128
      logo.addEventListener('error', () => {
        try { logo.src = 'assets/icon128.png'; } catch {}
      }, { once: true });
    }

    console.log('[OPTIONS] Initializing...');
    console.log('[OPTIONS] API_BASE:', API_BASE);
    
    const connected = await testConnection();
    console.log('[OPTIONS] Connection test result:', connected);
    
    if (!connected) {
      saveState.textContent = `Cannot connect to backend at ${API_BASE}. Make sure the server is running.`;
      saveState.style.color = '#c00';
      console.error('[OPTIONS] Backend connection failed');
    } else {
      console.log('[OPTIONS] Backend connection OK, loading schools...');
    }
    
    load();
  }

  document.addEventListener('DOMContentLoaded', initialize);
  if (document.readyState === 'interactive' || document.readyState === 'complete') initialize();
})();
