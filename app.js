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
const profileStorageKey = "migo-demo-profile";
const defaultProfile = {
  name: "Пользователь MIGO",
  status: "Рад знакомству",
  avatar: null,
};
const notificationStorageKey = "migo-demo-notifications";
const settingsStorageKey = "migo-demo-settings";
const marketStorageKey = "migo-demo-market";
const conversationsStorageKey = "migo-demo-conversations";
const maxDemoMessagesPerChat = 30;
const maxDemoMessageLength = 1000;
const marketItems = [
  { id: "stardust", name: "Пыльца звёзд", emoji: "🌟", rarity: "Обычный", rarityKey: "common", price: 50, description: "Небольшой осколок звёздной пыли для твоей демо-коллекции." },
  { id: "nebula-cat", name: "Кот из туманности", emoji: "🐈‍⬛", rarity: "Редкий", rarityKey: "rare", price: 80, description: "Любопытный обитатель далёкой туманности. Любит тихие ночи и яркие созвездия." },
  { id: "cosmic-whale", name: "Космический кит", emoji: "🐋", rarity: "Эпический", rarityKey: "epic", price: 120, description: "Путешествует между галактиками и оставляет за собой след из звёзд." },
  { id: "prism-fox", name: "Призматическая лиса", emoji: "🦊", rarity: "Легендарный", rarityKey: "legendary", price: 180, description: "Редкий хранитель призматического света из дальнего края MIGO." },
  { id: "aurora-dragon", name: "Дракон Авроры", emoji: "🐉", rarity: "Мифический", rarityKey: "mythic", price: 240, description: "Мифический дракон, чьи крылья переливаются всеми цветами полярного сияния." },
];
const demoGifts = [
  { id: "gift-rose", name: "Звёздная роза", emoji: "🌹", description: "Тёплый знак внимания для хорошего дня.", sender: "Александр", date: "Сегодня" },
  { id: "gift-orbit", name: "Орбита", emoji: "🪐", description: "Маленькая планета с собственной орбитой.", sender: "Мария", date: "Вчера" },
];
const defaultMarketState = {
  stars: 500,
  nfts: [],
  transactions: [{ id: "welcome", description: "Стартовый демо-бонус", amount: 500, date: new Date().toISOString() }],
};
const defaultNotificationPreferences = {
  messages: true,
  calls: true,
  groups: true,
  sounds: true,
  preview: true,
};
const defaultPrivacyPreferences = {
  avatar: "everyone",
  status: "everyone",
  messages: "everyone",
  groups: "everyone",
  calls: "everyone",
};
const defaultAppearancePreferences = {
  textSize: "standard",
  animations: true,
  compactChats: false,
};
const tabTitles = {
  settings: "Настройки",
  calls: "Звонки",
  chats: "Чаты",
  profile: "Профиль",
};
let messagesByChat = {
  alexander: [
    { from: "them", text: "Привет! Как дела?", time: "12:40" },
    { from: "me", text: "Привет! Всё хорошо 😊", time: "12:41" },
    { from: "them", text: "Давай созвонимся?", time: "12:42" },
  ],
  team: [
    { from: "them", text: "Добро пожаловать в MIGO!", time: "Вчера" },
    { from: "me", text: "Спасибо! Рад быть здесь.", time: "Вчера" },
  ],
};const quickReactions = ["👍", "❤️", "😂", "🔥"];
let activeReplyTarget = null;

function normalizeStoredMessage(message, index = 0) {
  const normalized = {
    id: typeof message.id === "string" && message.id.trim()
      ? message.id.trim().slice(0, 64)
      : `msg-${index}-${Date.now().toString(36)}`,
    from: message.from,
    text: message.text.slice(0, maxDemoMessageLength),
    time: message.time.slice(0, 30),
  };

  if (message.replyTo && typeof message.replyTo === "object"
    && typeof message.replyTo.author === "string"
    && typeof message.replyTo.text === "string") {
    normalized.replyTo = {
      id: typeof message.replyTo.id === "string" ? message.replyTo.id.slice(0, 64) : "",
      author: message.replyTo.author.slice(0, 40),
      text: message.replyTo.text.slice(0, 140),
    };
  }

  if (message.reactions && typeof message.reactions === "object" && !Array.isArray(message.reactions)) {
    const cleanReactions = {};
    Object.entries(message.reactions).forEach(([emoji, count]) => {
      if (quickReactions.includes(emoji) && Number.isSafeInteger(count) && count > 0 && count <= 999) {
        cleanReactions[emoji] = count;
      }
    });
    normalized.reactions = cleanReactions;
  } else {
    normalized.reactions = {};
  }

  return normalized;
}

let toastTimeout;
let activeChatId = null;
let profileData = { ...defaultProfile };
let pendingAvatar = null;
let notificationPreferences = { ...defaultNotificationPreferences };
let privacyPreferences = { ...defaultPrivacyPreferences };
let appearancePreferences = { ...defaultAppearancePreferences };
let blockedDemoUsers = [];
let savedChats = [];
let marketState = {
  stars: defaultMarketState.stars,
  nfts: [],
  transactions: [...defaultMarketState.transactions],
};
let activeMarketItemId = null;
let pendingPurchaseId = null;
let purchaseInProgress = false;

function showToast(message) {
  window.clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.classList.remove("hidden");
  toastTimeout = window.setTimeout(() => toast.classList.add("hidden"), 3200);
}

function setAvatar(element, imageData, fallbackInitial) {
  element.style.backgroundImage = imageData ? `url("${imageData}")` : "";
  element.textContent = imageData ? "" : fallbackInitial;
}

function applyProfile() {
  document.querySelector("#profile-display-name").textContent = profileData.name;
  document.querySelector("#profile-display-status").textContent = profileData.status || "Статус не указан";
  const initial = Array.from(profileData.name.trim())[0]?.toLocaleUpperCase("ru") || "M";
  setAvatar(document.querySelector("#profile-avatar"), profileData.avatar, initial);
}

function loadProfile() {
  try {
    const savedProfile = localStorage.getItem(profileStorageKey);
    if (!savedProfile) return;

    const parsed = JSON.parse(savedProfile);
    if (!parsed || typeof parsed !== "object") throw new Error("Профиль имеет неверный формат.");
    profileData = {
      name: typeof parsed.name === "string" && parsed.name.trim()
        ? parsed.name.trim().slice(0, 40)
        : defaultProfile.name,
      status: typeof parsed.status === "string" ? parsed.status.slice(0, 80) : defaultProfile.status,
      avatar: typeof parsed.avatar === "string" && parsed.avatar.startsWith("data:image/")
        ? parsed.avatar
        : null,
    };
  } catch (error) {
    console.error("Не удалось загрузить локальный профиль MIGO:", error);
    showToast("Не удалось загрузить сохранённый профиль. Показаны начальные данные.");
  }
}

