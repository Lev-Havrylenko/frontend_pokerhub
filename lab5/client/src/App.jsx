import { useState, useEffect, useCallback } from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import HomePage from "./components/HomePage";
import LobbyPage from "./components/LobbyPage";
import TablePage from "./components/TablePage";
import LeaderboardPage from "./components/LeaderboardPage";

const API_URL = "http://localhost:3001/api";

export default function App() {
  const [activePage, setActivePage] = useState("home");
  const [users, setUsers] = useState({});
  const [currentUser, setCurrentUser] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [roomFilter, setRoomFilter] = useState("all");
  const [activeRoom, setActiveRoom] = useState(null);
  const [tableBuyIn, setTableBuyIn] = useState(0);
  const [reports, setReports] = useState([]);
  const [themeState, setThemeState] = useState({
    mode: "night",
    source: "server_clock",
    serverTime: "",
    bannerTitle: "Завантаження стану сервера...",
    bonusMultiplier: 1.0
  });

  //Отримуємо динамічний стан теми (залежить від часу сервера + cookies)
  const fetchThemeState = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/theme-state`, { credentials: "include" });
      const data = await res.json();
      setThemeState(data);
    } catch (err) {
      console.error("Помилка отримання теми з сервера:", err);
    }
  }, []);

  //Відновлюємо сесію користувача з серверних cookies та список гравців
  const fetchSessionAndUsers = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/session`, { credentials: "include" });
      const data = await res.json();
      setCurrentUser(data.currentUser);
      setUsers(data.users || {});
    } catch (err) {
      console.error("Помилка сесії:", err);
    }
  }, []);

  //Завантажуємо кімнати з серверною фільтрацією (GET /api/rooms?blind=...)
  const fetchRooms = useCallback(async (blind = roomFilter) => {
    try {
      const res = await fetch(`${API_URL}/rooms?blind=${encodeURIComponent(blind)}`, {
        credentials: "include"
      });
      const data = await res.json();
      setRooms(data.rooms || []);
    } catch (err) {
      console.error("Помилка завантаження кімнат:", err);
    }
  }, [roomFilter]);

  //Завантажуємо чергу скарг із сервера
  const fetchReports = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/reports`, { credentials: "include" });
      const data = await res.json();
      setReports(data.reports || []);
    } catch (err) {
      console.error("Помилка завантаження скарг:", err);
    }
  }, []);

  useEffect(() => {
    fetchThemeState();
    fetchSessionAndUsers();
    fetchRooms("all");
    fetchReports();
  }, [fetchThemeState, fetchSessionAndUsers, fetchRooms, fetchReports]);

  // Застосовуємо клас денної/нічної теми до body на основі відповіді сервера
  useEffect(() => {
    if (themeState.mode === "day") {
      document.body.classList.add("theme-day");
    } else {
      document.body.classList.remove("theme-day");
    }
  }, [themeState.mode]);

  const handleToggleThemeCookie = async (newMode) => {
    await fetch(`${API_URL}/theme-cookie`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ mode: newMode })
    });
    fetchThemeState();
  };

  const handleClaimBonus = async (baseAmount) => {
    if (!currentUser) return;
    const finalAmount = Math.round(baseAmount * (themeState.bonusMultiplier || 1));
    const res = await fetch(`${API_URL}/users/bonus`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username: currentUser.username, amount: finalAmount })
    });
    const data = await res.json();
    if (data.ok) {
      setCurrentUser(data.user);
      setUsers(data.users);
    }
  };

  const handleLogin = async (login, pass) => {
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username: login, password: pass })
    });
    const data = await res.json();
    if (data.ok) {
      setCurrentUser(data.user);
      setUsers(data.users);
    }
    return { ok: data.ok, message: data.message };
  };

  const handleRegister = async (login, pass) => {
    const res = await fetch(`${API_URL}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username: login, password: pass })
    });
    const data = await res.json();
    if (data.ok) {
      setCurrentUser(data.user);
      setUsers(data.users);
    }
    return { ok: data.ok, message: data.message };
  };

  const handleLogout = async () => {
    await fetch(`${API_URL}/logout`, {
      method: "POST",
      credentials: "include"
    });
    setCurrentUser(null);
  };

  const handleUpdateAvatar = async (avatarDataUrl) => {
    if (!currentUser) return;
    const res = await fetch(`${API_URL}/users/avatar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username: currentUser.username, avatar: avatarDataUrl })
    });
    const data = await res.json();
    if (data.ok) {
      setCurrentUser(data.user);
      setUsers(data.users);
    }
  };

  const handleGrantChips = async (rawQuery, amount) => {
    const res = await fetch(`${API_URL}/admin/grant`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ query: rawQuery, amount })
    });
    const data = await res.json();
    if (data.ok) {
      setUsers(data.users);
      if (currentUser && data.users[currentUser.username]) {
        setCurrentUser(data.users[currentUser.username]);
      }
    }
    return { ok: data.ok, message: data.message };
  };

  const handleFilterRooms = (newBlind) => {
    setRoomFilter(newBlind);
    fetchRooms(newBlind);
  };

  const handleCreateRoom = async (newRoom) => {
    await fetch(`${API_URL}/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(newRoom)
    });
    fetchRooms(roomFilter);
  };

  const handleDeleteRoom = async (roomId) => {
    await fetch(`${API_URL}/rooms/${roomId}`, {
      method: "DELETE",
      credentials: "include"
    });
    fetchRooms(roomFilter);
  };

  const handleJoinTable = async (room) => {
    const requiredBuyIn = Number(room.buyIn);
    if (!currentUser) {
      alert("Спочатку увійдіть у свій акаунт на вкладці «Аккаунт», щоб сісти за стіл на фішки!");
      setActivePage("leaderboard");
      return;
    }
    if (currentUser.balance < requiredBuyIn) {
      alert(`Недостатньо фішок! Потрібно ${requiredBuyIn} фішок, а на балансі ${currentUser.balance}.`);
      return;
    }
    const res = await fetch(`${API_URL}/users/balance-sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username: currentUser.username, delta: -requiredBuyIn })
    });
    const data = await res.json();
    if (data.ok) {
      setCurrentUser(data.user);
      setUsers(data.users);
      setTableBuyIn(requiredBuyIn);
      setActiveRoom(room);
      setActivePage("table");
    }
  };

  const handleLeaveTable = async (remainingStack) => {
    if (currentUser && tableBuyIn > 0) {
      const res = await fetch(`${API_URL}/users/balance-sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username: currentUser.username, delta: remainingStack })
      });
      const data = await res.json();
      if (data.ok) {
        setCurrentUser(data.user);
        setUsers(data.users);
      }
    }
    setTableBuyIn(0);
    setActiveRoom(null);
    setActivePage("lobby");
  };

  const handleSendReport = async (report) => {
    const res = await fetch(`${API_URL}/reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(report)
    });
    const data = await res.json();
    if (data.ok) setReports(data.reports);
  };

  const handleBanUser = async (reportId, authorRaw) => {
    const res = await fetch(`${API_URL}/admin/ban`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ reportId, author: authorRaw })
    });
    const data = await res.json();
    if (data.ok) {
      setUsers(data.users);
      setReports(data.reports);
      alert(`Користувача ${authorRaw} заблоковано на сервері!`);
    }
  };

  const handleUnbanUser = async (username) => {
    const res = await fetch(`${API_URL}/admin/unban`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username })
    });
    const data = await res.json();
    if (data.ok) setUsers(data.users);
  };

  const handleDismissReport = async (reportId) => {
    const res = await fetch(`${API_URL}/reports/${reportId}`, {
      method: "DELETE",
      credentials: "include"
    });
    const data = await res.json();
    if (data.ok) setReports(data.reports);
  };

  return (
    <>
      <Header
        activePage={activePage}
        onNavigate={setActivePage}
        currentUser={currentUser}
        themeState={themeState}
        onToggleTheme={handleToggleThemeCookie}
      />

      {activePage === "home" && (
        <HomePage
          currentUser={currentUser}
          themeState={themeState}
          onClaimBonus={handleClaimBonus}
          onNavigate={setActivePage}
        />
      )}

      {activePage === "lobby" && (
        <LobbyPage
          rooms={rooms}
          activeFilter={roomFilter}
          onFilterChange={handleFilterRooms}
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