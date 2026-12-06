import { useState } from "react";

const BLIND_META = {
  "10/20": { code: "low", badge: "Bronze+", cls: "rank-bronze", minBuyIn: 400 },
  "50/100": { code: "mid", badge: "Silver+", cls: "rank-silver", minBuyIn: 2000 },
  "250/500": { code: "high", badge: "Gold / Master", cls: "rank-gold", minBuyIn: 10000 }
};

const FILTERS = [
  { key: "all", label: "Усі столи" },
  { key: "low", label: "10 / 20 (Bronze+)" },
  { key: "mid", label: "50 / 100 (Silver+)" },
  { key: "high", label: "250 / 500 (Gold)" }
];

export default function LobbyPage({ rooms, onCreateRoom, onDeleteRoom, onJoinTable, currentUser }) {
  const [activeFilter, setActiveFilter] = useState("all");
  const [roomName, setRoomName] = useState("");
  const [blinds, setBlinds] = useState("10/20");
  const [buyIn, setBuyIn] = useState(400);
  const [maxPlayers, setMaxPlayers] = useState("6");

  const currentMinBuyIn = BLIND_META[blinds]?.minBuyIn || 400;

  const handleBlindsChange = (newBlinds) => {
    setBlinds(newBlinds);
    const recommendedMin = BLIND_META[newBlinds]?.minBuyIn || 400;
    setBuyIn(recommendedMin);
  };

  const filteredRooms = rooms.filter((room) => {
    if (activeFilter === "all") return true;
    const meta = BLIND_META[room.blinds] || BLIND_META["50/100"];
    return meta.code === activeFilter;
  });

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!roomName.trim()) return;

    if (!currentUser) {
      alert("Спочатку увійдіть у свій акаунт на вкладці «Аккаунт», щоб створити кімнату!");
      return;
    }

    const numericBuyIn = Number(buyIn);
    if (numericBuyIn < currentMinBuyIn) {
      alert(`Для блайндів ${blinds} мінімальний вхід становить ${currentMinBuyIn} фішок (20 BB).`);
      return;
    }

    if (currentUser.balance < numericBuyIn) {
      alert(`На вашому балансі (${currentUser.balance} фішок) недостатньо коштів для мінімального входу ${numericBuyIn} фішок.`);
      return;
    }

    onCreateRoom({
      id: Date.now(),
      name: roomName.trim(),
      blinds,
      buyIn: numericBuyIn,
      maxPlayers,
      host: currentUser.username
    });

    setRoomName("");
    setBlinds("10/20");
    setBuyIn(400);
    setMaxPlayers("6");
  };

  return (
    <main className="container page-content">
      <div className="lobby-layout">
        <section className="section-block" aria-labelledby="lobby-heading">
          <div className="section-header">
            <h1 id="lobby-heading">Активні ігрові кімнати</h1>
            <p>Оберіть стіл за розміром блайндів або створіть власну приватну кімнату</p>
          </div>

          <div className="filter-buttons" role="group" aria-label="Фільтр столів за лімітами">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`filter-chip ${activeFilter === f.key ? "active" : ""}`}
                onClick={() => setActiveFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div id="rooms-container" className="rooms-list">
            {filteredRooms.length === 0 ? (
              <div className="empty-rooms-state">
                <span className="empty-icon" aria-hidden="true">♠</span>
                <h3>Активних кімнат наразі немає</h3>
                <p>Створіть першу ігрову кімнату у формі праворуч, обравши бажані блайнди та кількість місць.</p>
              </div>
            ) : (
              filteredRooms.map((room) => {
                const meta = BLIND_META[room.blinds] || BLIND_META["50/100"];
                const canClose =
                  currentUser && (currentUser.role === "admin" || currentUser.username === room.host);
                return (
                  <article key={room.id} className="room-card">
                    <div className="room-info">
                      <div className="room-top">
                        <span className={`rank-pill ${meta.cls}`}>{meta.badge}</span>
                        <h3>{room.name}</h3>
                      </div>
                      <p className="room-meta">
                        Блайнди: <strong>{room.blinds}</strong> &bull; Мін. вхід:{" "}
                        <strong>{room.buyIn.toLocaleString("uk-UA")} фішок</strong> &bull; Хост: <em>{room.host}</em>
                      </p>
                    </div>
                    <div className="room-actions">
                      <span className="seats-badge">1 / {room.maxPlayers} місць</span>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => onJoinTable(room)}
                      >
                        Сісти за стіл
                      </button>
                      {canClose && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          title="Закрити та видалити кімнату"
                          onClick={() => onDeleteRoom(room.id)}
                        >
                          Закрити
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <aside className="section-block create-room-panel" aria-labelledby="create-room-heading">
          <h2 id="create-room-heading">Створити кімнату</h2>
          <form className="stacked-form" onSubmit={handleCreateSubmit}>
            <div className="form-group">
              <label htmlFor="room-name">Назва столу</label>
              <input
                type="text"
                id="room-name"
                placeholder="Наприклад: Вечірній КПІ"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="room-blinds">Блайнди (SB / BB)</label>
              <select
                id="room-blinds"
                value={blinds}
                onChange={(e) => handleBlindsChange(e.target.value)}
              >
                <option value="10/20">10 / 20 (Мін. вхід 400)</option>
                <option value="50/100">50 / 100 (Мін. вхід 2 000)</option>
                <option value="250/500">250 / 500 (Мін. вхід 10 000)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="room-buyin">Мінімальний вхід (від {currentMinBuyIn} фішок)</label>
              <input
                type="number"
                id="room-buyin"
                min={currentMinBuyIn}
                step="100"
                value={buyIn}
                onChange={(e) => setBuyIn(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="room-seats">Кількість місць</label>
              <select
                id="room-seats"
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(e.target.value)}
              >
                <option value="2">2 гравці (Heads-up)</option>
                <option value="6">6 гравців (6-max)</option>
                <option value="9">9 гравців (Full ring)</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary btn-full">
              Відкрити стіл
            </button>
          </form>
        </aside>
      </div>
    </main>
  );
}