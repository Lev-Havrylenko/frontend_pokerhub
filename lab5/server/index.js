import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;
app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: true
  })
);
app.use(express.json({ limit: "2mb" }));

// РОБОТА З ФАЙЛОВОЮ СИСТЕМО
const DATA_DIR = path.join(__dirname, "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const FILES = {
  users: path.join(DATA_DIR, "users.json"),
  rooms: path.join(DATA_DIR, "rooms.json"),
  chat: path.join(DATA_DIR, "chat.json"),
  reports: path.join(DATA_DIR, "reports.json")
};

// Криптографічне хешування пароля
function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

function verifyPassword(password, storedHash) {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(key, "hex"), Buffer.from(derivedKey, "hex"));
}

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), "utf-8");
      return fallback;
    }
    return JSON.parse(fs.readFileSync(filePath, "utf-8"));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

const INITIAL_USERS = {
  player: {
    id: "#1001",
    username: "player",
    passwordHash: hashPassword("123456"),
    role: "user",
    balance: 3000,
    rp: 240,
    wins: 4,
    avatar: "",
    banned: false
  },
  admin: {
    id: "#0001",
    username: "admin",
    passwordHash: hashPassword("admin123"),
    role: "admin",
    balance: 25000,
    rp: 1850,
    wins: 42,
    avatar: "",
    banned: false
  }
};

const INITIAL_CHAT = [
  {
    id: 1,
    type: "system",
    author: "Сервер",
    text: "Історію чату завантажено з файлової системи сервера (data/chat.json).",
    time: "00:00"
  }
];

readJson(FILES.users, INITIAL_USERS);
readJson(FILES.rooms, []);
readJson(FILES.chat, INITIAL_CHAT);
readJson(FILES.reports, []);

function parseCookies(req) {
  const header = req.headers.cookie || "";
  return header.split(";").reduce((acc, part) => {
    const [k, ...v] = part.trim().split("=");
    if (k) acc[k] = decodeURIComponent(v.join("="));
    return acc;
  }, {});
}

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

function sanitizeUsersMap(usersMap) {
  const result = {};
  for (const [k, u] of Object.entries(usersMap)) {
    result[k] = sanitizeUser(u);
  }
  return result;
}

//ДИНАмІка (ЧАС ДОБИ + COOKIES)
app.get("/api/theme-state", (req, res) => {
  const cookies = parseCookies(req);
  const serverHour = new Date().getHours();
  const isNightByClock = serverHour >= 21 || serverHour < 6;

  // Користувач може перевизначити тему через cookie або покластися на час сервера
  const mode = cookies.pokerhub_theme || (isNightByClock ? "night" : "day");
  const serverTimeFormatted = new Date().toLocaleTimeString("uk-UA", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });

  res.json({
    mode,
    source: cookies.pokerhub_theme ? "cookie" : "server_clock",
    serverTime: serverTimeFormatted,
    bannerTitle:
      mode === "night"
        ? "Нічний режим PokerHub (21:00–06:00): глибока темна палітра"
        : "Денний режим PokerHub: підвищений контраст інтерфейсу",
    bonusMultiplier: mode === "night" ? 1.25 : 1.0
  });
});

app.post("/api/theme-cookie", (req, res) => {
  const { mode } = req.body; // "night" | "day" | "auto"
  if (mode === "auto") {
    res.clearCookie("pokerhub_theme");
  } else if (mode === "night" || mode === "day") {
    res.cookie("pokerhub_theme", mode, { maxAge: 7 * 24 * 3600 * 1000, httpOnly: false });
  }
  res.json({ ok: true });
});

//РЕЄСТРАЦІЯ, АВТОРИЗАЦІЯ ТА КОРИСТУВАЧІ
app.get("/api/session", (req, res) => {
  const cookies = parseCookies(req);
  const users = readJson(FILES.users, INITIAL_USERS);
  const username = cookies.pokerhub_user || "";
  const currentUser = username && users[username] && !users[username].banned ? sanitizeUser(users[username]) : null;

  res.json({
    currentUser,
    users: sanitizeUsersMap(users)
  });
});

