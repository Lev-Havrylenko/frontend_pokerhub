import express from "express";

export default function createStatsRouter({ readJson, files }) {
  const router = express.Router();

  // GET /api/stats/summary.txt — текстовий звіт (text/plain)
  router.get("/summary.txt", (req, res) => {
    const users = Object.values(readJson(files.users, {}));
    const rooms = readJson(files.rooms, []);
    const activePlayers = rooms.reduce((sum, r) => sum + (r.players ? r.players.length : 0), 0);

    const textReport = [
      `PokerHub Server Status [${new Date().toLocaleTimeString("uk-UA")}]`,
      `Зареєстровано гравців: ${users.length}`,
      `Активних столів: ${rooms.length}`,
      `Гравців за столами онлайн: ${activePlayers}`
    ].join(" | ");

    res.type("text/plain").send(textReport);
  });

  // GET /api/stats/leaderboard.xml — XML-вивантаження рейтингу (application/xml)
  router.get("/leaderboard.xml", (req, res) => {
    const users = Object.values(readJson(files.users, {})).sort((a, b) => b.rp - a.rp);
    const xmlItems = users
      .map(
        (u) =>
          `  <player id="${u.id}"><username>${u.username}</username><rp>${u.rp}</rp><balance>${u.balance}</balance></player>`
      )
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<leaderboard>\n${xmlItems}\n</leaderboard>`;
    res.type("application/xml").send(xml);
  });

  return router;
}