function loadNotificationPreferences() {
  try {
    const savedPreferences = localStorage.getItem(notificationStorageKey);
    if (!savedPreferences) return;

    const parsed = JSON.parse(savedPreferences);
    if (!parsed || typeof parsed !== "object") throw new Error("Настройки уведомлений имеют неверный формат.");
    notificationPreferences = Object.fromEntries(
      Object.keys(defaultNotificationPreferences).map((key) => [
        key,
        typeof parsed[key] === "boolean" ? parsed[key] : defaultNotificationPreferences[key],
      ]),
    );
  } catch (error) {
    console.error("Не удалось загрузить локальные настройки уведомлений:", error);
    showToast("Не удалось загрузить настройки уведомлений. Используются начальные значения.");
  }
}

function loadLocalSettings() {
  try {
    const savedSettings = localStorage.getItem(settingsStorageKey);
    if (!savedSettings) return;

    const parsed = JSON.parse(savedSettings);
    if (!parsed || typeof parsed !== "object") throw new Error("Настройки имеют неверный формат.");
    const privacyOptions = ["everyone", "friends", "nobody"];
    const textSizes = ["small", "standard", "large"];

    privacyPreferences = Object.fromEntries(
      Object.keys(defaultPrivacyPreferences).map((key) => [
        key,
        privacyOptions.includes(parsed.privacy?.[key])
          ? parsed.privacy[key]
          : defaultPrivacyPreferences[key],
      ]),
    );
    appearancePreferences = {
      textSize: textSizes.includes(parsed.appearance?.textSize)
        ? parsed.appearance.textSize
        : defaultAppearancePreferences.textSize,
      animations: typeof parsed.appearance?.animations === "boolean"
        ? parsed.appearance.animations
        : defaultAppearancePreferences.animations,
      compactChats: typeof parsed.appearance?.compactChats === "boolean"
        ? parsed.appearance.compactChats
        : defaultAppearancePreferences.compactChats,
    };
    blockedDemoUsers = Array.isArray(parsed.blockedDemoUsers)
      ? parsed.blockedDemoUsers.filter((id) => ["alexander", "maria"].includes(id))
      : [];
  } catch (error) {
    console.error("Не удалось загрузить локальные настройки MIGO:", error);
    showToast("Не удалось загрузить настройки. Используются начальные значения.");
  }
}

function saveLocalSettings() {
  try {
    localStorage.setItem(settingsStorageKey, JSON.stringify({
      privacy: privacyPreferences,
      appearance: appearancePreferences,
      blockedDemoUsers,
    }));
    return true;
  } catch (error) {
    console.error("Не удалось сохранить локальные настройки MIGO:", error);
    showToast("Изменение применено, но браузер не смог его сохранить.");
    return false;
  }
}

function applyAppearancePreferences() {
  document.body.dataset.textSize = appearancePreferences.textSize;
  document.body.classList.toggle("no-animations", !appearancePreferences.animations);
  document.body.classList.toggle("compact-chats", appearancePreferences.compactChats);
}

function loadMarketState() {
  try {
    const savedState = localStorage.getItem(marketStorageKey);
    if (!savedState) return;

    const parsed = JSON.parse(savedState);
    if (!parsed || typeof parsed !== "object" || !Number.isSafeInteger(parsed.stars) || parsed.stars < 0) {
      throw new Error("Состояние демо-маркета имеет неверный формат.");
    }

    const nfts = Array.isArray(parsed.nfts)
      ? parsed.nfts.filter((nft) =>
        nft && marketItems.some((item) => item.id === nft.itemId)
        && typeof nft.serial === "string"
        && typeof nft.acquiredAt === "string"
        && typeof nft.collected === "boolean")
      : [];
    const transactions = Array.isArray(parsed.transactions)
      ? parsed.transactions.filter((transaction) =>
        transaction && typeof transaction.id === "string"
        && typeof transaction.description === "string"
        && Number.isSafeInteger(transaction.amount)
        && typeof transaction.date === "string")
        .slice(0, 50)
      : [];

    marketState = { stars: parsed.stars, nfts, transactions };
  } catch (error) {
    console.error("Не удалось загрузить локальный демо-баланс MIGO:", error);
    showToast("Не удалось загрузить данные Stars. Показаны начальные демо-данные.");
  }
}

function loadDemoConversations() {
  try {
    const savedState = localStorage.getItem(conversationsStorageKey);
    if (!savedState) return;
    const parsed = JSON.parse(savedState);
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.chats)
      || !parsed.messages || typeof parsed.messages !== "object" || Array.isArray(parsed.messages)) {
      throw new Error("Сохранённые демо-чаты имеют неверный формат.");
    }

    const allowedAvatars = ["avatar-blue", "avatar-violet", "avatar-pink", "avatar-green"];
    const seenIds = new Set();
    savedChats = parsed.chats.filter((chat) => {
      if (!chat || typeof chat.id !== "string" || !/^[a-z0-9-]{1,64}$/.test(chat.id)) return false;
      if (seenIds.has(chat.id) || !["direct", "group"].includes(chat.type)) return false;
      if (typeof chat.name !== "string" || !chat.name.trim() || typeof chat.initial !== "string") return false;
      if (!allowedAvatars.includes(chat.avatar)) return false;
      if (chat.type === "group" && !chat.id.startsWith("group-")) return false;
      if (chat.type === "direct" && !["maria", "danil"].includes(chat.id)) return false;
      seenIds.add(chat.id);
      return true;
    }).map((chat) => ({
      id: chat.id,
      type: chat.type,
      name: chat.name.trim().slice(0, 40),
      initial: Array.from(chat.initial)[0]?.slice(0, 2) || "M",
      avatar: chat.avatar,
      memberNames: Array.isArray(chat.memberNames)
        ? chat.memberNames.filter((name) => typeof name === "string").slice(0, 10).map((name) => name.slice(0, 40))
        : [],
    }));

    const allowedMessageIds = new Set([...Object.keys(messagesByChat), ...savedChats.map((chat) => chat.id)]);
    Object.entries(parsed.messages).forEach(([chatId, messages]) => {
      if (!allowedMessageIds.has(chatId) || !Array.isArray(messages)) return;
      messagesByChat[chatId] = messages
        .filter((message) => message && ["me", "them"].includes(message.from)
          && typeof message.text === "string" && typeof message.time === "string")
        .slice(-maxDemoMessagesPerChat)
        .map((message) => ({
          from: message.from,
          text: message.text.slice(0, maxDemoMessageLength),
          time: message.time.slice(0, 30),
        }));
    });
  } catch (error) {
    console.error("Не удалось загрузить локальные демо-чаты:", error);
    showToast("Не удалось загрузить историю демо-чатов. Показаны начальные данные.");
  }
}

