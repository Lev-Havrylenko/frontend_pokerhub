/* =========================================================
   PokerHub — Клієнтська логіка (Лабораторна робота №3)
   Чистий JavaScript (ES6+), DOM API та система подій
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_USERS_KEY = "pokerhub_users_v1";
  const STORAGE_SESSION_KEY = "pokerhub_current_user_v1";
  const STORAGE_ROOMS_KEY = "pokerhub_rooms_v1";
  const STORAGE_BONUS_KEY = "pokerhub_bonus_next_ts_v1";
  const STORAGE_REPORTS_KEY = "pokerhub_reports_v1";

  // 1. Базові наперед задані облікові записи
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

  function getUsers() {
    const raw = localStorage.getItem(STORAGE_USERS_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(DEFAULT_USERS));
      return { ...DEFAULT_USERS };
    }
    return JSON.parse(raw);
  }

  function saveUsers(users) {
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
  }

  function getCurrentUser() {
    const username = localStorage.getItem(STORAGE_SESSION_KEY);
    if (!username) return null;
    const users = getUsers();
    return users[username] || null;
  }

  function updateUserRecord(updatedUser) {
    const users = getUsers();
    users[updatedUser.username] = updatedUser;
    saveUsers(users);
    syncHeaderBalance();
  }

  // Синхронізація балансу в шапці на всіх сторінках
  function syncHeaderBalance() {
    const badge = document.querySelector(".balance-badge");
    if (!badge) return;
    const user = getCurrentUser();
    const amount = user ? user.balance : 3000;
    badge.innerHTML = `<span class="chip-dot" aria-hidden="true"></span> ${amount.toLocaleString("uk-UA")} фішок`;
  }

  syncHeaderBalance();

  /* =========================================================
     2. ГОЛОВНА СТОРІНКА (index.html): Індивідуальний 4-годинний бонус
     ========================================================= */
  const claimBonusBtn = document.getElementById("claim-bonus-btn");
  const bonusTimerEl = document.getElementById("bonus-timer");

  if (claimBonusBtn && bonusTimerEl) {
    const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;

    function getUserBonusKey() {
      const user = getCurrentUser();
      return user ? `${STORAGE_BONUS_KEY}_${user.username}` : null;
    }

    function formatDuration(ms) {
      const totalSec = Math.max(0, Math.floor(ms / 1000));
      const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
      const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
      const s = String(totalSec % 60).padStart(2, "0");
      return `${h}:${m}:${s}`;
    }

    function refreshBonusWidget() {
      const key = getUserBonusKey();
      const nextTs = key ? Number(localStorage.getItem(key) || 0) : 0;
      const remaining = nextTs - Date.now();

      if (key && remaining > 0) {
        bonusTimerEl.textContent = formatDuration(remaining);
        claimBonusBtn.disabled = true;
        claimBonusBtn.setAttribute("aria-disabled", "true");
        claimBonusBtn.textContent = "Бонус уже отримано";
      } else {
        bonusTimerEl.textContent = "00:00:00";
        claimBonusBtn.disabled = false;
        claimBonusBtn.removeAttribute("aria-disabled");
        claimBonusBtn.textContent = "Забрати +1 500 фішок";
      }
    }

    claimBonusBtn.addEventListener("click", () => {
      const user = getCurrentUser();
      if (!user) {
        alert("Спочатку увійдіть у свій акаунт на сторінці «Аккаунт» (наприклад, player / 123456), щоб зарахувати 1 500 фішок!");
        return;
      }
      user.balance += 1500;
      updateUserRecord(user);
      localStorage.setItem(`${STORAGE_BONUS_KEY}_${user.username}`, String(Date.now() + FOUR_HOURS_MS));
      refreshBonusWidget();
    });

    refreshBonusWidget();
    setInterval(refreshBonusWidget, 1000);
  }

  /* =========================================================
     3. СТОРІНКА РЕЙТИНГУ ТА АККАУНТУ (leaderboard.html)
     ========================================================= */
  const authForm = document.getElementById("auth-form");
  const usernameInput = document.getElementById("login-username");
  const passwordInput = document.getElementById("login-password");
  const authMessage = document.getElementById("auth-message");
  const registerBtn = document.getElementById("btn-register");
  const adminSection = document.getElementById("admin-section");

  function setAuthFeedback(text, isError = false) {
    if (!authMessage) return;
    authMessage.textContent = text;
    authMessage.style.color = isError ? "#ef5350" : "#4caf50";
  }

  function renderProfileState() {
    const nicknameEl = document.getElementById("profile-nickname");
    const statsEl = document.querySelector(".profile-stats");
    const avatarImg = document.querySelector(".profile-avatar");
    const rankPill = document.querySelector(".profile-name-row .rank-pill");
    const nameRow = document.querySelector(".profile-name-row");
    const user = getCurrentUser();

    if (!nicknameEl) return;

    // Прибираємо стару кнопку виходу, якщо вона була
    const oldLogoutBtn = document.getElementById("btn-logout");
    if (oldLogoutBtn) oldLogoutBtn.remove();

    if (!user) {
      nicknameEl.textContent = "Гість (Не авторизовано)";
      if (statsEl) {
        statsEl.innerHTML = `Баланс: <strong>3 000 фішок</strong> &bull; Рейтинг: <strong>0 RP</strong> &bull; Перемог: <strong>0</strong>`;
      }
      if (rankPill) rankPill.textContent = "Bronze";
      if (adminSection) adminSection.hidden = true;
      return;
    }

    nicknameEl.textContent = `${user.username} (${user.id})`;
    if (statsEl) {
      statsEl.innerHTML = `Баланс: <strong>${user.balance.toLocaleString("uk-UA")} фішок</strong> &bull; Рейтинг: <strong>${user.rp} RP</strong> &bull; Перемог: <strong>${user.wins}</strong>`;
    }
    if (rankPill) {
      rankPill.textContent = user.rp >= 1500 ? "Gold Master" : user.rp >= 500 ? "Silver" : "Bronze";
    }
    if (avatarImg && user.avatar) {
      avatarImg.src = user.avatar;
    }

    // Додаємо кнопку "Вийти" поруч із нікнеймом
    if (nameRow) {
      const logoutBtn = document.createElement("button");
      logoutBtn.type = "button";
      logoutBtn.id = "btn-logout";
      logoutBtn.className = "btn btn-secondary btn-sm";
      logoutBtn.textContent = "Вийти";
      logoutBtn.addEventListener("click", () => {
        localStorage.removeItem(STORAGE_SESSION_KEY);
        syncHeaderBalance();
        renderProfileState();
        setAuthFeedback("Ви вийшли з облікового запису.", false);
      });
      nameRow.appendChild(logoutBtn);
    }

    // Адмін-панель відкрита ТІЛЬКИ для ролі admin
    if (adminSection) {
      adminSection.hidden = user.role !== "admin";
    }
  }

  if (authForm && usernameInput && passwordInput) {
    usernameInput.addEventListener("blur", () => {
      if (usernameInput.value.trim().length < 3) {
        usernameInput.style.borderColor = "#d32f2f";
        setAuthFeedback("Логін повинен містити щонайменше 3 символи.", true);
      } else {
        usernameInput.style.borderColor = "#2e7d32";
        setAuthFeedback("");
      }
    });

    passwordInput.addEventListener("blur", () => {
      if (passwordInput.value.length < 6) {
        passwordInput.style.borderColor = "#d32f2f";
        setAuthFeedback("Пароль повинен містити щонайменше 6 символів.", true);
      } else {
        passwordInput.style.borderColor = "#2e7d32";
        setAuthFeedback("");
      }
    });

    authForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const login = usernameInput.value.trim();
      const pass = passwordInput.value;
      const users = getUsers();

      if (!users[login]) {
        setAuthFeedback("Помилка: користувача з таким логіном не знайдено. Натисніть «Зареєструватися».", true);
        return;
      }

      if (users[login].password !== pass) {
        setAuthFeedback("Помилка: невірний пароль!", true);
        return;
      }

      if (users[login].banned) {
        setAuthFeedback("Доступ заборонено: ваш акаунт заблоковано адміністратором!", true);
        return;
      }

      localStorage.setItem(STORAGE_SESSION_KEY, login);
      syncHeaderBalance();
      renderProfileState();
      setAuthFeedback(`Успішний вхід! Ласкаво просимо, ${login}.`, false);
    });

    if (registerBtn) {
      registerBtn.addEventListener("click", () => {
        const login = usernameInput.value.trim();
        const pass = passwordInput.value;

        if (login.length < 3 || pass.length < 6) {
          setAuthFeedback("Для реєстрації введіть логін (від 3 символів) та пароль (від 6 символів).", true);
          return;
        }

        const users = getUsers();
        if (users[login]) {
          setAuthFeedback("Такий логін уже зайнятий. Оберіть інший або натисніть «Увійти».", true);
          return;
        }

        const randomId = "#" + Math.floor(1002 + Math.random() * 8990);
        users[login] = {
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

        saveUsers(users);
        localStorage.setItem(STORAGE_SESSION_KEY, login);
        syncHeaderBalance();
        renderProfileState();
        setAuthFeedback(`Новий профіль ${login} (${randomId}) створено! Нараховано стартові 3 000 фішок.`, false);
      });
    }

    // Завантаження власного аватара
    const avatarForm = document.getElementById("avatar-upload-form");
    const avatarFileInput = document.getElementById("avatar-file");
    if (avatarForm && avatarFileInput) {
      avatarForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const user = getCurrentUser();
        const file = avatarFileInput.files && avatarFileInput.files[0];
        if (!user) {
          alert("Спочатку увійдіть у профіль!");
          return;
        }
        if (!file) {
          alert("Оберіть файл зображення (PNG або JPG).");
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          user.avatar = reader.result;
          updateUserRecord(user);
          renderProfileState();
        };
        reader.readAsDataURL(file);
      });
    }

    // Адмін-панель: видача фішок за ID або логіном
    const adminChipsForm = document.getElementById("admin-chips-form");
    if (adminChipsForm) {
      adminChipsForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const rawQuery = document.getElementById("target-user-id").value.trim();
        const normalizedId = rawQuery.startsWith("#") ? rawQuery : `#${rawQuery}`;
        const grantAmount = Number(document.getElementById("grant-amount").value);
        const users = getUsers();

        const targetUser = Object.values(users).find(
          (u) => u.id === rawQuery || u.id === normalizedId || u.username.toLowerCase() === rawQuery.toLowerCase()
        );

        if (!targetUser) {
          const available = Object.values(users).map((u) => `${u.username} (${u.id})`).join(", ");
          alert(`Гравця "${rawQuery}" не знайдено.\nДоступні акаунти: ${available}`);
          return;
        }

        targetUser.balance += grantAmount;
        saveUsers(users);
        syncHeaderBalance();
        renderProfileState();
        alert(`Адміністратор нарахував +${grantAmount} фішок гравцю ${targetUser.username} (${targetUser.id}). Новий баланс: ${targetUser.balance} фішок.`);
      });
    }

    // Адмін-панель: черга скарг та бан порушника
    const moderationTextEl = document.querySelector(".empty-moderation-text");
    if (moderationTextEl) {
      const renderReportsQueue = () => {
        const reports = JSON.parse(localStorage.getItem(STORAGE_REPORTS_KEY) || "[]");
        if (reports.length === 0) {
          moderationTextEl.textContent = "Активних скарг із чатів ігрових столів наразі немає.";
          return;
        }
        moderationTextEl.innerHTML = reports
          .map(
            (r) => `
            <div style="background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 8px; padding: 8px 10px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
              <div>
                <strong style="color: var(--gold);">${r.author}</strong> <small>(${r.time})</small>:
                <div style="color: var(--text-main);">${r.text}</div>
              </div>
              <div style="display: flex; gap: 6px;">
                <button type="button" class="btn btn-danger btn-sm ban-user-btn" data-id="${r.id}" data-author="${r.author}">Забанити</button>
                <button type="button" class="btn btn-secondary btn-sm dismiss-report-btn" data-id="${r.id}">Відхилити</button>
              </div>
            </div>`
          )
          .join("");
      };

      moderationTextEl.addEventListener("click", (event) => {
        const banBtn = event.target.closest(".ban-user-btn");
        if (banBtn) {
          const id = Number(banBtn.dataset.id);
          const authorName = banBtn.dataset.author.replace(/\s*\(.*\)$/, "").trim();
          const users = getUsers();

          if (users[authorName]) {
            if (users[authorName].role === "admin") {
              alert("Неможливо заблокувати адміністратора!");
              return;
            }
            users[authorName].banned = true;
            saveUsers(users);
            alert(`Користувача ${authorName} заблоковано! Вхід в акаунт та чат для нього закрито.`);
          } else {
            alert(`Скаргу на гостя "${authorName}" зафіксовано (акаунт не зареєстрований).`);
          }

          const reports = JSON.parse(localStorage.getItem(STORAGE_REPORTS_KEY) || "[]").filter(
            (r) => r.id !== id
          );
          localStorage.setItem(STORAGE_REPORTS_KEY, JSON.stringify(reports));
          renderReportsQueue();
          return;
        }

        const closeBtn = event.target.closest(".dismiss-report-btn");
        if (closeBtn) {
          const id = Number(closeBtn.dataset.id);
          const reports = JSON.parse(localStorage.getItem(STORAGE_REPORTS_KEY) || "[]").filter(
            (r) => r.id !== id
          );
          localStorage.setItem(STORAGE_REPORTS_KEY, JSON.stringify(reports));
          renderReportsQueue();
        }
      });

      renderReportsQueue();
    }

    // Відновлюємо стан профілю при кожному відкритті сторінки
    renderProfileState();
  }

  /* =========================================================
     4. ЛОБІ КІМНАТ (lobby.html) — система подій без if
     ========================================================= */
  const roomsContainer = document.getElementById("rooms-container");
  const createRoomForm = document.getElementById("create-room-form");
  const filterButtons = document.querySelectorAll(".filter-buttons .filter-chip");

  if (roomsContainer) {
    function getSavedRooms() {
      return JSON.parse(localStorage.getItem(STORAGE_ROOMS_KEY) || "[]");
    }

    function saveRooms(rooms) {
      localStorage.setItem(STORAGE_ROOMS_KEY, JSON.stringify(rooms));
    }

    const blindCategoryMap = {
      "10/20": { code: "low", badge: "Bronze+", cls: "rank-bronze" },
      "50/100": { code: "mid", badge: "Silver+", cls: "rank-silver" },
      "250/500": { code: "high", badge: "Gold / Master", cls: "rank-gold" }
    };

    function renderRoomsList() {
      const rooms = getSavedRooms();
      roomsContainer.innerHTML = "";

      if (rooms.length === 0) {
        roomsContainer.innerHTML = `
          <div class="empty-rooms-state" id="empty-rooms-msg">
            <span class="empty-icon" aria-hidden="true">♠</span>
            <h3>Активних кімнат наразі немає</h3>
            <p>Створіть першу ігрову кімнату у формі праворуч, обравши бажані блайнди та кількість місць.</p>
          </div>
        `;
        return;
      }

      rooms.forEach((room) => {
        const meta = blindCategoryMap[room.blinds] || blindCategoryMap["50/100"];
        const article = document.createElement("article");
        article.className = "room-card";
        article.dataset.blind = meta.code;
        article.innerHTML = `
          <div class="room-info">
            <div class="room-top">
              <span class="rank-pill ${meta.cls}">${meta.badge}</span>
              <h3>${room.name}</h3>
            </div>
            <p class="room-meta">
              Блайнди: <strong>${room.blinds}</strong> &bull; Мін. вхід: <strong>${room.buyIn} фішок</strong> &bull; Хост: <em>${room.host}</em>
            </p>
          </div>
          <div class="room-actions">
            <span class="seats-badge">1 / ${room.maxPlayers} місць</span>
            <a href="table.html" class="btn btn-primary">Сісти за стіл</a>
          </div>
        `;
        roomsContainer.appendChild(article);
      });
    }

    const filterStrategies = {
      all: (cards) => cards.forEach((c) => (c.style.display = "flex")),
      low: (cards) => cards.forEach((c) => (c.style.display = c.dataset.blind === "low" ? "flex" : "none")),
      mid: (cards) => cards.forEach((c) => (c.style.display = c.dataset.blind === "mid" ? "flex" : "none")),
      high: (cards) => cards.forEach((c) => (c.style.display = c.dataset.blind === "high" ? "flex" : "none"))
    };

    roomsContainer.addEventListener("poker:filter-rooms", (event) => {
      const cards = roomsContainer.querySelectorAll(".room-card");
      const strategy = filterStrategies[event.detail.filter];
      strategy(cards);
    });

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        roomsContainer.dispatchEvent(
          new CustomEvent("poker:filter-rooms", { detail: { filter: btn.dataset.filter } })
        );
      });
    });

    if (createRoomForm) {
      createRoomForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const user = getCurrentUser();
        const formData = new FormData(createRoomForm);

        const newRoom = {
          name: String(formData.get("roomName")).trim(),
          blinds: String(formData.get("blinds")),
          buyIn: Number(formData.get("buyIn")),
          maxPlayers: String(formData.get("maxPlayers")),
          host: user ? user.username : "Гість"
        };

        const rooms = getSavedRooms();
        rooms.unshift(newRoom);
        saveRooms(rooms);
        renderRoomsList();
        createRoomForm.reset();
      });
    }

    renderRoomsList();
  }

  /* =========================================================
     5. ІГРОВИЙ СТІЛ (table.html) — живий повзунок, дії, чат і скарги
     ========================================================= */
  const raiseRange = document.getElementById("raise-range");
  const raiseAmountLabel = document.getElementById("raise-amount-label");
  const btnRaise = document.getElementById("btn-raise");
  const actionControlsBar = document.querySelector(".action-controls-bar");
  const potValueEl = document.getElementById("pot-value");
  const heroStackEl = document.getElementById("hero-stack");
  const chatForm = document.getElementById("table-chat-form");
  const chatMessagesEl = document.getElementById("chat-messages");

  if (raiseRange && raiseAmountLabel) {
    const syncRaiseDisplay = () => {
      raiseAmountLabel.textContent = raiseRange.value;
      if (btnRaise) {
        btnRaise.textContent = `Рейз (Raise ${raiseRange.value})`;
      }
    };
    raiseRange.addEventListener("input", syncRaiseDisplay);
    syncRaiseDisplay();
  }

  if (actionControlsBar && potValueEl && heroStackEl) {
    let currentPot = 150;
    let currentStack = 2850;

    function appendSystemLog(text) {
      if (!chatMessagesEl) return;
      const div = document.createElement("div");
      div.className = "chat-msg system-msg";
      div.innerHTML = `<strong>Дилер:</strong> ${text}`;
      chatMessagesEl.appendChild(div);
      chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    }

    function updateTableNumbers() {
      potValueEl.textContent = `${currentPot.toLocaleString("uk-UA")} фішок`;
      heroStackEl.textContent = `${currentStack.toLocaleString("uk-UA")} фішок`;
      if (raiseRange) raiseRange.max = String(currentStack);
    }

    actionControlsBar.addEventListener("table:btn-fold", () => {
      appendSystemLog("Ви скинули карти (Fold). Очікування наступної роздачі.");
    });

    actionControlsBar.addEventListener("table:btn-call", () => {
      const callCost = Math.min(100, currentStack);
      currentStack -= callCost;
      currentPot += callCost;
      updateTableNumbers();
      appendSystemLog(`Ви зрівняли ставку (Call ${callCost} фішок).`);
    });

    actionControlsBar.addEventListener("table:btn-raise", () => {
      const raiseVal = Math.min(Number(raiseRange.value), currentStack);
      currentStack -= raiseVal;
      currentPot += raiseVal;
      updateTableNumbers();
      appendSystemLog(`Ви підвищили ставку (Raise +${raiseVal} фішок)!`);
    });

    actionControlsBar.querySelectorAll(".action-buttons button").forEach((btn) => {
      btn.addEventListener("click", () => {
        actionControlsBar.dispatchEvent(new CustomEvent(`table:${btn.id}`));
      });
    });
  }

  // Скарга на повідомлення в чаті
  if (chatMessagesEl) {
    chatMessagesEl.addEventListener("click", (event) => {
      const reportBtn = event.target.closest(".report-btn");
      if (!reportBtn || reportBtn.dataset.reported === "true") return;

      const msgEl = reportBtn.closest(".chat-msg");
      const author = msgEl.querySelector(".msg-author")?.textContent.replace(":", "") || "Гравець";
      const text = msgEl.querySelector("p")?.textContent || "";

      const reports = JSON.parse(localStorage.getItem(STORAGE_REPORTS_KEY) || "[]");
      reports.unshift({
        id: Date.now(),
        author,
        text,
        time: new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" })
      });
      localStorage.setItem(STORAGE_REPORTS_KEY, JSON.stringify(reports));

      reportBtn.dataset.reported = "true";
      reportBtn.textContent = "✓";
      reportBtn.style.color = "#ef5350";
      reportBtn.title = "Скаргу надіслано адміністратору";

      const notice = document.createElement("div");
      notice.className = "chat-msg system-msg";
      notice.innerHTML = `<strong>Модерація:</strong> Скаргу на повідомлення від <em>${author}</em> передано адміністратору.`;
      chatMessagesEl.appendChild(notice);
      chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    });
  }

  // Відправка повідомлення в чат (з перевіркою бану)
  if (chatForm && chatMessagesEl) {
    const activeUser = getCurrentUser();
    if (activeUser && activeUser.banned) {
      const chatInput = document.getElementById("chat-input");
      if (chatInput) {
        chatInput.disabled = true;
        chatInput.placeholder = "Ваш акаунт заблоковано в чаті";
      }
    } else {
      chatForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const input = document.getElementById("chat-input");
        const text = input.value.trim();
        const user = getCurrentUser();
        const author = user ? user.username : "Lev (Ви)";

        const msgDiv = document.createElement("div");
        msgDiv.className = "chat-msg user-msg";
        msgDiv.innerHTML = `
          <div class="msg-meta">
            <span class="msg-author">${author}:</span>
            <button type="button" class="report-btn" title="Поскаржитись на повідомлення" aria-label="Надіслати скаргу">⚠</button>
          </div>
          <p></p>
        `;
        msgDiv.querySelector("p").textContent = text;
        chatMessagesEl.appendChild(msgDiv);
        chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
        input.value = "";
      });
    }
  }
});