import { useState, useEffect, useCallback } from "react";

const API_URL = "http://localhost:3001/api";

export default function TablePage({ activeRoom, initialStack, currentUser, onLeaveTable, onSendReport }) {
  const maxPlayers = activeRoom ? Number(activeRoom.maxPlayers) : 6;
  const roomTitle = activeRoom ? activeRoom.name : "Тренувальний стіл (Очікування)";
  const roomBlinds = activeRoom ? activeRoom.blinds : "10/20";

  const bigBlind = Number(roomBlinds.split("/")[1]) || 20;
  const startingChips = initialStack > 0 ? initialStack : (currentUser ? Math.min(1000, currentUser.balance) : 1000);

  const [pot, setPot] = useState(0);
  const [heroStack, setHeroStack] = useState(startingChips);
  const [raiseAmount, setRaiseAmount] = useState(bigBlind * 2);
  const [playersCount] = useState(1);

  const [messages, setMessages] = useState([]);
  const [chatPage, setChatPage] = useState(1);
  const [totalChatPages, setTotalChatPages] = useState(1);
  const [totalChatCount, setTotalChatCount] = useState(0);
  const [chatText, setChatText] = useState("");
  const [reportedIds, setReportedIds] = useState([]);

  const isWaitingForOpponent = playersCount < 2;
  const emptySeatsCount = Math.max(1, maxPlayers - playersCount);
  const emptySeats = Array.from({ length: emptySeatsCount }, (_, i) => i + 2);

  // Завантажуємо порцію повідомлень чату з файлу сервера (пагінація GET)
  const fetchChatPage = useCallback(async (pageToLoad = 1) => {
    try {
      const res = await fetch(`${API_URL}/chat?page=${pageToLoad}&limit=5`, {
        credentials: "include"
      });
      const data = await res.json();
      setMessages(data.messages || []);
      setChatPage(data.page || 1);
      setTotalChatPages(data.totalPages || 1);
      setTotalChatCount(data.totalMessages || 0);
    } catch (err) {
      console.error("Помилка завантаження чату:", err);
    }
  }, []);

  useEffect(() => {
    fetchChatPage(1);
  }, [fetchChatPage]);

  const handleFold = () => {
    if (isWaitingForOpponent) return;
  };

  const handleCall = () => {
    if (isWaitingForOpponent) return;
    const callCost = Math.min(bigBlind, heroStack);
    setHeroStack((s) => s - callCost);
    setPot((p) => p + callCost);
  };

  const handleRaise = () => {
    if (isWaitingForOpponent) return;
    const actualRaise = Math.min(Number(raiseAmount), heroStack);
    setHeroStack((s) => s - actualRaise);
    setPot((p) => p + actualRaise);
  };

  const handleReportClick = (msg) => {
    if (reportedIds.includes(msg.id)) return;
    setReportedIds((prev) => [...prev, msg.id]);
    onSendReport({
      id: Date.now(),
      author: msg.author,
      text: msg.text,
      time: new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" })
    });
    alert(`Скаргу на повідомлення від ${msg.author} передано адміністратору.`);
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
    fetchChatPage(1);
  };

  return (
    <main className="container page-content">
      <div className="table-header-bar">
        <div>
          <h1>{roomTitle}</h1>
          <p className="room-meta">
            Texas Hold&apos;em &bull; Блайнди: <strong>{roomBlinds}</strong> &bull; Гравців за столом:{" "}
            <strong>{playersCount} / {maxPlayers}</strong>
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onLeaveTable(heroStack)}
        >
          &larr; Повернутися в лобі (забрати {heroStack.toLocaleString("uk-UA")} фішок)
        </button>
      </div>

      <div className="table-workspace">
        <section className="poker-arena" aria-label="Ігровий покерний стіл">
          <div className="poker-felt">
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: "10px",
                flexWrap: "wrap"
              }}
            >
              {emptySeats.map((seatNum) => (
                <div
                  key={seatNum}
                  className="player-tag"
                  style={{
                    borderStyle: "dashed",
                    borderColor: "rgba(255, 255, 255, 0.35)",
                    opacity: 0.78,
                    textAlign: "center"
                  }}
                >
                  <strong style={{ color: "var(--text-muted)" }}>Місце #{seatNum}</strong>
                  <span>Очікування гравця...</span>
                </div>
              ))}
            </div>

            <div className="board-center">
              <div className="pot-display">
                Банк (Pot): <strong>{pot.toLocaleString("uk-UA")} фішок</strong> &bull;{" "}
                <span style={{ color: "var(--gold)" }}>Очікування 2-го гравця</span>
              </div>
              <div className="community-cards" aria-label="Загальні карти на столі">
                <div className="playing-card card-placeholder">?</div>
                <div className="playing-card card-placeholder">?</div>
                <div className="playing-card card-placeholder">?</div>
                <div className="playing-card card-placeholder">?</div>
                <div className="playing-card card-placeholder">?</div>
              </div>
            </div>

            <div className="seat seat-bottom-hero">
              <div className="hero-cards" aria-label="Ваші карти">
                <div className="playing-card card-placeholder">?</div>
                <div className="playing-card card-placeholder">?</div>
              </div>
              <div className="player-tag hero-tag">
                <strong>{currentUser ? `${currentUser.username} (Хост)` : "Гість (Хост)"}</strong>
                <span>{heroStack.toLocaleString("uk-UA")} фішок</span>
              </div>
            </div>
          </div>

          <div className="action-controls-bar" role="region" aria-label="Панель ставок">
            <div className="bet-slider-group">
              <label htmlFor="raise-range">
                {isWaitingForOpponent
                  ? "Ставки заблоковані (очікування 2-го гравця)"
                  : `Розмір рейзу: ${raiseAmount}`}
              </label>
              <input
                type="range"
                id="raise-range"
                min={bigBlind}
                max={Math.max(bigBlind, heroStack)}
                step={bigBlind}
                value={raiseAmount}
                disabled={isWaitingForOpponent}
                onChange={(e) => setRaiseAmount(Number(e.target.value))}
              />
            </div>
            <div className="action-buttons">
              <button
                type="button"
                className="btn btn-danger"
                disabled={isWaitingForOpponent}
                onClick={handleFold}
              >
                Пас (Fold)
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isWaitingForOpponent}
                onClick={handleCall}
              >
                Кол (Call {bigBlind})
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={isWaitingForOpponent}
                onClick={handleRaise}
              >
                Рейз (Raise {raiseAmount})
              </button>
            </div>
          </div>
        </section>

        <aside className="table-chat-panel" aria-label="Чат ігрового столу">
          <div className="chat-header">
            <h2>Чат столу</h2>
            <span className="chat-hint">Натисніть ⚠ для скарги</span>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "0.8rem",
              color: "var(--text-muted)",
              marginBottom: "8px"
            }}
          >
            <span>У файлі: {totalChatCount}</span>
            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ padding: "2px 8px" }}
                disabled={chatPage >= totalChatPages}
                onClick={() => fetchChatPage(chatPage + 1)}
              >
                &larr; Старіші
              </button>
              <span>Стор. {chatPage}/{totalChatPages}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ padding: "2px 8px" }}
                disabled={chatPage <= 1}
                onClick={() => fetchChatPage(chatPage - 1)}
              >
                Новіші &rarr;
              </button>
            </div>
          </div>

          <div className="chat-messages">
            {messages.map((msg) =>
              msg.type === "system" ? (
                <div key={msg.id} className="chat-msg system-msg">
                  <strong>{msg.author}:</strong> {msg.text}
                </div>
              ) : (
                <div key={msg.id} className="chat-msg user-msg">
                  <div className="msg-meta">
                    <span className="msg-author">
                      {msg.author} {msg.time ? `(${msg.time})` : ""}:
                    </span>
                    <button
                      type="button"
                      className="report-btn"
                      title={reportedIds.includes(msg.id) ? "Скаргу надіслано" : "Поскаржитись на повідомлення"}
                      style={{ color: reportedIds.includes(msg.id) ? "#ef5350" : undefined }}
                      onClick={() => handleReportClick(msg)}
                    >
                      {reportedIds.includes(msg.id) ? "✓" : "⚠"}
                    </button>
                  </div>
                  <p>{msg.text}</p>
                </div>
              )
            )}
          </div>

          <form className="chat-input-form" onSubmit={handleChatSubmit}>
            <input
              type="text"
              placeholder={
                currentUser && currentUser.banned
                  ? "Ваш акаунт заблоковано в чаті"
                  : "Написати повідомлення..."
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