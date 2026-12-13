const navButtons = document.querySelectorAll(".nav-item");
const screens = document.querySelectorAll(".screen");
const chatSearchWrap = document.querySelector("#chat-search-wrap");
const chatSearch = document.querySelector("#chat-search");
let chatRows = document.querySelectorAll(".chat-row");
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
  document.body.classList.remove("secondary-screen");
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
    activeChatId === "team" || activeChatId.startsWith("group-")
      ? "Групповой чат · демо"
      : "В сети · демо";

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

function openSecondaryScreen(screenId, title) {
  document.body.classList.remove("in-conversation");
  document.body.classList.add("secondary-screen");
  screens.forEach((screen) => {
    screen.classList.toggle("hidden", screen.id !== screenId);
  });
  navButtons.forEach((button) => button.classList.remove("active"));
  document.title = `MIGO — ${title}`;
  window.scrollTo({ top: 0 });
}

function ensureChatRow(friendRow) {
  let chatRow = document.querySelector(`#chat-list [data-chat-id="${friendRow.dataset.chatId}"]`);
  if (chatRow) return chatRow;

  chatRow = document.createElement("button");
  chatRow.className = "chat-row";
  chatRow.type = "button";
  chatRow.dataset.chatId = friendRow.dataset.chatId;
  chatRow.dataset.chatName = friendRow.dataset.chatName;
  chatRow.dataset.chatInitial = friendRow.dataset.chatInitial;
  chatRow.dataset.chatAvatar = friendRow.dataset.chatAvatar;

  const avatar = document.createElement("span");
  avatar.className = `avatar ${friendRow.dataset.chatAvatar}`;
  avatar.textContent = friendRow.dataset.chatInitial;

  const copy = document.createElement("span");
  copy.className = "chat-copy";
  const title = document.createElement("span");
  title.className = "chat-title";
  const name = document.createElement("strong");
  name.textContent = friendRow.dataset.chatName;
  const time = document.createElement("time");
  time.textContent = "Сейчас";
  title.append(name, time);
  const preview = document.createElement("span");
  preview.className = "chat-preview";
  const previewText = document.createElement("span");
  previewText.textContent = "Новый чат";
  preview.append(previewText);
  copy.append(title, preview);

  chatRow.append(avatar, copy);
  document.querySelector("#chat-list").prepend(chatRow);
  chatRow.addEventListener("click", () => openConversation(chatRow));
  messagesByChat[friendRow.dataset.chatId] = [
    { from: "them", text: "Начните новую переписку", time: "Сейчас" },
  ];
  chatRows = document.querySelectorAll(".chat-row");
  return chatRow;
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

document.querySelector("#new-chat").addEventListener("click", () => {
  openSecondaryScreen("screen-new-chat", "Новое сообщение");
});
document.querySelector("#new-chat").addEventListener("pointerup", (event) => {
  openSecondaryScreen("screen-new-chat", "Новое сообщение");
});

document.querySelector("#new-chat-back").addEventListener("click", () => openTab("chats"));

document.querySelector("#friend-search").addEventListener("input", () => {
  const query = document.querySelector("#friend-search").value.trim().toLocaleLowerCase("ru");
  let visibleCount = 0;
  document.querySelectorAll(".friend-row").forEach((row) => {
    const matches = row.textContent.toLocaleLowerCase("ru").includes(query);
    row.classList.toggle("hidden", !matches);
    if (matches) visibleCount += 1;
  });
  document.querySelector("#empty-friends").classList.toggle("hidden", visibleCount > 0);
});

document.querySelectorAll(".friend-row").forEach((friendRow) => {
  friendRow.addEventListener("click", () => {
    const chatRow = ensureChatRow(friendRow);
    openConversation(chatRow);
  });
});

document.querySelector("#create-group").addEventListener("click", () => {
  openSecondaryScreen("screen-create-group", "Новая группа");
});

document.querySelector("#create-group-back").addEventListener("click", () => {
  openSecondaryScreen("screen-new-chat", "Новое сообщение");
});

function updateGroupSelection() {
  const selectedRows = document.querySelectorAll(".group-member-row[aria-pressed=\"true\"]");
  const groupName = document.querySelector("#group-name").value.trim();
  document.querySelector("#selected-count").textContent = `Выбрано: ${selectedRows.length}`;

  const canCreate = selectedRows.length > 0 && groupName.length > 0;
  document.querySelector("#create-group-submit").disabled = !canCreate;
  document.querySelector("#group-validation").textContent = canCreate
    ? "Группа готова к созданию"
    : "Введите название и выберите хотя бы одного участника";
}

document.querySelectorAll(".group-member-row").forEach((memberRow) => {
  memberRow.addEventListener("click", () => {
    const isSelected = memberRow.getAttribute("aria-pressed") === "true";
    memberRow.setAttribute("aria-pressed", String(!isSelected));
    updateGroupSelection();
  });
});

document.querySelector("#group-name").addEventListener("input", updateGroupSelection);

document.querySelector("#group-avatar").addEventListener("click", () => {
  showToast("Добавление аватара группы пока не подключено.");
});

document.querySelector("#create-group-submit").addEventListener("click", () => {
  const selectedRows = document.querySelectorAll(".group-member-row[aria-pressed=\"true\"]");
  const groupName = document.querySelector("#group-name").value.trim();
  if (selectedRows.length === 0 || !groupName) return;

  const groupId = `group-${Date.now()}`;
  const chatRow = document.createElement("button");
  chatRow.className = "chat-row";
  chatRow.type = "button";
  chatRow.dataset.chatId = groupId;
  chatRow.dataset.chatName = groupName;
  chatRow.dataset.chatInitial = "G";
  chatRow.dataset.chatAvatar = "avatar-violet";

  const avatar = document.createElement("span");
  avatar.className = "avatar avatar-violet";
  avatar.textContent = "G";
  const copy = document.createElement("span");
  copy.className = "chat-copy";
  const title = document.createElement("span");
  title.className = "chat-title";
  const name = document.createElement("strong");
  name.textContent = groupName;
  const time = document.createElement("time");
  time.textContent = "Сейчас";
  title.append(name, time);
  const preview = document.createElement("span");
  preview.className = "chat-preview";
  const previewText = document.createElement("span");
  previewText.textContent = `Группа создана · ${selectedRows.length} участ.`;
  preview.append(previewText);
  copy.append(title, preview);
  chatRow.append(avatar, copy);
  document.querySelector("#chat-list").prepend(chatRow);
  chatRow.addEventListener("click", () => openConversation(chatRow));

  messagesByChat[groupId] = [
    { from: "them", text: `Группа «${groupName}» создана`, time: "Сейчас" },
  ];
  chatRows = document.querySelectorAll(".chat-row");

  document.querySelector("#group-name").value = "";
  document.querySelectorAll(".group-member-row").forEach((row) => {
    row.setAttribute("aria-pressed", "false");
  });
  updateGroupSelection();
  openConversation(chatRow);
});

let activeFriendRow = null;

document.querySelector("#profile-friends").addEventListener("click", () => {
  openSecondaryScreen("screen-friends", "Друзья");
});

document.querySelector("#friends-back").addEventListener("click", () => openTab("profile"));

document.querySelector("#friends-search").addEventListener("input", () => {
  const query = document.querySelector("#friends-search").value.trim().toLocaleLowerCase("ru");
  let visibleCount = 0;
  document.querySelectorAll(".friend-profile-row").forEach((row) => {
    const matches = row.textContent.toLocaleLowerCase("ru").includes(query);
    row.classList.toggle("hidden", !matches);
    if (matches) visibleCount += 1;
  });
  document.querySelector("#empty-friends-list").classList.toggle("hidden", visibleCount > 0);
  document.querySelector("#friends-count").textContent = String(visibleCount);
});

function openFriendProfile(friendRow) {
  activeFriendRow = friendRow;
  const name = friendRow.dataset.friendName;
  const initial = friendRow.dataset.friendInitial;
  const avatarClass = friendRow.dataset.friendAvatar;
  document.querySelector("#friend-profile-name").textContent = name;
  document.querySelector("#friend-profile-title").textContent = name;
  document.querySelector("#friend-profile-id").textContent = friendRow.dataset.friendIdText;

  const avatar = document.querySelector("#friend-profile-avatar");
  avatar.className = `avatar profile-large-avatar ${avatarClass}`;
  avatar.textContent = initial;
  openSecondaryScreen("screen-friend-profile", name);
}

document.querySelectorAll(".friend-profile-row").forEach((friendRow) => {
  friendRow.addEventListener("click", () => openFriendProfile(friendRow));
});

document.querySelector("#friend-profile-back").addEventListener("click", () => {
  openSecondaryScreen("screen-friends", "Друзья");
});

document.querySelector("#friend-message").addEventListener("click", () => {
  if (!activeFriendRow) return;
  const friendData = {
    dataset: {
      chatId: activeFriendRow.dataset.friendId,
      chatName: activeFriendRow.dataset.friendName,
      chatInitial: activeFriendRow.dataset.friendInitial,
      chatAvatar: activeFriendRow.dataset.friendAvatar,
    },
  };
  openConversation(ensureChatRow(friendData));
});

document.querySelector("#remove-friend").addEventListener("click", () => {
  if (!activeFriendRow) return;
  activeFriendRow.remove();
  const remaining = document.querySelectorAll(".friend-profile-row").length;
  document.querySelector("#friends-count").textContent = String(remaining);
  activeFriendRow = null;
  openSecondaryScreen("screen-friends", "Друзья");
  showToast("Друг удалён локально. В реальном приложении это будет серверное действие.");
});

document.querySelectorAll(".accept-request, .decline-request").forEach((button) => {
  button.addEventListener("click", () => {
    button.closest(".request-card").remove();
    showToast(button.classList.contains("accept-request")
      ? "Демо-заявка принята локально."
      : "Демо-заявка отклонена локально.");
  });
});

document.querySelectorAll(".demo-action").forEach((button) => {
  button.addEventListener("click", () => showToast(`${button.dataset.demo} пока не подключено.`));
});

document.querySelector(".brand").addEventListener("click", (event) => {
  event.preventDefault();
  openTab("chats");
});

console.log("MIGO: демонстрационный интерфейс запущен.");