function saveDemoConversations(nextChats, nextMessages) {
  const storedMessages = Object.fromEntries(
    Object.entries(nextMessages).map(([chatId, messages]) => [
      chatId,
      messages.slice(-maxDemoMessagesPerChat).map((message) => ({
        ...message,
        text: message.text.slice(0, maxDemoMessageLength),
      })),
    ]),
  );
  try {
    localStorage.setItem(conversationsStorageKey, JSON.stringify({
      chats: nextChats,
      messages: storedMessages,
    }));
    savedChats = nextChats;
    messagesByChat = storedMessages;
    return true;
  } catch (error) {
    console.error("Не удалось сохранить локальные демо-чаты:", error);
    showToast("Браузер не смог сохранить изменения чата. История не обновлена.");
    return false;
  }
}

function saveMarketState(nextState) {
  try {
    localStorage.setItem(marketStorageKey, JSON.stringify(nextState));
    return true;
  } catch (error) {
    console.error("Не удалось сохранить локальный демо-баланс MIGO:", error);
    showToast("Браузер не смог сохранить покупку. Баланс не изменён.");
    return false;
  }
}

function getMarketItem(itemId) {
  return marketItems.find((item) => item.id === itemId);
}

function getOwnedNft(itemId) {
  return marketState.nfts.find((nft) => nft.itemId === itemId);
}

function formatLocalDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Недавно"
    : new Intl.DateTimeFormat("ru", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function syncStarsBalance() {
  document.querySelectorAll(".stars-balance-value").forEach((element) => {
    element.textContent = String(marketState.stars);
  });
  document.querySelector("#profile-stars-balance").textContent = String(marketState.stars);
}

function addEmptyMessage(container, message) {
  const empty = document.createElement("p");
  empty.className = "collection-empty";
  empty.textContent = message;
  container.append(empty);
}

function createCollectibleCard(item, kind, ownedNft = null) {
  const button = document.createElement("button");
  button.className = `collectible-card ${kind === "nft" ? "rarity-" + item.rarityKey : "gift-collectible"}`;
  button.type = "button";
  button.dataset.itemId = item.id;

  const art = document.createElement("span");
  const isNft = kind === "nft" || kind === "market";
  art.className = `collectible-card-art ${isNft ? "nft-art rarity-" + item.rarityKey : "gift-art"}`;
  art.textContent = item.emoji;
  const name = document.createElement("strong");
  name.className = "collectible-card-name";
  name.textContent = item.name;
  const meta = document.createElement("span");
  meta.className = "collectible-card-meta";
  if (kind === "market") {
    meta.textContent = getOwnedNft(item.id) ? "Уже получен" : `✦ ${item.price} Stars`;
    button.addEventListener("click", () => openMarketItem(item.id));
  } else if (kind === "nft") {
    meta.textContent = `${item.rarity} · #${ownedNft.serial}`;
    button.addEventListener("click", () => openNftDetail(item.id));
  } else {
    meta.textContent = `От ${item.sender}`;
    button.addEventListener("click", () => openGiftDetail(item.id));
  }

  button.append(art, name, meta);
  return button;
}

function renderCollectibles() {
  const giftsContainer = document.querySelector("#gift-collection");
  const nftsContainer = document.querySelector("#nft-collection");
  const marketContainer = document.querySelector("#market-grid");
  giftsContainer.replaceChildren();
  nftsContainer.replaceChildren();
  marketContainer.replaceChildren();
  demoGifts.forEach((gift) => giftsContainer.append(createCollectibleCard(gift, "gift")));
  const collectedNfts = marketState.nfts.filter((nft) => nft.collected);
  if (collectedNfts.length === 0) {
    addEmptyMessage(nftsContainer, "Пока нет NFT. Загляни в MIGO Market — покупки здесь только для демо.");
  } else {
    collectedNfts.forEach((nft) => {
      const item = getMarketItem(nft.itemId);
      if (item) nftsContainer.append(createCollectibleCard(item, "nft", nft));
    });
  }
  marketItems.forEach((item) => marketContainer.append(createCollectibleCard(item, "market")));
  document.querySelector("#nft-count").textContent = `${collectedNfts.length} предметов`;
  syncStarsBalance();
  renderTransactions();
}

function renderTransactions() {
  const container = document.querySelector("#stars-transactions");
  container.replaceChildren();
  if (marketState.transactions.length === 0) {
    addEmptyMessage(container, "Операций пока нет.");
    return;
  }

  marketState.transactions.forEach((transaction) => {
    const row = document.createElement("div");
    row.className = `list-row transaction-row${transaction.amount < 0 ? " debit-row" : ""}`;
    const icon = document.createElement("span");
    icon.className = "transaction-icon";
    icon.textContent = transaction.amount > 0 ? "+" : "−";
    const copy = document.createElement("span");
    copy.className = "row-copy";
    const description = document.createElement("strong");
    description.textContent = transaction.description;
    const date = document.createElement("small");
    date.textContent = formatLocalDate(transaction.date);
    copy.append(description, date);
    const amount = document.createElement("strong");
    amount.className = `transaction-amount ${transaction.amount > 0 ? "positive" : ""}`;
    amount.textContent = `${transaction.amount > 0 ? "+" : ""}${transaction.amount} ✦`;
    row.append(icon, copy, amount);
    container.append(row);
  });
}

loadProfile();
loadNotificationPreferences();
loadLocalSettings();
loadMarketState();
loadDemoConversations();
applyProfile();
applyAppearancePreferences();

function syncNotificationSwitches() {
  document.querySelectorAll(".setting-switch").forEach((button) => {
    button.setAttribute("aria-checked", String(notificationPreferences[button.dataset.notificationSetting]));
  });
}

syncNotificationSwitches();

function openTab(tabName) {
  document.body.classList.remove("in-conversation");
  document.body.classList.remove("secondary-screen");
  document.body.classList.remove("in-call-demo");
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

  (messagesByChat[chatId] || []).forEach((message) => {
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

function getLatestMessage(chatId) {
  const chatMessages = messagesByChat[chatId] || [];
  return chatMessages[chatMessages.length - 1];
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

function createChatRow(chat) {
  const chatRow = document.createElement("button");
  chatRow.className = "chat-row";
  chatRow.type = "button";
  chatRow.dataset.chatId = chat.id;
  chatRow.dataset.chatName = chat.name;
  chatRow.dataset.chatInitial = chat.initial;
  chatRow.dataset.chatAvatar = chat.avatar;

  const avatar = document.createElement("span");
  avatar.className = `avatar ${chat.avatar}`;
  avatar.textContent = chat.initial;
  const copy = document.createElement("span");
  copy.className = "chat-copy";
  const title = document.createElement("span");
  title.className = "chat-title";
  const name = document.createElement("strong");
  name.textContent = chat.name;
  const time = document.createElement("time");
  const preview = document.createElement("span");
  preview.className = "chat-preview";
  const previewText = document.createElement("span");
  const latestMessage = getLatestMessage(chat.id);
  const historyWasCleared = Object.prototype.hasOwnProperty.call(messagesByChat, chat.id)
    && messagesByChat[chat.id].length === 0;
  time.textContent = latestMessage?.time || (historyWasCleared ? "" : "Сейчас");
  previewText.textContent = latestMessage?.text
    || (historyWasCleared
      ? "История очищена"
      : (chat.type === "group" ? `Группа · ${chat.memberNames.length} участ.` : "Новый чат"));
  title.append(name, time);
  preview.append(previewText);
  copy.append(title, preview);
  chatRow.append(avatar, copy);
  chatRow.addEventListener("click", () => openConversation(chatRow));
  return chatRow;
}

function restoreSavedChats() {
  const chatList = document.querySelector("#chat-list");
  savedChats.forEach((chat) => {
    if (!messagesByChat[chat.id]) {
      messagesByChat[chat.id] = [{
        from: "them",
        text: chat.type === "group" ? `Группа «${chat.name}» создана` : "Начните новую переписку",
        time: "Сейчас",
      }];
    }
    if (!chatList.querySelector(`[data-chat-id="${chat.id}"]`)) {
      chatList.prepend(createChatRow(chat));
    }
  });
  chatList.querySelectorAll(".chat-row").forEach((row) => {
    const latestMessage = getLatestMessage(row.dataset.chatId);
    if (latestMessage) {
      row.querySelector(".chat-preview > span:first-child").textContent = latestMessage.text;
      row.querySelector(".chat-title time").textContent = latestMessage.time;
    } else if (Object.prototype.hasOwnProperty.call(messagesByChat, row.dataset.chatId)) {
      row.querySelector(".chat-preview > span:first-child").textContent = "История очищена";
      row.querySelector(".chat-title time").textContent = "";
    }
  });
  chatRows = document.querySelectorAll(".chat-row");
}

function sendDemoMessage(event) {
  event.preventDefault();
  const text = messageInput.value.trim();
  if (!text || !activeChatId) return;
  if (text.length > maxDemoMessageLength) {
    showToast(`Сообщение не может быть длиннее ${maxDemoMessageLength} символов.`);
    return;
  }

  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const nextMessages = {
    ...messagesByChat,
    [activeChatId]: [...(messagesByChat[activeChatId] || []), { from: "me", text, time }],
  };
  if (!saveDemoConversations(savedChats, nextMessages)) return;

  renderMessages(activeChatId);
  messageInput.value = "";

  const activeRow = document.querySelector(`[data-chat-id="${activeChatId}"]`);
  if (!activeRow) return;
  activeRow.querySelector(".chat-preview > span:first-child").textContent = text;
  activeRow.querySelector(".chat-title time").textContent = time;
}

let pendingChatAction = null;

function openChatActions() {
  if (!activeChatId) return;
  const chatName = document.querySelector("#conversation-name").textContent;
  document.querySelector("#chat-actions-title").textContent = `Действия: ${chatName}`;
  document.querySelector("#chat-action-delete").classList.toggle(
    "hidden",
    !savedChats.some((chat) => chat.id === activeChatId),
  );
  document.querySelector("#chat-actions-menu").classList.remove("hidden");
  document.querySelector("#chat-action-confirmation").classList.add("hidden");
  document.querySelector(".chat-actions-dialog").setAttribute("aria-describedby", "chat-actions-description");
  document.querySelector("#conversation-actions").setAttribute("aria-expanded", "true");
  document.querySelector("#chat-actions-overlay").classList.remove("hidden");
  document.querySelector("#chat-actions-close").focus();
}

function closeChatActions(restoreFocus = true) {
  document.querySelector("#chat-actions-overlay").classList.add("hidden");
  document.querySelector("#conversation-actions").setAttribute("aria-expanded", "false");
  pendingChatAction = null;
  if (restoreFocus && activeChatId) document.querySelector("#conversation-actions").focus();
}

function requestChatAction(action) {
  if (!["clear", "delete"].includes(action) || !activeChatId) return;
  if (action === "delete" && !savedChats.some((chat) => chat.id === activeChatId)) return;
  pendingChatAction = action;
  document.querySelector("#chat-actions-menu").classList.add("hidden");
  document.querySelector("#chat-action-confirmation").classList.remove("hidden");
  document.querySelector(".chat-actions-dialog").setAttribute("aria-describedby", "chat-action-confirmation-text");
  document.querySelector("#chat-action-confirmation-text").textContent = action === "clear"
    ? `Очистить всю историю чата «${document.querySelector("#conversation-name").textContent}» на этом устройстве?`
    : `Удалить чат «${document.querySelector("#conversation-name").textContent}» и его историю с этого устройства?`;
  document.querySelector("#chat-action-confirm").textContent = action === "clear" ? "Очистить историю" : "Удалить чат";
  document.querySelector("#chat-action-confirm").focus();
}

function confirmChatAction() {
  if (!activeChatId || !pendingChatAction) return;
  const chatId = activeChatId;
  if (pendingChatAction === "clear") {
    const nextMessages = { ...messagesByChat, [chatId]: [] };
    if (!saveDemoConversations(savedChats, nextMessages)) return;
    renderMessages(chatId);
    const row = document.querySelector(`#chat-list [data-chat-id="${chatId}"]`);
    if (row) {
      row.querySelector(".chat-preview > span:first-child").textContent = "История очищена";
      row.querySelector(".chat-title time").textContent = "";
    }
    closeChatActions();
    showToast("История очищена только в этом браузере.");
    return;
  }

  const nextChats = savedChats.filter((chat) => chat.id !== chatId);
  if (nextChats.length === savedChats.length) return;
  const nextMessages = { ...messagesByChat };
  delete nextMessages[chatId];
  if (!saveDemoConversations(nextChats, nextMessages)) return;
  document.querySelector(`#chat-list [data-chat-id="${chatId}"]`)?.remove();
  chatRows = document.querySelectorAll(".chat-row");
  activeChatId = null;
  closeChatActions(false);
  openTab("chats");
  showToast("Локальный демо-чат удалён.");
}

function openSecondaryScreen(screenId, title) {
  document.body.classList.remove("in-conversation");
  document.body.classList.remove("in-call-demo");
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

  const chat = {
    id: friendRow.dataset.chatId,
    type: "direct",
    name: friendRow.dataset.chatName,
    initial: friendRow.dataset.chatInitial,
    avatar: friendRow.dataset.chatAvatar,
    memberNames: [],
  };
  const nextChats = [...savedChats, chat];
  const nextMessages = {
    ...messagesByChat,
    [chat.id]: [
      { from: "them", text: "Начните новую переписку", time: "Сейчас" },
    ],
  };
  if (!saveDemoConversations(nextChats, nextMessages)) return null;

  chatRow = createChatRow(chat);
  document.querySelector("#chat-list").prepend(chatRow);
  chatRows = document.querySelectorAll(".chat-row");
  return chatRow;
}

let selectedCallContact = null;

function startDemoCall(contact, mode) {
  const callScreen = document.querySelector("#screen-call-demo");
  const avatar = document.querySelector("#call-demo-avatar");
  selectedCallContact = contact;
  callScreen.dataset.mode = mode;
  document.querySelector("#call-demo-stage").dataset.mode = mode;
  document.querySelector("#call-demo-title").textContent =
    mode === "video" ? "Демо-видеозвонок" : "Демо-аудиозвонок";
  document.querySelector("#call-demo-contact").textContent = contact.name;
  avatar.className = `avatar call-large-avatar ${contact.avatar}`;
  avatar.textContent = contact.initial;
  document.querySelector("#call-demo-status").textContent = "Соединение недоступно";
  document.querySelector("#call-local-state").textContent = "Демо-экран · звонок не начат";
  document.querySelectorAll(".call-control").forEach((button) => {
    button.setAttribute("aria-pressed", "false");
  });
  document.querySelector("#toggle-mic small").textContent = "Микрофон";
  document.querySelector("#toggle-speaker small").textContent = "Громкая связь";
  document.querySelector("#toggle-camera small").textContent = "Камера";
  document.querySelector(".self-video-placeholder small").textContent = "Предпросмотр выключен";
  screens.forEach((screen) => screen.classList.toggle("hidden", screen !== callScreen));
  document.body.classList.remove("secondary-screen", "in-conversation");
  document.body.classList.add("in-call-demo");
  document.title = `MIGO — ${document.querySelector("#call-demo-title").textContent}`;
  window.scrollTo({ top: 0 });
}

function currentConversationContact() {
  const avatar = document.querySelector("#conversation-avatar");
  const colorClass = [...avatar.classList].find((className) => className.startsWith("avatar-")) || "avatar-blue";
  return {
    name: document.querySelector("#conversation-name").textContent,
    initial: avatar.textContent,
    avatar: colorClass,
  };
}

restoreSavedChats();

navButtons.forEach((button) => {
  button.addEventListener("click", () => openTab(button.dataset.tab));
});

chatRows.forEach((row) => {
  row.addEventListener("click", () => openConversation(row));
});

document.querySelector("#new-call").addEventListener("click", () => {
  selectedCallContact = null;
  document.querySelectorAll(".call-contact-row").forEach((row) => {
    row.setAttribute("aria-pressed", "false");
  });
  document.querySelector("#call-choice-name").textContent = "Сначала выбери контакт";
  document.querySelector("#start-audio-demo").disabled = true;
  document.querySelector("#start-video-demo").disabled = true;
  document.querySelector("#call-search").value = "";
  document.querySelectorAll(".call-contact-row").forEach((row) => row.classList.remove("hidden"));
  document.querySelector("#empty-call-contacts").classList.add("hidden");
  openSecondaryScreen("screen-call-picker", "Новый звонок");
});

document.querySelector("#call-picker-back").addEventListener("click", () => openTab("calls"));

document.querySelectorAll(".call-contact-row").forEach((row) => {
  row.addEventListener("click", () => {
    document.querySelectorAll(".call-contact-row").forEach((item) => {
      item.setAttribute("aria-pressed", String(item === row));
    });
    selectedCallContact = {
      name: row.dataset.callContact,
      initial: row.dataset.callInitial,
      avatar: row.dataset.callAvatar,
    };
    document.querySelector("#call-choice-name").textContent = selectedCallContact.name;
    document.querySelector("#start-audio-demo").disabled = false;
    document.querySelector("#start-video-demo").disabled = false;
  });
});

document.querySelector("#call-search").addEventListener("input", () => {
  const query = document.querySelector("#call-search").value.trim().toLocaleLowerCase("ru");
  let visibleCount = 0;
  document.querySelectorAll(".call-contact-row").forEach((row) => {
    const matches = row.textContent.toLocaleLowerCase("ru").includes(query);
    row.classList.toggle("hidden", !matches);
    if (matches) visibleCount += 1;
  });
  document.querySelector("#empty-call-contacts").classList.toggle("hidden", visibleCount > 0);
});

document.querySelector("#start-audio-demo").addEventListener("click", () => {
  if (selectedCallContact) startDemoCall(selectedCallContact, "audio");
});

document.querySelector("#start-video-demo").addEventListener("click", () => {
  if (selectedCallContact) startDemoCall(selectedCallContact, "video");
});

document.querySelectorAll(".call-history-row").forEach((row) => {
  row.addEventListener("click", () => startDemoCall({
    name: row.dataset.callName,
    initial: row.dataset.callInitial,
    avatar: row.dataset.callAvatar,
  }, row.dataset.callType));
});

document.querySelector("#call-demo-back").addEventListener("click", () => openTab("calls"));
document.querySelector("#end-demo-call").addEventListener("click", () => openTab("calls"));

document.querySelectorAll("#toggle-mic, #toggle-speaker, #toggle-camera").forEach((button) => {
  button.addEventListener("click", () => {
    const isEnabled = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(isEnabled));
    if (button.id === "toggle-mic") {
      document.querySelector("#toggle-mic small").textContent = isEnabled ? "Микрофон выкл." : "Микрофон";
      document.querySelector("#call-local-state").textContent =
        isEnabled ? "Микрофон выкл. · только макет" : "Демо-экран · звонок не начат";
    } else if (button.id === "toggle-speaker") {
      document.querySelector("#toggle-speaker small").textContent = isEnabled ? "Громкая связь вкл." : "Громкая связь";
    } else {
      document.querySelector("#toggle-camera small").textContent = isEnabled ? "Камера выкл." : "Камера";
      document.querySelector(".self-video-placeholder small").textContent =
        isEnabled ? "Камера выключена" : "Предпросмотр выключен";
    }
  });
});

document.querySelector("#flip-camera").addEventListener("click", () => {
  const currentLabel = document.querySelector("#flip-camera small");
  currentLabel.textContent = currentLabel.textContent === "Сменить камеру" ? "Камера: задняя" : "Сменить камеру";
  document.querySelector(".self-video-placeholder small").textContent = "Переключение камеры · демо";
});

document.querySelector("#friend-audio-call").addEventListener("click", () => {
  if (!activeFriendRow) return;
  startDemoCall({
    name: activeFriendRow.dataset.friendName,
    initial: activeFriendRow.dataset.friendInitial,
    avatar: activeFriendRow.dataset.friendAvatar,
  }, "audio");
});

document.querySelector("#friend-video-call").addEventListener("click", () => {
  if (!activeFriendRow) return;
  startDemoCall({
    name: activeFriendRow.dataset.friendName,
    initial: activeFriendRow.dataset.friendInitial,
    avatar: activeFriendRow.dataset.friendAvatar,
  }, "video");
});

document.querySelector("#conversation-audio-call").addEventListener("click", () => {
  startDemoCall(currentConversationContact(), "audio");
});

document.querySelector("#conversation-video-call").addEventListener("click", () => {
  startDemoCall(currentConversationContact(), "video");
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
document.querySelector("#conversation-actions").addEventListener("click", openChatActions);
document.querySelector("#chat-actions-close").addEventListener("click", () => closeChatActions());
document.querySelector("#chat-actions-cancel").addEventListener("click", () => closeChatActions());
document.querySelector("#chat-action-clear").addEventListener("click", () => requestChatAction("clear"));
document.querySelector("#chat-action-delete").addEventListener("click", () => requestChatAction("delete"));
document.querySelector("#chat-action-back").addEventListener("click", () => {
  pendingChatAction = null;
  document.querySelector("#chat-action-confirmation").classList.add("hidden");
  document.querySelector("#chat-actions-menu").classList.remove("hidden");
  document.querySelector(".chat-actions-dialog").setAttribute("aria-describedby", "chat-actions-description");
  document.querySelector("#chat-action-clear").focus();
});
document.querySelector("#chat-action-confirm").addEventListener("click", confirmChatAction);
document.querySelector("#chat-actions-overlay").addEventListener("click", (event) => {
  if (event.target.id === "chat-actions-overlay") closeChatActions();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !document.querySelector("#chat-actions-overlay").classList.contains("hidden")) {
    closeChatActions();
  }
});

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
    if (chatRow) openConversation(chatRow);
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

  const memberNames = [...selectedRows].map((row) => row.dataset.memberName);
  const group = {
    id: `group-${Date.now()}-${savedChats.length + 1}`,
    type: "group",
    name: groupName,
    initial: "G",
    avatar: "avatar-violet",
    memberNames,
  };
  const nextChats = [...savedChats, group];
  const nextMessages = {
    ...messagesByChat,
    [group.id]: [
    { from: "them", text: `Группа «${groupName}» создана`, time: "Сейчас" },
    ],
  };
  if (!saveDemoConversations(nextChats, nextMessages)) return;

  const chatRow = createChatRow(group);
  document.querySelector("#chat-list").prepend(chatRow);
  chatRows = document.querySelectorAll(".chat-row");

  document.querySelector("#group-name").value = "";
  document.querySelectorAll(".group-member-row").forEach((row) => {
    row.setAttribute("aria-pressed", "false");
  });
  updateGroupSelection();
  openConversation(chatRow);
});

let activeFriendRow = null;

document.querySelector("#edit-profile").addEventListener("click", () => {
  pendingAvatar = profileData.avatar;
  document.querySelector("#edit-profile-name").value = profileData.name;
  document.querySelector("#edit-profile-status").value = profileData.status;
  document.querySelector("#edit-profile-id").textContent = "@migo_demo";
  const initial = Array.from(profileData.name.trim())[0]?.toLocaleUpperCase("ru") || "M";
  setAvatar(document.querySelector("#edit-avatar-preview"), pendingAvatar, initial);
  openSecondaryScreen("screen-profile-edit", "Редактировать профиль");
});

document.querySelector("#profile-edit-back").addEventListener("click", () => openTab("profile"));

document.querySelector("#choose-avatar").addEventListener("click", () => {
  document.querySelector("#avatar-file").click();
});

document.querySelector("#avatar-file").addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  const supportedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!supportedTypes.includes(file.type)) {
    showToast("Выбери изображение JPG, PNG, WebP или GIF.");
    event.target.value = "";
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    showToast("Фото должно быть меньше 2 МБ.");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();
  reader.addEventListener("load", () => {
    if (typeof reader.result !== "string") {
      showToast("Не удалось прочитать это изображение.");
      return;
    }
    pendingAvatar = reader.result;
    const name = document.querySelector("#edit-profile-name").value.trim();
    const initial = Array.from(name)[0]?.toLocaleUpperCase("ru") || "M";
    setAvatar(document.querySelector("#edit-avatar-preview"), pendingAvatar, initial);
  });
  reader.addEventListener("error", () => {
    showToast("Не удалось прочитать это изображение.");
  });
  reader.readAsDataURL(file);
});

document.querySelector("#remove-avatar").addEventListener("click", () => {
  pendingAvatar = null;
  const name = document.querySelector("#edit-profile-name").value.trim();
  const initial = Array.from(name)[0]?.toLocaleUpperCase("ru") || "M";
  setAvatar(document.querySelector("#edit-avatar-preview"), null, initial);
  document.querySelector("#avatar-file").value = "";
});

document.querySelector("#edit-profile-name").addEventListener("input", (event) => {
  if (pendingAvatar) return;
  const initial = Array.from(event.target.value.trim())[0]?.toLocaleUpperCase("ru") || "M";
  setAvatar(document.querySelector("#edit-avatar-preview"), null, initial);
});

document.querySelector("#profile-edit-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.querySelector("#edit-profile-name").value.trim();
  const status = document.querySelector("#edit-profile-status").value.trim();
  if (!name) {
    showToast("Введи имя, чтобы сохранить профиль.");
    document.querySelector("#edit-profile-name").focus();
    return;
  }

  const updatedProfile = { name, status, avatar: pendingAvatar };
  try {
    localStorage.setItem(profileStorageKey, JSON.stringify(updatedProfile));
  } catch (error) {
    console.error("Не удалось сохранить локальный профиль MIGO:", error);
    showToast("Не удалось сохранить изменения в браузере. Попробуй освободить место и повторить.");
    return;
  }

  profileData = updatedProfile;
  applyProfile();
  openTab("profile");
  showToast("Профиль сохранён на этом устройстве.");
});

