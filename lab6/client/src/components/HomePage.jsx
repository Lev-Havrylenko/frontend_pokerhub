import { useState, useEffect } from "react";

const POKER_HANDS = [
  {
    name: "1. Роял-флеш (Royal Flush)",
    desc: "Десятка, валет, дама, король і туз однієї масті.",
    rank: "1 місце",
    cards: [
      { label: "10♠", red: false },
      { label: "J♠", red: false },
      { label: "Q♠", red: false },
      { label: "K♠", red: false },
      { label: "A♠", red: false }
    ]
  },
  {
    name: "2. Стріт-флеш (Straight Flush)",
    desc: "П'ять послідовних карт однієї масті.",
    rank: "2 місце",
    cards: [
      { label: "5♥", red: true },
      { label: "6♥", red: true },
      { label: "7♥", red: true },
      { label: "8♥", red: true },
      { label: "9♥", red: true }
    ]
  },
  {
    name: "3. Каре (Four of a Kind)",
    desc: "Чотири карти однакового рангу та будь-який кікер.",
    rank: "3 місце",
    cards: [
      { label: "A♠", red: false },
      { label: "A♥", red: true },
      { label: "A♦", red: true },
      { label: "A♣", red: false },
      { label: "K♠", red: false }
    ]
  },
  {
    name: "4. Фул-хаус (Full House)",
    desc: "Трійка одного рангу та пара іншого рангу одночасно.",
    rank: "4 місце",
    cards: [
      { label: "K♠", red: false },
      { label: "K♥", red: true },
      { label: "K♦", red: true },
      { label: "10♠", red: false },
      { label: "10♥", red: true }
    ]
  },
  {
    name: "5. Флеш (Flush)",
    desc: "Будь-які п'ять карт однієї масті не по порядку.",
    rank: "5 місце",
    cards: [
      { label: "2♦", red: true },
      { label: "6♦", red: true },
      { label: "9♦", red: true },
      { label: "J♦", red: true },
      { label: "A♦", red: true }
    ]
  },
  {
    name: "6. Стріт (Straight)",
    desc: "П'ять послідовних карт різних мастей.",
    rank: "6 місце",
    cards: [
      { label: "6♣", red: false },
      { label: "7♦", red: true },
      { label: "8♠", red: false },
      { label: "9♥", red: true },
      { label: "10♠", red: false }
    ]
  },
  {
    name: "7. Сет / Трійка (Three of a Kind)",
    desc: "Три карти одного рангу та дві непарні карти.",
    rank: "7 місце",
    cards: [
      { label: "Q♠", red: false },
      { label: "Q♥", red: true },
      { label: "Q♣", red: false },
      { label: "7♦", red: true },
      { label: "2♠", red: false }
    ]
  },
  {
    name: "8. Дві пари (Two Pair)",
    desc: "Дві різні пари карт однакового рангу + кікер.",
    rank: "8 місце",
    cards: [
      { label: "J♠", red: false },
      { label: "J♦", red: true },
      { label: "8♥", red: true },
      { label: "8♣", red: false },
      { label: "A♠", red: false }
    ]
  },
  {
    name: "9. Одна пара (One Pair)",
    desc: "Дві карти одного рангу та три непарні карти.",
    rank: "9 місце",
    cards: [
      { label: "10♥", red: true },
      { label: "10♣", red: false },
      { label: "K♠", red: false },
      { label: "5♦", red: true },
      { label: "3♠", red: false }
    ]
  },
  {
    name: "10. Старша карта (High Card)",
    desc: "Якщо не зібрано жодної комбінації — перемагає найстарша карта.",
    rank: "10 місце",
    cards: [
      { label: "A♥", red: true },
      { label: "J♣", red: false },
      { label: "8♦", red: true },
      { label: "5♠", red: false },
      { label: "2♣", red: false }
    ]
  }
];

const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;

function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export default function HomePage({ currentUser, themeState, onClaimBonus, onNavigate }) {
  const [remainingMs, setRemainingMs] = useState(0);

  const multiplier = themeState?.bonusMultiplier || 1;
  const bonusValue = Math.round(1500 * multiplier);

  useEffect(() => {
    const updateTimer = () => {
      if (!currentUser) {
        setRemainingMs(0);
        return;
      }
      const nextTs = Number(localStorage.getItem(`pokerhub_bonus_next_ts_v1_${currentUser.username}`) || 0);
      setRemainingMs(Math.max(0, nextTs - Date.now()));
    };

    updateTimer();
    const timerId = setInterval(updateTimer, 1000);
    return () => clearInterval(timerId);
  }, [currentUser]);

  const handleBonusClick = () => {
    if (!currentUser) {
      alert("Спочатку увійдіть у свій акаунт на вкладці «Аккаунт», щоб зарахувати фішки!");
      onNavigate("leaderboard");
      return;
    }
    const nextTs = Date.now() + FOUR_HOURS_MS;
    localStorage.setItem(`pokerhub_bonus_next_ts_v1_${currentUser.username}`, String(nextTs));
    setRemainingMs(FOUR_HOURS_MS);
    onClaimBonus(1500);
  };

  const isCooldown = Boolean(currentUser && remainingMs > 0);

  return (
    <main className="container page-content">
      <section className="hero-banner section-block">
        <div className="hero-text">
          <span className="badge-gold">Texas Hold&apos;em Online</span>
          <h1>Грай у покер із друзями та підіймайся в рейтингу</h1>
          <p>
            Безкоштовна навчальна платформа без реальних грошей. Отримуй бонусні фішки кожні 4 години, створюй власні столи та змагайся за звання Gold Master.
          </p>
          <div className="hero-buttons">
            <button type="button" className="btn btn-primary" onClick={() => onNavigate("lobby")}>
              Обрати кімнату
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate("table")}>
              Швидка гра
            </button>
          </div>
        </div>

        <aside className="bonus-card" aria-label="Щоденний бонус фішок">
          <h3>Бонус кожні 4 години</h3>
          <p className="bonus-amount">+{bonusValue.toLocaleString("uk-UA")} фішок</p>
          <p className="bonus-timer-label" style={{ fontSize: "0.82rem", color: "var(--gold)" }}>
            {themeState?.bannerTitle} ({themeState?.serverTime})
          </p>
          <p className="bonus-timer-label">
            До наступного бонусу: <strong>{isCooldown ? formatDuration(remainingMs) : "00:00:00"}</strong>
          </p>
          <button
            type="button"
            className="btn btn-primary btn-full"
            disabled={isCooldown}
            onClick={handleBonusClick}
          >
            {isCooldown ? "Бонус уже отримано" : `Забрати +${bonusValue.toLocaleString("uk-UA")} фішок`}
          </button>
        </aside>
      </section>

      <section className="section-block" aria-labelledby="rules-heading">
        <div className="section-header">
          <h2 id="rules-heading">Старшинство всіх 10 покерних комбінацій</h2>
          <p>Повна шпаргалка від найсильнішої до найслабшої комбінації в Техаському Холдемі</p>
        </div>

        <div className="cards-grid">
          {POKER_HANDS.map((hand) => (
            <article key={hand.name} className="info-card">
              <div className="card-top">
                <span className="rank-pill rank-gold">{hand.rank}</span>
                <h3>{hand.name}</h3>
              </div>
              <p>{hand.desc}</p>
              <div className="hand-preview" aria-label={`Приклад карт: ${hand.name}`}>
                {hand.cards.map((c, idx) => (
                  <span key={idx} className={`mini-hand-card ${c.red ? "red" : ""}`}>
                    {c.label}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}