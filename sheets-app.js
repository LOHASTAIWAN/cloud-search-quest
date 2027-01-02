// ============================================================================
// SheetMaster 試算表與圖表特工隊 - 核心互動引擎 sheets-app.js (v1.0)
// 承襲「資訊科技課互動闖關網頁開發」系統設計：
// 115 級學生名條檢核、4 大主題、15 關 × 5 題、每關 2 次機會、40s/60s 分級限時、
// 擬真 Google Sheets 實作沙盒、公式列 + F4 鎖定、拖曳配對、步驟排序、SVG 圖表實驗室
// ============================================================================

const MAX_STAGE_ATTEMPTS = 2; // 所有測驗者每關可測驗＋重測共 2 次（原始分數不變，取最高分）
const DEFAULT_QUESTION_SECONDS = 60; // 每題倒數 60 秒（免費小提示隨時看；剩一半 30 秒開放看參考解答、答對減半）
const QUESTION_BASE_SCORE = 33; // 每關 3 題基本題，每題 33 分，3 題無看解答全對自動補滿 100 分（33+33+34）
const QUESTION_HALF_SCORE = 17; // 看參考解答後答對得分減半（33 ÷ 2 四捨五入 = 17 分）
const STAGE_PASS_SCORE = 66; // 單關達 66 分（答對 2 題以上）即過關；初階 8 關全達 66 分自動解鎖進階 12 關
const STORAGE_KEY_RECORDS = 'SHEETMASTER_RECORDS_V1';
const STORAGE_KEY_SESSION = 'SHEETMASTER_SESSION_V1';
const STORAGE_KEY_TEACHER_AUTH = 'SHEETMASTER_TEACHER_AUTH_V1';
// 已改由全校共用 cyhs-teacher-auth/teacher-auth.js 統一驗證（不含明文密碼）
const DEFAULT_CF_WORKER_URL = 'https://cybercloud-backend.fruit-a1-english.workers.dev';

// 序列化的雲端寫入排程佇列（徹底根除連按「前進下一關」造成的 Cloudflare KV 併發覆寫吃分！）
let cloudWriteQueue = Promise.resolve();
let adminAutoRefreshTimer = null;
let adminSyncInFlight = false;

function getValidCloudUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const apiParam = params.get('cloud_api');
    if (apiParam && (apiParam.startsWith('http://') || apiParam.startsWith('https://'))) {
      localStorage.setItem('CYBERCLOUD_CF_URL', apiParam.trim());
      return apiParam.trim();
    }
  } catch (e) {}
  const saved = localStorage.getItem('CYBERCLOUD_CF_URL') || '';
  if (!saved || saved.includes('meadow-xenon.workers.dev')) {
    localStorage.setItem('CYBERCLOUD_CF_URL', DEFAULT_CF_WORKER_URL);
    return DEFAULT_CF_WORKER_URL;
  }
  return saved;
}

const appState = {
  roster: [],
  currentStudent: null, // { class, seat, studentId, name, isGuest }
  records: {},          // studentId -> { class, seat, name, studentId, stages: { S01: { attempts, bestScore, lastScore, history:[] } } }
  soundEnabled: true,
  cfWorkerUrl: getValidCloudUrl(),
  backupDbUrl: localStorage.getItem('CYBERCLOUD_BACKUP_URL') || '',
  lastSubmitPayload: null,
  lastCloudError: '',
  cloudOnline: false,

  // 當前關卡作答狀態
  activeStageIdx: 0,
  activeQuestions: [],
  activeQIdx: 0,
  liveScore: 0,
  combo: 0,
  maxCombo: 0,
  isAnswered: false,
  usedFreeHint: false,
  usedHint: false,
  stageStartTime: 0,
  stageResults: [],
  currentAttemptNum: 1,

  // 計時器
  timerInterval: null,
  autoSkipInterval: null,
  questionDuration: DEFAULT_QUESTION_SECONDS,
  secondsLeft: DEFAULT_QUESTION_SECONDS,
  hintUnlocked: false
};

// ============================================================================
// 1. Web Audio API 音效合成器
// ============================================================================
class SoundEngine {
  constructor() { this.ctx = null; }
  init() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur, type = 'triangle', vol = 0.1, delay = 0) {
    if (!appState.soundEnabled) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  click() { this.tone(620, 0.05, 'triangle', 0.06); }
  correct() {
    this.tone(523.25, 0.11, 'triangle', 0.14, 0);
    this.tone(659.25, 0.11, 'triangle', 0.14, 0.09);
    this.tone(783.99, 0.18, 'triangle', 0.14, 0.18);
  }
  correctHard() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, 0.18, 'triangle', 0.15, i * 0.07);
    });
  }
  wrong() {
    this.tone(220, 0.14, 'sawtooth', 0.1, 0);
    this.tone(165, 0.2, 'sawtooth', 0.1, 0.13);
  }
  fanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.13, i * 0.09));
  }
}
const sfx = new SoundEngine();

function toggleSound() {
  appState.soundEnabled = !appState.soundEnabled;
  const btn = document.getElementById('soundToggleBtn');
  if (btn) btn.textContent = appState.soundEnabled ? '🔊' : '🔇';
  showToast(appState.soundEnabled ? '音效已開啟' : '音效已靜音');
  if (appState.soundEnabled) sfx.click();
}

// ============================================================================
// 2. 主題切換、工具函式與初始化
// ============================================================================
window.changeTheme = function(theme) {
  document.body.setAttribute('data-theme', theme);
  localStorage.setItem('sheetmaster_theme', theme);
  document.querySelectorAll('.theme-pill').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-theme-btn') === theme);
  });
  sfx.click();
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeAnswer(str) {
  return String(str ?? '')
    .trim()
    .replace(/＝/g, '=')
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/：/g, ':')
    .replace(/，/g, ',')
    .replace(/＄/g, '$')
    .replace(/！/g, '!')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, '')
    .toUpperCase();
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toastBox');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function showScreen(screenId) {
  ['loginScreen', 'lobbyScreen', 'quizScreen', 'resultScreen', 'adminScreen'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('hidden', id !== screenId);
  });
  if (document.body && document.body.classList) {
    document.body.classList.toggle('quiz-mode', screenId === 'quizScreen');
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handleBrandClick() {
  if (!appState.currentStudent) return;
  if (!document.getElementById('quizScreen').classList.contains('hidden')) {
    confirmExitStage();
  } else {
    showScreen('lobbyScreen');
    renderLobby();
  }
}

function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RECORDS);
    if (raw) appState.records = JSON.parse(raw);
  } catch (e) { appState.records = {}; }
}

function saveRecords() {
  try {
    localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(appState.records));
  } catch (e) {}
}

function getStudentRecord(student) {
  const id = student.studentId;
  if (!appState.records[id]) {
    appState.records[id] = {
      class: student.class,
      seat: student.seat,
      name: student.name,
      studentId: id,
      isGuest: !!student.isGuest,
      isTeacherDemo: !!student.isTeacherDemo,
      stages: {}
    };
  }
  return appState.records[id];
}

// ============================================================================
// 2.5 遠端雲端資料庫即時同步模組（Cloudflare Worker KV 零衝突同步 + 3 次重試 + 離線救援）
// ============================================================================
function updateCloudBadge(isOnline, customText = '') {
  appState.cloudOnline = !!isOnline;
  const el = document.getElementById('cloudStatusBadge');
  if (!el) return;
  if (isOnline) {
    el.className = 'cloud-status-pill online';
    el.innerHTML = `<i class="fa-solid fa-cloud-check"></i> ${customText || '雲端已同步連線'}`;
  } else {
    el.className = 'cloud-status-pill offline';
    el.innerHTML = `<i class="fa-solid fa-cloud-exclamation"></i> ${customText || '離線暫存模式'}`;
  }
}

async function syncToCloud(action, payload, maxRetries = 3) {
  const url = appState.cfWorkerUrl;
  const bodyStr = JSON.stringify({ action, data: payload, timestamp: Date.now() });

  if (appState.backupDbUrl && appState.backupDbUrl !== url && ['log_login', 'submit_score', 'sync_recovery'].includes(action)) {
    fetch(appState.backupDbUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: bodyStr,
      cache: 'no-store'
    }).catch(() => {});
  }

  if (!url) {
    updateCloudBadge(false);
    return false;
  }

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    let controller = null;
    let timeoutId = null;
    try {
      if (typeof AbortController !== 'undefined') {
        controller = new AbortController();
        timeoutId = setTimeout(() => controller.abort(), 10000);
      }
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: bodyStr,
        cache: 'no-store',
        ...(controller ? { signal: controller.signal } : {})
      });
      if (timeoutId) clearTimeout(timeoutId);
      const resData = await res.json().catch(() => ({ success: res.ok }));
      if (res.ok && resData.success !== false) {
        appState.lastCloudError = '';
        updateCloudBadge(true);
        return true;
      }
      appState.lastCloudError = resData.error || `HTTP ${res.status}`;
      console.warn(`雲端同步 (${action}) 第 ${attempt} 次伺服器拒寫:`, appState.lastCloudError);
    } catch (err) {
      if (timeoutId) clearTimeout(timeoutId);
      appState.lastCloudError = (err && err.name === 'AbortError') ? '連線逾時（10 秒）' : (err && err.message ? err.message : '網路連線失敗');
      console.warn(`雲端同步 (${action}) 第 ${attempt} 次失敗:`, err);
    }
    if (attempt < maxRetries) {
      await new Promise(r => setTimeout(r, attempt * 450));
    }
  }
  updateCloudBadge(false);
  return false;
}

// 將雲端單一學生紀錄（STU:<id> 中的 S01~S20）無損合併進本機 appState.records
function mergeCloudStudentIntoLocal(cloudStu) {
  if (!cloudStu || !cloudStu.studentId) return;
  const validStageIds = new Set(SHEETS_STAGES.map(s => s.stageId));
  const rec = getStudentRecord({
    class: cloudStu.class || '未知',
    seat: cloudStu.seat || 0,
    name: cloudStu.name || '未知',
    studentId: String(cloudStu.studentId)
  });

  const cScores = cloudStu.unitScores || {};
  const cAttempts = cloudStu.unitAttempts || {};
  const cHist = cloudStu.unitHistory || {};

  validStageIds.forEach(sId => {
    const hasScore = cScores[sId] !== undefined && cScores[sId] !== null;
    const hasAtt = cAttempts[sId] !== undefined && Number(cAttempts[sId]) > 0;
    if (!hasScore && !hasAtt) return;

    if (!rec.stages[sId]) {
      rec.stages[sId] = { attempts: 0, bestScore: null, lastScore: null, history: [] };
    }
    const localSt = rec.stages[sId];
    const cloudAtt = Math.max(hasAtt ? Number(cAttempts[sId]) : 0, hasScore ? 1 : 0);
    localSt.attempts = Math.max(localSt.attempts || 0, cloudAtt);
    if (hasScore) {
      const cs = Number(cScores[sId]);
      if (localSt.bestScore === null || cs > localSt.bestScore) localSt.bestScore = cs;
      if (localSt.lastScore === null) localSt.lastScore = cs;
    }
    if (Array.isArray(cHist[sId]) && cHist[sId].length > 0 && localSt.history.length === 0) {
      localSt.history = cHist[sId];
    }
  });
}

// 自動偵測本機是否有尚未上傳到雲端的 S01~S20 成績，並補傳救援
async function recoverUnsyncedStageScores(student, cloudStu) {
  if (!student || !student.studentId) return 0;
  const rec = getStudentRecord(student);
  const cScores = (cloudStu && cloudStu.unitScores) || {};
  const cAttempts = (cloudStu && cloudStu.unitAttempts) || {};
  let recovered = 0;

  for (const stDef of SHEETS_STAGES) {
    const sId = stDef.stageId;
    const localSt = rec.stages[sId];
    if (!localSt || (localSt.attempts <= 0 && localSt.bestScore === null)) continue;
    const lScore = localSt.bestScore !== null ? Number(localSt.bestScore) : 0;
    const cScore = cScores[sId];
    const cAtt = Number(cAttempts[sId] || 0);
    if (cScore === undefined || lScore > Number(cScore) || localSt.attempts > cAtt) {
      const ok = await syncToCloud('sync_recovery', {
        student: { class: rec.class, seat: rec.seat, name: rec.name, studentId: rec.studentId },
        unitId: sId,
        finalScore: lScore,
        attemptNumber: Math.max(1, localSt.attempts || 1),
        completedTime: new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false }),
        unitHistory: localSt.history || []
      }, 2);
      if (ok) recovered++;
    }
  }
  return recovered;
}

// 拉取單一學生在雲端的最新測驗紀錄（防止換電腦或無痕視窗重複測驗）
async function pullSingleStudentFromCloud(student) {
  if (!student || !student.studentId || !appState.cfWorkerUrl) return false;
  try {
    const res = await fetch(appState.cfWorkerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'get_student_detail', studentId: student.studentId }),
      cache: 'no-store'
    });
    if (!res.ok) { updateCloudBadge(false); return false; }
    const data = await res.json();
    if (data && data.success) {
      updateCloudBadge(true);
      if (data.student) {
        mergeCloudStudentIntoLocal(data.student);
        saveRecords();
      }
      await recoverUnsyncedStageScores(student, data.student);
      return true;
    }
  } catch (err) {
    console.warn('拉取雲端學生紀錄失敗:', err);
    updateCloudBadge(false);
  }
  return false;
}

// 將所有雲端寫入強制排隊依序執行，確保前一次寫入確實落盤 KV 後才發送下一次，杜絕吃分覆寫！
function enqueueCloudWrite(action, payload, maxRetries = 3) {
  const job = cloudWriteQueue
    .catch(() => {})
    .then(() => syncToCloud(action, payload, maxRetries));
  cloudWriteQueue = job.catch(() => false);
  return job;
}

function getShortTaiwanTime() {
  try {
    const d = new Date();
    const tw = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Taipei' }));
    const pad = n => String(n).padStart(2, '0');
    return `${tw.getFullYear()}/${pad(tw.getMonth() + 1)}/${pad(tw.getDate())} ${pad(tw.getHours())}:${pad(tw.getMinutes())}:${pad(tw.getSeconds())}`;
  } catch (e) {
    return new Date().toISOString().slice(0, 19).replace('T', ' ');
  }
}

// 批次直連 KV.get 拉取指定學號群的最新真實紀錄（完全繞過 KV.list 60 秒快取延遲！）
async function batchPullStudentsRealtime(studentIds, concurrency = 10) {
  const uniqueIds = [...new Set((studentIds || []).map(String).filter(Boolean))];
  if (!uniqueIds.length || !appState.cfWorkerUrl) return 0;
  let updated = 0;
  for (let i = 0; i < uniqueIds.length; i += concurrency) {
    const slice = uniqueIds.slice(i, i + concurrency);
    await Promise.all(slice.map(async (sid) => {
      try {
        const res = await fetch(appState.cfWorkerUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'get_student_detail', studentId: sid }),
          cache: 'no-store'
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.success && data.student) {
          const hasS = SHEETS_STAGES.some(s =>
            (data.student.unitScores && data.student.unitScores[s.stageId] !== undefined) ||
            (data.student.unitAttempts && data.student.unitAttempts[s.stageId] > 0)
          );
          if (hasS || appState.records[sid]) {
            mergeCloudStudentIntoLocal(data.student);
            updated++;
          }
        }
      } catch (e) {}
    }));
  }
  if (updated > 0) saveRecords();
  return updated;
}

// 拉取全校雲端資料庫（教師後台同步：先取全校總表 + 今日登入名單，再直連單生 KV.get 消除 60 秒延遲！）
async function pullAllFromCloud(targetClass = '') {
  if (!appState.cfWorkerUrl) { updateCloudBadge(false); return { ok: false, count: 0, testedCount: 0 }; }
  if (adminSyncInFlight) return { ok: true, count: Object.keys(appState.records).length, testedCount: 0, skipped: true };
  adminSyncInFlight = true;
  try {
    const res = await fetch(appState.cfWorkerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'get_all_data' }),
      cache: 'no-store'
    });
    if (!res.ok) { updateCloudBadge(false); return { ok: false, count: 0, testedCount: 0 }; }
    const data = await res.json();
    if (data && data.studentScores) {
      // 1. 救援補傳本機有而雲端漏傳的 S01~S20 成績（排除訪客與教師示範）
      for (const localRec of Object.values(appState.records)) {
        if (!localRec || !localRec.studentId || localRec.isGuest || localRec.isTeacherDemo || localRec.studentId === 'TEACHER_DEMO') continue;
        await recoverUnsyncedStageScores(localRec, data.studentScores[localRec.studentId]);
      }

      // 2. 合併 get_all_data 基線資料
      const realtimeTargets = new Set();
      Object.values(data.studentScores).forEach(stu => {
        const hasSheetStage = SHEETS_STAGES.some(s =>
          (stu.unitScores && stu.unitScores[s.stageId] !== undefined) ||
          (stu.unitAttempts && stu.unitAttempts[s.stageId] > 0)
        );
        if (hasSheetStage) {
          mergeCloudStudentIntoLocal(stu);
          realtimeTargets.add(String(stu.studentId));
        } else if (appState.records[stu.studentId]) {
          mergeCloudStudentIntoLocal(stu);
          realtimeTargets.add(String(stu.studentId));
        }
      });

      // 3. 把近 12 小時登入的活躍學生＋目前篩選班級的全部學生都加入直連 KV.get 清單，徹底消除 KV.list 60 秒快取延遲！
      const nowMs = Date.now();
      (data.loginLogs || []).forEach(l => {
        if (l && l.studentId && (!l.timestamp || (nowMs - l.timestamp) < 12 * 3600 * 1000)) {
          realtimeTargets.add(String(l.studentId));
        }
      });
      const clsToSync = targetClass || (document.getElementById('adminClassFilter')?.value || '').trim();
      if (clsToSync) {
        (appState.roster || []).forEach(st => {
          if (st.class === clsToSync) realtimeTargets.add(String(st.studentId));
        });
      }

      // 4. 平行直連 KV.get 抓取最即時成績
      if (realtimeTargets.size > 0) {
        await batchPullStudentsRealtime(Array.from(realtimeTargets), 10);
      }

      saveRecords();
      updateCloudBadge(true);

      // 計算目前有 S01~S20 紀錄的學生總數
      let testedCount = 0;
      Object.values(appState.records).forEach(r => {
        if (r && r.stages && Object.values(r.stages).some(st => st && (st.attempts > 0 || st.bestScore !== null))) {
          testedCount++;
        }
      });

      const tsEl = document.getElementById('adminLastSyncText');
      if (tsEl) tsEl.textContent = `☁️ 最後即時同步：${getShortTaiwanTime()}`;
      return { ok: true, count: Object.keys(appState.records).length, testedCount };
    }
  } catch (err) {
    console.warn('拉取全校雲端資料庫失敗:', err);
    updateCloudBadge(false);
  } finally {
    adminSyncInFlight = false;
  }
  return { ok: false, count: 0, testedCount: 0 };
}

