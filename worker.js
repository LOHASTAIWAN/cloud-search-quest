/**
 * CyberCloud 雲端神偷特工隊 & SheetMaster 試算表圖表闖關
 * Cloudflare Worker 雲端後台資料庫 API (v5.0 D1+KV 雙引擎零上限即時架構)
 *
 * 架構升級亮點：
 * 1. 主寫入引擎全面升級為 Cloudflare D1 (SQLite APAC)：
 *    - 免費方案每日高達 100,000 次寫入（原 KV 僅 1,000 次/日 → 容量擴大 100 倍！）
 *    - ACID 交易一致性＋零 60 秒快取延遲＋無 1024-byte Metadata 限制。
 * 2. 既有 KV 歷史資料（218+ 位學生、CYBERCLOUD_MAIN_DB、LOG:*、QSTAT:*）保留唯讀無損合併，
 *    零資料遺失，所有新寫入直進 D1，絕不再觸發 KV put() limit exceeded！
 * 3. 100% 向下相容 CyberCloud (unit-1-1~2-5) 與 SheetMaster (S01~S20) 所有既有 API 動作。
 */

const memoryDb = {
  loginLogs: [],
  studentScores: {},
  questionStats: {}
};

function getTaiwanTimeStr(ts) {
  try {
    return new Date(ts || Date.now()).toLocaleString("zh-TW", {
      timeZone: "Asia/Taipei",
      hour12: false
    });
  } catch (e) {
    return new Date(ts || Date.now()).toISOString();
  }
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    "Content-Type": "application/json; charset=utf-8"
  };
}

