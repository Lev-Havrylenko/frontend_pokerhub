import express from "express";

const DECK_RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const DECK_SUITS = [
  { sym: "♠", red: false },
  { sym: "♣", red: false },
  { sym: "♥", red: true },
  { sym: "♦", red: true }
];

function drawRandomCards(count) {
  const deck = [];
  for (let i = 0; i < DECK_RANKS.length; i++) {
    for (const s of DECK_SUITS) {
      deck.push({ label: `${DECK_RANKS[i]}${s.sym}`, red: s.red, value: i + 2, suit: s.sym });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, count);
}

// Оцінювач комбінації з 7 карт (2 кишенькові + 5 на столі)
function evaluate7Cards(cards) {
  const values = cards.map((c) => c.value).sort((a, b) => b - a);
  const rankCounts = {};
  const suitGroups = {};

  for (const c of cards) {
    rankCounts[c.value] = (rankCounts[c.value] || 0) + 1;
    if (!suitGroups[c.suit]) suitGroups[c.suit] = [];
    suitGroups[c.suit].push(c.value);
  }

  const getStraightHigh = (vals) => {
    const uniq = [...new Set(vals)].sort((a, b) => b - a);
    if (uniq.includes(14)) uniq.push(1);
    let streak = 1;
    for (let i = 0; i < uniq.length - 1; i++) {
      if (uniq[i] - uniq[i + 1] === 1) {
        streak++;
        if (streak >= 5) return uniq[i - 3];
      } else {
        streak = 1;
      }
    }
    return 0;
  };

  let flushVals = null;
  for (const s of Object.keys(suitGroups)) {
    if (suitGroups[s].length >= 5) {
      flushVals = suitGroups[s].sort((a, b) => b - a);
      break;
    }
  }

  if (flushVals) {
    const sfHigh = getStraightHigh(flushVals);
    if (sfHigh === 14) return { rank: 10, name: "Роял-флеш", tie: [14] };
    if (sfHigh > 0) return { rank: 9, name: "Стріт-флеш", tie: [sfHigh] };
  }

  const groups = Object.entries(rankCounts)
    .map(([v, cnt]) => ({ val: Number(v), cnt }))
    .sort((a, b) => b.cnt - a.cnt || b.val - a.val);

  if (groups[0]?.cnt === 4) {
    return { rank: 8, name: "Каре", tie: [groups[0].val, groups[1]?.val || 0] };
  }
  if (groups[0]?.cnt === 3 && groups[1]?.cnt >= 2) {
    return { rank: 7, name: "Фул-хаус", tie: [groups[0].val, groups[1].val] };
  }
  if (flushVals) {
    return { rank: 6, name: "Флеш", tie: flushVals.slice(0, 5) };
  }
  const straightHigh = getStraightHigh(values);
  if (straightHigh > 0) {
    return { rank: 5, name: "Стріт", tie: [straightHigh] };
  }
  if (groups[0]?.cnt === 3) {
    return { rank: 4, name: "Сет", tie: [groups[0].val, groups[1]?.val || 0, groups[2]?.val || 0] };
  }
  if (groups[0]?.cnt === 2 && groups[1]?.cnt === 2) {
    return { rank: 3, name: "Дві пари", tie: [groups[0].val, groups[1].val, groups[2]?.val || 0] };
  }
  if (groups[0]?.cnt === 2) {
    return { rank: 2, name: "Одна пара", tie: [groups[0].val, ...groups.slice(1, 4).map((g) => g.val)] };
  }
  return { rank: 1, name: "Старша карта", tie: values.slice(0, 5) };
}

function compareHands(a, b) {
  if (a.rank !== b.rank) return a.rank - b.rank;
  for (let i = 0; i < Math.max(a.tie.length, b.tie.length); i++) {
    const diff = (a.tie[i] || 0) - (b.tie[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function findNextActivePlayerIndex(players, fromIdx) {
  const n = players.length;
  for (let step = 1; step <= n; step++) {
    const idx = (fromIdx + step) % n;
    if (!players[idx].folded && players[idx].stack > 0) {
      return idx;
    }
  }
  return 0;
}

function finishHandWithShowdown(room, activePlayers) {
  room.board = room.fullBoard.slice(0, 5);
  const evaluated = activePlayers.map((p) => ({
    player: p,
    hand: evaluate7Cards([...(p.cards || []), ...room.board])
  }));
  evaluated.sort((a, b) => compareHands(b.hand, a.hand));

  const winner = evaluated[0];
  const loser = evaluated[1];
  const wonPot = room.pot || 0;
  winner.player.stack += wonPot;
  room.pot = 0;
  room.stage = "showdown";
  room.turnUsername = null;

  room.lastAction = loser
    ? `Переміг ${winner.player.username} (${winner.hand.name}) проти ${loser.player.username} (${loser.hand.name}) +${wonPot} фішок!`
    : `Переміг ${winner.player.username} (${winner.hand.name}) +${wonPot} фішок!`;
}

function startNewHand(room) {
  const [sb, bb] = room.blinds.split("/").map(Number);
  const n = room.players.length;
  const dealt = drawRandomCards(n * 2 + 5);

  room.dealerIndex = ((room.dealerIndex ?? -1) + 1) % n;
  const sbIdx = room.dealerIndex;
  const bbIdx = (room.dealerIndex + 1) % n;

  let pot = 0;
  room.players.forEach((p, idx) => {
    p.cards = [dealt[idx * 2], dealt[idx * 2 + 1]];
    p.folded = false;
    p.actedThisStreet = false;
    p.streetBet = 0;

    if (idx === sbIdx) {
      const paid = Math.min(sb, p.stack);
      p.stack -= paid;
      p.streetBet = paid;
      pot += paid;
    } else if (idx === bbIdx) {
      const paid = Math.min(bb, p.stack);
      p.stack -= paid;
      p.streetBet = paid;
      pot += paid;
    }
  });

  room.fullBoard = dealt.slice(n * 2, n * 2 + 5);
  room.board = room.fullBoard.slice(0, 3);
  room.pot = pot;
  room.currentBet = bb;
  room.stage = "flop";

  // Першим ходить гравець після великого блайнда (у 1v1 це SB/Dealer)
  const firstTurnIdx = findNextActivePlayerIndex(room.players, bbIdx);
  room.turnUsername = room.players[firstTurnIdx].username;

  const sbName = room.players[sbIdx].username;
  const bbName = room.players[bbIdx].username;
  room.lastAction = `Блайнди: ${sbName} (${sb}), ${bbName} (${bb}). Хід: ${room.turnUsername}.`;
}

export default function createRoomsRouter({ readJson, writeJson, files }) {
  const router = express.Router();

  const BLIND_GROUPS = {
    "10/20": "low",
    "50/100": "mid",
    "250/500": "high"
  };

  router.get("/", (req, res) => {
    const blindFilter = req.query.blind || "all";
    const allRooms = readJson(files.rooms, []);
    const filtered =
      blindFilter === "all"
        ? allRooms
        : allRooms.filter((r) => (BLIND_GROUPS[r.blinds] || "mid") === blindFilter);

    res.json({ format: "json", rooms: filtered });
  });

  router.post("/", (req, res) => {
    const rooms = readJson(files.rooms, []);
    const newRoom = {
      ...req.body,
      players: [],
      pot: 0,
      board: [],
      fullBoard: [],
      currentBet: 0,
      dealerIndex: -1,
      turnUsername: null,
      stage: "waiting",
      lastAction: "Кімнату створено. Очікування гравців..."
    };
    rooms.unshift(newRoom);
    writeJson(files.rooms, rooms);
    res.json({ ok: true, room: newRoom, rooms });
  });

  router.get("/:id", (req, res) => {
    const roomId = Number(req.params.id);
    const rooms = readJson(files.rooms, []);
    const room = rooms.find((r) => r.id === roomId);
    if (!room) return res.status(404).json({ ok: false, message: "Кімнату не знайдено" });
    res.json({ ok: true, room });
  });

  router.post("/:id/join", (req, res) => {
    const roomId = Number(req.params.id);
    const { username, stack } = req.body;
    const rooms = readJson(files.rooms, []);
    const room = rooms.find((r) => r.id === roomId);

    if (!room) return res.status(404).json({ ok: false, message: "Кімнату не знайдено" });
    if (!Array.isArray(room.players)) room.players = [];

    const existing = room.players.find((p) => p.username === username);
    if (!existing) {
      if (room.players.length >= Number(room.maxPlayers)) {
        return res.status(400).json({ ok: false, message: "Усі місця за столом зайняті!" });
      }
      room.players.push({
        username,
        stack: Number(stack),
        cards: [],
        folded: false,
        actedThisStreet: false,
        streetBet: 0
      });
    }

    if (room.players.length >= 2 && room.stage === "waiting") {
      startNewHand(room);
    } else if (room.players.length < 2) {
      room.lastAction = `${username} за столом. Очікування 2-го гравця...`;
    }

    writeJson(files.rooms, rooms);
    res.json({ ok: true, room });
  });

  router.post("/:id/action", (req, res) => {
    const roomId = Number(req.params.id);
    const { username, action, amount } = req.body;
    const rooms = readJson(files.rooms, []);
    const room = rooms.find((r) => r.id === roomId);
    if (!room) return res.status(404).json({ ok: false });

    const playerIdx = (room.players || []).findIndex((p) => p.username === username);
    if (playerIdx === -1) return res.status(400).json({ ok: false });
    const player = room.players[playerIdx];

    const bigBlind = Number(room.blinds.split("/")[1]) || 20;

    if (action === "new_hand" && room.players.length >= 2) {
      startNewHand(room);
      writeJson(files.rooms, rooms);
      return res.json({ ok: true, room });
    }

    if (room.stage === "showdown" || room.stage === "waiting") {
      return res.json({ ok: true, room });
    }

    // Перевірка черги ходу
    if (room.turnUsername && room.turnUsername !== username) {
      return res.json({ ok: true, room });
    }

    if (action === "fold") {
      player.folded = true;
      const winner = room.players.find((p) => !p.folded) || room.players[0];
      const wonPot = room.pot || 0;
      winner.stack += wonPot;
      room.pot = 0;
      room.stage = "showdown";
      room.turnUsername = null;
      room.lastAction = `${username} скинув карти. Переміг ${winner.username} (+${wonPot} фішок)!`;
      writeJson(files.rooms, rooms);
      return res.json({ ok: true, room });
    }

    let actionText = "";
    if (action === "call") {
      const diff = Math.max(0, (room.currentBet || 0) - (player.streetBet || 0));
      const cost = Math.min(diff, player.stack);
      player.stack -= cost;
      player.streetBet = (player.streetBet || 0) + cost;
      room.pot = (room.pot || 0) + cost;
      player.actedThisStreet = true;
      actionText = cost === 0 ? `${username}: Check.` : `${username}: Call (${cost}).`;
    } else if (action === "raise") {
      const diff = Math.max(0, (room.currentBet || 0) - (player.streetBet || 0));
      const raiseExtra = Math.max(bigBlind, Number(amount) || bigBlind);
      const totalCost = Math.min(diff + raiseExtra, player.stack);
      player.stack -= totalCost;
      player.streetBet = (player.streetBet || 0) + totalCost;
      room.pot = (room.pot || 0) + totalCost;
      room.currentBet = player.streetBet;
      room.players.forEach((p) => {
        p.actedThisStreet = p.username === username;
      });
      actionText = `${username}: Raise до ${room.currentBet}.`;
    }

    const activePlayers = room.players.filter((p) => !p.folded);

    // Якщо у когось закінчилися фішки (All-in) і ставки зрівняні — одразу відкриваємо 5 карт
    const anyoneAllIn = activePlayers.some((p) => p.stack === 0);
    const betsMatched = activePlayers.every(
      (p) => p.streetBet === room.currentBet || p.stack === 0
    );
    const allActed = activePlayers.every(
      (p) => p.actedThisStreet && (p.streetBet === room.currentBet || p.stack === 0)
    );

    if (anyoneAllIn && betsMatched && activePlayers.length >= 2) {
      finishHandWithShowdown(room, activePlayers);
      writeJson(files.rooms, rooms);
      return res.json({ ok: true, room });
    }

    if (allActed) {
      activePlayers.forEach((p) => {
        p.actedThisStreet = false;
        p.streetBet = 0;
      });
      room.currentBet = 0;

      if (room.stage === "flop") {
        room.board = room.fullBoard.slice(0, 4);
        room.stage = "turn";
        const nextIdx = findNextActivePlayerIndex(room.players, room.dealerIndex);
        room.turnUsername = room.players[nextIdx].username;
        room.lastAction = `${actionText} Тьорн відкрито. Хід: ${room.turnUsername}.`;
      } else if (room.stage === "turn") {
        // Відкривається 5-та карта — і роздача одразу завершується без ставок
        finishHandWithShowdown(room, activePlayers);
      }
    } else {
      const nextIdx = findNextActivePlayerIndex(room.players, playerIdx);
      room.turnUsername = room.players[nextIdx].username;
      room.lastAction = `${actionText} Хід: ${room.turnUsername}.`;
    }

    writeJson(files.rooms, rooms);
    res.json({ ok: true, room });
  });

  router.post("/:id/leave", (req, res) => {
    const roomId = Number(req.params.id);
    const { username } = req.body;
    const rooms = readJson(files.rooms, []);
    const room = rooms.find((r) => r.id === roomId);

    if (room && Array.isArray(room.players)) {
      const leavingPlayer = room.players.find((p) => p.username === username);
      const remainingStack = leavingPlayer ? leavingPlayer.stack : 0;
      room.players = room.players.filter((p) => p.username !== username);

      if (room.players.length < 2) {
        room.stage = "waiting";
        room.board = [];
        room.fullBoard = [];
        room.pot = 0;
        room.currentBet = 0;
        room.turnUsername = null;
        room.players.forEach((p) => {
          p.cards = [];
        });
        room.lastAction = `${username} вийшов. Очікування гравців...`;
      } else {
        room.lastAction = `${username} покинув стіл.`;
      }

      writeJson(files.rooms, rooms);
      return res.json({ ok: true, remainingStack, room });
    }

    res.json({ ok: true, remainingStack: 0 });
  });

  router.delete("/:id", (req, res) => {
    const roomId = Number(req.params.id);
    const rooms = readJson(files.rooms, []).filter((r) => r.id !== roomId);
    writeJson(files.rooms, rooms);
    res.json({ ok: true, rooms });
  });

  return router;
}