document.addEventListener('DOMContentLoaded', async () => {
  const savedTheme = localStorage.getItem('sheetmaster_theme') || 'fresh';
  document.body.setAttribute('data-theme', savedTheme);
  document.querySelectorAll('.theme-pill').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-theme-btn') === savedTheme);
  });

  loadRecords();
  renderReferenceSheetModalContent();

  // 載入 115 級正式名條 (students.json)
  try {
    const res = await fetch('students.json');
    if (res.ok) {
      appState.roster = await res.json();
      populateClassSelects();
    }
  } catch (err) {
    console.warn('無法載入 students.json', err);
  }

  // 靜默檢測雲端資料庫連線
  fetch(appState.cfWorkerUrl, { method: 'GET', cache: 'no-store' })
    .then(r => updateCloudBadge(r.ok))
    .catch(() => updateCloudBadge(false));

  // 恢復正式學生或已登入教師的示範階段（嚴格排除舊訪客工作階段並同步雲端測驗狀態）
  try {
    const sessRaw = sessionStorage.getItem(STORAGE_KEY_SESSION);
    if (sessRaw) {
      const parsed = JSON.parse(sessRaw);
      if (parsed && parsed.isTeacherDemo && isTeacherLoggedIn()) {
        appState.currentStudent = parsed;
        updateStudentBadge();
        showScreen('lobbyScreen');
        renderLobby();
        return;
      }
      if (parsed && !parsed.isGuest && !parsed.isTeacherDemo) {
        appState.currentStudent = parsed;
        updateStudentBadge();
        showScreen('lobbyScreen');
        renderLobby();
        pullSingleStudentFromCloud(parsed).then(ok => {
          if (ok) renderLobby();
        });
        return;
      } else {
        sessionStorage.removeItem(STORAGE_KEY_SESSION);
      }
    }
  } catch (e) {}

  showScreen('loginScreen');
});

function populateClassSelects() {
  const classes = [...new Set(appState.roster.map(r => r.class))];
  ['loginClass', 'adminClassFilter'].forEach(selId => {
    const sel = document.getElementById(selId);
    if (!sel) return;
    classes.forEach(cls => {
      const opt = document.createElement('option');
      opt.value = cls;
      opt.textContent = cls;
      sel.appendChild(opt);
    });
  });
}

// ============================================================================
// 3. 學生身分登入與訪客模式
// ============================================================================
window.handleStudentLogin = async function() {
  const cls = document.getElementById('loginClass').value.trim();
  const seat = parseInt(document.getElementById('loginSeat').value, 10);
  const name = document.getElementById('loginName').value.trim();
  const sid = document.getElementById('loginId').value.trim();
  const errBox = document.getElementById('loginErrorMsg');
  const btn = document.getElementById('btnDoLogin');

  if (!cls || isNaN(seat) || !name || !sid) {
    errBox.textContent = '⚠️ 請完整填寫班級、座號、姓名與正式學號四個欄位！';
    errBox.classList.remove('hidden');
    sfx.wrong();
    return;
  }

  const matched = appState.roster.find(r =>
    r.class === cls && Number(r.seat) === seat && r.name === name && String(r.studentId) === sid
  );

  if (!matched) {
    errBox.textContent = '❌ 查無此學生資料，請核對班級、座號、姓名與正式學號是否與學校 115 級名條完全一致。';
    errBox.classList.remove('hidden');
    sfx.wrong();
    return;
  }

  errBox.classList.add('hidden');
  const origBtnHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 正在同步雲端測驗紀錄…';
  }

  const loginTimeStr = new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false });
  appState.currentStudent = { ...matched, isGuest: false, loginTime: loginTimeStr };
  sessionStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(appState.currentStudent));
  getStudentRecord(appState.currentStudent);
  saveRecords();

  // 先從雲端拉取該生已測驗紀錄（防止換機重考），並排隊寫入登入日誌
  await pullSingleStudentFromCloud(appState.currentStudent);
  enqueueCloudWrite('log_login', appState.currentStudent, 2);

  if (btn) {
    btn.disabled = false;
    btn.innerHTML = origBtnHtml;
  }

  updateStudentBadge();
  sfx.correct();
  showScreen('lobbyScreen');
  renderLobby();
  showToast(`歡迎 ${matched.class} ${matched.name}！已同步雲端測驗紀錄`);
};

function updateStudentBadge() {
  const slot = document.getElementById('studentBadgeSlot');
  const logoutBtn = document.getElementById('btnLogout');
  if (appState.currentStudent) {
    const s = appState.currentStudent;
    if (s.isTeacherDemo) {
      slot.innerHTML = `<span class="student-pill" style="background:rgba(139,92,246,0.16);border-color:rgba(139,92,246,0.5);color:#7c3aed;"><i class="fa-solid fa-chalkboard-user"></i> 教師示範闖關（不限次數）</span>`;
    } else {
      slot.innerHTML = `<span class="student-pill"><i class="fa-solid fa-user-astronaut"></i> ${escapeHtml(s.class)} ${s.seat ? s.seat + '號 ' : ''}${escapeHtml(s.name)}</span>`;
    }
    logoutBtn.classList.remove('hidden');
  } else {
    slot.innerHTML = '';
    logoutBtn.classList.add('hidden');
  }
}

// 教師登入後一鍵進入全 20 關測驗闖關（不限次數、不寫入學生雲端成績）
window.enterTeacherDemoQuest = function() {
  if (!isTeacherLoggedIn()) {
    openAdminPortal();
    return;
  }
  stopAdminAutoRefresh();
  appState.currentStudent = {
    class: '教師示範',
    seat: 0,
    studentId: 'TEACHER_DEMO',
    name: '教師示範模式',
    isGuest: false,
    isTeacherDemo: true
  };
  sessionStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(appState.currentStudent));
  getStudentRecord(appState.currentStudent);
  updateStudentBadge();
  sfx.click();
  showScreen('lobbyScreen');
  renderLobby();
  showToast('👩‍🏫 已進入「教師示範闖關模式」！全 20 關不限次數自由測驗，不影響學生雲端成績');
};

window.logoutStudent = function() {
  if (!confirm('確定要登出並切換學生身分嗎？')) return;
  stopTimers();
  appState.currentStudent = null;
  sessionStorage.removeItem(STORAGE_KEY_SESSION);
  updateStudentBadge();
  showScreen('loginScreen');
};

// ============================================================================
// 4. 20 關初進階分流任務大廳渲染（初階 8 關達 66 分解鎖進階 12 關・每關可測 2 次）
// ============================================================================
function getTierProgress(rec, isTeacherDemo = false) {
  const basicIds = (typeof BASIC_STAGE_IDS !== 'undefined')
    ? BASIC_STAGE_IDS
    : ['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S09'];
  let basicPassed = 0;
  basicIds.forEach(id => {
    const d = rec?.stages?.[id];
    if (d && d.bestScore !== null && d.bestScore !== undefined && Number(d.bestScore) >= STAGE_PASS_SCORE) {
      basicPassed++;
    }
  });
  return {
    basicTotal: basicIds.length,
    basicPassed,
    basicRemaining: Math.max(0, basicIds.length - basicPassed),
    isAdvancedUnlocked: isTeacherDemo || basicPassed >= basicIds.length
  };
}

function buildStageCardEl(stage, idx, rec, isTeacherDemo, isLockedAdvanced, basicRemaining) {
  const st = rec.stages[stage.stageId] || { attempts: 0, bestScore: null, lastScore: null, history: [] };
  const remaining = isTeacherDemo ? 99 : Math.max(0, MAX_STAGE_ATTEMPTS - (st.attempts || 0));
  const exhausted = !isTeacherDemo && remaining <= 0;
  const passed = st.bestScore !== null && st.bestScore !== undefined && Number(st.bestScore) >= STAGE_PASS_SCORE;
  const totalStages = SHEETS_STAGES.length;

  let chanceCls = 'chance-2';
  let chanceText = '';
  if (isTeacherDemo) {
    chanceCls = 'chance-2';
    chanceText = '教師模式（不限次數）';
  } else if (isLockedAdvanced) {
    chanceCls = 'chance-0';
    chanceText = `🔒 尚缺 ${basicRemaining} 關初階`;
  } else if (remaining === 2) {
    chanceCls = 'chance-2';
    chanceText = '尚餘 2 次機會（含重測 1 次）';
  } else if (remaining === 1) {
    chanceCls = 'chance-1';
    chanceText = '可免費重測 1 次（原分不變）';
  } else {
    chanceCls = 'chance-0';
    chanceText = '已完成 2 次測驗';
  }

  const scoreText = (st.bestScore !== null && st.bestScore !== undefined)
    ? `${st.bestScore} 分${passed ? ' ✅' : ''}`
    : (st.attempts > 0 ? '0 分' : '尚未測驗');

  const btnDisabled = isLockedAdvanced || exhausted;
  let btnHtml = '';
  if (isTeacherDemo) {
    btnHtml = '<i class="fa-solid fa-play"></i> 教師示範測驗（不限次數・3 題基本題）';
  } else if (isLockedAdvanced) {
    btnHtml = `<i class="fa-solid fa-lock"></i> 初階 8 關全達 ${STAGE_PASS_SCORE} 分解鎖`;
  } else if (exhausted) {
    btnHtml = '<i class="fa-solid fa-check-double"></i> 本關 2 次機會已用畢（已鎖定最高分）';
  } else if (st.attempts === 1) {
    btnHtml = '<i class="fa-solid fa-rotate-right"></i> 重測一次（原始分數不變・取最高分）';
  } else {
    btnHtml = '<i class="fa-solid fa-play"></i> 開始測驗（3 題基本題・每題 60 秒）';
  }

  const card = document.createElement('div');
  card.className = `stage-card ${isLockedAdvanced ? 'tier-locked' : ''} ${exhausted ? 'exhausted' : ''}`;
  card.innerHTML = `
    <div class="stage-card-top">
      <span class="stage-badge">第 ${stage.stageNum} / ${totalStages} 關</span>
      <span class="stage-skill-tag">${escapeHtml(stage.skillRef)}</span>
    </div>
    <div class="stage-title-row">
      <div class="stage-icon-box"><i class="fa-solid ${stage.icon}"></i></div>
      <h3 class="stage-title">${escapeHtml(stage.title)}</h3>
    </div>
    <p class="stage-desc">${escapeHtml(stage.subtitle)}</p>
    <div class="stage-meta-row">
      <span>${isTeacherDemo ? '示範最高分' : '最高成績'}：<strong style="color:var(--emerald-glow);">${scoreText}</strong></span>
      <span class="chance-badge ${chanceCls}">${chanceText}</span>
    </div>
    <button class="start-stage-btn" ${btnDisabled ? 'disabled' : ''} onclick="startStage(${idx})">
      ${btnHtml}
    </button>
  `;
  return card;
}

function renderLobby() {
  const basicGrid = document.getElementById('basicStagesGrid');
  const advGrid = document.getElementById('advancedStagesGrid');
  if (!basicGrid || !advGrid || !appState.currentStudent) return;

  const rec = getStudentRecord(appState.currentStudent);
  const isTeacherDemo = !!appState.currentStudent.isTeacherDemo;
  const tierInfo = getTierProgress(rec, isTeacherDemo);

  let clearedCount = 0;
  let totalScoreSum = 0;
  let attemptedStages = 0;
  const totalStages = SHEETS_STAGES.length;

  basicGrid.innerHTML = '';
  advGrid.innerHTML = '';

  SHEETS_STAGES.forEach((stage, idx) => {
    const st = rec.stages[stage.stageId] || { attempts: 0, bestScore: null, lastScore: null, history: [] };
    if (st.bestScore !== null && st.bestScore !== undefined) {
      if (Number(st.bestScore) >= STAGE_PASS_SCORE) clearedCount++;
      totalScoreSum += Number(st.bestScore);
      attemptedStages++;
    }

    const isBasic = stage.tier === 'basic';
    const isLockedAdvanced = !isBasic && !tierInfo.isAdvancedUnlocked;
    const card = buildStageCardEl(stage, idx, rec, isTeacherDemo, isLockedAdvanced, tierInfo.basicRemaining);
    if (isBasic) basicGrid.appendChild(card);
    else advGrid.appendChild(card);
  });

  const basicProgEl = document.getElementById('lobbyBasicProgress');
  if (basicProgEl) basicProgEl.textContent = `${tierInfo.basicPassed} / ${tierInfo.basicTotal} 關通過`;

  const basicBadge = document.getElementById('basicTierProgressBadge');
  if (basicBadge) {
    basicBadge.textContent = tierInfo.basicPassed >= tierInfo.basicTotal
      ? `✅ 初階 ${tierInfo.basicTotal}/${tierInfo.basicTotal} 關全數通過！`
      : `進度：${tierInfo.basicPassed} / ${tierInfo.basicTotal} 關通過`;
  }

  const advBadge = document.getElementById('advancedTierStatusBadge');
  const advBanner = document.getElementById('advancedLockBanner');
  const advBannerTxt = document.getElementById('advancedLockBannerText');
  if (advBadge) {
    if (isTeacherDemo) {
      advBadge.className = 'tier-progress-badge';
      advBadge.textContent = '👩‍🏫 教師模式全區解鎖';
    } else if (tierInfo.isAdvancedUnlocked) {
      advBadge.className = 'tier-progress-badge';
      advBadge.textContent = '🔓 已解鎖進階 12 關！';
    } else {
      advBadge.className = 'tier-progress-badge locked';
      advBadge.textContent = `🔒 尚需完成 ${tierInfo.basicRemaining} 關初階（達 ${STAGE_PASS_SCORE} 分）`;
    }
  }
  if (advBanner) {
    advBanner.classList.toggle('hidden', tierInfo.isAdvancedUnlocked);
    if (advBannerTxt && !tierInfo.isAdvancedUnlocked) {
      advBannerTxt.textContent = `請先通過上方「初階入門 8 關（每關達 ${STAGE_PASS_SCORE} 分以上）」，目前還差 ${tierInfo.basicRemaining} 關即可自動解鎖進階 12 關！`;
    }
  }

  document.getElementById('lobbyClearedCount').textContent = `${clearedCount} / ${totalStages}`;
  const avg = attemptedStages > 0 ? Math.round(totalScoreSum / totalStages) : 0;
  document.getElementById('lobbyAvgScore').textContent = `${avg} 分`;
}

// ============================================================================
// 5. 開始關卡（驗證初進階解鎖＋每關可測 2 次原始分數不變・保留歷史最高分）
// ============================================================================
window.startStage = async function(stageIdx) {
  const stage = SHEETS_STAGES[stageIdx];
  if (!stage || !appState.currentStudent) return;
  const isTeacherDemo = !!appState.currentStudent.isTeacherDemo;

  if (!isTeacherDemo) {
    await cloudWriteQueue.catch(() => {});
    await pullSingleStudentFromCloud(appState.currentStudent);
  }

  const rec = getStudentRecord(appState.currentStudent);
  const tierInfo = getTierProgress(rec, isTeacherDemo);
  if (stage.tier === 'advanced' && !tierInfo.isAdvancedUnlocked) {
    sfx.wrong();
    renderLobby();
    showToast(`🔒 進階關卡尚未解鎖！請先通過初階 8 關（每關達 ${STAGE_PASS_SCORE} 分），目前還差 ${tierInfo.basicRemaining} 關。`);
    return;
  }

  if (!rec.stages[stage.stageId]) {
    rec.stages[stage.stageId] = { attempts: 0, bestScore: null, lastScore: null, history: [] };
  }
  const st = rec.stages[stage.stageId];

  if (!isTeacherDemo && (st.attempts || 0) >= MAX_STAGE_ATTEMPTS) {
    sfx.wrong();
    renderLobby();
    showToast('🔒 本關 2 次測驗機會（含重測 1 次）已全數使用完畢，已為你鎖定最高分！');
    return;
  }

  const nextAttemptNum = (st.attempts || 0) + 1;
  st.attempts = nextAttemptNum;

  if (!isTeacherDemo) {
    // 重要：第 2 次重測絕不把原本已考過的 bestScore 歸零！
    if (st.bestScore === null || st.bestScore === undefined) {
      st.bestScore = 0;
    }
    saveRecords();
    enqueueCloudWrite('sync_recovery', {
      student: appState.currentStudent,
      unitId: stage.stageId,
      finalScore: Number(st.bestScore),
      attemptNumber: nextAttemptNum,
      completedTime: getShortTaiwanTime()
    }, 3);
  }

  appState.activeStageIdx = stageIdx;
  appState.currentAttemptNum = nextAttemptNum;
  appState.wasAdvancedUnlockedAtStageStart = tierInfo.isAdvancedUnlocked;
  // 每關 3 題基本題，維持循序漸進由淺入深（避免先跳到後置步驟題讓學生困惑）
  appState.activeQuestions = stage.questions.map(q => ({ ...q }));
  appState.activeQIdx = 0;
  appState.liveScore = 0;
  appState.combo = 0;
  appState.maxCombo = 0;
  appState.usedFreeHint = false;
  appState.usedHint = false;
  appState.stageStartTime = Date.now();
  appState.stageResults = [];

  sfx.click();
  showScreen('quizScreen');
  renderQuestion();
};

window.confirmExitStage = function() {
  if (confirm('⚠️ 確定要中途離開嗎？本次作答將計為已使用 1 次測驗機會（每關共有 2 次機會，原始分數不變取最高分）。')) {
    stopTimers();
    showScreen('lobbyScreen');
    renderLobby();
  }
};

// ============================================================================
// 6. 倒數計時器（每題 60 秒；免費白話提示隨時可看，剩餘 30 秒開放看參考解答減半得分）
// ============================================================================
function stopTimers() {
  if (appState.timerInterval) { clearInterval(appState.timerInterval); appState.timerInterval = null; }
  if (appState.autoSkipInterval) { clearInterval(appState.autoSkipInterval); appState.autoSkipInterval = null; }
}