document.querySelector("#settings-notifications").addEventListener("click", () => {
  openSecondaryScreen("screen-notifications", "Уведомления");
});

document.querySelector("#notifications-back").addEventListener("click", () => openTab("settings"));

document.querySelectorAll(".setting-switch").forEach((button) => {
  button.addEventListener("click", () => {
    const preference = button.dataset.notificationSetting;
    notificationPreferences[preference] = !notificationPreferences[preference];
    button.setAttribute("aria-checked", String(notificationPreferences[preference]));

    try {
      localStorage.setItem(notificationStorageKey, JSON.stringify(notificationPreferences));
    } catch (error) {
      console.error("Не удалось сохранить локальные настройки уведомлений:", error);
      showToast("Переключатель изменён, но браузер не смог сохранить настройку.");
      return;
    }

    showToast("Настройка сохранена на этом устройстве.");
  });
});

document.querySelector("#notification-permission").addEventListener("click", () => {
  showToast("Push-уведомления пока не подключены. Разрешение iPhone не запрашивалось.");
});

const settingsPages = [
  ["settings-account", "screen-account", "Аккаунт"],
  ["settings-privacy", "screen-privacy", "Конфиденциальность"],
  ["settings-security", "screen-security", "Безопасность"],
  ["settings-appearance", "screen-appearance", "Внешний вид"],
  ["settings-language", "screen-language", "Язык"],
  ["settings-help", "screen-help", "Помощь и о приложении"],
];

