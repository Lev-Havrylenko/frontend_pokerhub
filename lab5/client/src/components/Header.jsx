export default function Header({ activePage, onNavigate, currentUser, themeState, onToggleTheme }) {
  const balance = currentUser ? currentUser.balance : 3000;
  const isDay = themeState?.mode === "day";

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a
          href="#home"
          className="logo"
          aria-label="PokerHub — На главную"
          onClick={(e) => {
            e.preventDefault();
            onNavigate("home");
          }}
        >
          <span className="logo-icon" aria-hidden="true">♠</span>
          <span className="logo-text">Poker<strong>Hub</strong></span>
        </a>

        <nav className="main-nav" aria-label="Главная навигация">
          <ul className="nav-list">
            <li>
              <a
                href="#home"
                className={`nav-link ${activePage === "home" ? "active" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate("home");
                }}
              >
                Головна
              </a>
            </li>
            <li>
              <a
                href="#lobby"
                className={`nav-link ${activePage === "lobby" ? "active" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate("lobby");
                }}
              >
                Лобі кімнат
              </a>
            </li>
            <li>
              <a
                href="#table"
                className={`nav-link ${activePage === "table" ? "active" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate("table");
                }}
              >
                Ігровий стіл
              </a>
            </li>
            <li>
              <a
                href="#leaderboard"
                className={`nav-link ${activePage === "leaderboard" ? "active" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate("leaderboard");
                }}
              >
                Рейтинг
              </a>
            </li>
          </ul>
        </nav>

        <div className="header-actions">
          <span className="balance-badge" aria-label="Текущий баланс фишек">
            <span className="chip-dot" aria-hidden="true"></span>{" "}
            {balance.toLocaleString("uk-UA")} фішок
          </span>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => onNavigate("leaderboard")}
          >
            {currentUser ? currentUser.username : "Аккаунт"}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            title={`Джерело теми: ${themeState?.source === "cookie" ? "Cookie" : "Час сервера (" + themeState?.serverTime + ")"}`}
            onClick={() => onToggleTheme(isDay ? "night" : "day")}
          >
            {isDay ? "☀️ День" : "🌙 Ніч"}
          </button>
        </div>
      </div>
    </header>
  );
}