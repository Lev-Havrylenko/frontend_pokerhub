import { useState, useEffect } from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import HomePage from "./components/HomePage";
import LobbyPage from "./components/LobbyPage";
import TablePage from "./components/TablePage";
import LeaderboardPage from "./components/LeaderboardPage";

const DEFAULT_USERS = {
  player: {
    id: "#1001",
    username: "player",
    password: "123456",
    role: "user",
    balance: 3000,
    rp: 240,
    wins: 4,
    avatar: "",
    banned: false
  },
  admin: {
    id: "#0001",
    username: "admin",
    password: "admin123",
    role: "admin",
    balance: 25000,
    rp: 1850,
    wins: 42,
    avatar: "",
    banned: false
  }
};

export default function App() {
  const [activePage, setActivePage] = useState("home");

  const [users, setUsers] = useState(() => {
    const raw = localStorage.getItem("pokerhub_users_v1");
    return raw ? JSON.parse(raw) : DEFAULT_USERS;
  });

  const [currentUsername, setCurrentUsername] = useState(() => {
    return localStorage.getItem("pokerhub_current_user_v1") || "";
  });

  const [rooms, setRooms] = useState(() => {
    const raw = localStorage.getItem("pokerhub_rooms_v1");
    return raw ? JSON.parse(raw) : [];
  });

  const [activeRoom, setActiveRoom] = useState(null);
  const [tableBuyIn, setTableBuyIn] = useState(0);

  const [reports, setReports] = useState(() => {
    const raw = localStorage.getItem("pokerhub_reports_v1");
    return raw ? JSON.parse(raw) : [];
  });

  useEffect(() => {
    localStorage.setItem("pokerhub_users_v1", JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (currentUsername) {
      localStorage.setItem("pokerhub_current_user_v1", currentUsername);
    } else {
      localStorage.removeItem("pokerhub_current_user_v1");
    }
  }, [currentUsername]);

  useEffect(() => {
    localStorage.setItem("pokerhub_rooms_v1", JSON.stringify(rooms));
  }, [rooms]);

  useEffect(() => {
    localStorage.setItem("pokerhub_reports_v1", JSON.stringify(reports));
  }, [reports]);

  const currentUser = currentUsername && users[currentUsername] ? users[currentUsername] : null;

  // Пункт 5: Миттєве переривання активної сесії, якщо акаунт отримав бан
  useEffect(() => {
    if (currentUser && currentUser.banned) {
      setCurrentUsername("");
      setActiveRoom(null);
      setTableBuyIn(0);
      setActivePage("leaderboard");
    }
  }, [currentUser]);

  const handleClaimBonus = (amount) => {
    if (!currentUser) return;
    setUsers((prev) => ({
      ...prev,
      [currentUser.username]: {
        ...currentUser,
        balance: currentUser.balance + amount
      }
    }));
  };

  const handleLogin = (login, pass) => {
    if (!users[login]) {
      return { ok: false, message: "Користувача з таким логіном не знайдено. Натисніть «Зареєструватися»." };
    }
    if (users[login].password !== pass) {
      return { ok: false, message: "Невірний пароль!" };
    }
    if (users[login].banned) {
      return { ok: false, message: "Доступ заборонено: ваш акаунт заблоковано адміністратором!" };
    }
    setCurrentUsername(login);
    return { ok: true, message: `Успішний вхід! Ласкаво просимо, ${login}.` };
  };

  const handleRegister = (login, pass) => {
    if (login.length < 3 || pass.length < 6) {
      return { ok: false, message: "Логін має містити від 3 символів, а пароль — від 6 символів." };
    }
    if (users[login]) {
      return { ok: false, message: "Такий логін уже зайнятий. Оберіть інший або натисніть «Увійти»." };
    }
    const randomId = "#" + Math.floor(1002 + Math.random() * 8990);
    const newUser = {
      id: randomId,
      username: login,
      password: pass,
      role: "user",
      balance: 3000,
      rp: 0,
      wins: 0,
      avatar: "",
      banned: false
    };
    setUsers((prev) => ({ ...prev, [login]: newUser }));
    setCurrentUsername(login);
    return { ok: true, message: `Новий профіль ${login} (${randomId}) створено! Нараховано 3 000 фішок.` };
  };

  const handleLogout = () => {
    setCurrentUsername("");
  };

  const handleUpdateAvatar = (avatarDataUrl) => {
    if (!currentUser) return;
    setUsers((prev) => ({
      ...prev,
      [currentUser.username]: { ...currentUser, avatar: avatarDataUrl }
    }));
  };

  const handleGrantChips = (rawQuery, amount) => {
    const normalizedId = rawQuery.startsWith("#") ? rawQuery : `#${rawQuery}`;
    const target = Object.values(users).find(
      (u) => u.id === rawQuery || u.id === normalizedId || u.username.toLowerCase() === rawQuery.toLowerCase()
    );
    if (!target) {
      return { ok: false, message: `Гравця "${rawQuery}" не знайдено.` };
    }
    setUsers((prev) => ({
      ...prev,
      [target.username]: { ...target, balance: target.balance + amount }
    }));
    return {
      ok: true,
      message: `Адміністратор нарахував +${amount} фішок гравцю ${target.username} (${target.id}).`
    };
  };

  const handleCreateRoom = (newRoom) => {
    setRooms((prev) => [newRoom, ...prev]);
  };

  // Пункт 6: Видалення / закриття кімнати
  const handleDeleteRoom = (roomId) => {
    setRooms((prev) => prev.filter((r) => r.id !== roomId));
  };

  // Пункт 1: Списання buy-in із балансу профілю при посадці за стіл
  const handleJoinTable = (room) => {
    const requiredBuyIn = Number(room.buyIn);
    if (!currentUser) {
      alert("Спочатку увійдіть у свій акаунт на вкладці «Аккаунт», щоб сісти за стіл на фішки!");
      setActivePage("leaderboard");
      return;
    }
    if (currentUser.balance < requiredBuyIn) {
      alert(`Недостатньо фішок для входу! Потрібно ${requiredBuyIn} фішок, а на вашому балансі ${currentUser.balance}.`);
      return;
    }
    setUsers((prev) => ({
      ...prev,
      [currentUser.username]: {
        ...currentUser,
        balance: currentUser.balance - requiredBuyIn
      }
    }));
    setTableBuyIn(requiredBuyIn);
    setActiveRoom(room);
    setActivePage("table");
  };

  // Пункт 1: Повернення залишку стеку на баланс при виході зі столу
  const handleLeaveTable = (remainingStack) => {
    if (currentUser && tableBuyIn > 0) {
      setUsers((prev) => ({
        ...prev,
        [currentUser.username]: {
          ...prev[currentUser.username],
          balance: prev[currentUser.username].balance + remainingStack
        }
      }));
    }
    setTableBuyIn(0);
    setActiveRoom(null);
    setActivePage("lobby");
  };

  const handleSendReport = (report) => {
    setReports((prev) => [report, ...prev]);
  };

  const handleBanUser = (reportId, authorRaw) => {
    const cleanName = authorRaw.replace(/\s*\(.*\)$/, "").trim();
    if (users[cleanName]) {
      if (users[cleanName].role === "admin") {
        alert("Неможливо заблокувати адміністратора!");
        return;
      }
      setUsers((prev) => ({
        ...prev,
        [cleanName]: { ...prev[cleanName], banned: true }
      }));
      alert(`Користувача ${cleanName} заблоковано!`);
    } else {
      alert(`Скаргу на гостя "${cleanName}" зафіксовано.`);
    }
    setReports((prev) => prev.filter((r) => r.id !== reportId));
  };

  // Пункт 5: Розблокування гравця адміністратором
  const handleUnbanUser = (username) => {
    if (!users[username]) return;
    setUsers((prev) => ({
      ...prev,
      [username]: { ...prev[username], banned: false }
    }));
  };

  const handleDismissReport = (reportId) => {
    setReports((prev) => prev.filter((r) => r.id !== reportId));
  };

  return (
    <>
      <Header activePage={activePage} onNavigate={setActivePage} currentUser={currentUser} />

      {activePage === "home" && (
        <HomePage
          currentUser={currentUser}
          onClaimBonus={handleClaimBonus}
          onNavigate={setActivePage}
        />
      )}

      {activePage === "lobby" && (
        <LobbyPage
          rooms={rooms}
          onCreateRoom={handleCreateRoom}
          onDeleteRoom={handleDeleteRoom}
          onJoinTable={handleJoinTable}
          currentUser={currentUser}
        />
      )}

      {activePage === "table" && (
        <TablePage
          activeRoom={activeRoom}
          initialStack={tableBuyIn}
          currentUser={currentUser}
          onLeaveTable={handleLeaveTable}
          onSendReport={handleSendReport}
        />
      )}

      {activePage === "leaderboard" && (
        <LeaderboardPage
          users={users}
          currentUser={currentUser}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onLogout={handleLogout}
          onUpdateAvatar={handleUpdateAvatar}
          onGrantChips={handleGrantChips}
          reports={reports}
          onBanUser={handleBanUser}
          onUnbanUser={handleUnbanUser}
          onDismissReport={handleDismissReport}
        />
      )}

      <Footer onNavigate={setActivePage} />
    </>
  );
}