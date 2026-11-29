// ===== 共用：點數系統（index / rewards / quiz 三頁共用）=====
// 所有資料存在瀏覽器 localStorage；key 沿用舊版 points / rewardDate / rewardCount，舊點數不會遺失

// ---- 集點規則（要改點數只改這裡）----
const RULES = {
    RECORD: { points: 5, dailyLimit: 3 },        // 加入本餐紀錄
    PHOTO_CHECK: { points: 2, dailyLimit: 3 },   // 附標示原圖，且勾選「已對照原圖核對」
    GOAL: { points: 10 },                        // 第一次設定餐次目標（一次性）
    STREAK: { days: 7, points: 30 },             // 每連續記錄滿 7 天
    QUIZ: { points: 2 }                          // 標示判讀測驗：每題第一次答對
};

// ---- 兌換商品（示意，組內可自行調整）----
const REWARDS = [
    { id: "egg", icon: "🥚", name: "茶葉蛋", cost: 500 },
    { id: "tea", icon: "🍵", name: "無糖茶飲兌換券", cost: 800 },
    { id: "spoon", icon: "🥄", name: "計量杯匙組", cost: 1500 },
    { id: "scale", icon: "⚖️", name: "料理用電子秤", cost: 3000 }
];

// ---- 小工具 ----
function dateString(d) {
    // 回傳 YYYY-MM-DD（用本地時間，不用 toISOString 以免時區跑掉）
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
}
function getToday() { return dateString(new Date()); }
function getYesterday() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return dateString(d);
}

function loadNum(key) { return Number(localStorage.getItem(key)) || 0; }
function loadJSON(key, fallback) {
    try {
        const v = JSON.parse(localStorage.getItem(key));
        return v === null || v === undefined ? fallback : v;
    } catch (e) {
        return fallback;
    }
}
function saveJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

// ---- 點數增減 + 寫入點數紀錄 ----
function getPoints() { return loadNum("points"); }

function changePoints(delta, desc) {
    const pts = getPoints() + delta;
    localStorage.setItem("points", pts);

    const log = loadJSON("pointLog", []);
    log.unshift({ time: new Date().toLocaleString("zh-TW", { hour12: false }), desc: desc, change: delta });
    saveJSON("pointLog", log.slice(0, 200));   // 最多留 200 筆

    refreshNavPoints();
    return pts;
}

// ---- 每日次數（換日自動歸零）----
// name = "reward"（加入紀錄，沿用舊版 key）或 "photo"（附原圖核對）
function getDailyCount(name) {
    if (localStorage.getItem(name + "Date") !== getToday()) return 0;
    return loadNum(name + "Count");
}
function addDailyCount(name) {
    const c = getDailyCount(name) + 1;
    localStorage.setItem(name + "Date", getToday());
    localStorage.setItem(name + "Count", c);
    return c;
}

// ---- 連續記錄天數 ----
function getStreak() {
    const s = loadJSON("streak", { lastDate: "", days: 0 });
    // 若最後記錄日不是今天也不是昨天，表示已中斷
    if (s.lastDate !== getToday() && s.lastDate !== getYesterday()) return 0;
    return s.days;
}

// ---- 加入本餐紀錄時呼叫：回傳要顯示的訊息陣列 ----
function awardForRecord(withCheckedPhoto) {
    const msgs = [];

    // 1. 加入紀錄 +5（每日 3 次）
    if (getDailyCount("reward") < RULES.RECORD.dailyLimit) {
        const n = addDailyCount("reward");
        changePoints(RULES.RECORD.points, "加入本餐紀錄");
        msgs.push("加入紀錄 +" + RULES.RECORD.points + " 點（今日 " + n + "／" + RULES.RECORD.dailyLimit + " 次）");
    } else {
        msgs.push("今日「加入紀錄」集點已達 " + RULES.RECORD.dailyLimit + " 次上限");
    }

    // 2. 附原圖並核對 +2（每日 3 次）
    if (withCheckedPhoto) {
        if (getDailyCount("photo") < RULES.PHOTO_CHECK.dailyLimit) {
            const n = addDailyCount("photo");
            changePoints(RULES.PHOTO_CHECK.points, "附標示原圖並核對");
            msgs.push("附原圖核對 +" + RULES.PHOTO_CHECK.points + " 點（今日 " + n + "／" + RULES.PHOTO_CHECK.dailyLimit + " 次）");
        } else {
            msgs.push("今日「附原圖核對」集點已達上限");
        }
    }

    // 3. 連續記錄：今天第一次記錄時更新天數，每滿 7 天 +30
    const s = loadJSON("streak", { lastDate: "", days: 0 });
    const today = getToday();
    if (s.lastDate !== today) {
        s.days = s.lastDate === getYesterday() ? s.days + 1 : 1;
        s.lastDate = today;
        saveJSON("streak", s);
        if (s.days % RULES.STREAK.days === 0) {
            changePoints(RULES.STREAK.points, "連續記錄 " + s.days + " 天");
            msgs.push("🎉 連續記錄 " + s.days + " 天 +" + RULES.STREAK.points + " 點");
        }
    }
    return msgs;
}

// ---- 第一次設定餐次目標（一次性）----
function awardForGoal() {
    if (localStorage.getItem("goalBonus") === "1") return null;
    localStorage.setItem("goalBonus", "1");
    changePoints(RULES.GOAL.points, "第一次設定餐次目標");
    return "第一次設定餐次目標 +" + RULES.GOAL.points + " 點";
}

// ---- 測驗：每題第一次答對給點 ----
function awardForQuiz(questionIds) {
    const done = loadJSON("quizDone", []);
    const newly = questionIds.filter(function (id) { return done.indexOf(id) === -1; });
    if (newly.length === 0) return 0;
    saveJSON("quizDone", done.concat(newly));
    const pts = newly.length * RULES.QUIZ.points;
    changePoints(pts, "標示判讀測驗：新答對 " + newly.length + " 題");
    return pts;
}

// ---- 導覽列右上角的點數 ----
function refreshNavPoints() {
    const el = document.getElementById("navPoints");
    if (el) el.textContent = getPoints();
}
document.addEventListener("DOMContentLoaded", refreshNavPoints);