function updateHintButtonLockState() {
  const btn = document.getElementById('btnHint');
  if (!btn) return;
  const halfTime = Math.floor((appState.questionDuration || DEFAULT_QUESTION_SECONDS) / 2);
  const left = appState.secondsLeft;

  if (left > halfTime) {
    const waitSec = left - halfTime;
    btn.disabled = true;
    btn.classList.add('hint-locked');
    btn.classList.remove('hint-unlocked');
    btn.innerHTML = `<i class="fa-solid fa-lock"></i> 還剩 ${waitSec} 秒解鎖參考解答（看解答答對減半得 ${QUESTION_HALF_SCORE} 分）`;
  } else {
    const wasLocked = !appState.hintUnlocked;
    appState.hintUnlocked = true;
    btn.disabled = false;
    btn.classList.remove('hint-locked');
    btn.classList.add('hint-unlocked');
    btn.innerHTML = `<i class="fa-solid fa-key"></i> 查看參考解答（已解鎖・使用後答對減半得 ${QUESTION_HALF_SCORE} 分）`;
    if (wasLocked && !appState.isAnswered) {
      sfx.tone(587.33, 0.09, 'sine', 0.07, 0);
      sfx.tone(880, 0.12, 'sine', 0.07, 0.08);
    }
  }
}

function startTimer(durationSec = DEFAULT_QUESTION_SECONDS, isHard = false) {
  stopTimers();
  const totalSec = durationSec || DEFAULT_QUESTION_SECONDS;
  const halfTime = Math.floor(totalSec / 2);
  appState.questionDuration = totalSec;
  appState.secondsLeft = totalSec;
  appState.hintUnlocked = false;

  const lbl = document.getElementById('timerDifficultyLabel');
  const txt = document.getElementById('questionTimerText');
  const bar = document.getElementById('questionTimerBar');

  lbl.innerHTML = isHard
    ? `<i class="fa-solid fa-stopwatch"></i> <strong>實作應用題・限時 ${totalSec} 秒</strong>（免費小提示隨時看｜剩 ${halfTime} 秒開放看解答減半）`
    : `<i class="fa-solid fa-stopwatch"></i> <strong>基本核心題・限時 ${totalSec} 秒</strong>（免費小提示隨時看｜剩 ${halfTime} 秒開放看解答減半）`;
  txt.textContent = `${totalSec}s`;
  txt.className = 'timer-countdown';
  bar.style.width = '100%';
  bar.className = 'timer-progress-fill';

  updateHintButtonLockState();

  appState.timerInterval = setInterval(() => {
    if (appState.isAnswered) { stopTimers(); return; }
    appState.secondsLeft--;
    const left = appState.secondsLeft;
    const pct = Math.max(0, (left / totalSec) * 100);
    txt.textContent = `${left}s`;
    bar.style.width = `${pct}%`;

    updateHintButtonLockState();

    if (left <= 10) {
      txt.className = 'timer-countdown danger';
      bar.className = 'timer-progress-fill danger';
    } else if (left <= 20) {
      txt.className = 'timer-countdown warning';
      bar.className = 'timer-progress-fill warning';
    }

    if (left <= 0) {
      stopTimers();
      handleTimeout(appState.activeQuestions[appState.activeQIdx]);
    }
  }, 1000);
}

function recordStageQuestionResult(entry) {
  const idx = appState.stageResults.findIndex(r => r.qId === entry.qId);
  if (idx >= 0) appState.stageResults[idx] = entry;
  else appState.stageResults.push(entry);
}

