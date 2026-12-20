/* =========================================================
   すぐ始める記録：画面に触らない計算だけを集めたファイル
   ブラウザでは window.Doit、テスト（Node）では require で使う
   ========================================================= */
(function (root) {
  "use strict";

  // 確認用ページ（/beta/）は保存の名前を分け、本番の記録を書き換えない
  function storageKey(name, pathname) {
    return /\/beta\//.test(pathname || "") ? "beta-" + name : name;
  }

  // 末尾の番号を取り除いた名前（「BMケース課題4」→「BMケース課題」）。同じ科目をまとめるため
  // 「7th」「第3回」のような書き方にも対応
  const NUM_END = /[\s_\-－#＃第]*([0-9０-９]+)(st|nd|rd|th|回)?$/i;
  const baseName = s => s.replace(NUM_END, "").trim() || s;
  const ordinal = n => n + ((n % 100 >= 11 && n % 100 <= 13) ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th"));
  function nextTitle(latest, n) {
    const m = latest.match(/([0-9０-９]+)(st|nd|rd|th|回)?$/i);
    if (!m) return latest + n;
    const suffix = m[2] || "";
    const num = /^(st|nd|rd|th)$/i.test(suffix) ? ordinal(n) : n + suffix;
    return latest.slice(0, m.index) + num;
  }
  function numOf(s) {
    const m = s.match(/([0-9０-９]+)(st|nd|rd|th|回)?$/i);
    return m ? Number(m[1].replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))) : 0;
  }

  // 課題名の候補：課題名（番号を除いた名前）ごとに、最後に使った時刻と次の番号をまとめる
  function routines(tasks, hidden) {
    const map = new Map();
    [...tasks].sort((a, b) => (b.yaranakyaAt || 0) - (a.yaranakyaAt || 0)).forEach(t => {
      if (!t.title) return;
      const key = baseName(t.title);
      if (hidden.has(key)) return;
      const r = map.get(key);
      if (!r) map.set(key, { title: key, latest: t.title, lastAt: t.yaranakyaAt || 0, firstStep: t.firstStep || null, count: 1, numbered: t.title !== key, maxNo: numOf(t.title) });
      else {
        r.count++;
        r.numbered = r.numbered || t.title !== key;
        r.maxNo = Math.max(r.maxNo, numOf(t.title));
        if (!r.firstStep && t.firstStep) r.firstStep = t.firstStep;
      }
    });
    const list = [...map.values()];
    list.forEach(r => { if (r.numbered) r.next = nextTitle(r.latest, r.maxNo + 1); });
    return list;
  }

  // 優先度：締め切りが近い順 → 同じなら軽い順（未選択は普通扱い）→ 取り掛かれる時刻の順
  const startOf = t => t.startableAt || t.yaranakyaAt;
  const wOf = t => t.weight || 2;
  function byPriority(a, b) {
    const da = a.deadline || Infinity, db = b.deadline || Infinity;
    if (da !== db) return da - db;
    if (wOf(a) !== wOf(b)) return wOf(a) - wOf(b);
    return startOf(a) - startOf(b);
  }
  // 「次はこれ」：今取り掛かれる未着手の課題のうち優先度が一番高いもの（なければ全体の1位）
  // まだ始めていない、または途中でやめた課題が「次はこれ」の候補。取り組み中は始めていて途中でも完了でもないもの
  function isWaiting(t) { return !t.completedAt && (!t.chakushuAt || !!t.pausedAt); }
  function isDoing(t) { return !!t.chakushuAt && !t.completedAt && !t.pausedAt; }
  function waitingSorted(tasks) { return tasks.filter(isWaiting).sort(byPriority); }
  // "HH:MM" を、今より後のその時刻に（過ぎていれば翌日）
  function nextAtTime(hhmm, now) {
    const [hh, mm] = String(hhmm).split(":").map(Number);
    const d = new Date(now); d.setHours(hh, mm, 0, 0);
    if (d.getTime() < now - 60000) d.setDate(d.getDate() + 1);
    return d.getTime();
  }
  // 途中でやめる（R-18）：最初に始めた時刻は変えず、再開する時刻まで「次はこれ」の下で待つ
  function pauseTask(t, resumeAt, now) { return { ...t, startableAt: resumeAt, pausedAt: now }; }
  function resumeTask(t) { const { pausedAt, ...rest } = t; return rest; }
  function resumeChoices(now) {
    const tonight = new Date(now); tonight.setHours(20, 0, 0, 0);
    const list = [{ label: "30分後", at: now + 1800000 }, { label: "1時間後", at: now + 3600000 }];
    if (tonight.getTime() > now + 60000) list.push({ label: "今夜", at: tonight.getTime() });
    list.push({ label: "明日", at: now + 86400000 });
    return list;
  }
  function pickNext(tasks, now) {
    const waiting = waitingSorted(tasks);
    return waiting.find(t => startOf(t) <= now) || waiting[0] || null;
  }

  // 集計（一歩目に特化）
  function dayKey(ms) { const d = new Date(ms); return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); }
  function computeStats(tasks, now) {
    const started = tasks.filter(t => t.chakushuAt);
    const weekAgo = now - 7 * 86400000;
    const days = new Set(started.map(t => dayKey(t.chakushuAt)));
    let streak = 0;
    const d = new Date(now);
    if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1);  // 今日まだなら昨日から数える
    while (days.has(dayKey(d.getTime()))) { streak++; d.setDate(d.getDate() - 1); }
    const withStep = started.filter(t => t.firstStep);
    const stepCount = {};
    withStep.forEach(t => { stepCount[t.firstStep] = (stepCount[t.firstStep] || 0) + 1; });
    return {
      thisWeek: started.filter(t => t.chakushuAt >= weekAgo).length,
      total: started.length,
      streak,
      tough: started.filter(t => t.iyasa >= 4).length,
      finished: withStep.filter(t => t.completedAt).length,
      topSteps: Object.entries(stepCount).sort((a, b) => b[1] - a[1]).slice(0, 3),
    };
  }

  // 作業する場所のリンク：http:// か https:// で始まるものだけ受け付ける
  function isValidLink(s) { return typeof s === "string" && /^https?:\/\/\S+$/i.test(s.trim()); }
  const newId = () => "t" + Date.now() + Math.random().toString(36).slice(2, 6);
  // 放り込んだ課題（必須は課題名だけ）
  function makeTask({ title, firstStep = null, link = null, now, startableAt, deadline = null, weight = null }) {
    return {
      id: newId(), title, firstStep: firstStep || null,
      link: isValidLink(link) ? link.trim() : null,
      yaranakyaAt: now, startableAt: startableAt == null ? now : startableAt,
      chakushuAt: null, iyasa: null, deadline: deadline || null, weight: weight || null, lookedAt: null,
    };
  }

  // メモから貼り付けた文章を、1行1件の課題名に分ける（行頭の箇条書きの記号は取り除く）
  const BULLET = /^(?:-\s*\[[ xX]\]\s*|[・\-*□■]\s*)/;
  function parseBulk(text) {
    return String(text || "").split(/\r?\n/)
      .map(line => line.replace(/^[\s\u3000]+/, "").replace(BULLET, "").replace(/^[\s\u3000]+|[\s\u3000]+$/g, ""))
      .filter(Boolean);
  }

  // 声で入れた課題名：前後の空白と、語尾の句点（。．.）を取る
  function normTitle(t) {
    return String(t || "").replace(/^[\s\u3000]+|[\s\u3000]+$/g, "").replace(/[。．.]+$/, "").replace(/[\s\u3000]+$/, "");
  }
  // 止める言葉：これだけを言ったら登録しない
  const CANCEL_WORDS = ["キャンセル", "やめる", "なし"];
  function isCancelWord(t) { return CANCEL_WORDS.includes(normTitle(t)); }
  // 時刻つきの通知（R-12）：iPhone のショートカット「すぐ始める通知」に、題名・鳴らす時刻・アプリのアドレスだけを渡す
  function isoLocal(ms) {
    const d = new Date(ms), p = n => String(n).padStart(2, "0");
    const off = -d.getTimezoneOffset(), sign = off >= 0 ? "+" : "-", a = Math.abs(off);
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes()) + ":00" +
      sign + p(Math.floor(a / 60)) + ":" + p(a % 60);
  }
  function notifyPayload(t, at, appUrl) {
    return { title: t.firstStep ? t.title + "：" + t.firstStep : t.title, at: isoLocal(at), url: appUrl };
  }
  function shortcutUrl(payload) {
    return "shortcuts://run-shortcut?name=" + encodeURIComponent("すぐ始める通知") + "&input=text&text=" + encodeURIComponent(JSON.stringify(payload));
  }

  // 声の合言葉（R-17）：「〜まで」の語から締め切り（その日の 23:59）。読めなければ null
  const WEEK = "日月火水木金土";
  function dueFromWord(word, now) {
    const w = String(word || "").replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
    const base = new Date(now);
    const at = (y, m, d) => new Date(y, m, d, 23, 59).getTime();
    const today = at(base.getFullYear(), base.getMonth(), base.getDate());
    const plus = n => at(base.getFullYear(), base.getMonth(), base.getDate() + n);
    if (w === "今日") return today;
    if (w === "明日") return plus(1);
    if (w === "あさって" || w === "明後日") return plus(2);
    let m = w.match(/^([日月火水木金土])(曜日?)?$/);
    if (m) return plus((WEEK.indexOf(m[1]) - base.getDay() + 7) % 7);
    m = w.match(/^(\d{1,2})月(\d{1,2})日$/);
    if (m) {
      const mo = Number(m[1]) - 1, d = Number(m[2]);
      if (mo > 11 || d < 1 || d > 31) return null;
      let y = base.getFullYear();
      if (at(y, mo, d) < today) y++;
      return new Date(at(y, mo, d)).getDate() === d ? at(y, mo, d) : null;
    }
    m = w.match(/^(\d{1,2})日$/);
    if (m) {
      const d = Number(m[1]);
      if (d < 1 || d > 31) return null;
      let mo = base.getMonth();
      if (at(base.getFullYear(), mo, d) < today) mo++;
      const t = at(base.getFullYear(), mo, d);
      return new Date(t).getDate() === d ? t : null;
    }
    return null;
  }
  // 声で入れた文を、課題名・一手（「まず〜」）・締め切り（「〜まで」）に分ける
  // 空白なしの音声入力でも読めるように、合言葉の前後に空白を入れてから分ける（1文字の曜日「金まで」は空白で区切られたときだけ）
  const DUE_IN = /([0-9０-９]{1,2}月[0-9０-９]{1,2}日|[0-9０-９]{1,2}日|今日|明日|あさって|明後日|[日月火水木金土]曜日?)まで/g;
  function parseVoice(text, now) {
    const spaced = String(text || "").replace(DUE_IN, " $1まで ").replace(/まず(は|、)?/, " まず");
    const words = spaced.split(/[\s\u3000、。，．,]+/).filter(Boolean);
    let dueIdx = -1, deadline = null;
    words.forEach((w, i) => {
      if (w.length > 2 && w.endsWith("まで")) {
        const d = dueFromWord(w.slice(0, -2), now);
        if (d != null) { dueIdx = i; deadline = d; }
      }
    });
    const rest = [];
    let step = null;
    for (let i = 0; i < words.length; i++) {
      if (i === dueIdx) continue;
      const w = words[i];
      if (step === null && w.startsWith("まず") && w.length > 2) {
        const parts = [w.slice(2)];
        while (i + 1 < words.length && i + 1 !== dueIdx) parts.push(words[++i]);
        step = parts.join(" ");
        continue;
      }
      rest.push(w);
    }
    // 「まず〜」が先頭で課題名が残らないときは、「まず」のすぐ後の1語だけを一手にする
    if (!rest.length && step && step.includes(" ")) {
      const [first, ...others] = step.split(" ");
      step = first; rest.push(...others);
    }
    const title = rest.join(" ");
    if (!title) return { title: normTitle(text), firstStep: null, deadline: null };
    return { title, firstStep: step, deadline };
  }

  // まだ始めていない同じ名前の課題（いくつかあれば、先に放り込んだほう）
  function findWaitingSame(tasks, title) {
    const key = normTitle(title);
    const same = tasks.filter(t => isWaiting(t) && normTitle(t.title) === key)
      .sort((a, b) => (a.yaranakyaAt || 0) - (b.yaranakyaAt || 0));
    return same[0] || null;
  }

  // URLの入口：?add=課題名&link=URL（ショートカットや Siri から放り込む）
  function readAddParams(search) {
    const q = new URLSearchParams(search || "");
    const title = normTitle(q.get("add"));
    if (!title) return null;
    const link = q.get("link");
    return { title, link: isValidLink(link) ? link.trim() : null };
  }

  // URLの入口：?now=課題名&link=URL（ショートカットや Siri から「今やる」）
  function readNowParams(search) {
    const q = new URLSearchParams(search || "");
    const title = normTitle(q.get("now"));
    if (!title) return null;
    const link = q.get("link");
    return { title, link: isValidLink(link) ? link.trim() : null };
  }

  // 同じ課題名（番号違いを含む）の前回のリンクと一手：それぞれ空でない一番新しいもの
  function previousFor(tasks, title) {
    const key = baseName(title || "");
    const same = tasks.filter(t => t.title && baseName(t.title) === key).sort((a, b) => (b.yaranakyaAt || 0) - (a.yaranakyaAt || 0));
    const pick = f => { const t = same.find(x => x[f]); return t ? t[f] : null; };
    return { link: pick("link"), firstStep: pick("firstStep") };
  }

  // 「始めた？」で確定：まだ始めていないときだけ、リンクを開いた時刻を着手時刻にする
  function confirmStart(task, at) {
    if (task.pausedAt) return resumeTask(task);
    return task.chakushuAt ? task : { ...task, chakushuAt: at };
  }

  // 記録の書き出し・読み込み（Safari → ホーム画面への引っ越しと、バックアップ）
  const MAX_TEMPLATES = 10;
  function exportData({ tasks, stepTemplates, hiddenRoutines }) {
    return JSON.stringify({ app: "doitnow", version: 1, exportedAt: Date.now(), tasks, stepTemplates, hiddenRoutines });
  }
  // 形が違えば Error("invalid")。今ある課題は上書きせず、足りない課題だけ足す
  function importData(text, current) {
    let d;
    try { d = JSON.parse(text); } catch (e) { throw new Error("invalid"); }
    const TIMES = ["yaranakyaAt", "startableAt", "chakushuAt", "completedAt", "deadline", "lookedAt", "pausedAt"];
    const okTask = t => t && typeof t === "object" && typeof t.id === "string" && t.id && typeof t.title === "string" && t.title &&
      TIMES.every(f => t[f] == null || Number.isFinite(t[f]));
    if (!d || d.app !== "doitnow" || !Array.isArray(d.tasks) || !d.tasks.every(okTask)) throw new Error("invalid");
    const have = new Set(current.tasks.map(t => t.id));
    // リンクは http/https のものだけ残す（それ以外は捨てる）
    const fresh = d.tasks.filter(t => !have.has(t.id)).map(t => ({ ...t, link: isValidLink(t.link) ? t.link.trim() : null }));
    const strings = a => (Array.isArray(a) ? a : []).filter(x => typeof x === "string" && x);
    const union = (a, b) => [...new Set([...strings(a), ...strings(b)])];
    return {
      tasks: [...current.tasks, ...fresh],
      stepTemplates: union(current.stepTemplates, d.stepTemplates).slice(0, MAX_TEMPLATES),
      hiddenRoutines: union(current.hiddenRoutines, d.hiddenRoutines),
      added: fresh.length,
    };
  }

  // 書き出しを勧めるか：課題があり、最後の書き出しから7日以上（書き出し前なら7日以上前の課題がある）
  const BACKUP_EVERY = 7 * 86400000;
  function needsBackup(tasks, lastExportAt, now) {
    if (!tasks || !tasks.length) return false;
    const last = Number(lastExportAt);
    if (lastExportAt != null && Number.isFinite(last)) return now - last >= BACKUP_EVERY;
    return tasks.some(t => Number.isFinite(t.yaranakyaAt) && now - t.yaranakyaAt >= BACKUP_EVERY);
  }

  // 残っている課題をメモに貼れる形にする：1行1件「・課題名（締切 月/日）」
  function listText(tasks) {
    return (tasks || []).map(t => {
      if (!Number.isFinite(t.deadline)) return "・" + t.title;
      const d = new Date(t.deadline);
      return "・" + t.title + "（締切 " + (d.getMonth() + 1) + "/" + d.getDate() + "）";
    }).join("\n");
  }

  const Doit = { listText, needsBackup, exportData, importData, confirmStart, previousFor, readAddParams, readNowParams, normTitle, isCancelWord, findWaitingSame, dueFromWord, parseVoice, nextAtTime, isoLocal, notifyPayload, shortcutUrl, isWaiting, isDoing, pauseTask, resumeTask, resumeChoices, parseBulk, isValidLink, makeTask, storageKey, baseName, nextTitle, numOf, routines, startOf, byPriority, waitingSorted, pickNext, dayKey, computeStats };
  if (typeof module !== "undefined" && module.exports) module.exports = Doit;
  else root.Doit = Doit;
})(typeof window !== "undefined" ? window : this);