settingsPages.forEach(([buttonId, screenId, title]) => {
  document.querySelector(`#${buttonId}`).addEventListener("click", () => {
    if (screenId === "screen-account") {
      document.querySelector("#account-name-value").textContent = profileData.name;
    }
    if (screenId === "screen-privacy") {
      document.querySelectorAll("[data-privacy-setting]").forEach((select) => {
        select.value = privacyPreferences[select.dataset.privacySetting];
      });
      document.querySelectorAll(".block-user-row").forEach((row) => {
        const isBlocked = blockedDemoUsers.includes(row.dataset.blockUser);
        const button = row.querySelector(".block-user-button");
        button.textContent = isBlocked ? "Разблокировать" : "Заблокировать";
        button.setAttribute("aria-pressed", String(isBlocked));
      });
    }
    if (screenId === "screen-appearance") {
      document.querySelector("#text-size-setting").value = appearancePreferences.textSize;
      document.querySelector("#animations-setting").setAttribute(
        "aria-checked",
        String(appearancePreferences.animations),
      );
      document.querySelector("#compact-chats-setting").setAttribute(
        "aria-checked",
        String(appearancePreferences.compactChats),
      );
    }
    openSecondaryScreen(screenId, title);
  });
});

document.querySelectorAll(".settings-page-back").forEach((button) => {
  button.addEventListener("click", () => openTab("settings"));
});

