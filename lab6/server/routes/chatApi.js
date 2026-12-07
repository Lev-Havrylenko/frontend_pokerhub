import express from "express";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function createChatRouter({ readJson, writeJson, files, initialChat }) {
  const router = express.Router();

  // GET /api/chat/html?page=1&limit=4 — повертає згенерований сервером HTML-фрагмент!
  router.get("/html", (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 4);
    const allMessages = readJson(files.chat, initialChat);

    const totalPages = Math.max(1, Math.ceil(allMessages.length / limit));
    const safePage = Math.min(page, totalPages);
    const endIdx = allMessages.length - (safePage - 1) * limit;
    const startIdx = Math.max(0, endIdx - limit);
    const slice = allMessages.slice(startIdx, endIdx);

    const htmlFragment = slice
      .map((msg) => {
        if (msg.type === "system") {
          return `<div class="chat-msg system-msg"><strong>${escapeHtml(msg.author)}:</strong> ${escapeHtml(msg.text)}</div>`;
        }
        return `<div class="chat-msg user-msg">
          <div class="msg-meta">
            <span class="msg-author">${escapeHtml(msg.author)} (${escapeHtml(msg.time || "")}):</span>
          </div>
          <p>${escapeHtml(msg.text)}</p>
        </div>`;
      })
      .join("\n");

    res.set("X-Total-Pages", String(totalPages));
    res.set("X-Current-Page", String(safePage));
    res.set("X-Total-Count", String(allMessages.length));
    res.set("Access-Control-Expose-Headers", "X-Total-Pages, X-Current-Page, X-Total-Count");
    res.type("text/html").send(htmlFragment);
  });

  // POST /api/chat — додавання повідомлення у файл
  router.post("/", (req, res) => {
    const { author, text, type = "user" } = req.body;
    const chat = readJson(files.chat, initialChat);
    const newMsg = {
      id: Date.now() + Math.floor(Math.random() * 100),
      type,
      author,
      text: String(text || "").trim(),
      time: new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" })
    };
    chat.push(newMsg);
    writeJson(files.chat, chat);
    res.json({ ok: true, message: newMsg });
  });

  return router;
}