const navButtons = document.querySelectorAll(".nav-item");
const screens = document.querySelectorAll(".screen");
const chatSearchWrap = document.querySelector("#chat-search-wrap");
const chatSearch = document.querySelector("#chat-search");
const chatRows = document.querySelectorAll(".chat-row");
const emptySearch = document.querySelector("#empty-search");
const toast = document.querySelector("#toast");
const tabTitles = {
  settings: "Настройки",
  calls: "Звонки",
  chats: "Чаты",
  profile: "Профиль",
};
let toastTimeout;

function showToast(message) {
  window.clearTimeout(toastTimeout);
  toast.textContent = `${message} — пока доступен только демонстрационный интерфейс.`;
  toast.classList.remove("hidden");
  toastTimeout = window.setTimeout(() => toast.classList.add("hidden"), 3200);
}

function openTab(tabName) {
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

navButtons.forEach((button) => {
  button.addEventListener("click", () => openTab(button.dataset.tab));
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

document.querySelectorAll(".demo-action").forEach((button) => {
  button.addEventListener("click", () => showToast(button.dataset.demo));
});

document.querySelector(".brand").addEventListener("click", (event) => {
  event.preventDefault();
  openTab("chats");
});

console.log("MIGO: демонстрационный интерфейс запущен.");