function handleTimeout(q) {
  if (appState.isAnswered) return;
  appState.isAnswered = true;
  appState.combo = 0;
  sfx.wrong();
  recordStageQuestionResult({ qId: q.id, type: q.type, correct: false, score: 0, usedHint: appState.usedHint, timeout: true });
  updateQuizHud();

  const fb = document.getElementById('feedbackArea');
  fb.className = 'feedback-box error-feedback';
  fb.classList.remove('hidden');
  const isLast = appState.activeQIdx >= appState.activeQuestions.length - 1;
  fb.innerHTML = `
    <div class="feedback-header">
      <span>⏰ 本題時間到（限時 ${q.timeLimit || DEFAULT_QUESTION_SECONDS} 秒）！沒關係，看完解析馬上就會了</span>
    </div>
    <div><strong>正確解答：</strong> <span class="highlight-ans">${escapeHtml(q.answer)}</span></div>
    <div class="explanation-content"><strong>【白話解析】：</strong>${escapeHtml(q.explanation)}</div>
    <div id="timeoutNotice" style="margin-top:8px;font-size:0.84rem;color:#fca5a5;">⏳ 5 秒後自動前往下一步...</div>
    <button class="next-q-btn" onclick="nextQuestion()">${isLast ? '查看本關結算報告 🏆' : '立即前進下一題 ➔'}</button>
  `;
  let sec = 5;
  appState.autoSkipInterval = setInterval(() => {
    sec--;
    const n = document.getElementById('timeoutNotice');
    if (n) n.textContent = `⏳ ${sec} 秒後自動前往下一步...`;
    if (sec <= 0) { stopTimers(); nextQuestion(); }
  }, 1000);
  fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ============================================================================
// 7. 題目渲染引擎（7 種友善互動題型，新增直覺單選 mcq＋操作小步驟引導）
// ============================================================================
function getTypeLabel(type) {
  const map = {
    sheet_click: '🖱️ 試算表實際操作',
    sheet_formula: '🧩 試算表公式積木',
    mcq: '🎯 直覺觀念單選',
    drag_match: '🧲 拖曳配對挑戰',
    order: '🔢 操作步驟排列',
    fill_blank: '✍️ 關鍵數據填空',
    chart_lab: '📊 圖表實戰實驗室'
  };
  return map[type] || '🎯 基本實戰題';
}

function updateQuizHud() {
  const stage = SHEETS_STAGES[appState.activeStageIdx];
  const isTeacherDemo = !!(appState.currentStudent && appState.currentStudent.isTeacherDemo);
  document.getElementById('activeStageBadge').textContent = `${stage.tier === 'basic' ? '🟢 初階' : '🔵 進階'} 第 ${stage.stageNum} 關`;
  document.getElementById('activeStageTitle').textContent = stage.title;
  document.getElementById('questionProgressText').textContent = `第 ${appState.activeQIdx + 1} / ${appState.activeQuestions.length} 題`;
  const hudAtt = document.getElementById('hudAttemptNum');
  if (hudAtt) hudAtt.textContent = isTeacherDemo ? '示範' : appState.currentAttemptNum;
  document.getElementById('liveScoreDisplay').textContent = appState.liveScore;
  document.getElementById('comboDisplay').textContent = appState.combo;
  const pct = ((appState.activeQIdx + 1) / appState.activeQuestions.length) * 100;
  document.getElementById('progressBarFill').style.width = `${pct}%`;
}

function renderQuestion() {
  stopTimers();
  appState.isAnswered = false;
  appState.usedFreeHint = false;
  appState.usedHint = false;
  const q = appState.activeQuestions[appState.activeQIdx];
  const isHard = q.difficulty === 'hard';

  updateQuizHud();

  const timeLimit = q.timeLimit || DEFAULT_QUESTION_SECONDS;
  const promptHtml = escapeHtml(q.prompt).replace(/\[BLANK\]/g, '<span class="cloze-blank">【 ？ 填空 】</span>');
  const howToHtml = q.howTo
    ? `<div class="howto-strip"><i class="fa-solid fa-compass"></i> <span>${escapeHtml(q.howTo)}</span></div>`
    : '';
  const container = document.getElementById('questionContainer');
  container.innerHTML = `
    <div class="question-tag-row">
      <span class="q-type-badge">${getTypeLabel(q.type)}</span>
      <span class="q-diff-badge ${isHard ? 'diff-hard' : 'diff-easy'}">
        ${isHard ? `🔥 實作應用（${timeLimit} 秒）` : `⚡ 基本核心（${timeLimit} 秒）`}
      </span>
      <span style="font-size:0.76rem;color:var(--text-muted);margin-left:auto;">
        直接答對 +${QUESTION_BASE_SCORE} 分（3 題全對滿分 100）🫧愛心泡泡｜看解答答對 +${QUESTION_HALF_SCORE} 分🌟小獎勵
      </span>
    </div>
    <div class="scenario-box">
      <div class="scenario-title">📌 情境說明：</div>
      <div>${escapeHtml(q.scenario)}</div>
    </div>
    <div class="prompt-box">
      <div class="prompt-title">🎯 本題任務：</div>
      <div class="prompt-content">${promptHtml}</div>
    </div>
    ${howToHtml}
    <div id="interactiveArea"></div>
    <div id="hintBarSlot"></div>
    <div id="freeHintArea" class="free-hint-box hidden"></div>
    <div id="hintArea" class="hint-box hidden"></div>
    <div id="feedbackArea" class="feedback-box hidden"></div>
  `;

  const area = document.getElementById('interactiveArea');
  if (q.type === 'sheet_click') renderSheetClickWidget(area, q);
  else if (q.type === 'sheet_formula') renderSheetFormulaWidget(area, q);
  else if (q.type === 'mcq') renderMcqWidget(area, q);
  else if (q.type === 'drag_match') renderDragMatchWidget(area, q);
  else if (q.type === 'order') renderOrderWidget(area, q);
  else if (q.type === 'fill_blank') renderFillBlankWidget(area, q);
  else if (q.type === 'chart_lab') renderChartLabWidget(area, q);

  renderHintBar(q);
  startTimer(timeLimit, isHard);
}

function renderHintBar(q) {
  const slot = document.getElementById('hintBarSlot');
  const totalSec = q.timeLimit || DEFAULT_QUESTION_SECONDS;
  const halfTime = Math.floor(totalSec / 2);
  slot.innerHTML = `
    <div class="hint-action-bar">
      <button id="btnFreeHint" class="hint-free-btn">
        <i class="fa-solid fa-lightbulb"></i> 看不懂題意？點我看免費白話小提示（不扣分）
      </button>
      <button id="btnHint" class="hint-btn hint-locked" disabled>
        <i class="fa-solid fa-lock"></i> 還剩 ${totalSec - halfTime} 秒解鎖參考解答（看解答答對減半得 ${QUESTION_HALF_SCORE} 分）
      </button>
      <button id="btnGiveUp" class="give-up-btn hidden"><i class="fa-solid fa-forward"></i> 跳過本題（0 分）</button>
    </div>
  `;
  document.getElementById('btnFreeHint').onclick = () => {
    if (appState.isAnswered) return;
    sfx.click();
    appState.usedFreeHint = true;
    const fh = document.getElementById('freeHintArea');
    fh.innerHTML = `<strong>💡 免費白話小提示（完全不扣分）：</strong>${escapeHtml(q.hint)}`;
    fh.classList.remove('hidden');
  };
  document.getElementById('btnHint').onclick = () => {
    if (appState.isAnswered) return;
    if (appState.secondsLeft > halfTime) {
      showToast(`🔒 需等作答時間剩一半（${halfTime} 秒）才可查看參考解答喔！先點左邊的免費小提示吧！`);
      return;
    }
    sfx.click();
    appState.usedHint = true;
    const h = document.getElementById('hintArea');
    h.innerHTML = `
      <div><strong>🔑 參考解答：</strong> <span class="highlight-ans">${escapeHtml(q.answer)}</span></div>
      <div style="margin-top:4px;font-size:0.8rem;opacity:0.9;">⚠️ 已開啟參考解答：依解答完成作答得分減半（<strong>+${QUESTION_HALF_SCORE} 分＋🌟小獎勵</strong>）。</div>
    `;
    h.classList.remove('hidden');
    document.getElementById('btnGiveUp').classList.remove('hidden');
  };
  document.getElementById('btnGiveUp').onclick = () => {
    if (appState.isAnswered) return;
    submitResult(false, q, '跳過本題', true);
  };
}

// ============================================================================
// 7.5 互動元件：直覺觀念單選 (mcq)
// ============================================================================
function renderMcqWidget(area, q) {
  const opts = shuffleArray(q.config.options || []);
  const letters = ['A', 'B', 'C', 'D'];
  const grid = document.createElement('div');
  grid.className = 'mcq-grid';
  grid.innerHTML = opts.map((opt, idx) => `
    <button type="button" class="mcq-option-btn" data-opt-idx="${idx}">
      <span class="mcq-letter">${letters[idx] || (idx + 1)}</span>
      <span style="flex:1;line-height:1.45;">${escapeHtml(opt)}</span>
    </button>
  `).join('');
  area.appendChild(grid);

  grid.querySelectorAll('.mcq-option-btn').forEach(btn => {
    btn.onclick = () => {
      if (appState.isAnswered) return;
      const chosen = opts[parseInt(btn.getAttribute('data-opt-idx'), 10)];
      const ok = chosen === q.config.correctOption;
      grid.querySelectorAll('.mcq-option-btn').forEach((b, i) => {
        b.disabled = true;
        if (opts[i] === q.config.correctOption) b.classList.add('mcq-correct');
      });
      if (!ok) btn.classList.add('mcq-wrong');
      submitResult(ok, q, chosen);
    };
  });
}

// ============================================================================
// 8. 互動元件 A：擬真 Google Sheets 操作沙盒 (sheet_click & sheet_formula)
// ============================================================================
function colToIdx(col) { return col.charCodeAt(0) - 65; }
function idxToCol(idx) { return String.fromCharCode(65 + idx); }
function parseCoord(coord) {
  const m = String(coord).trim().toUpperCase().match(/^([A-J])(\d+)$/);
  return m ? { c: colToIdx(m[1]), r: parseInt(m[2], 10) } : null;
}
function formatRange(p1, p2) {
  const c1 = Math.min(p1.c, p2.c), c2 = Math.max(p1.c, p2.c);
  const r1 = Math.min(p1.r, p2.r), r2 = Math.max(p1.r, p2.r);
  if (c1 === c2 && r1 === r2) return `${idxToCol(c1)}${r1}`;
  return `${idxToCol(c1)}${r1}:${idxToCol(c2)}${r2}`;
}
function isCellInRange(c, r, rangeStr) {
  if (!rangeStr) return false;
  const parts = rangeStr.split(':');
  const p1 = parseCoord(parts[0]);
  const p2 = parseCoord(parts[1] || parts[0]);
  if (!p1 || !p2) return false;
  return c >= Math.min(p1.c, p2.c) && c <= Math.max(p1.c, p2.c) &&
         r >= Math.min(p1.r, p2.r) && r <= Math.max(p1.r, p2.r);
}

function getCellDisplayValue(c, r, opts = {}) {
  const gb = CLASS_GRADEBOOK;
  const lastStudentRow = 11;
  const avgRow = 12;

  if (r === 1) return gb.headers[c];
  if (r >= 2 && r <= lastStudentRow) {
    const stuList = opts.sortedDesc
      ? [...gb.students].sort((a, b) => b.sum - a.sum)
      : gb.students;
    const stu = stuList[r - 2];
    if (!stu) return '';
    if (c === 0) {
      if (opts.blankSeatsAfter3 && r > 3) return '';
      return stu.seat;
    }
    if (c === 1) return stu.name;
    if (c >= 2 && c <= 6) return stu.scores[c - 2];
    if (c === 7) return opts.showSums ? stu.sum : (opts.onlyH2 && r === 2 ? stu.sum : '');
    if (c === 8) return opts.showAvgs ? (opts.rawDecimals ? (stu.sum / 5).toFixed(4) : stu.avg.toFixed(1)) : '';
    if (c === 9) return opts.showRanks ? stu.rank : (opts.onlyJ2 && r === 2 ? stu.rank : '');
  }
  if (r === avgRow) {
    if (c === 0) return '';
    if (c === 1) return '平均';
    const avgVals = [77.3, 74.5, 58.7, 85.9, 73.9, 370.3, 74.06];
    if (c >= 2 && c <= 8) {
      if (opts.onlyC12 && c === 2) return '77.3';
      if (!opts.showAvgs && !opts.showRow12) return '';
      if (opts.hideI12 && c === 8) return '';
      return opts.rawDecimals ? avgVals[c - 2].toFixed(4) : avgVals[c - 2].toFixed(1);
    }
    return '';
  }
  return '';
}

function renderSheetClickWidget(area, q) {
  const cfg = q.config;
  const maxRows = cfg.previewRows || 12;
  const mode = cfg.mode;

  // 互動沙盒內部狀態
  const local = {
    range1: cfg.preSelectedRange || cfg.sourceRange || '',
    range2: '',
    anchor: null,
    isDragging: false,
    ctrlMode: false,
    activeSlot: 1,
    handleArmed: false,
    autofilled: false,
    allBorders: false,
    centeredHeader: false,
    coloredHeader: false,
    frozenRow1: false,
    condApplied: !!cfg.showCondFormat,
    filterApplied: false,
    sortedDesc: false,
    decimalsFixed: false,
    rawDecimals: (cfg.targetTool === 'dec_decimal'),
    filledData: {}
  };

  const sandbox = document.createElement('div');
  sandbox.className = 'gsheet-sandbox';
  area.appendChild(sandbox);

  function renderGrid() {
    const showToolbar = mode === 'toolbar' || mode === 'multi_range';
    const toolbarHtml = showToolbar ? `
      <div class="gsheet-toolbar">
        ${mode === 'multi_range' ? `
          <button type="button" class="gs-tool-btn ${local.ctrlMode ? 'ctrl-active' : ''}" id="btnToggleCtrl">
            <i class="fa-solid fa-layer-group"></i> ${local.ctrlMode ? '✅ Ctrl 跨區多選：開啟中（請選第 2 區塊）' : '按住 Ctrl 或點此開啟「跨區多選」'}
          </button>
          <button type="button" class="gs-tool-btn" id="btnClearRanges"><i class="fa-solid fa-eraser"></i> 重新框選</button>
        ` : `
          <button type="button" class="gs-tool-btn ${local.allBorders ? 'active' : ''}" data-tool="borders_all"><i class="fa-solid fa-border-all"></i> 所有框線</button>
          <button type="button" class="gs-tool-btn ${local.centeredHeader ? 'active' : ''}" data-tool="align_center"><i class="fa-solid fa-align-center"></i> 置中對齊</button>
          <button type="button" class="gs-tool-btn ${local.coloredHeader ? 'active' : ''}" data-tool="fill_color"><i class="fa-solid fa-fill-drip"></i> 填滿色彩</button>
          <button type="button" class="gs-tool-btn ${local.frozenRow1 ? 'active' : ''}" data-tool="freeze_row1"><i class="fa-solid fa-snowflake"></i> 凍結第一列</button>
          <button type="button" class="gs-tool-btn" data-tool="dec_decimal">.0← 減少小數</button>
          <button type="button" class="gs-tool-btn" data-tool="inc_decimal">.00→ 增加小數</button>
          <button type="button" class="gs-tool-btn ${local.condApplied ? 'active' : ''}" data-tool="cond_format"><i class="fa-solid fa-highlighter"></i> 條件式格式(&lt;60)</button>
          <button type="button" class="gs-tool-btn ${local.filterApplied ? 'active' : ''}" data-tool="create_filter"><i class="fa-solid fa-filter"></i> 建立篩選器</button>
          <button type="button" class="gs-tool-btn ${local.sortedDesc ? 'active' : ''}" data-tool="sort_desc"><i class="fa-solid fa-arrow-down-9-1"></i> 依總分排序 Z→A</button>
        `}
      </div>
    ` : '';

    const activeSelLabel = local.range2 ? `${local.range1}, ${local.range2}` : (local.range1 || '未選取');
    const fxHint = mode === 'autofill'
      ? (local.handleArmed ? '✅ 已抓住藍色填滿控點！請點擊目標終點格完成填滿' : '👉 請先點擊選取框右下角的「藍色小方點（填滿控點）」')
      : mode === 'multi_range'
      ? '先框選第 1 區，再按住 Ctrl（或點上方跨區多選鈕）框選第 2 區'
      : mode === 'range'
      ? '滑鼠按住拖曳框選，或「點起點格 → 再點終點格」皆可！'
      : mode === 'toolbar'
      ? '請點擊上方 Google 試算表工具列中正確的功能按鈕'
      : '請直接點擊正確的儲存格';

    // 決定表格顯示資料（統一 A1:J12 官方學生成績表）
    const avgRowNum = 12;
    const lastStuRow = 11;
    const viewOpts = {
      showSums: !!cfg.showSums,
      showAvgs: !!cfg.showAvgs,
      showRanks: !!cfg.showRanks,
      sortedDesc: local.sortedDesc,
      rawDecimals: local.rawDecimals && !local.decimalsFixed,
      blankSeatsAfter3: (cfg.fillType === 'seat_numbers' && !local.autofilled),
      onlyH2: (cfg.fillType === 'sum_formula' && !local.autofilled),
      onlyJ2: (cfg.fillType === 'rank_formula' && !local.autofilled),
      onlyC12: (cfg.fillType === 'subject_avg' && !local.autofilled),
      showRow12: (cfg.fillType === 'subject_avg' && local.autofilled) || !!cfg.showAvgs
    };
    if (cfg.fillType === 'sum_formula' && local.autofilled) viewOpts.showSums = true;
    if (cfg.fillType === 'rank_formula' && local.autofilled) viewOpts.showRanks = true;

    // 計算填滿控點掛在哪一格
    let handleCoord = null;
    if (mode === 'autofill' && !local.autofilled && cfg.sourceRange) {
      const sp = cfg.sourceRange.split(':');
      handleCoord = sp[1] || sp[0];
    }

    let rowsHtml = '';
    for (let r = 1; r <= maxRows; r++) {
      // 完整渲染 1~12 列讓座標與官方《學生成績表》完全一致
      const trCls = (r === 1 && local.frozenRow1) ? 'frozen-row' : '';
      let tds = `<td class="row-num">${r}</td>`;
      for (let c = 0; c < 10; c++) {
        const coord = `${idxToCol(c)}${r}`;
        let val = getCellDisplayValue(c, r, viewOpts);
        if (r === 1 && local.filterApplied && c <= 9) val += ' ▾';

        const cls = [];
        if (r === 1) cls.push('header-row-cell');
        if (r === avgRowNum) cls.push('avg-row-cell');
        if (isCellInRange(c, r, local.range1)) cls.push('selected-cell');
        if (isCellInRange(c, r, local.range2)) cls.push('selected-cell-2');
        if (local.condApplied && r >= 2 && r <= lastStuRow && c >= 2 && c <= 6 && Number(val) < 60) {
          cls.push('fail-highlight');
        }

        let extraStyle = '';
        if (r === 1 && local.coloredHeader) extraStyle += 'background:#bae6fd;';
        if (r === 1 && local.centeredHeader) extraStyle += 'text-align:center;font-weight:900;';

        const dotHtml = (handleCoord === coord)
          ? `<span class="fill-handle-dot" id="gsFillHandle" title="點我啟動填滿控點"></span>`
          : '';

        tds += `<td class="${cls.join(' ')}" style="${extraStyle}" data-coord="${coord}" data-c="${c}" data-r="${r}">${escapeHtml(val)}${dotHtml}</td>`;
      }
      rowsHtml += `<tr class="${trCls}">${tds}</tr>`;
    }

    sandbox.innerHTML = `
      ${toolbarHtml}
      <div class="gsheet-fxbar">
        <div class="gs-namebox">${escapeHtml(activeSelLabel)}</div>
        <span class="gs-fx-label">fx</span>
        <div style="font-size:0.82rem;color:#475569;flex:1;">${fxHint}</div>
      </div>
      <div class="gsheet-grid-wrap">
        <table class="gs-table ${local.allBorders ? 'all-borders' : ''}">
          <thead>
            <tr>
              <th class="row-num"></th>
              ${CLASS_GRADEBOOK.colLetters.map(l => `<th>${l}</th>`).join('')}
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      <div class="sandbox-action-bar">
        <span>目前狀態：<strong>${escapeHtml(activeSelLabel)}</strong></span>
        <div style="display:flex;gap:8px;">
          ${mode === 'range' ? `<button type="button" class="gs-tool-btn" id="btnResetSel">重新選取</button>` : ''}
          ${mode !== 'toolbar' ? `<button type="button" class="primary-btn" style="padding:7px 16px;font-size:0.86rem;" id="btnSubmitSheet"><i class="fa-solid fa-check"></i> 確認送出操作</button>` : ''}
        </div>
      </div>
    `;

    // 綁定按鈕事件
    const btnCtrl = document.getElementById('btnToggleCtrl');
    if (btnCtrl) btnCtrl.onclick = () => {
      if (appState.isAnswered) return;
      local.ctrlMode = !local.ctrlMode;
      local.anchor = null;
      sfx.click();
      renderGrid();
    };

    const btnClear = document.getElementById('btnClearRanges') || document.getElementById('btnResetSel');
    if (btnClear) btnClear.onclick = () => {
      if (appState.isAnswered) return;
      local.range1 = '';
      local.range2 = '';
      local.anchor = null;
      local.ctrlMode = false;
      sfx.click();
      renderGrid();
    };

    // 工具列按鈕
    sandbox.querySelectorAll('[data-tool]').forEach(btn => {
      btn.onclick = () => {
        if (appState.isAnswered) return;
        const tool = btn.getAttribute('data-tool');
        sfx.click();
        if (tool === 'borders_all') local.allBorders = true;
        if (tool === 'align_center') local.centeredHeader = true;
        if (tool === 'fill_color') local.coloredHeader = true;
        if (tool === 'freeze_row1') local.frozenRow1 = true;
        if (tool === 'cond_format') local.condApplied = true;
        if (tool === 'create_filter') local.filterApplied = true;
        if (tool === 'sort_desc') local.sortedDesc = true;
        if (tool === 'dec_decimal' || tool === 'inc_decimal') local.decimalsFixed = true;
        renderGrid();
        const isCorrect = tool === cfg.targetTool;
        submitResult(isCorrect, q, btn.textContent.trim());
      };
    });

    // 填滿控點點擊
    const handleEl = document.getElementById('gsFillHandle');
    if (handleEl) {
      handleEl.onclick = (e) => {
        e.stopPropagation();
        if (appState.isAnswered) return;
        local.handleArmed = true;
        sfx.click();
        showToast('已抓住藍色填滿控點！請點擊要填滿的最後一格！');
        renderGrid();
      };
    }

    // 儲存格點擊與拖曳選取
    sandbox.querySelectorAll('td[data-coord]').forEach(td => {
      const coord = td.getAttribute('data-coord');
      const p = { c: parseInt(td.getAttribute('data-c'), 10), r: parseInt(td.getAttribute('data-r'), 10) };

      td.onmousedown = (e) => {
        if (appState.isAnswered || mode === 'toolbar') return;
        if (mode === 'autofill') {
          if (!local.handleArmed) {
            showToast('請先點擊選取框右下角的「藍色小方點（填滿控點）」！');
            return;
          }
          sfx.click();
          const startP = parseCoord(cfg.sourceRange.split(':')[0]);
          local.range1 = formatRange(startP, p);
          local.autofilled = true;
          local.handleArmed = false;
          renderGrid();
          return;
        }
        if (mode === 'cell') {
          sfx.click();
          local.range1 = coord;
          renderGrid();
          return;
        }
        if (mode === 'range' || mode === 'multi_range') {
          const useSecond = mode === 'multi_range' && (local.ctrlMode || e.ctrlKey || e.metaKey);
          local.activeSlot = useSecond ? 2 : 1;
          local.isDragging = true;
          if (!local.anchor) {
            local.anchor = p;
            if (useSecond) local.range2 = coord;
            else local.range1 = coord;
          } else {
            // 支援兩段點擊（先點起點再點終點）
            const newRange = formatRange(local.anchor, p);
            if (useSecond) local.range2 = newRange;
            else local.range1 = newRange;
            local.anchor = null;
            local.isDragging = false;
          }
          sfx.click();
          renderGrid();
        }
      };

      td.onmouseenter = (e) => {
        if (!local.isDragging || !local.anchor || appState.isAnswered) return;
        const useSecond = local.activeSlot === 2;
        const newRange = formatRange(local.anchor, p);
        if (useSecond) local.range2 = newRange;
        else local.range1 = newRange;
        // 輕量更新選取外觀
        sandbox.querySelectorAll('td[data-coord]').forEach(cell => {
          const cc = parseInt(cell.getAttribute('data-c'), 10);
          const rr = parseInt(cell.getAttribute('data-r'), 10);
          cell.classList.toggle('selected-cell', isCellInRange(cc, rr, local.range1));
          cell.classList.toggle('selected-cell-2', isCellInRange(cc, rr, local.range2));
        });
        const nb = sandbox.querySelector('.gs-namebox');
        if (nb) nb.textContent = local.range2 ? `${local.range1}, ${local.range2}` : local.range1;
      };
    });

    window.onmouseup = () => {
      if (local.isDragging) {
        local.isDragging = false;
        const activeStr = local.activeSlot === 2 ? local.range2 : local.range1;
        if (activeStr && activeStr.includes(':')) {
          local.anchor = null;
          renderGrid();
        }
      }
    };

    // 送出檢驗
    const submitBtn = document.getElementById('btnSubmitSheet');
    if (submitBtn) {
      submitBtn.onclick = () => {
        if (appState.isAnswered) return;
        if (mode === 'cell') {
          if (!local.range1) { showToast('請先在試算表中點擊目標儲存格！'); return; }
          submitResult(local.range1 === cfg.targetCell, q, local.range1);
        } else if (mode === 'range') {
          if (!local.range1) { showToast('請先框選目標範圍！'); return; }
          submitResult(local.range1 === cfg.targetRange, q, local.range1);
        } else if (mode === 'multi_range') {
          if (!local.range1 || !local.range2) {
            showToast('請同時選取兩個區塊（選完第 1 區後點上方「Ctrl 跨區多選」再選第 2 區）！');
            return;
          }
          const userSet = [local.range1, local.range2].sort().join('|');
          const targetSet = [...cfg.targetRanges].sort().join('|');
          submitResult(userSet === targetSet, q, `${local.range1}, ${local.range2}`);
        } else if (mode === 'autofill') {
          if (!local.autofilled) {
            showToast('請先點擊藍色填滿控點，再點擊終點儲存格完成自動填滿！');
            return;
          }
          const expectedRange = formatRange(parseCoord(cfg.sourceRange.split(':')[0]), parseCoord(cfg.targetEndCell));
          submitResult(local.range1 === expectedRange, q, `填滿至 ${local.range1}`);
        }
      };
    }
  }

  renderGrid();
}

function renderSheetFormulaWidget(area, q) {
  const cfg = q.config;
  const avgRowNum = 12;
  const maxRows = cfg.previewRows || 12;
  const targetCoord = cfg.targetCell;
  const boxLabel = cfg.displayCellLabel || targetCoord;

  const sandbox = document.createElement('div');
  sandbox.className = 'gsheet-sandbox';

  let rowsHtml = '';
  for (let r = 1; r <= maxRows; r++) {
    let tds = `<td class="row-num">${r}</td>`;
    for (let c = 0; c < 10; c++) {
      const coord = `${idxToCol(c)}${r}`;
      const isTarget = coord === targetCoord;
      const cellVal = getCellDisplayValue(c, r, {
        showSums: !!cfg.showSums,
        showAvgs: !!cfg.showAvgs,
        showRanks: !!cfg.showRanks,
        hideI12: targetCoord === 'I12'
      });
      // 跨分頁公式題保留主表原始數值供學生參考，同時標亮對應參考儲存格
      let val = (isTarget && !cfg.displayCellLabel) ? '❓輸入公式' : cellVal;
      const cls = [];
      if (r === 1) cls.push('header-row-cell');
      if (r === avgRowNum) cls.push('avg-row-cell');
      if (isTarget) cls.push('target-edit-cell');
      tds += `<td class="${cls.join(' ')}" id="cell-${coord}">${escapeHtml(val)}</td>`;
    }
    rowsHtml += `<tr>${tds}</tr>`;
  }

  const snippetHtml = (cfg.snippetChips && cfg.snippetChips.length)
    ? `<div class="gs-snippet-bar">
        <span style="font-size:0.75rem;font-weight:800;color:#475569;">🧩 公式快捷片段（點擊依序組合）：</span>
        ${cfg.snippetChips.map((s, idx) => `<button type="button" class="gs-snippet-chip" data-snip="${idx}">${escapeHtml(s)}</button>`).join('')}
        <button type="button" class="gs-tool-btn" id="btnClearFormula" style="margin-left:auto;">清空重打</button>
      </div>`
    : '';

  sandbox.innerHTML = `
    <div class="gsheet-fxbar">
      <div class="gs-namebox">${escapeHtml(boxLabel)}</div>
      <span class="gs-fx-label">fx</span>
      <input type="text" id="gsFormulaInput" class="gs-fx-input" placeholder="請輸入公式，例如 =SUM(C2:G2)..." autocomplete="off" />
      ${cfg.f4Helper ? `<button type="button" id="btnF4Lock" class="gs-f4-btn" title="自動將 H2:H11 加上 $ 絕對參照">🔑 按 F4 鎖定 ($)</button>` : ''}
      <button type="button" id="btnSubmitFormula" class="primary-btn" style="padding:7px 14px;font-size:0.85rem;">Enter 套用</button>
    </div>
    ${snippetHtml}
    <div class="gsheet-grid-wrap">
      <table class="gs-table">
        <thead>
          <tr>
            <th class="row-num"></th>
            ${CLASS_GRADEBOOK.colLetters.map(l => `<th>${l}</th>`).join('')}
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
  area.appendChild(sandbox);

  const input = document.getElementById('gsFormulaInput');
  input.focus();
  const parsedTarget = parseCoord(targetCoord);
  if (parsedTarget && parsedTarget.r >= 10) {
    const gw = sandbox.querySelector('.gsheet-grid-wrap');
    if (gw) gw.scrollTop = gw.scrollHeight;
  }

  if (cfg.snippetChips && cfg.snippetChips.length) {
    sandbox.querySelectorAll('[data-snip]').forEach(btn => {
      btn.onclick = () => {
        if (appState.isAnswered) return;
        const txt = cfg.snippetChips[parseInt(btn.getAttribute('data-snip'), 10)];
        input.value += txt;
        sfx.click();
        input.focus();
      };
    });
    const clr = document.getElementById('btnClearFormula');
    if (clr) clr.onclick = () => {
      if (appState.isAnswered) return;
      input.value = '';
      sfx.click();
      input.focus();
    };
  }

  function applyF4Shortcut() {
    let val = input.value;
    if (/H2:H11/i.test(val) && !/\$H\$2:\$H\$11/i.test(val)) {
      input.value = val.replace(/H2:H11/gi, '$H$2:$H$11');
      sfx.click();
      showToast('🔑 已觸發 F4 鎖定：H2:H11 ➔ $H$2:$H$11');
    } else if (!val) {
      input.value = '=RANK(H2, $H$2:$H$11)';
      sfx.click();
    } else {
      showToast('請先在公式中輸入 H2:H11，再按 F4 鎖定範圍！');
    }
    input.focus();
  }

  const f4Btn = document.getElementById('btnF4Lock');
  if (f4Btn) f4Btn.onclick = applyF4Shortcut;

  input.addEventListener('keydown', (e) => {
    if (e.key === 'F4') {
      e.preventDefault();
      applyF4Shortcut();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      checkFormula();
    }
  });

  function checkFormula() {
    if (appState.isAnswered) return;
    const raw = input.value.trim();
    if (!raw) { showToast('請先在公式列輸入公式喔！'); return; }
    const norm = normalizeAnswer(raw);
    const ok = cfg.accepted.some(acc => normalizeAnswer(acc) === norm);
    if (ok) {
      const targetTd = document.getElementById(`cell-${targetCoord}`);
      if (targetTd) {
        targetTd.textContent = cfg.expectedValue;
        targetTd.style.background = '#dcfce7';
        targetTd.style.color = '#15803d';
      }
    }
    submitResult(ok, q, raw);
  }

  document.getElementById('btnSubmitFormula').onclick = checkFormula;
}

// ============================================================================
// 9. 互動元件 B：拖曳配對 (drag_match — 支援 Drag&Drop + 點擊雙操作)
// ============================================================================
function renderDragMatchWidget(area, q) {
  const pairs = q.config.pairs;
  const shuffledItems = shuffleArray(pairs.map(p => p.item));
  const shuffledSlots = shuffleArray(pairs.map(p => p.slot));
  const placed = {}; // slotText -> itemText
  let pickedItem = null;

  const wrap = document.createElement('div');
  area.appendChild(wrap);

  function renderMatch() {
    const usedItems = new Set(Object.values(placed));
    wrap.innerHTML = `
      <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:10px;">
        💡 支援「滑鼠拖曳」或「先點左側卡片、再點右側槽位」完成配對（點擊已放入的槽位可移出重配）
      </div>
      <div class="match-container">
        <div class="match-pool">
          <div class="match-col-title">📦 待配對項目</div>
          ${shuffledItems.map((item, idx) => {
            const isUsed = usedItems.has(item);
            const isPicked = pickedItem === item;
            return `<div class="drag-chip ${isUsed ? 'used' : ''} ${isPicked ? 'picked' : ''}" draggable="${!isUsed}" data-item-idx="${idx}">
              <i class="fa-solid fa-grip-vertical" style="opacity:0.5;"></i>
              <span>${escapeHtml(item)}</span>
            </div>`;
          }).join('')}
        </div>
        <div class="match-slots">
          <div class="match-col-title">🎯 對應功能／結果槽位</div>
          ${shuffledSlots.map((slot, idx) => {
            const val = placed[slot];
            return `<div class="drop-slot ${val ? 'filled' : ''}" data-slot-idx="${idx}">
              <div class="slot-desc">${escapeHtml(slot)}</div>
              ${val ? `<div class="slot-value"><span>✅ ${escapeHtml(val)}</span><span style="font-size:0.75rem;color:var(--rose-glow);">✕ 移除</span></div>` : `<div style="font-size:0.76rem;color:var(--cyan-glow);opacity:0.75;">⬇️ 拖曳至此或點擊放入</div>`}
            </div>`;
          }).join('')}
        </div>
      </div>
      <div style="text-align:center;">
        <button id="btnSubmitMatch" class="primary-btn"><i class="fa-solid fa-check-double"></i> 鎖定配對送出檢查</button>
      </div>
    `;

    wrap.querySelectorAll('.drag-chip').forEach(el => {
      const item = shuffledItems[parseInt(el.getAttribute('data-item-idx'), 10)];
      el.ondragstart = (e) => {
        if (usedItems.has(item) || appState.isAnswered) { e.preventDefault(); return; }
        e.dataTransfer.setData('text/plain', item);
        pickedItem = item;
      };
      el.onclick = () => {
        if (usedItems.has(item) || appState.isAnswered) return;
        sfx.click();
        pickedItem = (pickedItem === item) ? null : item;
        renderMatch();
      };
    });

    wrap.querySelectorAll('.drop-slot').forEach(el => {
      const slot = shuffledSlots[parseInt(el.getAttribute('data-slot-idx'), 10)];
      el.ondragover = (e) => { e.preventDefault(); el.classList.add('drag-over'); };
      el.ondragleave = () => el.classList.remove('drag-over');
      el.ondrop = (e) => {
        e.preventDefault();
        el.classList.remove('drag-over');
        if (appState.isAnswered) return;
        const dropped = e.dataTransfer.getData('text/plain') || pickedItem;
        if (dropped) {
          placed[slot] = dropped;
          pickedItem = null;
          sfx.click();
          renderMatch();
        }
      };
      el.onclick = () => {
        if (appState.isAnswered) return;
        if (placed[slot] && !pickedItem) {
          delete placed[slot];
          sfx.click();
          renderMatch();
        } else if (pickedItem) {
          placed[slot] = pickedItem;
          pickedItem = null;
          sfx.click();
          renderMatch();
        }
      };
    });

    document.getElementById('btnSubmitMatch').onclick = () => {
      if (appState.isAnswered) return;
      if (Object.keys(placed).length < pairs.length) {
        showToast(`請將全部 ${pairs.length} 個槽位都配對完成再送出喔！`);
        return;
      }
      const allCorrect = pairs.every(p => placed[p.slot] === p.item);
      const summary = pairs.map(p => `${placed[p.slot]}→${p.slot.slice(0, 10)}…`).join(' / ');
      submitResult(allCorrect, q, summary);
    };
  }
  renderMatch();
}

// ============================================================================
// 10. 互動元件 C：步驟排列 (order)
// ============================================================================
function renderOrderWidget(area, q) {
  const poolSteps = shuffleArray(q.config.steps);
  const chosen = [];
  const wrap = document.createElement('div');
  wrap.className = 'order-quest-container';
  area.appendChild(wrap);

  function renderOrder() {
    wrap.innerHTML = `
      <div class="order-header-row">
        <span>📌 你的步驟排序（依序從第 1 步排到第 ${q.config.steps.length} 步）</span>
        <button type="button" id="btnResetOrder" class="secondary-btn" style="padding:4px 10px;font-size:0.76rem;">🔄 重排</button>
      </div>
      <div class="order-chosen-zone">
        ${chosen.length === 0
          ? `<div style="margin:auto;color:var(--text-muted);font-size:0.86rem;">請依正確操作順序，依序點擊下方步驟卡片加入...</div>`
          : chosen.map((txt, i) => `
            <button type="button" class="order-card chosen" data-rm="${i}">
              <span class="order-num-badge">${i + 1}</span>
              <span style="flex:1;">${escapeHtml(txt)}</span>
              <span style="color:var(--rose-glow);font-weight:800;">✕</span>
            </button>
          `).join('')
        }
      </div>
      <div class="order-header-row" style="color:var(--amber-glow);"><span>🃏 待選操作步驟</span></div>
      <div class="order-pool-zone">
        ${poolSteps.map((txt, i) => {
          const used = chosen.includes(txt);
          return `<button type="button" class="order-card ${used ? 'used' : ''}" data-add="${i}" ${used ? 'disabled' : ''}>
            <span>${escapeHtml(txt)}</span>
          </button>`;
        }).join('')}
      </div>
      <div style="text-align:center;margin-top:14px;">
        <button id="btnSubmitOrder" class="primary-btn"><i class="fa-solid fa-check"></i> 鎖定步驟順序送出</button>
      </div>
    `;

    wrap.querySelectorAll('[data-add]').forEach(btn => {
      btn.onclick = () => {
        if (appState.isAnswered) return;
        sfx.click();
        chosen.push(poolSteps[parseInt(btn.getAttribute('data-add'), 10)]);
        renderOrder();
      };
    });
    wrap.querySelectorAll('[data-rm]').forEach(btn => {
      btn.onclick = () => {
        if (appState.isAnswered) return;
        sfx.click();
        chosen.splice(parseInt(btn.getAttribute('data-rm'), 10), 1);
        renderOrder();
      };
    });
    document.getElementById('btnResetOrder').onclick = () => {
      if (appState.isAnswered) return;
      chosen.length = 0;
      sfx.click();
      renderOrder();
    };
    document.getElementById('btnSubmitOrder').onclick = () => {
      if (appState.isAnswered) return;
      if (chosen.length !== q.config.steps.length) {
        showToast(`請排完全部 ${q.config.steps.length} 個步驟後再送出喔！`);
        return;
      }
      const ok = q.config.steps.every((s, idx) => chosen[idx] === s);
      submitResult(ok, q, chosen.map((s, i) => `${i + 1}.${s.slice(0, 12)}…`).join(' ➔ '));
    };
  }
  renderOrder();
}

// ============================================================================
// 11. 互動元件 D：情境填空 (fill_blank)
// ============================================================================
function renderFillBlankWidget(area, q) {
  const cfg = q.config;
  area.innerHTML = `
    <div class="fill-blank-box">
      <input type="text" id="fillBlankInput" class="game-input" placeholder="${escapeHtml(cfg.placeholder || '請輸入答案')}" autocomplete="off" />
      <button type="button" id="btnSubmitFill" class="primary-btn"><i class="fa-solid fa-paper-plane"></i> 確認送出</button>
    </div>
  `;
  const input = document.getElementById('fillBlankInput');
  input.focus();

  function verify() {
    if (appState.isAnswered) return;
    const raw = input.value.trim();
    if (!raw) { showToast('請先輸入答案喔！'); return; }
    const norm = normalizeAnswer(raw);
    const ok = cfg.accepted.some(acc => normalizeAnswer(acc) === norm);
    submitResult(ok, q, raw);
  }

  document.getElementById('btnSubmitFill').onclick = verify;
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); verify(); } });
}

// ============================================================================
// 12. 互動元件 E：圖表實戰實驗室 (chart_lab — 即時 SVG 繪圖)
// ============================================================================
function renderChartLabWidget(area, q) {
  const cfg = q.config;
  const choices = shuffleArray(cfg.rangeChoices);
  const lab = {
    selectedRange: choices[0],
    chartType: 'pie', // 故意先給不適合的預設讓學生切換
    showLabels: false
  };

  const wrap = document.createElement('div');
  wrap.className = 'chart-lab-wrap';
  area.appendChild(wrap);

  function renderSvgPreview() {
    const W = 420, H = 220;
    if (lab.chartType === 'column') {
      const items = [
        { k: '國文', v: 77.3, c: '#3b82f6' },
        { k: '英文', v: 74.5, c: '#0ea5e9' },
        { k: '數學', v: 58.7, c: '#f43f5e' },
        { k: '社會', v: 85.9, c: '#10b981' },
        { k: '自然', v: 73.9, c: '#8b5cf6' }
      ];
      const bars = items.map((it, i) => {
        const bw = 44, x = 48 + i * 72;
        const bh = Math.round((it.v / 100) * 145);
        const y = 180 - bh;
        return `
          <rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="5" fill="${it.c}" />
          ${lab.showLabels ? `<text x="${x + bw/2}" y="${y - 6}" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">${it.v}</text>` : ''}
          <text x="${x + bw/2}" y="198" text-anchor="middle" font-size="12" fill="#334155">${it.k}</text>
        `;
      }).join('');
      return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="220">
        <text x="${W/2}" y="18" text-anchor="middle" font-size="13" font-weight="bold" fill="#0f172a">各科平均直條圖（即時預覽）</text>
        <line x1="34" y1="180" x2="404" y2="180" stroke="#94a3b8" stroke-width="1.5"/>
        ${bars}
      </svg>`;
    }

    if (lab.chartType === 'bar') {
      const items = [
        { k: '佩蓉', v: 399, c: '#10b981' },
        { k: '承恩', v: 396, c: '#14b8a6' },
        { k: '雅婷', v: 388, c: '#0ea5e9' },
        { k: '亭安', v: 385, c: '#3b82f6' },
        { k: '冠宇', v: 367, c: '#6366f1' },
        { k: '俊豪', v: 330, c: '#f43f5e' }
      ];
      const bars = items.map((it, i) => {
        const y = 34 + i * 28;
        const bw = Math.round((it.v / 420) * 290);
        return `
          <text x="48" y="${y + 15}" text-anchor="end" font-size="12" font-weight="bold" fill="#334155">${it.k}</text>
          <rect x="56" y="${y}" width="${bw}" height="20" rx="4" fill="${it.c}" />
          ${lab.showLabels ? `<text x="${62 + bw}" y="${y + 14}" font-size="11" font-weight="bold" fill="#0f172a">${it.v}</text>` : ''}
        `;
      }).join('');
      return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="220">
        <text x="${W/2}" y="18" text-anchor="middle" font-size="13" font-weight="bold" fill="#0f172a">全班總分橫條圖（精選預覽）</text>
        ${bars}
      </svg>`;
    }

    if (lab.chartType === 'line') {
      const subs = ['國文', '英文', '數學', '社會', '自然'];
      const series = [
        { name: '佩蓉', color: '#10b981', vals: [94, 81, 65, 80, 79] },
        { name: '承恩', color: '#3b82f6', vals: [86, 79, 63, 88, 80] },
        { name: '雅婷', color: '#f59e0b', vals: [81, 84, 62, 85, 76] }
      ];
      const xs = [60, 140, 220, 300, 380];
      const mapY = v => 185 - ((v - 40) / 65) * 140;
      const lines = series.map(s => {
        const pts = s.vals.map((v, i) => `${xs[i]},${mapY(v)}`).join(' ');
        const dots = s.vals.map((v, i) => `
          <circle cx="${xs[i]}" cy="${mapY(v)}" r="4" fill="${s.color}" />
          ${lab.showLabels ? `<text x="${xs[i]}" y="${mapY(v) - 7}" text-anchor="middle" font-size="10" fill="${s.color}">${v}</text>` : ''}
        `).join('');
        return `<polyline fill="none" stroke="${s.color}" stroke-width="2.5" points="${pts}" />${dots}`;
      }).join('');
      return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="220">
        <text x="${W/2}" y="18" text-anchor="middle" font-size="13" font-weight="bold" fill="#0f172a">前 3 名五科折線圖（綠:佩蓉 藍:承恩 橘:雅婷）</text>
        <line x1="36" y1="185" x2="400" y2="185" stroke="#94a3b8"/>
        ${subs.map((s, i) => `<text x="${xs[i]}" y="204" text-anchor="middle" font-size="12" fill="#334155">${s}</text>`).join('')}
        ${lines}
      </svg>`;
    }

    // 圓餅圖 (預設干擾項)
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="220">
      <text x="${W/2}" y="18" text-anchor="middle" font-size="13" font-weight="bold" fill="#0f172a">圓餅圖預覽（適合比例佔比，較不適合比較分數高低）</text>
      <circle cx="210" cy="118" r="70" fill="#3b82f6" />
      <path d="M210,118 L210,48 A70,70 0 0,1 278,136 Z" fill="#10b981" />
      <path d="M210,118 L278,136 A70,70 0 0,1 170,175 Z" fill="#f59e0b" />
      <path d="M210,118 L170,175 A70,70 0 0,1 146,88 Z" fill="#f43f5e" />
    </svg>`;
  }

  function renderLab() {
    wrap.innerHTML = `
      <div class="chart-controls">
        <div>
          <label style="font-size:0.82rem;font-weight:800;color:var(--cyan-glow);display:block;margin-bottom:5px;">1. 選擇資料範圍</label>
          <select id="labRangeSel" class="toolbar-select">
            ${choices.map(ch => `<option value="${escapeHtml(ch)}" ${lab.selectedRange === ch ? 'selected' : ''}>${escapeHtml(ch)}</option>`).join('')}
          </select>
        </div>

        <div>
          <label style="font-size:0.82rem;font-weight:800;color:var(--cyan-glow);display:block;margin-bottom:6px;">2. 選擇圖表類型</label>
          <div class="chart-type-grid">
            <button type="button" class="chart-type-btn ${lab.chartType === 'column' ? 'active' : ''}" data-ct="column"><i class="fa-solid fa-chart-column"></i> 直條圖</button>
            <button type="button" class="chart-type-btn ${lab.chartType === 'bar' ? 'active' : ''}" data-ct="bar"><i class="fa-solid fa-chart-bar"></i> 橫條圖</button>
            <button type="button" class="chart-type-btn ${lab.chartType === 'line' ? 'active' : ''}" data-ct="line"><i class="fa-solid fa-chart-line"></i> 折線圖</button>
            <button type="button" class="chart-type-btn ${lab.chartType === 'pie' ? 'active' : ''}" data-ct="pie"><i class="fa-solid fa-chart-pie"></i> 圓餅圖</button>
          </div>
        </div>

        <label style="display:flex;align-items:center;gap:8px;font-size:0.86rem;font-weight:700;cursor:pointer;">
          <input type="checkbox" id="labDataLabels" ${lab.showLabels ? 'checked' : ''} style="width:17px;height:17px;accent-color:#10b981;" />
          <span>3. 自訂 → 數列 → 顯示「資料標籤」</span>
        </label>

        <button type="button" id="btnSubmitChartLab" class="primary-btn" style="margin-top:4px;">
          <i class="fa-solid fa-check"></i> 套用圖表設定並檢驗
        </button>
      </div>

      <div class="chart-preview-stage">
        ${renderSvgPreview()}
        <div style="text-align:center;font-size:0.76rem;color:#64748b;margin-top:4px;">
          目前範圍：<code>${escapeHtml(lab.selectedRange)}</code> ｜ 資料標籤：${lab.showLabels ? '已開啟' : '未開啟'}
        </div>
      </div>
    `;

    document.getElementById('labRangeSel').onchange = (e) => {
      lab.selectedRange = e.target.value;
      sfx.click();
      renderLab();
    };
    wrap.querySelectorAll('[data-ct]').forEach(btn => {
      btn.onclick = () => {
        lab.chartType = btn.getAttribute('data-ct');
        sfx.click();
        renderLab();
      };
    });
    document.getElementById('labDataLabels').onchange = (e) => {
      lab.showLabels = e.target.checked;
      sfx.click();
      renderLab();
    };
    document.getElementById('btnSubmitChartLab').onclick = () => {
      if (appState.isAnswered) return;
      const rangeOk = lab.selectedRange === cfg.targetRange;
      const typeOk = lab.chartType === cfg.targetChartType;
      const labelOk = cfg.requireDataLabels ? lab.showLabels : true;
      const typeNames = { column: '直條圖', bar: '橫條圖', line: '折線圖', pie: '圓餅圖' };
      const desc = `${lab.selectedRange} / ${typeNames[lab.chartType]} / 標籤:${lab.showLabels ? '開' : '關'}`;
      submitResult(rangeOk && typeOk && labelOk, q, desc);
    };
  }
  renderLab();
}

// ============================================================================
// 13. 批改回饋與單關結算（每關 3 題：33 / 33 / 34 分滿分 100；看解答減半 +17 分）
// ============================================================================
function submitResult(isCorrect, q, userSummary, isGiveUp = false) {
  stopTimers();
  appState.isAnswered = true;

  const isHalfScore = !!appState.usedHint;
  const totalQ = appState.activeQuestions.length;
  const isLastQuestion = appState.activeQIdx === totalQ - 1;
  const allPrevDirectPerfect = appState.stageResults.length === totalQ - 1 &&
    appState.stageResults.every(r => r.correct && !r.usedHint);

  let earned = 0;
  if (isCorrect) {
    if (isHalfScore) {
      earned = QUESTION_HALF_SCORE;
    } else if (isLastQuestion && allPrevDirectPerfect && appState.liveScore === QUESTION_BASE_SCORE * (totalQ - 1)) {
      // 3 題全對且皆未看參考解答：第 3 題補 1 分湊成滿分 100 分（33 + 33 + 34 = 100）
      earned = 100 - appState.liveScore;
    } else {
      earned = QUESTION_BASE_SCORE;
    }
  }

  if (isCorrect) {
    const isHard = q.difficulty === 'hard';
    appState.combo++;
    if (appState.combo > appState.maxCombo) appState.maxCombo = appState.combo;
    appState.liveScore = Math.min(100, appState.liveScore + earned);

    if (!isHalfScore) {
      if (isHard) sfx.correctHard();
      else sfx.correct();
      triggerQuestionCelebration(q, earned, appState.combo);
    } else {
      sfx.tone(523.25, 0.1, 'triangle', 0.12, 0);
      sfx.tone(659.25, 0.1, 'triangle', 0.12, 0.08);
      sfx.tone(783.99, 0.14, 'sine', 0.11, 0.16);
      triggerMiniReward(q, earned);
    }

    recordStageQuestionResult({
      qId: q.id,
      type: q.type,
      correct: true,
      score: earned,
      usedHint: appState.usedHint,
      timeout: false
    });
  } else {
    sfx.wrong();
    appState.combo = 0;
    recordStageQuestionResult({
      qId: q.id,
      type: q.type,
      correct: false,
      score: 0,
      usedHint: appState.usedHint,
      timeout: false
    });
  }

  // 逐題即時落盤；僅在創新高分時同步雲端（結算畫面一定同步完整成績，有效節省 50% 寫入並保護進度）
  if (appState.currentStudent && !appState.currentStudent.isTeacherDemo) {
    const curStage = SHEETS_STAGES[appState.activeStageIdx];
    const recLive = getStudentRecord(appState.currentStudent);
    if (!recLive.stages[curStage.stageId]) {
      recLive.stages[curStage.stageId] = { attempts: appState.currentAttemptNum, bestScore: 0, lastScore: 0, history: [] };
    }
    const stLive = recLive.stages[curStage.stageId];
    stLive.attempts = Math.max(appState.currentAttemptNum, stLive.attempts || 1);
    stLive.lastScore = appState.liveScore;
    const improvedBest = stLive.bestScore === null || stLive.bestScore === undefined || appState.liveScore > Number(stLive.bestScore);
    if (improvedBest) {
      stLive.bestScore = appState.liveScore;
    }
    saveRecords();
    if (earned > 0 && improvedBest && !isLastQuestion) {
      enqueueCloudWrite('sync_recovery', {
        student: appState.currentStudent,
        unitId: curStage.stageId,
        finalScore: Number(stLive.bestScore),
        attemptNumber: appState.currentAttemptNum,
        completedTime: getShortTaiwanTime()
      }, 2);
    }
  }

  updateQuizHud();

  const fb = document.getElementById('feedbackArea');
  fb.classList.remove('hidden');

  if (isCorrect) {
    fb.className = 'feedback-box success-feedback';
    const headerMsg = !isHalfScore
      ? `🫧💖 太棒了！答對 +${earned} 分（獲得愛心泡泡獎勵！）`
      : `🌟 參考解答答對！+${earned} 分小獎勵 <small>(看解答得分減半)</small>`;
    fb.innerHTML = `
      <div class="feedback-header">
        <span>${headerMsg}</span>
        ${appState.combo >= 2 ? `<span style="color:#fbbf24;">🔥 連擊 x${appState.combo}！</span>` : ''}
      </div>
      <div class="explanation-content"><strong>【白話解析】：</strong>${escapeHtml(q.explanation)}</div>
      <button class="next-q-btn" onclick="nextQuestion()">${!isLastQuestion ? '前往下一題 ➔' : '查看本關結算報告 🏆'}</button>
    `;
  } else {
    fb.className = `feedback-box ${isGiveUp ? 'info-feedback' : 'error-feedback'}`;
    fb.innerHTML = `
      <div class="feedback-header">
        <span>${isGiveUp ? '📖 已跳過本題（0 分）' : '❌ 差一點點喔！（0 分・別氣餒，整關還可重測一次原分不變！）'}</span>
        <span style="font-size:0.82rem;">你的選擇：<code>${escapeHtml(userSummary)}</code></span>
      </div>
      <div><strong>正確做法：</strong> <span class="highlight-ans">${escapeHtml(q.answer)}</span></div>
      <div class="explanation-content"><strong>【白話解析】：</strong>${escapeHtml(q.explanation)}</div>
      <button class="next-q-btn" onclick="nextQuestion()">${!isLastQuestion ? '看懂了，下一題 ➔' : '查看本關結算報告 🏆'}</button>
    `;
  }
  fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

window.nextQuestion = function() {
  stopTimers();
  if (appState.activeQIdx + 1 < appState.activeQuestions.length) {
    appState.activeQIdx++;
    renderQuestion();
  } else {
    concludeStage();
  }
};

function findNextAvailableStageIdx(curIdx, rec, isTeacherDemo) {
  const tierInfo = getTierProgress(rec, isTeacherDemo);
  const curStage = SHEETS_STAGES[curIdx];
  // 先找同區下一關（例如初階 S07 -> S09），若同區都過了且進階已解鎖就帶去進階第 1 關
  const sameTierCandidates = SHEETS_STAGES
    .map((s, idx) => ({ s, idx }))
    .filter(({ s, idx }) => idx !== curIdx && s.tier === curStage.tier);

  const orderedAfter = [
    ...sameTierCandidates.filter(x => x.idx > curIdx),
    ...sameTierCandidates.filter(x => x.idx < curIdx)
  ];

  for (const item of orderedAfter) {
    const d = rec.stages[item.s.stageId];
    const att = d ? (d.attempts || 0) : 0;
    const passed = d && d.bestScore !== null && Number(d.bestScore) >= STAGE_PASS_SCORE;
    if (isTeacherDemo || (!passed && att < MAX_STAGE_ATTEMPTS)) return item.idx;
  }

  if (tierInfo.isAdvancedUnlocked) {
    for (let idx = 0; idx < SHEETS_STAGES.length; idx++) {
      const s = SHEETS_STAGES[idx];
      if (s.tier !== 'advanced') continue;
      const d = rec.stages[s.stageId];
      const att = d ? (d.attempts || 0) : 0;
      const passed = d && d.bestScore !== null && Number(d.bestScore) >= STAGE_PASS_SCORE;
      if (isTeacherDemo || (!passed && att < MAX_STAGE_ATTEMPTS)) return idx;
    }
  }
  return -1;
}

function concludeStage() {
  const stage = SHEETS_STAGES[appState.activeStageIdx];
  const score = appState.liveScore;
  const elapsed = Math.max(1, Math.round((Date.now() - appState.stageStartTime) / 1000));
  const timeStr = getShortTaiwanTime();
  const isTeacherDemo = !!appState.currentStudent.isTeacherDemo;

  const rec = getStudentRecord(appState.currentStudent);
  const wasUnlockedBefore = !!appState.wasAdvancedUnlockedAtStageStart;

  if (!rec.stages[stage.stageId]) {
    rec.stages[stage.stageId] = { attempts: appState.currentAttemptNum, bestScore: score, lastScore: score, history: [] };
  }
  const st = rec.stages[stage.stageId];
  st.attempts = Math.max(appState.currentAttemptNum, st.attempts || 1);
  st.lastScore = score;
  if (st.bestScore === null || st.bestScore === undefined || score > Number(st.bestScore)) {
    st.bestScore = score;
  }
  if (!Array.isArray(st.history)) st.history = [];
  st.history.push({ attempt: appState.currentAttemptNum, score, elapsed, time: timeStr });
  saveRecords();

  const tierAfter = getTierProgress(rec, isTeacherDemo);
  const justUnlockedAdvanced = !isTeacherDemo && !wasUnlockedBefore && tierAfter.isAdvancedUnlocked;

  const submitPayload = {
    student: appState.currentStudent,
    unitId: stage.stageId,
    unitTitle: `第${stage.stageNum}關_${stage.title}`,
    finalScore: Number(st.bestScore),
    attemptNumber: appState.currentAttemptNum,
    completedTime: timeStr,
    timeSpentSec: elapsed,
    unitHistory: st.history,
    results: appState.stageResults
  };
  appState.lastSubmitPayload = submitPayload;

  if (score >= STAGE_PASS_SCORE || justUnlockedAdvanced) {
    sfx.fanfare();
    triggerStageCelebration(stage, score);
  }

  document.getElementById('resultStageTitle').textContent = `第 ${stage.stageNum} 關：${stage.title}`;
  const matrixHtml = appState.stageResults.map((r, i) => {
    const cls = r.correct ? (r.usedHint ? 'hint' : 'ok') : 'fail';
    const tag = r.correct ? (r.usedHint ? '看解答對' : '直接答對') : (r.timeout ? '逾時' : '未通過');
    return `<div class="matrix-card ${cls}">
      <div style="font-size:0.74rem;color:var(--text-muted);">第 ${i + 1} 題</div>
      <div style="font-size:1.1rem;font-weight:900;margin:2px 0;">+${r.score}</div>
      <div style="font-size:0.72rem;">${tag}</div>
    </div>`;
  }).join('');

  const canRetryThisStage = isTeacherDemo || (st.attempts < MAX_STAGE_ATTEMPTS);
  const nextStageIdx = findNextAvailableStageIdx(appState.activeStageIdx, rec, isTeacherDemo);
  const nextStageObj = nextStageIdx >= 0 ? SHEETS_STAGES[nextStageIdx] : null;
  const passedNow = score >= STAGE_PASS_SCORE;

  const unlockBannerHtml = justUnlockedAdvanced
    ? `<div style="margin:12px 0;padding:12px 16px;border-radius:12px;background:linear-gradient(135deg,rgba(16,185,129,0.2),rgba(59,130,246,0.2));border:2px solid #10b981;font-weight:900;color:#059669;">
         🎉 恭喜你！初階入門 8 關全數達 ${STAGE_PASS_SCORE} 分通過，已正式解鎖【🔵 進階挑戰 12 關】！
       </div>`
    : '';

  document.getElementById('resultDetailsContainer').innerHTML = `
    <div class="result-score-big">${score} <span style="font-size:1.2rem;color:var(--text-muted);">/ 100 分</span></div>
    ${unlockBannerHtml}
    <div id="resultCloudBadge" class="result-cloud-badge ${isTeacherDemo ? 'ok' : 'syncing'}">
      ${isTeacherDemo
        ? '<i class="fa-solid fa-chalkboard-user"></i> 教師示範模式（不寫入學生雲端成績，可無限次重測）'
        : '<i class="fa-solid fa-spinner fa-spin"></i> 正在將最高成績同步至雲端資料庫…'
      }
    </div>
    <p style="color:var(--text-muted);font-size:0.9rem;margin-top:6px;">
      ${passedNow ? '✅ 本次達 66 分通過！' : '💪 還差一點達 66 分通過喔！'} ｜
      ${isTeacherDemo ? '示範最高分' : '本關最高成績'}：<strong style="color:var(--emerald-glow);">${st.bestScore} 分</strong> ｜
      ${isTeacherDemo ? '教師模式' : `已使用 ${st.attempts} / ${MAX_STAGE_ATTEMPTS} 次（重測原始分數不變）`} ｜
      作答耗時：${elapsed} 秒
    </p>
    <div class="result-matrix-grid">${matrixHtml}</div>
    <div class="result-actions-row">
      <button class="secondary-btn" onclick="showScreen('lobbyScreen');renderLobby();">
        <i class="fa-solid fa-grid-2"></i> 返回 20 關分階大廳
      </button>
      ${canRetryThisStage ? `
        <button class="retry-q-btn" onclick="startStage(${appState.activeStageIdx})">
          <i class="fa-solid fa-rotate-right"></i> ${isTeacherDemo ? '教師再測一次本關' : '重測一次（原始分數不變・取最高分）'}
        </button>
      ` : ''}
      ${nextStageObj ? `
        <button class="primary-btn" id="btnNextStageAfterSync" ${isTeacherDemo ? '' : 'disabled'} onclick="startStage(${nextStageIdx})">
          ${isTeacherDemo ? `前進第 ${nextStageObj.stageNum} 關 ➔` : '<i class="fa-solid fa-spinner fa-spin"></i> 同步成績中，請稍候…'}
        </button>
      ` : ''}
      ${!isTeacherDemo ? `
        <button class="secondary-btn" onclick="copyOverallReceipt()">
          <i class="fa-solid fa-copy"></i> 複製成績憑證（貼回 Classroom）
        </button>
      ` : ''}
    </div>
  `;

  showScreen('resultScreen');

  if (!isTeacherDemo) {
    enqueueCloudWrite('sync_recovery', submitPayload, 3).then(ok => {
      updateResultCloudBadge(ok);
      const nextBtn = document.getElementById('btnNextStageAfterSync');
      if (nextBtn && nextStageObj) {
        nextBtn.disabled = false;
        nextBtn.innerHTML = `前進第 ${nextStageObj.stageNum} 關 ➔`;
      }
    });
  }
}

function updateResultCloudBadge(ok) {
  const el = document.getElementById('resultCloudBadge');
  if (!el) return;
  if (ok) {
    el.className = 'result-cloud-badge ok';
    el.innerHTML = '<i class="fa-solid fa-cloud-check"></i> 成績已即時同步至雲端資料庫（全校教師後台可見）';
  } else {
    const reasonHtml = appState.lastCloudError ? `（${escapeHtml(appState.lastCloudError)}）` : '';
    el.className = 'result-cloud-badge fail';
    el.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> 雲端暫時無法連線${reasonHtml}（已暫存本機） <button type="button" onclick="retrySubmitLastScore()" style="margin-left:6px;padding:2px 8px;border-radius:6px;border:none;background:#e11d48;color:#fff;font-weight:700;cursor:pointer;">🔄 重新上傳</button>`;
  }
}

