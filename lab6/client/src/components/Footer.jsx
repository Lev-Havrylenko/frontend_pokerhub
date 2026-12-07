export default function Footer({ onNavigate }) {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <nav aria-label="Додаткова навігація">
          <a href="#home" onClick={(e) => { e.preventDefault(); onNavigate("home"); }}>Правила</a> &bull;{" "}
          <a href="#lobby" onClick={(e) => { e.preventDefault(); onNavigate("lobby"); }}>Кімнати</a> &bull;{" "}
          <a href="#leaderboard" onClick={(e) => { e.preventDefault(); onNavigate("leaderboard"); }}>Рейтинг</a>
        </nav>
      </div>
    </footer>
  );
}