app.post("/api/register", (req, res) => {
  const { username, password } = req.body;
  const cleanLogin = String(username || "").trim();
  const cleanPass = String(password || "");

  if (cleanLogin.length < 3 || cleanPass.length < 6) {
    return res.status(400).json({
      ok: false,
      message: "Логін має містити від 3 символів, а пароль — від 6 символів."
    });
  }

  const users = readJson(FILES.users, INITIAL_USERS);
  if (users[cleanLogin]) {
    return res.status(409).json({
      ok: false,
      message: "Такий логін уже зайнятий на сервері."
    });
  }

  const randomId = "#" + Math.floor(1002 + Math.random() * 8990);
  const newUser = {
    id: randomId,
    username: cleanLogin,
    passwordHash: hashPassword(cleanPass),
    role: "user",
    balance: 3000,
    rp: 0,
    wins: 0,
    avatar: "",
    banned: false
  };

  users[cleanLogin] = newUser;
  writeJson(FILES.users, users);

  res.cookie("pokerhub_user", cleanLogin, { maxAge: 24 * 3600 * 1000, httpOnly: false });
  res.json({
    ok: true,
    message: `Профіль ${cleanLogin} (${randomId}) збережено на сервері (пароль зашифровано).`,
    user: sanitizeUser(newUser),
    users: sanitizeUsersMap(users)
  });
});

app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  const cleanLogin = String(username || "").trim();
  const cleanPass = String(password || "");

  const users = readJson(FILES.users, INITIAL_USERS);
  const target = users[cleanLogin];

  if (!target) {
    return res.status(404).json({ ok: false, message: "Користувача не знайдено на сервері." });
  }
  if (!verifyPassword(cleanPass, target.passwordHash)) {
    return res.status(401).json({ ok: false, message: "Невірний пароль!" });
  }
  if (target.banned) {
    return res.status(403).json({ ok: false, message: "Ваш акаунт заблоковано адміністратором!" });
  }

  res.cookie("pokerhub_user", cleanLogin, { maxAge: 24 * 3600 * 1000, httpOnly: false });
  res.json({
    ok: true,
    message: `Успішна серверна авторизація! Вітаємо, ${cleanLogin}.`,
    user: sanitizeUser(target),
    users: sanitizeUsersMap(users)
  });
});

app.post("/api/logout", (req, res) => {
  res.clearCookie("pokerhub_user");
  res.json({ ok: true });
});

app.post("/api/users/bonus", (req, res) => {
  const { username, amount } = req.body;
  const users = readJson(FILES.users, INITIAL_USERS);
  if (!users[username]) return res.status(404).json({ ok: false });

  users[username].balance += Number(amount || 1500);
  writeJson(FILES.users, users);
  res.json({ ok: true, user: sanitizeUser(users[username]), users: sanitizeUsersMap(users) });
});

app.post("/api/users/balance-sync", (req, res) => {
  const { username, delta } = req.body;
  const users = readJson(FILES.users, INITIAL_USERS);
  if (!users[username]) return res.status(404).json({ ok: false });

  users[username].balance = Math.max(0, users[username].balance + Number(delta || 0));
  writeJson(FILES.users, users);
  res.json({ ok: true, user: sanitizeUser(users[username]), users: sanitizeUsersMap(users) });
});

app.post("/api/users/avatar", (req, res) => {
  const { username, avatar } = req.body;
  const users = readJson(FILES.users, INITIAL_USERS);
  if (!users[username]) return res.status(404).json({ ok: false });

  users[username].avatar = avatar;
  writeJson(FILES.users, users);
  res.json({ ok: true, user: sanitizeUser(users[username]), users: sanitizeUsersMap(users) });
});

//КІМНАТИ (GET З СЕРВЕРНОЮ ФІЛЬТРАЦІЄЮ ТА POST) 
const BLIND_GROUPS = {
  "10/20": "low",
  "50/100": "mid",
  "250/500": "high"
};

app.get("/api/rooms", (req, res) => {
  const blindFilter = req.query.blind || "all";
  const allRooms = readJson(FILES.rooms, []);
  const filtered =
    blindFilter === "all"
      ? allRooms
      : allRooms.filter((r) => (BLIND_GROUPS[r.blinds] || "mid") === blindFilter);

  res.json({ rooms: filtered, totalCount: allRooms.length });
});

