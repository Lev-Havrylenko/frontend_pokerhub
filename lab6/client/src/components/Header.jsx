import { NavLink, Link } from "react-router-dom";

export default function Header({ currentUser, themeState, onToggleTheme }) {
  const balance = currentUser ? currentUser.balance : 3000;
  const isDay = themeState?.mode === "day";

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="logo" aria-label="PokerHub — На головну">
          <span className="logo-icon" aria-hidden="true">♠</span>
          <span className="logo-text">Poker<strong>Hub</strong></span>
        </Link>

        <nav className="main-nav" aria-label="Головна навігація">
          <ul className="nav-list">
            <li>
              <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                Головна
              </NavLink>
            </li>
            <li>
              <NavLink to="/lobby" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                Лобі кімнат
              </NavLink>
            </li>
            <li>
              <NavLink to="/table" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                Ігровий стіл
              </NavLink>
            </li>
            <li>
              <NavLink to="/leaderboard" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                Рейтинг
              </NavLink>
            </li>
          </ul>
        </nav>

        <div className="header-actions">
          <span className="balance-badge" aria-label="Поточний баланс фішок">
            <span className="chip-dot" aria-hidden="true"></span>{" "}
            {balance.toLocaleString("uk-UA")} фішок
          </span>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            title={`Джерело теми: ${themeState?.source === "cookie" ? "Cookie" : "Час сервера (" + themeState?.serverTime + ")"}`}
            onClick={() => onToggleTheme(isDay ? "night" : "day")}
          >
            {isDay ? "☀️ День" : "🌙 Ніч"}
          </button>

          <Link to="/leaderboard" className="btn btn-outline">
            {currentUser ? currentUser.username : "Аккаунт"}
          </Link>
        </div>
      </div>
    </header>
  );
}