window.retrySubmitLastScore = async function() {
  const el = document.getElementById('resultCloudBadge');
  if (el) {
    el.className = 'result-cloud-badge syncing';
    el.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 正在重新上傳本關及所有暫存成績至雲端…';
  }
  let ok = false;
  if (appState.lastSubmitPayload) {
    ok = await enqueueCloudWrite('sync_recovery', appState.lastSubmitPayload, 3);
  }
  // 同時順手補傳該生本機所有先前因斷線暫存的關卡成績！
  if (ok && appState.currentStudent && !appState.currentStudent.isTeacherDemo) {
    await pullSingleStudentFromCloud(appState.currentStudent).catch(() => {});
  }
  updateResultCloudBadge(ok);
  showToast(ok ? '✅ 成績補傳雲端成功（本機暫存關卡皆已一併同步）！' : `❌ 上傳失敗${appState.lastCloudError ? '：' + appState.lastCloudError : ''}，請稍後再試或先複製成績憑證`);
};

// ============================================================================
// 14. 官方《學生成績表》A1:J12 驗收對照彈窗 + 憑證複製 + 教師後台
// ============================================================================
function renderReferenceSheetModalContent() {
  const host = document.getElementById('referenceSheetContainer');
  if (!host) return;
  const gb = CLASS_GRADEBOOK;
  let body = `<tr><td class="row-num">1</td>${gb.headers.map(h => `<td class="header-row-cell">${h}</td>`).join('')}</tr>`;
  gb.students.forEach(s => {
    const scoreTds = s.scores.map(sc => `<td class="${sc < 60 ? 'fail-highlight' : ''}">${sc}</td>`).join('');
    body += `<tr>
      <td class="row-num">${s.row}</td>
      <td>${s.seat}</td><td><strong>${s.name}</strong></td>
      ${scoreTds}
      <td style="font-weight:800;color:#0369a1;">${s.sum}</td>
      <td>${s.avg.toFixed(1)} <small style="color:#64748b">(${s.avgInt})</small></td>
      <td style="font-weight:800;color:${s.rank <= 3 ? '#059669' : '#334155'};">${s.rank}</td>
    </tr>`;
  });
  const av = gb.subjectAverages;
  body += `<tr>
    <td class="row-num">12</td>
    <td class="avg-row-cell"></td><td class="avg-row-cell">平均</td>
    <td class="avg-row-cell">${av.chinese}</td>
    <td class="avg-row-cell">${av.english}</td>
    <td class="avg-row-cell fail-highlight">${av.math}</td>
    <td class="avg-row-cell">${av.social}</td>
    <td class="avg-row-cell">${av.science}</td>
    <td class="avg-row-cell">${av.sumAvg}</td>
    <td class="avg-row-cell">${av.allAvg}</td>
    <td class="avg-row-cell">-</td>
  </tr>`;
  host.innerHTML = `<table class="gs-table all-borders">
    <thead><tr><th class="row-num"></th>${gb.colLetters.map(l => `<th>${l}</th>`).join('')}</tr></thead>
    <tbody>${body}</tbody>
  </table>`;
}