document.querySelector("#account-edit-profile").addEventListener("click", () => {
  document.querySelector("#edit-profile").click();
});

document.querySelector("#account-logout").addEventListener("click", () => {
  showToast("В демо нет активного аккаунта для выхода.");
});

document.querySelectorAll("[data-privacy-setting]").forEach((select) => {
  select.addEventListener("change", () => {
    privacyPreferences[select.dataset.privacySetting] = select.value;
    if (saveLocalSettings()) showToast("Настройка конфиденциальности сохранена локально.");
  });
});

document.querySelectorAll(".block-user-button").forEach((button) => {
  button.addEventListener("click", () => {
    const userId = button.closest(".block-user-row").dataset.blockUser;
    blockedDemoUsers = blockedDemoUsers.includes(userId)
      ? blockedDemoUsers.filter((id) => id !== userId)
      : [...blockedDemoUsers, userId];
    const isBlocked = blockedDemoUsers.includes(userId);
    button.textContent = isBlocked ? "Разблокировать" : "Заблокировать";
    button.setAttribute("aria-pressed", String(isBlocked));
    if (saveLocalSettings()) {
      showToast(isBlocked ? "Демо-пользователь заблокирован локально." : "Демо-пользователь разблокирован локально.");
    }
  });
});

document.querySelector("#text-size-setting").addEventListener("change", (event) => {
  appearancePreferences.textSize = event.target.value;
  applyAppearancePreferences();
  if (saveLocalSettings()) showToast("Размер текста сохранён.");
});

document.querySelector("#animations-setting").addEventListener("click", (event) => {
  appearancePreferences.animations = !appearancePreferences.animations;
  event.currentTarget.setAttribute("aria-checked", String(appearancePreferences.animations));
  applyAppearancePreferences();
  if (saveLocalSettings()) showToast("Настройка анимаций сохранена.");
});

document.querySelector("#compact-chats-setting").addEventListener("click", (event) => {
  appearancePreferences.compactChats = !appearancePreferences.compactChats;
  event.currentTarget.setAttribute("aria-checked", String(appearancePreferences.compactChats));
  applyAppearancePreferences();
  if (saveLocalSettings()) showToast("Вид списка чатов сохранён.");
});

document.querySelectorAll(".security-action").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.securityAction;
    const messages = {
      sessions: "Список сеансов появится после подключения настоящего аккаунта.",
      confirmation: "SMS-подтверждение входа пока не подключено.",
      protection: "Защита аккаунта требует серверной авторизации.",
    };
    showToast(messages[action]);
  });
});

document.querySelector("#contact-support").addEventListener("click", () => {
  showToast("Поддержка пока не подключена. Отправка обращения недоступна.");
});