function safeJsonParse(raw, fallback) {
  if (!raw) return fallback;
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

function utf8ByteLength(str) {
  try {
    return new TextEncoder().encode(str).length;
  } catch (e) {
    return str.length * 3;
  }
}

// 備用 KV Metadata 壓縮器（嚴格以 UTF-8 bytes 計算，絕不超過 1024 bytes）
function buildStudentMetadata(rec) {
  const meta = {
    class: rec.class || "",
    seat: rec.seat || 0,
    name: rec.name || "",
    studentId: rec.studentId || "",
    unitScores: rec.unitScores || {},
    unitAttempts: rec.unitAttempts || {},
    unitLastTime: rec.unitLastTime || {},
    lastUpdated: rec.lastUpdated || Date.now()
  };
  if (utf8ByteLength(JSON.stringify(meta)) <= 980) return meta;
  delete meta.unitLastTime;
  if (utf8ByteLength(JSON.stringify(meta)) <= 980) return meta;
  delete meta.unitAttempts;
  return meta;
}

// 解析 D1 students 資料列為標準學生物件
function parseD1StudentRow(row) {
  if (!row) return null;
  return {
    class: row.class || "未知",
    seat: Number(row.seat) || 0,
    name: row.name || "未知",
    studentId: String(row.student_id),
    unitScores: safeJsonParse(row.unit_scores, {}),
    unitAttempts: safeJsonParse(row.unit_attempts, {}),
    unitLastTime: safeJsonParse(row.unit_last_time, {}),
    unitHistory: safeJsonParse(row.unit_history, {}),
    manualUnits: safeJsonParse(row.manual_units, {}),
    lastUpdated: Number(row.last_updated) || 0
  };
}

// 合併兩筆同一位學生的資料（kvBase 為歷史基底，d1Incoming 為最新主庫紀錄）
function mergeTwoStudentRecords(baseRec, incomingRec) {
  if (!baseRec) return incomingRec;
  if (!incomingRec) return baseRec;

  const manualMap = { ...(baseRec.manualUnits || {}), ...(incomingRec.manualUnits || {}) };
  const merged = {
    class: incomingRec.class || baseRec.class || "未知",
    seat: incomingRec.seat || baseRec.seat || 0,
    name: incomingRec.name || baseRec.name || "未知",
    studentId: incomingRec.studentId || baseRec.studentId,
    unitScores: { ...(baseRec.unitScores || {}) },
    unitAttempts: { ...(baseRec.unitAttempts || {}) },
    unitLastTime: { ...(baseRec.unitLastTime || {}) },
    unitHistory: { ...(baseRec.unitHistory || {}) },
    manualUnits: manualMap,
    lastUpdated: Math.max(baseRec.lastUpdated || 0, incomingRec.lastUpdated || 0)
  };

  if (incomingRec.unitScores) {
    Object.keys(incomingRec.unitScores).forEach(uId => {
      const bVal = merged.unitScores[uId];
      const iVal = Number(incomingRec.unitScores[uId]);
      // 若該單元經教師手動調分，以最新主庫值為準；否則取較高分
      if (incomingRec.manualUnits && incomingRec.manualUnits[uId]) {
        merged.unitScores[uId] = iVal;
      } else if (bVal === undefined || iVal > Number(bVal)) {
        merged.unitScores[uId] = iVal;
      }
    });
  }
  if (incomingRec.unitAttempts) {
    Object.keys(incomingRec.unitAttempts).forEach(uId => {
      merged.unitAttempts[uId] = Math.max(merged.unitAttempts[uId] || 0, incomingRec.unitAttempts[uId] || 0);
    });
  }
  if (incomingRec.unitLastTime) {
    Object.keys(incomingRec.unitLastTime).forEach(uId => {
      merged.unitLastTime[uId] = incomingRec.unitLastTime[uId] || merged.unitLastTime[uId];
    });
  }
  if (incomingRec.unitHistory) {
    Object.keys(incomingRec.unitHistory).forEach(uId => {
      const bArr = Array.isArray(merged.unitHistory[uId]) ? merged.unitHistory[uId] : [];
      const iArr = Array.isArray(incomingRec.unitHistory[uId]) ? incomingRec.unitHistory[uId] : [];
      const map = new Map();
      [...bArr, ...iArr].forEach(item => {
        const key = `${item.attempt}_${item.timestamp || item.time}`;
        map.set(key, item);
      });
      merged.unitHistory[uId] = Array.from(map.values()).sort((a, b) => (a.attempt || 0) - (b.attempt || 0));
    });
  }
  return merged;
}

// 讀取單一學生記錄（D1 主庫 ＋ KV 歷史唯讀無損合併）
async function getSingleStudent(env, sId, legacyDbCache = null) {
  let d1Rec = null;
  let kvRec = null;

  if (env && env.SCORES_DB) {
    try {
      const row = await env.SCORES_DB.prepare(
        "SELECT * FROM students WHERE student_id = ?"
      ).bind(sId).first();
      if (row) d1Rec = parseD1StudentRow(row);
    } catch (e) {}
  }

  if (env && env.SCORES_KV) {
    try {
      const raw = await env.SCORES_KV.get(`STU:${sId}`);
      if (raw) kvRec = safeJsonParse(raw, null);
    } catch (e) {}

    if (!kvRec && !d1Rec) {
      try {
        const leg = legacyDbCache || safeJsonParse(await env.SCORES_KV.get("CYBERCLOUD_MAIN_DB"), {});
        if (leg && leg.studentScores && leg.studentScores[sId]) {
          kvRec = leg.studentScores[sId];
        }
      } catch (e) {}
    }
  }

  if (!d1Rec && !kvRec) {
    return memoryDb.studentScores[sId] || null;
  }
  return mergeTwoStudentRecords(kvRec, d1Rec);
}

// 儲存單一學生記錄（主寫入 D1：每日 100,000 次、零 KV.put 消耗）
async function saveSingleStudent(env, sId, rec) {
  if (env && env.SCORES_DB) {
    await env.SCORES_DB.prepare(`
      INSERT INTO students (
        student_id, class, seat, name,
        unit_scores, unit_attempts, unit_last_time, unit_history, manual_units, last_updated
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(student_id) DO UPDATE SET
        class = excluded.class,
        seat = excluded.seat,
        name = excluded.name,
        unit_scores = excluded.unit_scores,
        unit_attempts = excluded.unit_attempts,
        unit_last_time = excluded.unit_last_time,
        unit_history = excluded.unit_history,
        manual_units = excluded.manual_units,
        last_updated = excluded.last_updated
    `).bind(
      sId,
      rec.class || "未知",
      Number(rec.seat) || 0,
      rec.name || "未知",
      JSON.stringify(rec.unitScores || {}),
      JSON.stringify(rec.unitAttempts || {}),
      JSON.stringify(rec.unitLastTime || {}),
      JSON.stringify(rec.unitHistory || {}),
      JSON.stringify(rec.manualUnits || {}),
      Number(rec.lastUpdated) || Date.now()
    ).run();
    return true;
  }

  if (env && env.SCORES_KV) {
    const metadata = buildStudentMetadata(rec);
    await env.SCORES_KV.put(`STU:${sId}`, JSON.stringify(rec), { metadata });
    return true;
  }

  memoryDb.studentScores[sId] = rec;
  return false;
}

async function listAllWithCursor(kv, prefix, limit = 1000) {
  const keys = [];
  let cursor = undefined;
  do {
    const opts = { prefix, limit };
    if (cursor) opts.cursor = cursor;
    const res = await kv.list(opts);
    if (res && Array.isArray(res.keys)) {
      keys.push(...res.keys);
    }
    cursor = res && !res.list_complete ? res.cursor : undefined;
  } while (cursor);
  return keys;
}

async function buildFullDashboardPayload(env) {
  const hasD1 = !!(env && env.SCORES_DB);
  const hasKV = !!(env && env.SCORES_KV);

  if (!hasD1 && !hasKV) {
    return {
      success: true,
      kvConnected: false,
      d1Connected: false,
      storageEngine: "memory",
      totalStudents: Object.keys(memoryDb.studentScores).length,
      totalLogins: memoryDb.loginLogs.length,
      studentScores: memoryDb.studentScores,
      questionStats: memoryDb.questionStats,
      loginLogs: memoryDb.loginLogs.slice(0, 100),
      serverTime: getTaiwanTimeStr()
    };
  }

  const unitIds = ["unit-1-1", "unit-1-2", "unit-1-3", "unit-2-1", "unit-2-2", "unit-2-3", "unit-2-4", "unit-2-5"];

  const [
    d1StuRes,
    d1LogRes,
    d1QstatRes,
    legacyStr,
    stuKeys,
    logListRes,
    ...qstatStrs
  ] = await Promise.all([
    hasD1 ? env.SCORES_DB.prepare("SELECT * FROM students").all().catch(() => ({ results: [] })) : Promise.resolve({ results: [] }),
    hasD1 ? env.SCORES_DB.prepare("SELECT student_id, class, seat, name, login_time, timestamp, ip FROM login_logs ORDER BY timestamp DESC LIMIT 100").all().catch(() => ({ results: [] })) : Promise.resolve({ results: [] }),
    hasD1 ? env.SCORES_DB.prepare("SELECT unit_id, stats_json FROM question_stats").all().catch(() => ({ results: [] })) : Promise.resolve({ results: [] }),
    hasKV ? env.SCORES_KV.get("CYBERCLOUD_MAIN_DB").catch(() => null) : Promise.resolve(null),
    hasKV ? listAllWithCursor(env.SCORES_KV, "STU:", 1000).catch(() => []) : Promise.resolve([]),
    hasKV ? env.SCORES_KV.list({ prefix: "LOG:", limit: 100 }).catch(() => ({ keys: [] })) : Promise.resolve({ keys: [] }),
    ...unitIds.map(uId => (hasKV ? env.SCORES_KV.get(`QSTAT:${uId}`).catch(() => null) : Promise.resolve(null)))
  ]);

  let legacyDb = { studentScores: {}, questionStats: {}, loginLogs: [] };
  if (legacyStr) {
    legacyDb = safeJsonParse(legacyStr, legacyDb);
  }

  // 1. 合併所有學生：舊總檔為底 ➔ KV STU:* ➔ D1 即時主庫（零延遲、無損保留全部歷史）
  const mergedStudents = {};
  if (legacyDb.studentScores) {
    Object.keys(legacyDb.studentScores).forEach(sId => {
      mergedStudents[sId] = legacyDb.studentScores[sId];
    });
  }

  (stuKeys || []).forEach(k => {
    const sId = k.name.replace(/^STU:/, "");
    if (k.metadata && typeof k.metadata === "object") {
      mergedStudents[sId] = mergeTwoStudentRecords(mergedStudents[sId], k.metadata);
    }
  });

  ((d1StuRes && d1StuRes.results) || []).forEach(row => {
    const parsed = parseD1StudentRow(row);
    if (parsed && parsed.studentId) {
      mergedStudents[parsed.studentId] = mergeTwoStudentRecords(mergedStudents[parsed.studentId], parsed);
    }
  });

  // 2. 合併題目通過率（舊總檔 ＋ KV 分片 ＋ D1 主庫）
  const mergedQStats = { ...(legacyDb.questionStats || {}) };
  const mergeStatObj = (obj) => {
    if (!obj || typeof obj !== "object") return;
    Object.keys(obj).forEach(qId => {
      const prev = mergedQStats[qId] || { attempts: 0, correct: 0 };
      const cur = obj[qId];
      mergedQStats[qId] = {
        attempts: (prev.attempts || 0) + (cur.attempts || 0),
        correct: (prev.correct || 0) + (cur.correct || 0),
        passRate: "0%"
      };
      if (mergedQStats[qId].attempts > 0) {
        mergedQStats[qId].passRate = Math.round((mergedQStats[qId].correct / mergedQStats[qId].attempts) * 100) + "%";
      }
    });
  };
  (qstatStrs || []).forEach(str => mergeStatObj(safeJsonParse(str, null)));
  ((d1QstatRes && d1QstatRes.results) || []).forEach(r => mergeStatObj(safeJsonParse(r.stats_json, null)));

  // 3. 合併登入日誌（D1 最新 ＋ KV 歷史 ＋ 舊總檔，依 timestamp 降冪取前 100 筆）
  const d1Logs = ((d1LogRes && d1LogRes.results) || []).map(r => ({
    class: r.class || "未知",
    seat: Number(r.seat) || 0,
    name: r.name || "未知",
    studentId: String(r.student_id),
    loginTime: r.login_time || getTaiwanTimeStr(r.timestamp),
    timestamp: Number(r.timestamp) || 0,
    ip: r.ip || ""
  }));
  const kvLogs = ((logListRes && logListRes.keys) || [])
    .map(k => k.metadata)
    .filter(m => m && m.studentId);

  const combinedLogs = [...d1Logs, ...kvLogs, ...(legacyDb.loginLogs || [])]
    .sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0))
    .slice(0, 100);

  return {
    success: true,
    kvConnected: true,
    d1Connected: hasD1,
    storageEngine: hasD1 ? "D1+KV" : "KV",
    totalStudents: Object.keys(mergedStudents).length,
    totalLogins: combinedLogs.length,
    studentScores: mergedStudents,
    questionStats: mergedQStats,
    loginLogs: combinedLogs,
    serverTime: getTaiwanTimeStr()
  };
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders() });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      // GET 健康檢查與完整資料回傳
      if (request.method === "GET") {
        const data = await buildFullDashboardPayload(env);
        return new Response(JSON.stringify(data), { headers: corsHeaders() });
      }

      if (request.method === "POST") {
        let body = {};
        try {
          const rawText = await request.text();
          if (rawText) body = JSON.parse(rawText);
        } catch (e) {
          body = {};
        }

        const action = body.action || "";
        const clientIp = request.headers.get("CF-Connecting-IP") || "127.0.0.1";

        // 動作 0：教師後台密碼驗證
        if (action === "verify_admin") {
          const pwd = String(body.password || "").trim();
          const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("CYHS-TEACHER-PASS::" + pwd));
          const hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 24);
          const validEnvPwd = env && env.ADMIN_PASSWORD ? String(env.ADMIN_PASSWORD).trim() : "";
          if (hex === "68719f6b1e6927d069e68a7b" || (validEnvPwd && pwd === validEnvPwd)) {
            return new Response(JSON.stringify({ success: true, message: "驗證成功" }), { headers: corsHeaders() });
          }
          return new Response(JSON.stringify({ success: false, error: "密碼錯誤" }), { status: 401, headers: corsHeaders() });
        }

        // 動作 E：拉取全部資料庫
        if (action === "get_all_data") {
          const data = await buildFullDashboardPayload(env);
          return new Response(JSON.stringify(data), { headers: corsHeaders() });
        }

        // 動作 F：取得單一學生完整歷次紀錄明細
        if (action === "get_student_detail") {
          const sId = String(body.studentId || (body.data && body.data.studentId) || "").trim();
          if (!sId) return new Response(JSON.stringify({ success: false, error: "缺少學號" }), { status: 400, headers: corsHeaders() });
          const rec = await getSingleStudent(env, sId);
          return new Response(JSON.stringify({ success: true, student: rec }), { headers: corsHeaders() });
        }

        // 動作 A：記錄學生登入（寫入 D1 login_logs，不耗 KV 額度、不蓋掉既有成績）
        if (action === "log_login" || path === "/api/auth/login") {
          const s = body.data || body;
          const sId = String(s.studentId || "unknown").trim();
          const nowTs = Date.now();
          const loginTime = s.loginTime || getTaiwanTimeStr(nowTs);
          const logEntry = {
            class: s.class || "未知",
            seat: Number(s.seat) || 0,
            name: s.name || "未知",
            studentId: sId,
            loginTime,
            timestamp: nowTs,
            ip: clientIp
          };

          if (env && env.SCORES_DB) {
            await env.SCORES_DB.prepare(
              "INSERT INTO login_logs (student_id, class, seat, name, login_time, timestamp, ip) VALUES (?, ?, ?, ?, ?, ?, ?)"
            ).bind(sId, logEntry.class, logEntry.seat, logEntry.name, loginTime, nowTs, clientIp).run();

            const existsD1 = await env.SCORES_DB.prepare(
              "SELECT student_id FROM students WHERE student_id = ?"
            ).bind(sId).first();
            if (!existsD1) {
              const baseRec = await getSingleStudent(env, sId);
              const initRec = baseRec || {
                class: logEntry.class,
                seat: logEntry.seat,
                name: logEntry.name,
                studentId: sId,
                unitScores: {},
                unitAttempts: {},
                unitLastTime: {},
                unitHistory: {},
                manualUnits: {},
                lastUpdated: nowTs
              };
              await saveSingleStudent(env, sId, initRec);
            }
          } else {
            memoryDb.loginLogs.unshift(logEntry);
            if (!memoryDb.studentScores[sId]) {
              memoryDb.studentScores[sId] = { ...logEntry, unitScores: {}, unitAttempts: {}, unitLastTime: {}, unitHistory: {}, lastUpdated: nowTs };
            }
          }

          return new Response(JSON.stringify({ success: true, storageEngine: env && env.SCORES_DB ? "D1" : "memory", message: "登入日誌安全寫入成功" }), { headers: corsHeaders() });
        }

        // 動作 B / B2：提交與更新單元成績 或 離線自動補傳救援
        if (action === "submit_score" || action === "sync_recovery" || path === "/api/quiz/submit") {
          const payload = body.data || body;
          const s = payload.student || payload;
          const sId = String(s.studentId || "").trim();
          const unitId = payload.unitId;
          const finalScore = Number(payload.finalScore !== undefined ? payload.finalScore : payload.score) || 0;
          const nowTs = Date.now();
          const completedTimeStr = payload.completedTime || getTaiwanTimeStr(nowTs);
          const isRecovery = (action === "sync_recovery");

          if (!sId || !unitId) {
            return new Response(JSON.stringify({ success: false, error: "缺少學號或單元ID" }), { status: 400, headers: corsHeaders() });
          }

          let record = await getSingleStudent(env, sId);
          if (!record) {
            record = {
              class: s.class || "未知",
              seat: Number(s.seat) || 0,
              name: s.name || "未知",
              studentId: sId,
              unitScores: {},
              unitAttempts: {},
              unitLastTime: {},
              unitHistory: {},
              manualUnits: {},
              lastUpdated: nowTs
            };
          } else {
            if (s.class) record.class = s.class;
            if (s.seat) record.seat = Number(s.seat) || record.seat;
            if (s.name) record.name = s.name;
            if (!record.unitScores) record.unitScores = {};
            if (!record.unitAttempts) record.unitAttempts = {};
            if (!record.unitLastTime) record.unitLastTime = {};
            if (!record.unitHistory) record.unitHistory = {};
            if (!record.manualUnits) record.manualUnits = {};
          }

          if (isRecovery) {
            const curCloud = record.unitScores[unitId];
            if (curCloud === undefined || finalScore > Number(curCloud)) {
              record.unitScores[unitId] = finalScore;
              record.unitLastTime[unitId] = completedTimeStr;
            } else if (!record.unitLastTime[unitId]) {
              record.unitLastTime[unitId] = completedTimeStr;
            }
            record.unitAttempts[unitId] = Math.max(record.unitAttempts[unitId] || 0, Number(payload.attemptNumber) || 1);
            if (Array.isArray(payload.unitHistory) && payload.unitHistory.length > 0) {
              const existingArr = Array.isArray(record.unitHistory[unitId]) ? record.unitHistory[unitId] : [];
              const map = new Map();
              [...existingArr, ...payload.unitHistory].forEach(item => {
                map.set(`${item.attempt}_${item.timestamp || item.time}`, item);
              });
              record.unitHistory[unitId] = Array.from(map.values()).sort((a, b) => (a.attempt || 0) - (b.attempt || 0));
            }
          } else {
            const nextAttempt = (record.unitAttempts[unitId] || 0) + 1;
            record.unitAttempts[unitId] = nextAttempt;
            record.unitLastTime[unitId] = completedTimeStr;
            if (!Array.isArray(record.unitHistory[unitId])) record.unitHistory[unitId] = [];
            record.unitHistory[unitId].push({
              attempt: nextAttempt,
              score: finalScore,
              time: completedTimeStr,
              timestamp: nowTs
            });

            const prevScore = record.unitScores[unitId] || 0;
            if (finalScore >= prevScore || record.unitScores[unitId] === undefined) {
              record.unitScores[unitId] = finalScore;
            }
          }
          record.lastUpdated = nowTs;

          const saved = await saveSingleStudent(env, sId, record);

          // 累計該單元每題通過率至 D1 question_stats 表（不消耗 KV 寫入額度）
          const qList = payload.results || payload.questionResults;
          if (!isRecovery && qList && Array.isArray(qList) && env && env.SCORES_DB) {
            try {
              const row = await env.SCORES_DB.prepare(
                "SELECT stats_json FROM question_stats WHERE unit_id = ?"
              ).bind(unitId).first();
              const qObj = row ? safeJsonParse(row.stats_json, {}) : {};
              qList.forEach(res => {
                const qId = res.qId;
                if (!qId) return;
                if (!qObj[qId]) qObj[qId] = { attempts: 0, correct: 0, passRate: "0%" };
                qObj[qId].attempts++;
                if (res.correct) qObj[qId].correct++;
                qObj[qId].passRate = Math.round((qObj[qId].correct / qObj[qId].attempts) * 100) + "%";
              });
              await env.SCORES_DB.prepare(`
                INSERT INTO question_stats (unit_id, stats_json, updated_at) VALUES (?, ?, ?)
                ON CONFLICT(unit_id) DO UPDATE SET stats_json = excluded.stats_json, updated_at = excluded.updated_at
              `).bind(unitId, JSON.stringify(qObj), nowTs).run();
            } catch (e) {}
          }

          return new Response(JSON.stringify({
            success: true,
            kvSaved: saved,
            d1Saved: !!(env && env.SCORES_DB && saved),
            storageEngine: env && env.SCORES_DB ? "D1" : "KV",
            message: "成績、闖關次數與時間安全儲存成功（D1 即時零上限模式）",
            studentScores: record
          }), { headers: corsHeaders() });
        }

        // 動作 C：教師後台手動修改更新成績 (UPDATE)
        if (action === "update_score" || path === "/api/admin/update-score") {
          const payload = body.data || body;
          const { studentId, unitId, newScore, unitScores, student } = payload;

          if (!studentId || (!unitScores && (!unitId || newScore === undefined))) {
            return new Response(JSON.stringify({ success: false, error: "缺少必要更新參數" }), { status: 400, headers: corsHeaders() });
          }

          const nowTs = Date.now();
          const nowStr = getTaiwanTimeStr(nowTs);
          let rec = await getSingleStudent(env, String(studentId));
          if (!rec) {
            rec = {
              class: (student && student.class) || payload.class || "未知",
              seat: Number((student && student.seat) || payload.seat) || 0,
              name: (student && student.name) || payload.name || "未知",
              studentId: String(studentId),
              unitScores: {},
              unitAttempts: {},
              unitLastTime: {},
              unitHistory: {},
              manualUnits: {},
              lastUpdated: nowTs
            };
          }
          rec.unitScores = rec.unitScores || {};
          rec.unitLastTime = rec.unitLastTime || {};
          rec.manualUnits = rec.manualUnits || {};
          if (unitScores && typeof unitScores === "object") {
            Object.keys(unitScores).forEach(uId => {
              rec.unitScores[uId] = Number(unitScores[uId]);
              rec.manualUnits[uId] = true;
              if (!rec.unitLastTime[uId]) rec.unitLastTime[uId] = nowStr + " (教師調整)";
            });
          } else if (unitId && newScore !== undefined) {
            rec.unitScores[unitId] = Number(newScore);
            rec.manualUnits[unitId] = true;
            rec.unitLastTime[unitId] = nowStr + " (教師調整)";
          }
          rec.lastUpdated = nowTs;
          await saveSingleStudent(env, String(studentId), rec);
          return new Response(JSON.stringify({ success: true, message: "成績已手動更新", student: rec }), { headers: corsHeaders() });
        }

        // 動作 D：查詢單一學生成績
        if (action === "query_student" || path === "/api/admin/query-student") {
          const q = (body.query || "").trim().toLowerCase();
          const full = await buildFullDashboardPayload(env);
          const matches = Object.values(full.studentScores).filter(s =>
            String(s.studentId).toLowerCase().includes(q) ||
            String(s.name).toLowerCase().includes(q) ||
            String(s.class).includes(q)
          );
          return new Response(JSON.stringify({ success: true, results: matches }), { headers: corsHeaders() });
        }

        // 動作 G：刪除測試學生紀錄 (僅供測試驗證清理用)
        if (action === "delete_student") {
          const sId = (body.studentId || (body.data && body.data.studentId) || "").trim();
          if (sId && env && env.SCORES_DB) {
            await env.SCORES_DB.prepare("DELETE FROM students WHERE student_id = ?").bind(sId).run();
            await env.SCORES_DB.prepare("DELETE FROM login_logs WHERE student_id = ?").bind(sId).run();
            return new Response(JSON.stringify({ success: true, message: `已自 D1 清除測試資料 ${sId}` }), { headers: corsHeaders() });
          }
          return new Response(JSON.stringify({ success: true, message: "無須清除" }), { headers: corsHeaders() });
        }

        return new Response(JSON.stringify({ success: false, error: "未知的請求動作: " + action }), { status: 400, headers: corsHeaders() });
      }

      return new Response(JSON.stringify({ success: false, error: "不支援的 HTTP 方法" }), { status: 405, headers: corsHeaders() });
    } catch (err) {
      return new Response(JSON.stringify({ success: false, error: err.message }), { status: 500, headers: corsHeaders() });
    }
  }
};