window.openReferenceModal = function() {
  sfx.click();
  document.getElementById('referenceModal').classList.remove('hidden');
};
window.closeReferenceModal = function() {
  document.getElementById('referenceModal').classList.add('hidden');
};

window.copyOverallReceipt = function() {
  if (!appState.currentStudent) return;
  const s = appState.currentStudent;
  const rec = getStudentRecord(s);
  const lines = SHEETS_STAGES.map(st => {
    const d = rec.stages[st.stageId];
    return `G${String(st.stageNum).padStart(2, '0')}:${d && d.bestScore !== null ? d.bestScore + '分(' + d.attempts + '次)' : '--'}`;
  });
  const totalStages = SHEETS_STAGES.length;
  const scores = SHEETS_STAGES.map(st => rec.stages[st.stageId]?.bestScore).filter(v => v !== null && v !== undefined);
  const avgAll = Math.round(scores.reduce((a, b) => a + b, 0) / totalStages);
  const text = [
    `【SheetMaster Google 試算表與圖表 ${totalStages} 關成績憑證】`,
    `學生：${s.class} ${s.seat ? s.seat + '號 ' : ''}${s.name} (${s.studentId})`,
    `已完成：${scores.length} / ${totalStages} 關 ｜ ${totalStages} 關總平均：${avgAll} 分`,
    `明細：${lines.join(' | ')}`,
    `匯出時間：${new Date().toLocaleString('zh-TW', { hour12: false })}`
  ].join('\n');

  navigator.clipboard.writeText(text)
    .then(() => showToast(`✅ 已複製 ${totalStages} 關總成績憑證，可直接貼回 Google Classroom！`))
    .catch(() => prompt('請手動複製以下憑證：', text));
};

function isTeacherLoggedIn() {
  return Boolean(window.CYHS_TEACHER_AUTH && window.CYHS_TEACHER_AUTH.isLoggedIn());
}

function stopAdminAutoRefresh() {
  if (adminAutoRefreshTimer) {
    clearInterval(adminAutoRefreshTimer);
    adminAutoRefreshTimer = null;
  }
}

function startAdminAutoRefresh() {
  stopAdminAutoRefresh();
  const chk = document.getElementById('adminAutoRefreshToggle');
  if (chk && !chk.checked) return;
  adminAutoRefreshTimer = setInterval(async () => {
    const scr = document.getElementById('adminScreen');
    if (!scr || scr.classList.contains('hidden')) {
      stopAdminAutoRefresh();
      return;
    }
    const res = await pullAllFromCloud();
    if (res.ok && !res.skipped) renderAdminTable();
  }, 10000);
}

window.toggleAdminAutoRefresh = function(enabled) {
  if (enabled) {
    startAdminAutoRefresh();
    showToast('⚡ 已開啟每 10 秒即時同步最新成績');
  } else {
    stopAdminAutoRefresh();
    showToast('已暫停自動同步，可隨時手動點擊「立即同步最新成績」');
  }
};

window.exitAdminPortal = function() {
  stopAdminAutoRefresh();
  if (appState.currentStudent) {
    showScreen('lobbyScreen');
    renderLobby();
  } else {
    showScreen('loginScreen');
  }
};

