import { useState, useEffect, useCallback } from "react";
import { Routes, Route, useNavigate } from "react-router-dom";
import Header from "./components/Header";
import Footer from "./components/Footer";
import HomePage from "./components/HomePage";
import LobbyPage from "./components/LobbyPage";
import TablePage from "./components/TablePage";
import LeaderboardPage from "./components/LeaderboardPage";

const API_URL = "http://localhost:3001/api";
export default function App() {
  const navigate = useNavigate();
  const [users, setUsers] = useState({});
  const [currentUser, setCurrentUser] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [roomFilter, setRoomFilter] = useState("all");
  const [reports, setReports] = useState([]);
  const [serverStatsText, setServerStatsText] = useState("");
  const [themeState, setThemeState] = useState({
    mode: "night",
    source: "server_clock",
    serverTime: "",
    bannerTitle: "Завантаження стану сервера...",
    bonusMultiplier: 1.0
  });

  const fetchThemeState = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/theme-state`, { credentials: "include" });
      setThemeState(await res.json());
    } catch (err) {
      console.error(err);
    }
  }, []);

  // Отримуємо текстовий звіт із 3-го API-файлу (GET /api/stats/summary.txt)
  const fetchStatsSummary = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/stats/summary.txt`);
      setServerStatsText(await res.text());
    } catch (err) {
      console.error(err);
    }
  }, []);

  const fetchSessionAndUsers = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/session`, { credentials: "include" });
      const data = await res.json();
      setCurrentUser(data.currentUser);
      setUsers(data.users || {});
    } catch (err) {
      console.error(err);
    }
  }, []);

  const fetchRooms = useCallback(async (blind = roomFilter) => {
    try {
      const res = await fetch(`${API_URL}/rooms?blind=${encodeURIComponent(blind)}`, {
        credentials: "include"
      });
      const data = await res.json();
      setRooms(data.rooms || []);
    } catch (err) {
      console.error(err);
    }
  }, [roomFilter]);

  const fetchReports = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/reports`, { credentials: "include" });
      const data = await res.json();
      setReports(data.reports || []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    fetchThemeState();
    fetchStatsSummary();
    fetchSessionAndUsers();
    fetchRooms(roomFilter);
    fetchReports();

    const lobbySync = setInterval(() => {
      fetchRooms(roomFilter);
    }, 2000);
    return () => clearInterval(lobbySync);
  }, [fetchThemeState, fetchStatsSummary, fetchSessionAndUsers, fetchRooms, fetchReports, roomFilter]);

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
      fetchStatsSummary();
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
      fetchStatsSummary();
    }
    return { ok: data.ok, message: data.message };
  };

  const handleLogout = async () => {
    await fetch(`${API_URL}/logout`, { method: "POST", credentials: "include" });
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
    fetchStatsSummary();
  };

  const handleDeleteRoom = async (roomId) => {
    await fetch(`${API_URL}/rooms/${roomId}`, {
      method: "DELETE",
      credentials: "include"
    });
    fetchRooms(roomFilter);
    fetchStatsSummary();
  };

  // Вхід у кімнату з реальною посадкою на сервері та переходом на /table/:roomId
  const handleJoinTable = async (room) => {
    const requiredBuyIn = Number(room.buyIn);
    if (!currentUser) {
      alert("Спочатку увійдіть у свій акаунт на вкладці «Аккаунт», щоб сісти за стіл!");
      navigate("/leaderboard");
      return;
    }

    const alreadySeated = (room.players || []).some((p) => p.username === currentUser.username);
    if (!alreadySeated) {
      if (currentUser.balance < requiredBuyIn) {
        alert(`Недостатньо фішок! Потрібно ${requiredBuyIn}, а на балансі ${currentUser.balance}.`);
        return;
      }
      const syncRes = await fetch(`${API_URL}/users/balance-sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username: currentUser.username, delta: -requiredBuyIn })
      });
      const syncData = await syncRes.json();
      if (syncData.ok) {
        setCurrentUser(syncData.user);
        setUsers(syncData.users);
      }
    }

    const joinRes = await fetch(`${API_URL}/rooms/${room.id}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username: currentUser.username, stack: requiredBuyIn })
    });
    const joinData = await joinRes.json();
    if (!joinData.ok) {
      alert(joinData.message || "Не вдалося сісти за стіл");
      return;
    }

    fetchStatsSummary();
    navigate(`/table/${room.id}`);
  };

  // Вихід зі столу з поверненням залишку фішок на баланс
  const handleLeaveTable = async (roomId) => {
    if (currentUser && roomId) {
      const leaveRes = await fetch(`${API_URL}/rooms/${roomId}/leave`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username: currentUser.username })
      });
      const leaveData = await leaveRes.json();
      if (leaveData.ok && leaveData.remainingStack > 0) {
        const syncRes = await fetch(`${API_URL}/users/balance-sync`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ username: currentUser.username, delta: leaveData.remainingStack })
        });
        const syncData = await syncRes.json();
        if (syncData.ok) {
          setCurrentUser(syncData.user);
          setUsers(syncData.users);
        }
      }
    }
    fetchRooms(roomFilter);
    fetchStatsSummary();
    navigate("/lobby");
  };

  const handleSendReport = async (newReport) => {
  setReports((prev) => {
    if (prev.some((r) => r.id === newReport.id)) return prev;
    return [newReport, ...prev];
  });
  try {
    await fetch(`${API_URL}/reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(newReport)
    });
    fetchReports();
  } catch (err) {
    console.error(err);
  }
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
      alert(`Користувача ${authorRaw} заблоковано!`);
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
        currentUser={currentUser}
        themeState={themeState}
        onToggleTheme={handleToggleThemeCookie}
      />

      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              currentUser={currentUser}
              themeState={themeState}
              serverStatsText={serverStatsText}
              onClaimBonus={handleClaimBonus}
              onNavigate={(page) => navigate(page === "home" ? "/" : `/${page}`)}
            />
          }
        />
        <Route
          path="/lobby"
          element={
            <LobbyPage
              rooms={rooms}
              activeFilter={roomFilter}
              onFilterChange={handleFilterRooms}
              onCreateRoom={handleCreateRoom}
              onDeleteRoom={handleDeleteRoom}
              onJoinTable={handleJoinTable}
              currentUser={currentUser}
            />
          }
        />
        <Route
          path="/table"
          element={
            <TablePage
              currentUser={currentUser}
              onLeaveTable={handleLeaveTable}
              onSendReport={handleSendReport}
            />
          }
        />
        <Route
          path="/table/:roomId"
          element={
            <TablePage
              currentUser={currentUser}
              onLeaveTable={handleLeaveTable}
              onSendReport={handleSendReport}
            />
          }
        />
        <Route
          path="/leaderboard"
          element={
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
          }
        />
      </Routes>

      <Footer onNavigate={(page) => navigate(page === "home" ? "/" : `/${page}`)} />
    </>
  );
}