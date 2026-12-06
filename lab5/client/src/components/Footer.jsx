export default function Footer({ onNavigate }) {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <p>
          &copy; 2026 <strong>PokerHub</strong> — Навчальний проєкт з дисципліни «Frontend-розробка» (КПІ, гр. КМ-52).
        </p>
        <nav aria-label="Додаткова навігація">
          <a href="#home" onClick={(e) => { e.preventDefault(); onNavigate("home"); }}>Правила</a> &bull;{" "}
          <a href="#lobby" onClick={(e) => { e.preventDefault(); onNavigate("lobby"); }}>Кімнати</a> &bull;{" "}
          <a href="#leaderboard" onClick={(e) => { e.preventDefault(); onNavigate("leaderboard"); }}>Рейтинг</a>
        </nav>
      </div>
    </footer>
  );
}