window.logoutTeacherAdmin = function() {
  if (!confirm('確定要登出教師後台？（下次進入需重新輸入隱藏密碼）')) return;
  localStorage.removeItem(STORAGE_KEY_TEACHER_AUTH);
  if (window.CYHS_TEACHER_AUTH) window.CYHS_TEACHER_AUTH.logout();
  if (appState.currentStudent && appState.currentStudent.isTeacherDemo) {
    appState.currentStudent = null;
    sessionStorage.removeItem(STORAGE_KEY_SESSION);
    updateStudentBadge();
  }
  stopAdminAutoRefresh();
  exitAdminPortal();
  showToast('🔒 已鎖定教師管理權限');
};

window.closeAdminLoginModal = function() {
  const m = document.getElementById('adminLoginModal');
  if (m) m.classList.add('hidden');
};

window.toggleAdminPwdVisibility = function() {
  const inp = document.getElementById('adminPwdInput');
  const btn = document.getElementById('btnTogglePwdVis');
  if (!inp || !btn) return;
  const isHidden = inp.type === 'password';
  inp.type = isHidden ? 'text' : 'password';
  btn.innerHTML = isHidden ? '<i class="fa-solid fa-eye-slash"></i>' : '<i class="fa-solid fa-eye"></i>';
};

window.openAdminPortal = async function() {
  // 若已登入過教師權限，免重複輸入密碼，直接秒進後台！
  if (isTeacherLoggedIn()) {
    await enterAdminDashboard();
    return;
  }
  const modal = document.getElementById('adminLoginModal');
  const inp = document.getElementById('adminPwdInput');
  const err = document.getElementById('adminLoginError');
  const eyeBtn = document.getElementById('btnTogglePwdVis');
  if (inp) { inp.value = ''; inp.type = 'password'; }
  if (eyeBtn) eyeBtn.innerHTML = '<i class="fa-solid fa-eye"></i>';
  if (err) err.classList.add('hidden');
  if (modal) modal.classList.remove('hidden');
  setTimeout(() => { if (inp) inp.focus(); }, 60);
};

window.submitTeacherLogin = async function() {
  const inp = document.getElementById('adminPwdInput');
  const err = document.getElementById('adminLoginError');
  const pwd = (inp ? inp.value : '').trim();
  const ok = Boolean(window.CYHS_TEACHER_AUTH && window.CYHS_TEACHER_AUTH.login(pwd));
  if (!ok) {
    sfx.wrong();
    if (err) {
      err.textContent = '❌ 教師管理密碼錯誤，請確認全校統一教師密碼。';
      err.classList.remove('hidden');
    }
    return;
  }
  localStorage.setItem(STORAGE_KEY_TEACHER_AUTH, '1');
  closeAdminLoginModal();
  sfx.correct();
  showToast('✅ 教師登入成功！已記住登入狀態，之後可直接進入免重登');
  await enterAdminDashboard();
};

async function enterAdminDashboard() {
  stopTimers();
  showScreen('adminScreen');

  if (!appState.roster || appState.roster.length === 0) {
    try {
      const r = await fetch('students.json');
      if (r.ok) {
        appState.roster = await r.json();
        populateClassSelects();
      }
    } catch (e) {}
  }

  // 初始化題庫關卡下拉選單
  const qStageSel = document.getElementById('adminQStageFilter');
  if (qStageSel && qStageSel.options.length <= 1) {
    SHEETS_STAGES.forEach(st => {
      const opt = document.createElement('option');
      opt.value = st.stageId;
      opt.textContent = `第 ${st.stageNum} 關：${st.title}（${st.skillRef}）`;
      qStageSel.appendChild(opt);
    });
  }

  renderAdminTable();
  renderAdminQuestionBank();
  startAdminAutoRefresh();

  const res = await pullAllFromCloud();
  if (res.ok && !res.skipped) {
    renderAdminTable();
    showToast(`☁️ 已即時同步最新成績（目前 ${res.testedCount} 位學生有測驗紀錄）`);
  }
}

window.onAdminClassChange = async function() {
  renderAdminTable();
  const cls = (document.getElementById('adminClassFilter')?.value || '').trim();
  if (cls) {
    const res = await pullAllFromCloud(cls);
    if (res.ok) renderAdminTable();
  }
};

window.switchAdminTab = function(tab) {
  sfx.click();
  document.getElementById('adminTabScores').classList.toggle('active', tab === 'scores');
  document.getElementById('adminTabQuestions').classList.toggle('active', tab === 'questions');
  document.getElementById('adminScoresPanel').classList.toggle('hidden', tab !== 'scores');
  document.getElementById('adminQuestionsPanel').classList.toggle('hidden', tab !== 'questions');
  if (tab === 'questions') renderAdminQuestionBank();
};

window.renderAdminQuestionBank = function() {
  const listEl = document.getElementById('adminQuestionBankList');
  const countEl = document.getElementById('adminQCountBadge');
  if (!listEl) return;

  const stFilter = (document.getElementById('adminQStageFilter')?.value || '').trim();
  const typeFilter = (document.getElementById('adminQTypeFilter')?.value || '').trim();
  const kw = (document.getElementById('adminQSearchInput')?.value || '').trim().toLowerCase();

  const items = [];
  SHEETS_STAGES.forEach(st => {
    if (stFilter && st.stageId !== stFilter) return;
    st.questions.forEach((q, qIdx) => {
      if (typeFilter && q.type !== typeFilter) return;
      const hay = `${st.title} ${st.skillRef} ${q.id} ${q.scenario} ${q.prompt} ${q.answer} ${q.explanation}`.toLowerCase();
      if (kw && !hay.includes(kw)) return;
      items.push({ st, q, qIdx });
    });
  });

  const totalQ = SHEETS_STAGES.reduce((acc, s) => acc + s.questions.length, 0);
  if (countEl) countEl.textContent = `顯示 ${items.length} / ${totalQ} 題`;
  if (items.length === 0) {
    listEl.innerHTML = `<div style="text-align:center;padding:24px;color:var(--text-muted);">查無符合關鍵字的題目</div>`;
    return;
  }

  listEl.innerHTML = items.map(({ st, q, qIdx }) => {
    let extraDetail = '';
    if (q.type === 'mcq' && q.config?.options) {
      extraDetail = `<div style="font-size:0.78rem;color:var(--text-muted);"><strong>四個選項：</strong>${q.config.options.map(o => `[${escapeHtml(o)}]`).join(' ｜ ')}</div>`;
    } else if (q.type === 'drag_match' && q.config?.pairs) {
      extraDetail = `<div style="font-size:0.78rem;color:var(--text-muted);"><strong>配對明細：</strong>${q.config.pairs.map(p => `[${escapeHtml(p.item)} ➔ ${escapeHtml(p.slot)}]`).join(' ｜ ')}</div>`;
    } else if (q.type === 'order' && q.config?.steps) {
      extraDetail = `<div style="font-size:0.78rem;color:var(--text-muted);"><strong>正確步驟：</strong>${q.config.steps.map((s, i) => `${i + 1}. ${escapeHtml(s)}`).join(' ➔ ')}</div>`;
    }
    const tierBadge = st.tier === 'basic' ? '🟢 初階' : '🔵 進階';
    return `<div class="qbank-card">
      <div class="qbank-card-head">
        <span class="stage-badge">${tierBadge} 第 ${st.stageNum} 關・Q${qIdx + 1} (${q.id})</span>
        <span class="q-type-badge">${getTypeLabel(q.type)}</span>
        <span class="q-diff-badge ${q.difficulty === 'hard' ? 'diff-hard' : 'diff-easy'}">${q.timeLimit || 60}s</span>
        <span style="color:var(--text-muted);margin-left:auto;">${escapeHtml(st.title)}</span>
      </div>
      <div style="font-size:0.84rem;color:var(--text-muted);"><strong>情境：</strong>${escapeHtml(q.scenario)}</div>
      <div style="font-size:0.92rem;font-weight:800;"><strong>題目：</strong>${escapeHtml(q.prompt)}</div>
      ${extraDetail}
      <div class="qbank-ans-box"><strong>✅ 標準解答：</strong><code>${escapeHtml(q.answer)}</code></div>
      <div class="qbank-exp"><strong>💡 解析：</strong>${escapeHtml(q.explanation)}</div>
    </div>`;
  }).join('');
};

window.pullFromCloudAdmin = async function(btnEl) {
  const orig = btnEl ? btnEl.innerHTML : '';
  if (btnEl) {
    btnEl.disabled = true;
    btnEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 即時同步中…';
  }
  const res = await pullAllFromCloud();
  if (btnEl) {
    btnEl.disabled = false;
    btnEl.innerHTML = orig;
  }
  renderAdminTable();
  if (res.ok) {
    showToast(`☁️ 即時同步完成！目前共 ${res.testedCount} 位學生有試算表測驗紀錄`);
  } else {
    alert('❌ 無法連線至雲端資料庫，請檢查網路後重試。');
  }
};

// 整合全校正式名條 (students.json) + 雲端與本機測驗紀錄，並依班級、座號排序
function getMergedAdminStudentList(applyFilters = true) {
  const byId = new Map();
  const classOrder = new Map();

  // 1. 先放入全校 318 位正式名條
  (appState.roster || []).forEach(st => {
    const sid = String(st.studentId);
    if (!classOrder.has(st.class)) classOrder.set(st.class, classOrder.size);
    const rec = appState.records[sid];
    byId.set(sid, {
      class: st.class,
      seat: Number(st.seat) || 0,
      name: st.name,
      studentId: sid,
      stages: (rec && rec.stages) ? rec.stages : {}
    });
  });

  // 2. 補入任何非名條但存在於 records 的學生（排除舊訪客與教師示範帳號）
  Object.values(appState.records || {}).forEach(rec => {
    if (!rec || !rec.studentId || rec.isGuest || rec.isTeacherDemo || rec.studentId === 'TEACHER_DEMO') return;
    const sid = String(rec.studentId);
    if (!byId.has(sid)) {
      if (!classOrder.has(rec.class)) classOrder.set(rec.class, classOrder.size);
      byId.set(sid, {
        class: rec.class || '其他',
        seat: Number(rec.seat) || 0,
        name: rec.name || '未知',
        studentId: sid,
        stages: rec.stages || {}
      });
    } else {
      byId.get(sid).stages = rec.stages || {};
    }
  });

  let list = Array.from(byId.values()).map(item => {
    let attempted = 0, completed = 0, scoreSum = 0;
    SHEETS_STAGES.forEach(st => {
      const d = item.stages[st.stageId];
      if (d && (d.attempts > 0 || d.bestScore !== null)) {
        attempted++;
        if (d.bestScore !== null && d.bestScore !== undefined) {
          completed++;
          scoreSum += Number(d.bestScore);
        }
      }
    });
    return {
      ...item,
      attemptedCount: attempted,
      completedCount: completed,
      testedAvg: completed > 0 ? Math.round(scoreSum / completed) : null,
      allAvg: Math.round(scoreSum / SHEETS_STAGES.length)
    };
  });

  if (applyFilters) {
    const clsFilter = (document.getElementById('adminClassFilter')?.value || '').trim();
    const statusFilter = (document.getElementById('adminStatusFilter')?.value || 'all').trim();
    const kw = (document.getElementById('adminSearchInput')?.value || '').trim().toLowerCase();

    list = list.filter(r => {
      if (clsFilter && r.class !== clsFilter) return false;
      if (statusFilter === 'tested' && r.attemptedCount === 0) return false;
      if (kw && !`${r.class} ${r.name} ${r.seat} ${r.studentId}`.toLowerCase().includes(kw)) return false;
      return true;
    });
  }

  list.sort((a, b) => {
    const ca = classOrder.has(a.class) ? classOrder.get(a.class) : 999;
    const cb = classOrder.has(b.class) ? classOrder.get(b.class) : 999;
    if (ca !== cb) return ca - cb;
    return (a.seat || 0) - (b.seat || 0);
  });

  return list;
}

window.renderAdminTable = function() {
  const tbody = document.getElementById('adminTableBody');
  const summaryEl = document.getElementById('adminSummaryBadge');
  if (!tbody) return;

  const list = getMergedAdminStudentList(true);
  const testedInView = list.filter(r => r.attemptedCount > 0).length;
  if (summaryEl) {
    summaryEl.textContent = `顯示 ${list.length} 位學生｜其中 ${testedInView} 位已有測驗紀錄`;
  }

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--text-muted);padding:20px;">尚無符合篩選條件的學生資料</td></tr>`;
    return;
  }

  const totalStages = SHEETS_STAGES.length;
  tbody.innerHTML = list.map(r => {
    const cells = SHEETS_STAGES.map(st => {
      const d = r.stages?.[st.stageId];
      if (d && d.bestScore !== null && d.bestScore !== undefined) {
        const pass = d.bestScore >= STAGE_PASS_SCORE;
        const bg = pass ? 'rgba(16,185,129,0.18)' : 'rgba(244,63,94,0.16)';
        const col = pass ? '#059669' : '#e11d48';
        return `<span title="第${st.stageNum}關 ${st.title}：${d.bestScore}分" style="display:inline-block;padding:1px 5px;margin:1px;border-radius:4px;background:${bg};color:${col};font-weight:700;font-size:0.72rem;">${st.stageNum}:${d.bestScore}</span>`;
      }
      if (d && d.attempts > 0) {
        return `<span title="第${st.stageNum}關：作答中/未完成" style="display:inline-block;padding:1px 5px;margin:1px;border-radius:4px;background:rgba(251,191,36,0.2);color:#b45309;font-size:0.72rem;">${st.stageNum}:…</span>`;
      }
      return `<span style="display:inline-block;padding:1px 5px;margin:1px;border-radius:4px;background:rgba(148,163,184,0.14);color:#64748b;font-size:0.72rem;">${st.stageNum}:-</span>`;
    }).join('');

    return `<tr>
      <td>${escapeHtml(r.class)}</td>
      <td>${r.seat || '-'}</td>
      <td><strong>${escapeHtml(r.name)}</strong></td>
      <td><code>${escapeHtml(r.studentId)}</code></td>
      <td><strong>${r.completedCount}</strong> / ${totalStages}</td>
      <td><strong style="color:var(--cyan-glow);">${r.testedAvg !== null ? r.testedAvg + ' 分' : '--'}</strong></td>
      <td><strong style="color:var(--emerald-glow);">${r.allAvg} 分</strong></td>
      <td style="max-width:340px;">${cells}</td>
      <td style="white-space:nowrap;">
        <button class="secondary-btn" style="padding:4px 8px;font-size:0.74rem;" onclick="openStudentDetailModal('${escapeHtml(r.studentId)}')">🔍 檢視紀錄</button>
        <button class="secondary-btn" style="padding:4px 8px;font-size:0.74rem;" onclick="resetStudentAttempts('${escapeHtml(r.studentId)}')">🔓 重置</button>
      </td>
    </tr>`;
  }).join('');
};

window.closeStudentDetailModal = function() {
  const m = document.getElementById('studentDetailModal');
  if (m) m.classList.add('hidden');
};

