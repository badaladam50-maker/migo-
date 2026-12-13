const navButtons = document.querySelectorAll(".nav-item");
const screens = document.querySelectorAll(".screen");
const chatSearchWrap = document.querySelector("#chat-search-wrap");
const chatSearch = document.querySelector("#chat-search");
const chatRows = document.querySelectorAll(".chat-row");
const emptySearch = document.querySelector("#empty-search");
const conversation = document.querySelector("#screen-conversation");
const messageHistory = document.querySelector("#message-history");
const messageInput = document.querySelector("#message-input");
const attachmentMenu = document.querySelector("#attachment-menu");
const toast = document.querySelector("#toast");
const tabTitles = {
  settings: "Настройки",
  calls: "Звонки",
  chats: "Чаты",
  profile: "Профиль",
};
const messagesByChat = {
  alexander: [
    { from: "them", text: "Привет! Как дела?", time: "12:40" },
    { from: "me", text: "Привет! Всё хорошо 😊", time: "12:41" },
    { from: "them", text: "Давай созвонимся?", time: "12:42" },
  ],
  team: [
    { from: "them", text: "Добро пожаловать в MIGO!", time: "Вчера" },
    { from: "me", text: "Спасибо! Рад быть здесь.", time: "Вчера" },
  ],
};

let toastTimeout;
let activeChatId = null;

function showToast(message) {
  window.clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.classList.remove("hidden");
  toastTimeout = window.setTimeout(() => toast.classList.add("hidden"), 3200);
}

function openTab(tabName) {
  document.body.classList.remove("in-conversation");
  navButtons.forEach((button) => {
    const isActive = button.dataset.tab === tabName;
    button.classList.toggle("active", isActive);
    if (isActive) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  });

  screens.forEach((screen) => {
    screen.classList.toggle("hidden", screen.dataset.screen !== tabName);
  });

  document.title = `MIGO — ${tabTitles[tabName]}`;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderMessages(chatId) {
  messageHistory.replaceChildren();
  const dateLabel = document.createElement("div");
  dateLabel.className = "message-day";
  dateLabel.textContent = chatId === "team" ? "Недавно" : "Сегодня";
  messageHistory.append(dateLabel);

  messagesByChat[chatId].forEach((message) => {
    const bubble = document.createElement("article");
    bubble.className = `message ${message.from === "me" ? "message-outgoing" : "message-incoming"}`;

    const text = document.createElement("p");
    text.className = "message-text";
    text.textContent = message.text;

    const meta = document.createElement("div");
    meta.className = "message-meta";
    const time = document.createElement("time");
    time.textContent = message.time;
    meta.append(time);

    if (message.from === "me") {
      const localLabel = document.createElement("span");
      localLabel.className = "message-local-label";
      localLabel.textContent = "демо";
      meta.append(localLabel);
    }

    bubble.append(text, meta);
    messageHistory.append(bubble);
  });

  messageHistory.scrollTop = messageHistory.scrollHeight;
}

function openConversation(chatRow) {
  activeChatId = chatRow.dataset.chatId;
  document.querySelector("#conversation-name").textContent = chatRow.dataset.chatName;
  document.querySelector("#conversation-status").textContent =
    activeChatId === "team" ? "Групповой чат · демо" : "В сети · демо";

  const avatar = document.querySelector("#conversation-avatar");
  avatar.classList.remove("avatar-blue", "avatar-violet");
  avatar.classList.add(chatRow.dataset.chatAvatar);
  avatar.textContent = chatRow.dataset.chatInitial;

  chatRow.querySelector(".unread-count")?.remove();
  renderMessages(activeChatId);
  screens.forEach((screen) => screen.classList.toggle("hidden", screen !== conversation));
  document.body.classList.add("in-conversation");
  document.title = `MIGO — ${chatRow.dataset.chatName}`;
  attachmentMenu.classList.add("hidden");
  window.scrollTo({ top: 0 });
}

function sendDemoMessage(event) {
  event.preventDefault();
  const text = messageInput.value.trim();
  if (!text || !activeChatId) return;

  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  messagesByChat[activeChatId].push({ from: "me", text, time });
  renderMessages(activeChatId);
  messageInput.value = "";

  const activeRow = document.querySelector(`[data-chat-id="${activeChatId}"]`);
  activeRow.querySelector(".chat-preview > span:first-child").textContent = text;
  activeRow.querySelector(".chat-title time").textContent = time;
}

navButtons.forEach((button) => {
  button.addEventListener("click", () => openTab(button.dataset.tab));
});

chatRows.forEach((row) => {
  row.addEventListener("click", () => openConversation(row));
});

document.querySelector("#search-toggle").addEventListener("click", () => {
  const isOpening = chatSearchWrap.classList.contains("hidden");
  chatSearchWrap.classList.toggle("hidden", !isOpening);
  if (isOpening) chatSearch.focus();
  if (!isOpening) {
    chatSearch.value = "";
    chatSearch.dispatchEvent(new Event("input"));
  }
});

chatSearch.addEventListener("input", () => {
  const query = chatSearch.value.trim().toLocaleLowerCase("ru");
  let visibleCount = 0;

  chatRows.forEach((row) => {
    const matches = row.textContent.toLocaleLowerCase("ru").includes(query);
    row.classList.toggle("hidden", !matches);
    if (matches) visibleCount += 1;
  });

  emptySearch.classList.toggle("hidden", visibleCount > 0);
});

document.querySelector("#conversation-back").addEventListener("click", () => openTab("chats"));
document.querySelector("#message-form").addEventListener("submit", sendDemoMessage);

document.querySelector("#attachment-toggle").addEventListener("click", () => {
  const isOpening = attachmentMenu.classList.contains("hidden");
  attachmentMenu.classList.toggle("hidden", !isOpening);
  document.querySelector("#attachment-toggle").setAttribute("aria-expanded", String(isOpening));
});

document.querySelectorAll(".attachment-option").forEach((button) => {
  button.addEventListener("click", () => {
    attachmentMenu.classList.add("hidden");
    document.querySelector("#attachment-toggle").setAttribute("aria-expanded", "false");
    showToast(`Отправка «${button.dataset.attachment}» пока не подключена.`);
  });
});

document.querySelector("#voice-message").addEventListener("click", () => {
  showToast("Запись голосовых сообщений пока не подключена. Микрофон не используется.");
});

document.querySelectorAll(".demo-action").forEach((button) => {
  button.addEventListener("click", () => showToast(`${button.dataset.demo} пока не подключено.`));
});

document.querySelector(".brand").addEventListener("click", (event) => {
  event.preventDefault();
  openTab("chats");
});

console.log("MIGO: демонстрационный интерфейс запущен.");