app.post("/api/rooms", (req, res) => {
  const room = req.body;
  const rooms = readJson(FILES.rooms, []);
  rooms.unshift(room);
  writeJson(FILES.rooms, rooms);
  res.json({ ok: true, rooms });
});

app.delete("/api/rooms/:id", (req, res) => {
  const roomId = Number(req.params.id);
  const rooms = readJson(FILES.rooms, []).filter((r) => r.id !== roomId);
  writeJson(FILES.rooms, rooms);
  res.json({ ok: true, rooms });
});

//ЧАТ З ФАЙЛУ ТА ПАГІНАЦІЄЮ (GET ?page=&limit= ТА POST)
app.get("/api/chat", (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.max(1, Number(req.query.limit) || 5);
  const allMessages = readJson(FILES.chat, INITIAL_CHAT);

  const totalMessages = allMessages.length;
  const totalPages = Math.max(1, Math.ceil(totalMessages / limit));
  const safePage = Math.min(page, totalPages);

  const endIdx = totalMessages - (safePage - 1) * limit;
  const startIdx = Math.max(0, endIdx - limit);
  const slice = allMessages.slice(startIdx, endIdx);

  res.json({
    messages: slice,
    page: safePage,
    totalPages,
    totalMessages
  });
});

app.post("/api/chat", (req, res) => {
  const { author, text, type = "user" } = req.body;
  const chat = readJson(FILES.chat, INITIAL_CHAT);
  const newMsg = {
    id: Date.now() + Math.floor(Math.random() * 100),
    type,
    author,
    text: String(text || "").trim(),
    time: new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" })
  };
  chat.push(newMsg);
  writeJson(FILES.chat, chat);
  res.json({ ok: true, message: newMsg });
});

//СКАРГИ ТА АДМІН-ПАНЕЛЬ
app.get("/api/reports", (req, res) => {
  res.json({ reports: readJson(FILES.reports, []) });
});

app.post("/api/reports", (req, res) => {
  const reports = readJson(FILES.reports, []);
  reports.unshift(req.body);
  writeJson(FILES.reports, reports);
  res.json({ ok: true, reports });
});

app.post("/api/admin/grant", (req, res) => {
  const { query, amount } = req.body;
  const users = readJson(FILES.users, INITIAL_USERS);
  const normalizedId = query.startsWith("#") ? query : `#${query}`;
  const target = Object.values(users).find(
    (u) => u.id === query || u.id === normalizedId || u.username.toLowerCase() === query.toLowerCase()
  );

  if (!target) {
    return res.status(404).json({ ok: false, message: `Гравця "${query}" не знайдено.` });
  }

  users[target.username].balance += Number(amount);
  writeJson(FILES.users, users);
  res.json({
    ok: true,
    message: `Нараховано +${amount} фішок гравцю ${target.username} (${target.id}).`,
    users: sanitizeUsersMap(users)
  });
});

app.post("/api/admin/ban", (req, res) => {
  const { reportId, author } = req.body;
  const cleanName = String(author || "").replace(/\s*\(.*\)$/, "").trim();
  const users = readJson(FILES.users, INITIAL_USERS);

  if (users[cleanName] && users[cleanName].role !== "admin") {
    users[cleanName].banned = true;
    writeJson(FILES.users, users);
  }

  const reports = readJson(FILES.reports, []).filter((r) => r.id !== reportId);
  writeJson(FILES.reports, reports);

  res.json({ ok: true, users: sanitizeUsersMap(users), reports });
});

app.post("/api/admin/unban", (req, res) => {
  const { username } = req.body;
  const users = readJson(FILES.users, INITIAL_USERS);
  if (users[username]) {
    users[username].banned = false;
    writeJson(FILES.users, users);
  }
  res.json({ ok: true, users: sanitizeUsersMap(users) });
});

app.delete("/api/reports/:id", (req, res) => {
  const reportId = Number(req.params.id);
  const reports = readJson(FILES.reports, []).filter((r) => r.id !== reportId);
  writeJson(FILES.reports, reports);
  res.json({ ok: true, reports });
});

app.listen(PORT, () => {
  console.log(`PokerHub Backend API запущено: http://localhost:${PORT}`);
});