window.openStudentDetailModal = async function(studentId) {
  const modal = document.getElementById('studentDetailModal');
  const titleEl = document.getElementById('studentDetailTitle');
  const bodyEl = document.getElementById('studentDetailBody');
  if (!modal || !bodyEl) return;

  const rosterMatch = (appState.roster || []).find(r => String(r.studentId) === String(studentId));
  const baseInfo = rosterMatch || appState.records[studentId] || { class: '未知', seat: 0, name: studentId, studentId };

  titleEl.innerHTML = `<i class="fa-solid fa-clipboard-list"></i> ${escapeHtml(baseInfo.class)} ${baseInfo.seat ? baseInfo.seat + '號 ' : ''}${escapeHtml(baseInfo.name)}（${escapeHtml(studentId)}）測驗詳細紀錄`;
  modal.classList.remove('hidden');

  const drawBody = (cloudSyncedNote) => {
    const rec = appState.records[studentId] || { stages: {} };
    let completed = 0, scoreSum = 0;
    const rowsHtml = SHEETS_STAGES.map(st => {
      const d = rec.stages?.[st.stageId];
      const hasScore = d && d.bestScore !== null && d.bestScore !== undefined;
      const att = d ? (d.attempts || 0) : 0;
      if (hasScore) { completed++; scoreSum += Number(d.bestScore); }
      const lastTime = (d && Array.isArray(d.history) && d.history.length > 0)
        ? (d.history[d.history.length - 1].time || '--')
        : (hasScore ? '已同步' : '--');
      const statusHtml = hasScore
        ? (d.bestScore >= STAGE_PASS_SCORE ? '<span style="color:#059669;font-weight:800;">✅ 已通過</span>' : '<span style="color:#e11d48;font-weight:800;">⚠️ 未達 66</span>')
        : (att > 0 ? '<span style="color:#d97706;font-weight:800;">⏳ 作答中/中斷</span>' : '<span style="color:#94a3b8;">尚未測驗</span>');

      return `<tr>
        <td><strong>第 ${st.stageNum} 關</strong></td>
        <td>${escapeHtml(st.title)}</td>
        <td>${statusHtml}</td>
        <td><strong style="color:${hasScore ? 'var(--emerald-glow)' : 'var(--text-muted)'};">${hasScore ? d.bestScore + ' 分' : '--'}</strong></td>
        <td>${att} 次</td>
        <td style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(lastTime)}</td>
        <td>
          <button class="secondary-btn" style="padding:3px 8px;font-size:0.72rem;" onclick="adminEditStageScore('${escapeHtml(studentId)}','${st.stageId}',${hasScore ? d.bestScore : 0})">✏️ 調分</button>
        </td>
      </tr>`;
    }).join('');

    const testedAvg = completed > 0 ? Math.round(scoreSum / completed) : 0;
    const allAvg = Math.round(scoreSum / SHEETS_STAGES.length);

    bodyEl.innerHTML = `
      <div class="ref-kpi-grid">
        <div class="ref-kpi"><span>📌 同步狀態</span><strong>${escapeHtml(cloudSyncedNote)}</strong></div>
        <div class="ref-kpi"><span>✅ 已完成關數</span><strong>${completed} / ${SHEETS_STAGES.length} 關</strong></div>
        <div class="ref-kpi"><span>📊 已測關卡平均</span><strong>${completed > 0 ? testedAvg + ' 分' : '尚未測驗'}</strong></div>
        <div class="ref-kpi"><span>🏆 20 關總平均</span><strong>${allAvg} 分</strong></div>
      </div>
      <div class="admin-table-wrap" style="max-height:52vh;overflow-y:auto;">
        <table class="admin-table">
          <thead>
            <tr>
              <th>關卡</th>
              <th>主題名稱</th>
              <th>狀態</th>
              <th>正式得分</th>
              <th>次數</th>
              <th>完成時間</th>
              <th>教師操作</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  };

  // 先用現有快取秒開顯示，再向雲端拉取該生最新完整明細（含 unitHistory）
  drawBody('正在向雲端取得最新紀錄…');
  const ok = await pullSingleStudentFromCloud({
    class: baseInfo.class,
    seat: baseInfo.seat,
    name: baseInfo.name,
    studentId: String(studentId)
  });
  drawBody(ok ? '☁️ 已同步雲端最新紀錄' : '⚠️ 離線顯示本機快取');
  renderAdminTable();
};

window.adminEditStageScore = async function(studentId, stageId, curScore) {
  const input = prompt(`請輸入要修改的 ${stageId} 正式分數（0～100）：`, String(curScore));
  if (input === null) return;
  const num = Number(input);
  if (isNaN(num) || num < 0 || num > 100) {
    alert('❌ 請輸入 0～100 之間的有效數字！');
    return;
  }
  const rosterMatch = (appState.roster || []).find(r => String(r.studentId) === String(studentId));
  const rec = getStudentRecord(rosterMatch || { class: '未知', seat: 0, name: studentId, studentId });
  if (!rec.stages[stageId]) rec.stages[stageId] = { attempts: 1, bestScore: num, lastScore: num, history: [] };
  rec.stages[stageId].bestScore = num;
  rec.stages[stageId].lastScore = num;
  rec.stages[stageId].attempts = Math.max(1, rec.stages[stageId].attempts || 1);
  rec.stages[stageId].history.push({
    attempt: rec.stages[stageId].attempts,
    score: num,
    time: new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false }) + ' (教師調分)'
  });
  saveRecords();

  const ok = await enqueueCloudWrite('update_score', {
    studentId: String(studentId),
    unitId: stageId,
    newScore: num,
    student: { class: rec.class, seat: rec.seat, name: rec.name, studentId: String(studentId) }
  }, 2);

  renderAdminTable();
  openStudentDetailModal(studentId);
  showToast(ok ? `✅ 已更新 ${stageId} 為 ${num} 分並同步至雲端！` : `⚠️ 已更新本機為 ${num} 分（雲端暫離線）`);
};

window.resetStudentAttempts = function(studentId) {
  const rosterMatch = (appState.roster || []).find(r => String(r.studentId) === String(studentId));
  const r = appState.records[studentId];
  const displayName = (r && r.name) || (rosterMatch && rosterMatch.name) || studentId;
  if (!r) {
    showToast(`${displayName} 目前沒有測驗鎖定紀錄，無需重置。`);
    return;
  }
  if (!confirm(`確定要重置 ${displayName} 在本機瀏覽器的全部 ${SHEETS_STAGES.length} 關測驗鎖定？`)) return;
  Object.values(r.stages || {}).forEach(st => { st.attempts = 0; });
  saveRecords();
  renderAdminTable();
  showToast(`已重設 ${displayName} 的本機測驗鎖定！`);
};

window.exportScoresCSV = function() {
  const totalStages = SHEETS_STAGES.length;
  const list = getMergedAdminStudentList(true);
  if (list.length === 0) {
    alert('⚠️ 目前篩選條件下沒有可匯出的學生資料，請先切換為「全部班級」或「顯示全部學生」！');
    return;
  }
  const clsLabel = document.getElementById('adminClassFilter')?.value || '全校';
  const headers = [
    '班級', '座號', '姓名', '學號',
    `已完成關數(/${totalStages})`, '已測關卡平均', `${totalStages}關總平均`,
    ...SHEETS_STAGES.map(s => `第${s.stageNum}關_${s.title}`)
  ];
  const rows = list.map(r => {
    const scores = SHEETS_STAGES.map(s => {
      const val = r.stages?.[s.stageId]?.bestScore;
      return (val !== null && val !== undefined) ? val : '';
    });
    return [
      r.class,
      r.seat || '',
      r.name,
      r.studentId,
      r.completedCount,
      r.testedAvg !== null ? r.testedAvg : '',
      r.allAvg,
      ...scores
    ];
  });
  const csv = '\uFEFF' + [headers, ...rows].map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `SheetMaster_${clsLabel}_${totalStages}關成績報表_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
  }, 200);
  showToast(`✅ 已匯出「${clsLabel}」共 ${list.length} 位學生的 CSV 成績報表！`);
};

window.exportBackupJSON = function() {
  const blob = new Blob([JSON.stringify(appState.records, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `SheetMaster_backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
};

window.importBackupJSON = function(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const incoming = JSON.parse(ev.target.result);
      Object.entries(incoming).forEach(([sid, rec]) => {
        if (!appState.records[sid]) appState.records[sid] = rec;
        else {
          Object.entries(rec.stages || {}).forEach(([k, v]) => {
            const cur = appState.records[sid].stages[k];
            if (!cur || (v.bestScore ?? -1) > (cur.bestScore ?? -1)) appState.records[sid].stages[k] = v;
          });
        }
      });
      saveRecords();
      renderAdminTable();
      showToast('✅ 資料庫匯入合併成功！');
    } catch (err) { alert('❌ JSON 格式不正確'); }
  };
  reader.readAsText(file);
};

// ============================================================================
// 15. 過關與答對每一題：綵帶・愛心・鼓勵畫面（依難度分級呈現）
// ============================================================================
const EASY_CHEERS = [
  { emoji: '💖🎀✨', headline: '太棒了！穩穩得分！', sub: '基礎觀念超扎實，送你滿滿愛心與綵帶！' },
  { emoji: '🧋💗🌟', headline: '奶茶級順滑操作！', sub: '一次就抓到重點，繼續往下一題邁進！' },
  { emoji: '🌸❤️🎉', headline: '好厲害！完全正確！', sub: '小試算表難不倒你，老師給你一個大讚！' },
  { emoji: '💝✨🎊', headline: '漂亮！觀念一百分！', sub: '這個節奏太讚了，保持手感衝高分！' }
];

const HARD_CHEERS = [
  { emoji: '🔥👑💖', headline: '神級實作！難題秒殺！', sub: '高難度進階挑戰完美通關，全場綵帶為你綻放！' },
  { emoji: '🏆❤️‍🔥🎆', headline: '超級試算表大師誕生！', sub: '這題進階實作超強，送上雙倍愛心煙火與金綵帶！' },
  { emoji: '⚡💎💗', headline: '極限神操作！PERFECT！', sub: '連高難度實戰都輕鬆拿下，實力根本學霸等級！' },
  { emoji: '🌟💖🎊', headline: '太猛啦！進階破關成功！', sub: '公式與操作零失誤，獲得老師專屬愛心榮譽勳章！' }
];

let celebHideTimer = null;

function showCelebrationCard({ tierClass, pillText, emoji, headline, sub, heartCount }) {
  const overlay = document.getElementById('celebrateOverlay');
  if (!overlay) return;
  clearTimeout(celebHideTimer);

  const heartSymbols = ['❤️', '💖', '💗', '💛', '✨', '🎀', '💕'];
  const heartsHtml = Array.from({ length: heartCount }, (_, i) => {
    const left = 6 + Math.round((i / Math.max(1, heartCount - 1)) * 88);
    const top = 25 + Math.round(Math.random() * 50);
    const dx = Math.round((Math.random() - 0.5) * 70);
    const delay = (Math.random() * 0.45).toFixed(2);
    const sym = heartSymbols[i % heartSymbols.length];
    return `<span class="celeb-float-heart" style="left:${left}%;top:${top}%;--dx:${dx}px;animation-delay:${delay}s;">${sym}</span>`;
  }).join('');

  overlay.innerHTML = `
    <div class="celebrate-card ${tierClass}">
      <div class="celeb-hearts-burst">${heartsHtml}</div>
      <div class="celeb-tier-pill">${escapeHtml(pillText)}</div>
      <div class="celeb-emoji-row">${emoji}</div>
      <div class="celeb-headline">${escapeHtml(headline)}</div>
      <div class="celeb-subtext">${escapeHtml(sub)}</div>
    </div>
  `;
  overlay.classList.remove('hidden');
  celebHideTimer = setTimeout(() => {
    overlay.classList.add('hidden');
    overlay.innerHTML = '';
  }, 2250);
}

function triggerMiniReward(q, earnedPts) {
  const miniPool = [
    { emoji: '🌟💡✨', headline: '善用參考解答成功解題！', sub: `看懂思路自己操作到位，獲得 +${earnedPts} 分星光小獎勵！` },
    { emoji: '🌱⭐👏', headline: `學起來了！答對 +${earnedPts} 分！`, sub: '下一題挑戰不看解答，解鎖 33 分滿分愛心泡泡大獎！' }
  ];
  const pick = miniPool[Math.floor(Math.random() * miniPool.length)];
  showCelebrationCard({
    tierClass: 'celebrate-mini',
    pillText: `🌟 參考解答解題小獎勵 +${earnedPts} 分`,
    emoji: pick.emoji,
    headline: pick.headline,
    sub: pick.sub,
    heartCount: 4
  });
  launchMiniStarReward();
}

function launchMiniStarReward() {
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const palette = ['#fbbf24', '#fde047', '#34d399', '#38bdf8', '#fb923c'];
  const stars = [];
  for (let i = 0; i < 28; i++) {
    const ang = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.25;
    const spd = 2.2 + Math.random() * 3.8;
    stars.push({
      x: canvas.width * 0.5 + (Math.random() - 0.5) * 160,
      y: canvas.height * 0.55 + (Math.random() - 0.5) * 60,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 1.8,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 0.16,
      color: palette[i % palette.length],
      alpha: 1
    });
  }
  function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    stars.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.rot += p.vrot;
      p.alpha -= 0.022;
      if (p.alpha > 0) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        drawStarShape(ctx, p.size);
        ctx.restore();
      }
    });
    if (alive) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(step);
}

function triggerQuestionCelebration(q, earnedPts, combo) {
  const isHard = q.difficulty === 'hard';
  const pool = isHard ? HARD_CHEERS : EASY_CHEERS;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const comboTxt = combo >= 2 ? `・🔥 連擊 x${combo}` : '';

  showCelebrationCard({
    tierClass: isHard ? 'celebrate-hard' : 'celebrate-easy',
    pillText: isHard
      ? `🫧💖 無提示進階直破！愛心泡泡獎勵 +${earnedPts} 分${comboTxt}`
      : `🫧💖 無提示直接答對！愛心泡泡獎勵 +${earnedPts} 分${comboTxt}`,
    emoji: pick.emoji,
    headline: pick.headline,
    sub: pick.sub,
    heartCount: isHard ? 14 : 8
  });

  launchHeartBubbleReward(isHard ? 'hard' : 'easy');
}

function drawHeartBubble(ctx, r, color) {
  // 1. 透明夢幻光澤泡泡外圈
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.45, 'rgba(255, 240, 248, 0.32)');
  grad.addColorStop(0.85, color + '55');
  grad.addColorStop(1, color + 'bb');
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.stroke();

  // 2. 泡泡高光亮點
  ctx.beginPath();
  ctx.ellipse(-r * 0.36, -r * 0.36, r * 0.22, r * 0.12, -Math.PI / 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fill();

  // 3. 泡泡中央的發光愛心
  ctx.fillStyle = color;
  ctx.save();
  ctx.translate(0, -r * 0.28);
  drawHeartShape(ctx, r * 0.72);
  ctx.restore();
}

function launchHeartBubbleReward(tier = 'easy') {
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const isHard = tier === 'hard';
  const bubbleCount = isHard ? 38 : 24;
  const ribbonCount = isHard ? 60 : 32;
  const heartPalette = ['#f43f5e', '#ec4899', '#fb7185', '#f472b6', '#ff6b9d', '#e879f9'];
  const ribbonPalette = ['#34d399', '#38bdf8', '#fbbf24', '#f472b6', '#a78bfa', '#fb7185'];

  const items = [];
  // 由畫面下方夢幻飄升的「愛心泡泡」
  for (let i = 0; i < bubbleCount; i++) {
    items.push({
      kind: 'bubble',
      x: canvas.width * (0.06 + Math.random() * 0.88),
      y: canvas.height + 20 + Math.random() * 220,
      vx: (Math.random() - 0.5) * 1.1,
      vy: -(2.6 + Math.random() * 3.4),
      radius: 16 + Math.random() * (isHard ? 18 : 13),
      wave: Math.random() * Math.PI * 2,
      waveAmp: 0.9 + Math.random() * 1.4,
      color: heartPalette[i % heartPalette.length],
      alpha: 0.96
    });
  }
  // 搭配上方飄落的綵帶與星芒
  for (let i = 0; i < ribbonCount; i++) {
    items.push({
      kind: i % 3 === 0 ? 'star' : 'ribbon',
      x: canvas.width * Math.random(),
      y: -20 - Math.random() * 160,
      vx: (Math.random() - 0.5) * 3.2,
      vy: 2.4 + Math.random() * 3.8,
      size: 8 + Math.random() * 8,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.18,
      wave: Math.random() * Math.PI * 2,
      color: ribbonPalette[i % ribbonPalette.length],
      alpha: 1
    });
  }

  function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    items.forEach(p => {
      p.wave += 0.1;
      if (p.kind === 'bubble') {
        p.x += p.vx + Math.sin(p.wave) * p.waveAmp;
        p.y += p.vy;
        if (p.y < canvas.height * 0.25) p.alpha -= 0.018;
        if (p.alpha > 0 && p.y > -60) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          drawHeartBubble(ctx, p.radius, p.color);
          ctx.restore();
        }
      } else {
        p.x += p.vx + Math.sin(p.wave) * 0.7;
        p.y += p.vy;
        p.vy += 0.05;
        p.rot += p.vrot;
        if (p.y > canvas.height * 0.72) p.alpha -= 0.024;
        if (p.alpha > 0 && p.y < canvas.height + 30) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          if (p.kind === 'star') {
            drawStarShape(ctx, p.size * 0.7);
          } else {
            ctx.beginPath();
            ctx.moveTo(-p.size, -3);
            ctx.quadraticCurveTo(0, -3 + Math.sin(p.wave) * 6, p.size, -3);
            ctx.lineTo(p.size, 3);
            ctx.quadraticCurveTo(0, 3 + Math.sin(p.wave) * 6, -p.size, 3);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
      }
    });
    if (alive) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(step);
}

function triggerStageCelebration(stage, score) {
  const isPerfect = score === 100;
  const isGreat = score >= 80;
  showCelebrationCard({
    tierClass: isPerfect ? 'celebrate-stage' : (isGreat ? 'celebrate-hard' : 'celebrate-easy'),
    pillText: isPerfect
      ? `👑 第 ${stage.stageNum} 關 100 分滿分傳說！`
      : isGreat
      ? `🏆 第 ${stage.stageNum} 關 優秀過關（${score} 分）`
      : `🌟 第 ${stage.stageNum} 關 挑戰成功（${score} 分）`,
    emoji: isPerfect ? '👑💖🎆🎀' : (isGreat ? '🏆💗🎊' : '🌸💕✨'),
    headline: isPerfect ? '全題滿分！你是真正的試算表神手！' : isGreat ? '太讚了！實力超群順利過關！' : '成功過關！繼續累積戰力！',
    sub: `已完成「${stage.title}」，滿滿愛心與綵帶獻給你！`,
    heartCount: isPerfect ? 16 : (isGreat ? 10 : 6)
  });

  launchCelebrationParticles(isPerfect ? 'stage_perfect' : (isGreat ? 'hard' : 'easy'));
}

function drawHeartShape(ctx, size) {
  const s = size * 0.65;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s, -s * 0.45, -s * 1.15, s * 0.85, 0, s * 1.35);
  ctx.bezierCurveTo(s * 1.15, s * 0.85, s, -s * 0.45, 0, s * 0.35);
  ctx.closePath();
  ctx.fill();
}

function drawStarShape(ctx, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = (i % 2 === 0) ? r : r * 0.38;
    const ang = (Math.PI * i) / 4;
    const x = Math.cos(ang) * rad;
    const y = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function launchCelebrationParticles(tier = 'easy') {
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const isBig = tier === 'hard' || tier === 'stage_perfect';
  const count = tier === 'stage_perfect' ? 140 : (tier === 'hard' ? 105 : 58);
  const palette = tier === 'easy'
    ? ['#fb7185', '#f472b6', '#34d399', '#fbbf24', '#38bdf8', '#f9a8d4']
    : ['#f43f5e', '#ec4899', '#f59e0b', '#10b981', '#38bdf8', '#a855f7', '#fde047'];

  const ps = [];
  for (let i = 0; i < count; i++) {
    const shapeRoll = Math.random();
    const kind = shapeRoll < 0.36 ? 'heart' : (shapeRoll < 0.78 ? 'ribbon' : 'star');
    const fromBurst = isBig && i < count * 0.42;
    const cx = fromBurst ? canvas.width * (i % 2 === 0 ? 0.25 : 0.75) : canvas.width * Math.random();
    const cy = fromBurst ? canvas.height * 0.36 : (-25 - Math.random() * 180);
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.5 + Math.random() * 5.8;

    ps.push({
      kind,
      x: cx,
      y: cy,
      vx: fromBurst ? Math.cos(angle) * speed : (Math.random() - 0.5) * 3.4,
      vy: fromBurst ? Math.sin(angle) * speed - 2.2 : (2.6 + Math.random() * 4.2),
      size: kind === 'ribbon' ? (9 + Math.random() * 9) : (7 + Math.random() * 7),
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.18,
      wave: Math.random() * Math.PI * 2,
      color: palette[i % palette.length],
      alpha: 1
    });
  }

  function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    ps.forEach(p => {
      p.wave += 0.14;
      p.x += p.vx + Math.sin(p.wave) * 0.7;
      p.y += p.vy;
      p.vy += isBig ? 0.08 : 0.05;
      p.rot += p.vrot;
      if (p.y > canvas.height * 0.72) p.alpha -= 0.022;
      if (p.alpha > 0 && p.y < canvas.height + 30) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.kind === 'heart') {
          drawHeartShape(ctx, p.size);
        } else if (p.kind === 'star') {
          drawStarShape(ctx, p.size * 0.7);
        } else {
          // 飄舞綵帶（帶波浪彎曲感）
          ctx.beginPath();
          ctx.moveTo(-p.size, -3);
          ctx.quadraticCurveTo(0, -3 + Math.sin(p.wave) * 6, p.size, -3);
          ctx.lineTo(p.size, 3);
          ctx.quadraticCurveTo(0, 3 + Math.sin(p.wave) * 6, -p.size, 3);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    });
    if (alive) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(step);
}
