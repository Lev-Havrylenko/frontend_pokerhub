import { useState } from "react";

export default function LeaderboardPage({
users,
  currentUser,
  onLogin,
  onRegister,
  onLogout,
  onUpdateAvatar,
  onGrantChips,
  reports,
  onBanUser,
  onUnbanUser,
  onDismissReport
})

 {
  const [loginInput, setLoginInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [feedback, setFeedback] = useState({ text: "", isError: false });

  const [targetQuery, setTargetQuery] = useState("");
  const [grantAmount, setGrantAmount] = useState(1000);

  const sortedPlayers = Object.values(users).sort((a, b) => b.rp - a.rp || b.balance - a.balance);

  const handleLoginBlur = () => {
    if (loginInput.trim().length > 0 && loginInput.trim().length < 3) {
      setFeedback({ text: "Логін повинен містити щонайменше 3 символи.", isError: true });
    } else {
      setFeedback({ text: "", isError: false });
    }
  };

  const handlePasswordBlur = () => {
    if (passwordInput.length > 0 && passwordInput.length < 6) {
      setFeedback({ text: "Пароль повинен містити щонайменше 6 символів.", isError: true });
    } else {
      setFeedback({ text: "", isError: false });
    }
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    const res = onLogin(loginInput.trim(), passwordInput);
    setFeedback({ text: res.message, isError: !res.ok });
  };

  const handleRegisterClick = () => {
    const res = onRegister(loginInput.trim(), passwordInput);
    setFeedback({ text: res.message, isError: !res.ok });
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !currentUser) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateAvatar(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleGrantSubmit = (e) => {
    e.preventDefault();
    const res = onGrantChips(targetQuery.trim(), Number(grantAmount));
    alert(res.message);
    if (res.ok) setTargetQuery("");
  };

  const getRankLabel = (rp) => {
    if (rp >= 1500) return { label: "Gold Master", cls: "rank-gold" };
    if (rp >= 500) return { label: "Silver", cls: "rank-silver" };
    return { label: "Bronze", cls: "rank-bronze" };
  };

  const defaultAvatarSvg =
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80'><rect width='80' height='80' rx='40' fill='%2325332b'/><text x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' fill='%23e0b84c' font-family='sans-serif' font-size='28' font-weight='bold'>PH</text></svg>";

  return (
    <main className="container page-content">
      <div className="profile-grid">
        <section className="section-block" aria-labelledby="profile-heading">
          <h1 id="profile-heading">Профіль гравця</h1>

          <div className="profile-summary">
            <img
              src={currentUser && currentUser.avatar ? currentUser.avatar : defaultAvatarSvg}
              alt="Аватар користувача"
              className="profile-avatar"
            />
            <div className="profile-details">
              <div className="profile-name-row">
                <h2>{currentUser ? `${currentUser.username} (${currentUser.id})` : "Гість (Не авторизовано)"}</h2>
                <span className={`rank-pill ${currentUser ? getRankLabel(currentUser.rp).cls : "rank-bronze"}`}>
                  {currentUser ? getRankLabel(currentUser.rp).label : "Bronze"}
                </span>
                {currentUser && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      onLogout();
                      setFeedback({ text: "Ви вийшли з облікового запису.", isError: false });
                    }}
                  >
                    Вийти
                  </button>
                )}
              </div>
              <p className="profile-stats">
                Баланс: <strong>{(currentUser ? currentUser.balance : 3000).toLocaleString("uk-UA")} фішок</strong> &bull;{" "}
                Рейтинг: <strong>{currentUser ? currentUser.rp : 0} RP</strong> &bull;{" "}
                Перемог: <strong>{currentUser ? currentUser.wins : 0}</strong>
              </p>

              {currentUser && (
                <div className="avatar-form">
                  <label htmlFor="avatar-file" className="btn btn-secondary btn-sm">
                    Змінити аватар (PNG/JPG)
                  </label>
                  <input
                    type="file"
                    id="avatar-file"
                    accept="image/*"
                    className="visually-hidden"
                    onChange={handleAvatarChange}
                  />
                </div>
              )}
            </div>
          </div>

          <hr className="divider" />

          <h2>Вхід або реєстрація</h2>
          <form className="stacked-form" onSubmit={handleLoginSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="login-username">Логін</label>
                <input
                  type="text"
                  id="login-username"
                  placeholder="player або admin"
                  value={loginInput}
                  onChange={(e) => setLoginInput(e.target.value)}
                  onBlur={handleLoginBlur}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="login-password">Пароль</label>
                <input
                  type="password"
                  id="login-password"
                  placeholder="Мінімум 6 символів"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  onBlur={handlePasswordBlur}
                  required
                />
              </div>
            </div>

            {feedback.text && (
              <p className="form-feedback" style={{ color: feedback.isError ? "#ef5350" : "#4caf50" }}>
                {feedback.text}
              </p>
            )}

            <div className="hero-buttons">
              <button type="submit" className="btn btn-primary">
                Увійти
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleRegisterClick}>
                Зареєструватися
              </button>
            </div>
          </form>
        </section>

        <section className="section-block" aria-labelledby="leaderboard-heading">
          <div className="section-header">
            <h2 id="leaderboard-heading">Таблиця лідерів сезону</h2>
            <p>Динамічний рейтинг зареєстрованих гравців PokerHub</p>
          </div>

          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Гравець</th>
                  <th>Звання</th>
                  <th>Рейтинг (RP)</th>
                  <th>Баланс фішок</th>
                </tr>
              </thead>
              <tbody>
                {sortedPlayers.map((p, index) => {
                  const rankInfo = getRankLabel(p.rp);
                  return (
                    <tr key={p.id}>
                      <td>{index + 1}</td>
                      <td>
                        <strong>{p.username}</strong> <small>({p.id})</small>
                        {p.banned && (
                                <>
                                <span style={{ color: "#ef5350", marginLeft: "6px" }}>[Заблокований]</span>
                                {currentUser && currentUser.role === "admin" && (
                                <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    style={{ marginLeft: "8px", padding: "2px 8px", fontSize: "0.75rem" }}
                                    onClick={() => onUnbanUser(p.username)}
                                >
                                    Розбанити
                                </button>
                                )}
                            </>
                            )}
                      </td>
                      <td>
                        <span className={`rank-pill ${rankInfo.cls}`}>{rankInfo.label}</span>
                      </td>
                      <td>{p.rp} RP</td>
                      <td>{p.balance.toLocaleString("uk-UA")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {currentUser && currentUser.role === "admin" && (
        <section className="section-block" aria-labelledby="admin-heading">
          <div className="section-header">
            <span className="badge-gold">Режим адміністратора</span>
            <h2 id="admin-heading">Адмін-панель керування та модерації</h2>
          </div>

          <div className="admin-grid">
            <form className="stacked-form" onSubmit={handleGrantSubmit}>
              <h3>Видача бонусних фішок</h3>
              <div className="form-group">
                <label htmlFor="target-user-id">ID користувача або логін</label>
                <input
                  type="text"
                  id="target-user-id"
                  placeholder="Наприклад: #1001 або player"
                  value={targetQuery}
                  onChange={(e) => setTargetQuery(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="grant-amount">Кількість фішок</label>
                <input
                  type="number"
                  id="grant-amount"
                  min="100"
                  step="100"
                  value={grantAmount}
                  onChange={(e) => setGrantAmount(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Нарахувати фішки
              </button>
            </form>

            <div className="moderation-box">
              <h3>Черга скарг та модерація</h3>
              {reports.length === 0 ? (
                <p className="empty-moderation-text">Активних скарг із чатів ігрових столів наразі немає.</p>
              ) : (
                reports.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border-color)",
                      borderRadius: "8px",
                      padding: "8px 10px",
                      marginBottom: "8px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                      flexWrap: "wrap"
                    }}
                  >
                    <div>
                      <strong style={{ color: "var(--gold)" }}>{r.author}</strong> <small>({r.time})</small>:
                      <div style={{ color: "var(--text-main)" }}>{r.text}</div>
                    </div>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => onBanUser(r.id, r.author)}
                      >
                        Забанити
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onDismissReport(r.id)}
                      >
                        Відхилити
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}