function openCollection(tab = "gifts") {
  document.querySelectorAll("[data-collection-tab]").forEach((button) => {
    const active = button.dataset.collectionTab === tab;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  document.querySelector("#collection-gifts-panel").classList.toggle("hidden", tab !== "gifts");
  document.querySelector("#collection-nfts-panel").classList.toggle("hidden", tab !== "nfts");
  renderCollectibles();
  openSecondaryScreen("screen-collection", "Моя коллекция");
}

document.querySelector("#profile-gifts").addEventListener("click", () => openCollection("gifts"));
document.querySelector("#profile-nft").addEventListener("click", () => openCollection("nfts"));
document.querySelector("#collection-back").addEventListener("click", () => openTab("profile"));
document.querySelectorAll("[data-collection-tab]").forEach((button) => {
  button.addEventListener("click", () => openCollection(button.dataset.collectionTab));
});

function openGiftDetail(giftId) {
  const gift = demoGifts.find((entry) => entry.id === giftId);
  if (!gift) return;
  document.querySelector("#gift-detail-art").firstElementChild.textContent = gift.emoji;
  document.querySelector("#gift-detail-name").textContent = gift.name;
  document.querySelector("#gift-detail-description").textContent = gift.description;
  document.querySelector("#gift-detail-sender").textContent = gift.sender;
  document.querySelector("#gift-detail-date").textContent = gift.date;
  openSecondaryScreen("screen-gift-detail", gift.name);
}

document.querySelector("#gift-detail-back").addEventListener("click", () => openCollection("gifts"));

function openMarket() {
  renderCollectibles();
  openSecondaryScreen("screen-market", "MIGO Market");
}

document.querySelector("#profile-market").addEventListener("click", openMarket);
document.querySelector("#market-back").addEventListener("click", () => openTab("profile"));
document.querySelector("#market-stars").addEventListener("click", () => openSecondaryScreen("screen-stars", "MIGO Stars"));

function openMarketItem(itemId) {
  const item = getMarketItem(itemId);
  if (!item) return;
  activeMarketItemId = item.id;
  const owned = getOwnedNft(item.id);
  document.querySelector("#market-detail-art").firstElementChild.textContent = item.emoji;
  document.querySelector("#market-detail-art").className = `collectible-art nft-art rarity-${item.rarityKey}`;
  document.querySelector("#market-detail-rarity").className = `rarity-badge rarity-${item.rarityKey}`;
  document.querySelector("#market-detail-rarity").textContent = item.rarity;
  document.querySelector("#market-detail-title").textContent = item.name;
  document.querySelector("#market-detail-name").textContent = item.name;
  document.querySelector("#market-detail-description").textContent = item.description;
  document.querySelector("#market-detail-rarity-copy").textContent = item.rarity;
  document.querySelector("#market-detail-price").textContent = String(item.price);
  const buyButton = document.querySelector("#market-detail-buy");
  buyButton.disabled = Boolean(owned);
  buyButton.textContent = owned ? "Уже получен" : "Получить";
  openSecondaryScreen("screen-market-detail", item.name);
}

document.querySelector("#market-detail-back").addEventListener("click", openMarket);
document.querySelector("#market-detail-stars").addEventListener("click", () => openSecondaryScreen("screen-stars", "MIGO Stars"));

function showPurchaseDialog(item) {
  pendingPurchaseId = item.id;
  document.querySelector("#purchase-description").textContent = `${item.name} · ${item.price} тестовых Stars`;
  const enoughStars = marketState.stars >= item.price;
  document.querySelector("#purchase-balance").textContent = enoughStars
    ? `Текущий баланс: ${marketState.stars} Stars`
    : `Не хватает ${item.price - marketState.stars} Stars. Баланс: ${marketState.stars}.`;
  document.querySelector("#confirm-purchase").disabled = !enoughStars;
  const overlay = document.querySelector("#purchase-overlay");
  overlay.classList.remove("hidden");
  document.querySelector("#cancel-purchase").focus();
}

document.querySelector("#market-detail-buy").addEventListener("click", () => {
  const item = getMarketItem(activeMarketItemId);
  if (!item || getOwnedNft(item.id)) return;
  showPurchaseDialog(item);
});

function closePurchaseDialog() {
  document.querySelector("#purchase-overlay").classList.add("hidden");
  pendingPurchaseId = null;
  purchaseInProgress = false;
}

document.querySelector("#cancel-purchase").addEventListener("click", closePurchaseDialog);
document.querySelector("#purchase-overlay").addEventListener("click", (event) => {
  if (event.target.id === "purchase-overlay") closePurchaseDialog();
});

function openNftReveal(item, nft) {
  document.querySelector("#reveal-item").textContent = item.emoji;
  document.querySelector("#reveal-portal").className = `reveal-portal rarity-${item.rarityKey}`;
  document.querySelector("#reveal-rarity").textContent = item.rarity.toLocaleUpperCase("ru");
  document.querySelector("#reveal-title").textContent = item.name;
  document.querySelector("#reveal-serial").textContent = nft.serial;
  document.querySelector("#claim-nft").disabled = false;
  document.querySelector("#skip-reveal").disabled = false;
  openSecondaryScreen("screen-nft-reveal", "Новый предмет");
}

document.querySelector("#confirm-purchase").addEventListener("click", () => {
  if (purchaseInProgress || !pendingPurchaseId) return;
  const item = getMarketItem(pendingPurchaseId);
  if (!item) {
    closePurchaseDialog();
    showToast("Предмет не найден. Покупка отменена.");
    return;
  }
  if (getOwnedNft(item.id)) {
    closePurchaseDialog();
    showToast("Этот предмет уже есть в коллекции.");
    return;
  }
  if (marketState.stars < item.price) {
    document.querySelector("#purchase-balance").textContent = `Не хватает ${item.price - marketState.stars} Stars.`;
    document.querySelector("#confirm-purchase").disabled = true;
    return;
  }

  purchaseInProgress = true;
  const acquiredAt = new Date().toISOString();
  const nft = {
    itemId: item.id,
    serial: `MGO-${Date.now().toString(36).toUpperCase()}-${marketState.nfts.length + 1}`,
    acquiredAt,
    collected: false,
  };
  const nextState = {
    stars: marketState.stars - item.price,
    nfts: [...marketState.nfts, nft],
    transactions: [{
      id: `purchase-${nft.serial}`,
      description: `Получен предмет: ${item.name}`,
      amount: -item.price,
      date: acquiredAt,
    }, ...marketState.transactions].slice(0, 50),
  };
  if (!saveMarketState(nextState)) {
    purchaseInProgress = false;
    return;
  }

  marketState = nextState;
  closePurchaseDialog();
  renderCollectibles();
  openNftReveal(item, nft);
});

function claimNft() {
  const serial = document.querySelector("#reveal-serial").textContent;
  const nft = marketState.nfts.find((entry) => entry.serial === serial);
  if (!nft || nft.collected) {
    openCollection("nfts");
    return;
  }
  const nextState = {
    ...marketState,
    nfts: marketState.nfts.map((entry) =>
      entry.serial === serial ? { ...entry, collected: true } : entry),
  };
  if (!saveMarketState(nextState)) return;
  marketState = nextState;
  renderCollectibles();
  openCollection("nfts");
  showToast("Предмет добавлен в коллекцию на этом устройстве.");
}

document.querySelector("#claim-nft").addEventListener("click", claimNft);
document.querySelector("#skip-reveal").addEventListener("click", claimNft);

function openNftDetail(itemId) {
  const item = getMarketItem(itemId);
  const nft = getOwnedNft(itemId);
  if (!item || !nft || !nft.collected) return;
  document.querySelector("#nft-detail-art").firstElementChild.textContent = item.emoji;
  document.querySelector("#nft-detail-art").className = `collectible-art nft-art rarity-${item.rarityKey}`;
  document.querySelector("#nft-detail-rarity").className = `rarity-badge rarity-${item.rarityKey}`;
  document.querySelector("#nft-detail-rarity").textContent = item.rarity;
  document.querySelector("#nft-detail-title").textContent = item.name;
  document.querySelector("#nft-detail-name").textContent = item.name;
  document.querySelector("#nft-detail-description").textContent = item.description;
  document.querySelector("#nft-detail-rarity-copy").textContent = item.rarity;
  document.querySelector("#nft-detail-serial").textContent = nft.serial;
  openSecondaryScreen("screen-nft-detail", item.name);
}

document.querySelector("#nft-detail-back").addEventListener("click", () => openCollection("nfts"));

document.querySelector("#profile-stars").addEventListener("click", () => {
  renderTransactions();
  openSecondaryScreen("screen-stars", "MIGO Stars");
});
document.querySelector("#stars-back").addEventListener("click", () => openTab("profile"));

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

console.log("MIGO: демонстрационный интерфейс запущен.");document.querySelector("#reply-preview-cancel")?.addEventListener("click", () => {
  if (typeof setReplyTarget === "function") setReplyTarget(null);
});
