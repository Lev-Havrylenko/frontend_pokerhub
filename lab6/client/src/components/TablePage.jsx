import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";

const API_URL = "http://localhost:3001/api";

export default function TablePage({ currentUser, onLeaveTable, onSendReport }) {
  const { roomId } = useParams();
  const [roomState, setRoomState] = useState(null);
  const [raiseAmount, setRaiseAmount] = useState(20);

  const [chatHtml, setChatHtml] = useState("");
  const [chatPage, setChatPage] = useState(1);
  const [totalChatPages, setTotalChatPages] = useState(1);
  const [totalChatCount, setTotalChatCount] = useState(0);
  const [chatText, setChatText] = useState("");

  const fetchRoomState = useCallback(async () => {
    if (!roomId) return;
    try {
      const res = await fetch(`${API_URL}/rooms/${roomId}`, { credentials: "include" });
      const data = await res.json();
      if (data.ok && data.room) {
        setRoomState(data.room);
      }
    } catch (err) {
      console.error(err);
    }
  }, [roomId]);

  const fetchChatHtmlFragment = useCallback(async (pageToLoad = 1) => {
    try {
      const res = await fetch(`${API_URL}/chat/html?page=${pageToLoad}&limit=4`, {
        credentials: "include"
      });
      const html = await res.text();
      setChatHtml(html);
      setChatPage(Number(res.headers.get("X-Current-Page")) || 1);
      setTotalChatPages(Number(res.headers.get("X-Total-Pages")) || 1);
      setTotalChatCount(Number(res.headers.get("X-Total-Count")) || 0);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    fetchRoomState();
    const interval = setInterval(fetchRoomState, 1200);
    return () => clearInterval(interval);
  }, [fetchRoomState]);

  useEffect(() => {
    fetchChatHtmlFragment(1);
  }, [fetchChatHtmlFragment]);

  const maxPlayers = roomState ? Number(roomState.maxPlayers) : 6;
  const roomTitle = roomState ? roomState.name : "Оберіть кімнату в Лобі";
  const roomBlinds = roomState ? roomState.blinds : "10/20";
  const bigBlind = Number(roomBlinds.split("/")[1]) || 20;

  const seatedPlayers = roomState?.players || [];
  const heroPlayer = currentUser
    ? seatedPlayers.find((p) => p.username === currentUser.username)
    : null;
  const opponents = seatedPlayers.filter((p) => p.username !== currentUser?.username);

  const isWaitingForOpponent = seatedPlayers.length < 2;
  const isShowdown = roomState?.stage === "showdown";
  const isMyTurn = Boolean(
    heroPlayer &&
    !isWaitingForOpponent &&
    !isShowdown &&
    (!roomState?.turnUsername || roomState.turnUsername === currentUser?.username)
  );

  const toCallAmount = heroPlayer
    ? Math.max(0, (roomState?.currentBet || 0) - (heroPlayer.streetBet || 0))
    : 0;

  const emptySeatsCount = Math.max(0, maxPlayers - seatedPlayers.length);

  const sendTableAction = async (action, amount = 0) => {
    if (!roomId || !currentUser) return;
    const res = await fetch(`${API_URL}/rooms/${roomId}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username: currentUser.username, action, amount })
    });
    const data = await res.json();
    if (data.ok && data.room) {
      setRoomState(data.room);
    }
  };

  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!chatText.trim() || (currentUser && currentUser.banned)) return;

    const authorName = currentUser ? currentUser.username : "Гість";
    await fetch(`${API_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ author: authorName, text: chatText.trim(), type: "user" })
    });
    setChatText("");
    fetchChatHtmlFragment(1);
  };

  const handleQuickReport = async () => {
    const target = opponents[0]?.username || "Гравець за столом";
    const reportObj = {
      id: Date.now(),
      author: target,
      text: `Скарга зі столу «${roomTitle}» від ${currentUser ? currentUser.username : "Гість"}`,
      time: new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" })
    };

    try {
      await fetch(`${API_URL}/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(reportObj)
      });
    } catch (err) {
      console.error(err);
    }

    if (onSendReport) {
      onSendReport(reportObj);
    }
    alert(`Скаргу на ${target} передано модератору.`);
  };

  return (
    <main className="container page-content">
      <div className="table-header-bar">
        <div>
          <h1>{roomTitle}</h1>
          <p className="room-meta">
            Texas Hold&apos;em &bull; Блайнди: <strong>{roomBlinds}</strong> &bull; Гравців за столом:{" "}
            <strong>{seatedPlayers.length} / {maxPlayers}</strong>
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onLeaveTable(roomId)}
        >
          &larr; Повернутися в лобі {heroPlayer ? `(забрати ${heroPlayer.stack.toLocaleString("uk-UA")} фішок)` : ""}
        </button>
      </div>

      <div className="table-workspace">
        <section className="poker-arena" aria-label="Ігровий покерний стіл">
          <div className="poker-felt">
            <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
              {opponents.map((opp) => (
                <div
                  key={opp.username}
                  className="player-tag"
                  style={{
                    borderColor: opp.folded ? "#ef5350" : "var(--gold)",
                    textAlign: "center"
                  }}
                >
                  <strong>
                    {opp.username} {opp.folded ? "(Fold)" : ""}
                  </strong>
                  <span>{opp.stack.toLocaleString("uk-UA")} фішок</span>
                  {opp.streetBet > 0 && (
                    <div style={{ fontSize: "0.75rem", color: "#93c5fd" }}>
                      Ставка: {opp.streetBet}
                    </div>
                  )}
                  {isShowdown && opp.cards?.length === 2 ? (
                    <div style={{ display: "flex", gap: "4px", justifyContent: "center", marginTop: "4px" }}>
                      {opp.cards.map((c, i) => (
                        <span
                          key={i}
                          style={{
                            background: "#fff",
                            color: c.red ? "#dc2626" : "#111827",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            fontWeight: 700,
                            fontSize: "0.8rem"
                          }}
                        >
                          {c.label}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: "0.75rem", color: "var(--gold)", marginTop: "4px" }}>
                      {opp.cards?.length ? "🂠 🂠 (У грі)" : "Очікує"}
                    </div>
                  )}
                </div>
              ))}

              {Array.from({ length: emptySeatsCount }).map((_, idx) => (
                <div
                  key={idx}
                  className="player-tag"
                  style={{
                    borderStyle: "dashed",
                    borderColor: "rgba(255, 255, 255, 0.35)",
                    opacity: 0.72,
                    textAlign: "center"
                  }}
                >
                  <strong style={{ color: "var(--text-muted)" }}>Вільне місце</strong>
                  <span>Очікування гравця...</span>
                </div>
              ))}
            </div>

            <div className="board-center">
              <div className="pot-display">
                Банк (Pot): <strong>{(roomState?.pot || 0).toLocaleString("uk-UA")} фішок</strong> &bull;{" "}
                <span style={{ color: "var(--gold)" }}>
                  {roomState?.lastAction || "Оберіть стіл у Лобі"}
                </span>
              </div>
              <div className="community-cards" aria-label="Загальні карти на столі">
                {[0, 1, 2, 3, 4].map((idx) => {
                  const card = roomState?.board?.[idx];
                  return card ? (
                    <div key={idx} className={`playing-card ${card.red ? "card-red" : ""}`}>
                      {card.label}
                    </div>
                  ) : (
                    <div key={idx} className="playing-card card-placeholder">?</div>
                  );
                })}
              </div>
            </div>

            <div className="seat seat-bottom-hero">
              <div className="hero-cards" aria-label="Ваші карти">
                {[0, 1].map((idx) => {
                  const card = heroPlayer?.cards?.[idx];
                  return card ? (
                    <div key={idx} className={`playing-card ${card.red ? "card-red" : ""}`}>
                      {card.label}
                    </div>
                  ) : (
                    <div key={idx} className="playing-card card-placeholder">?</div>
                  );
                })}
              </div>
              <div className="player-tag hero-tag">
                <strong>
                  {currentUser ? `${currentUser.username} (Ви)` : "Гість"}
                  {heroPlayer?.folded ? " [Fold]" : ""}
                </strong>
                <span>
                  {heroPlayer
                    ? `${heroPlayer.stack.toLocaleString("uk-UA")} фішок`
                    : "Сядьте за стіл через Лобі"}
                </span>
                {heroPlayer?.streetBet > 0 && (
                  <div style={{ fontSize: "0.75rem", color: "#93c5fd" }}>
                    Ваша ставка: {heroPlayer.streetBet}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="action-controls-bar" role="region" aria-label="Панель ставок">
            <div className="bet-slider-group">
              <label htmlFor="raise-range">
                {isWaitingForOpponent
                  ? "Очікування 2-го гравця"
                  : isShowdown
                  ? "Роздачу завершено"
                  : isMyTurn
                  ? `Ваш хід • Додати до ставки: ${Math.max(bigBlind, raiseAmount)}`
                  : `Очікування ходу: ${roomState?.turnUsername}`}
              </label>
              <input
                type="range"
                id="raise-range"
                min={bigBlind}
                max={Math.max(bigBlind, heroPlayer?.stack || bigBlind)}
                step={bigBlind}
                value={Math.max(bigBlind, raiseAmount)}
                disabled={!isMyTurn}
                onChange={(e) => setRaiseAmount(Number(e.target.value))}
              />
            </div>
            <div className="action-buttons">
              <button
                type="button"
                className="btn btn-danger"
                disabled={!isMyTurn}
                onClick={() => sendTableAction("fold")}
              >
                Пас (Fold)
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!isMyTurn}
                onClick={() => sendTableAction("call")}
              >
                {toCallAmount === 0 ? "Чек (Check)" : `Кол (Call ${toCallAmount})`}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!isMyTurn || (heroPlayer?.stack || 0) <= toCallAmount}
                onClick={() => sendTableAction("raise", Math.max(bigBlind, raiseAmount))}
              >
                Рейз (+{Math.max(bigBlind, raiseAmount)})
              </button>
              {!isWaitingForOpponent && heroPlayer && isShowdown && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => sendTableAction("new_hand")}
                >
                  Нова роздача
                </button>
              )}
            </div>
          </div>
        </section>

        <aside className="table-chat-panel" aria-label="Чат ігрового столу">
          <div className="chat-header">
            <h2>Чат</h2>
            <button type="button" className="report-btn" onClick={handleQuickReport} title="Поскаржитись">
              ⚠ Скарга
            </button>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "0.78rem",
              color: "var(--text-muted)",
              marginBottom: "8px"
            }}
          >
            <span>Всього: {totalChatCount}</span>
            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ padding: "2px 8px" }}
                disabled={chatPage >= totalChatPages}
                onClick={() => fetchChatHtmlFragment(chatPage + 1)}
              >
                &larr; Завантажити старіші
              </button>
              <span>{chatPage}/{totalChatPages}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ padding: "2px 8px" }}
                disabled={chatPage <= 1}
                onClick={() => fetchChatHtmlFragment(chatPage - 1)}
              >
                Новіші &rarr;
              </button>
            </div>
          </div>

          <div
            className="chat-messages"
            dangerouslySetInnerHTML={{ __html: chatHtml }}
          />

          <form className="chat-input-form" onSubmit={handleChatSubmit}>
            <input
              type="text"
              placeholder={
                currentUser && currentUser.banned
                  ? "Ваш акаунт заблоковано"
                  : "Написати в чат..."
              }
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              disabled={Boolean(currentUser && currentUser.banned)}
              required
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={Boolean(currentUser && currentUser.banned)}
            >
              Надіслати
            </button>
          </form>
        </aside>
      </div>
    </main>
  );
}