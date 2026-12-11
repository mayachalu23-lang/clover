const STORAGE_KEY = "clover_tracker_data";

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return { goals: [], habits: [], reflections: {} };
  }
  return JSON.parse(raw);
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getTodayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDateOffsetString(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

let appData = loadData();
let currentReflectionPeriod = "morning";

const views = {
  clover: document.getElementById("view-clover"),
  goals: document.getElementById("view-goals"),
  habits: document.getElementById("view-habits"),
  progress: document.getElementById("view-progress"),
  reflections: document.getElementById("view-reflections"),
};

const viewTitles = {
  clover: "Clover",
  goals: "Goals (ABC)",
  habits: "90-Tage Habits",
  progress: "Progress",
  reflections: "Reflections",
};

const btnBack = document.getElementById("btn-back");
const headerTitle = document.getElementById("header-title");
const headerDate = document.getElementById("header-date");

function showView(viewName) {
  Object.values(views).forEach((el) => el.classList.add("hidden"));
  views[viewName].classList.remove("hidden");

  headerTitle.textContent = viewTitles[viewName];
  if (viewName === "clover") {
    btnBack.classList.add("hidden");
  } else {
    btnBack.classList.remove("hidden");
  }

  if (viewName === "goals") renderGoals();
  if (viewName === "habits") renderHabits();
  if (viewName === "progress") renderProgress();
  if (viewName === "reflections") renderReflections();

  if (window.lucide) lucide.createIcons();
}

document.querySelectorAll(".clover-leaf").forEach((leaf) => {
  leaf.addEventListener("click", () => {
    const target = leaf.getAttribute("data-target");
    showView(target);
  });
});

btnBack.addEventListener("click", () => showView("clover"));

const formGoal = document.getElementById("form-goal");
const goalInput = document.getElementById("goal-input");
const goalPriority = document.getElementById("goal-priority");
const goalsList = document.getElementById("goals-list");

formGoal.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = goalInput.value.trim();
  if (!text) return;

  appData.goals.push({
    id: "g_" + Date.now(),
    text: text,
    priority: goalPriority.value,
    completed: false,
    completedDate: null,
  });

  saveData(appData);
  goalInput.value = "";
  renderGoals();
});

function toggleGoal(id) {
  const goal = appData.goals.find((g) => g.id === id);
  if (!goal) return;

  goal.completed = !goal.completed;
  goal.completedDate = goal.completed ? getTodayString() : null;
  saveData(appData);
  renderGoals();
}

function deleteGoal(id) {
  appData.goals = appData.goals.filter((g) => g.id !== id);
  saveData(appData);
  renderGoals();
}

function renderGoals() {
  goalsList.innerHTML = "";
  const priorities = [
    { key: "A", label: "Priorität A — Must-do" },
    { key: "B", label: "Priorität B — Wichtig" },
    { key: "C", label: "Priorität C — Nice-to-have" },
  ];

  priorities.forEach((group) => {
    const groupGoals = appData.goals.filter((g) => g.priority === group.key);
    if (groupGoals.length === 0) return;

    const title = document.createElement("div");
    title.className = "list-group-title";
    title.textContent = group.label;
    goalsList.appendChild(title);

    groupGoals.forEach((goal) => {
      const card = document.createElement("div");
      card.className = `item-card ${goal.completed ? "done" : ""}`;
      card.innerHTML = `
        <div class="item-left">
          <button class="check-circle ${goal.completed ? "checked" : ""}" aria-label="Abhaken">
            ${goal.completed ? '<i data-lucide="check" style="width:14px;height:14px;"></i>' : ""}
          </button>
          <span class="item-title">${escapeHtml(goal.text)}</span>
        </div>
        <button class="delete-btn" aria-label="Löschen">
          <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
        </button>
      `;

      card.querySelector(".check-circle").addEventListener("click", () => toggleGoal(goal.id));
      card.querySelector(".delete-btn").addEventListener("click", () => deleteGoal(goal.id));
      goalsList.appendChild(card);
    });
  });

  if (appData.goals.length === 0) {
    goalsList.innerHTML = `<p class="subtitle" style="margin-top:20px;">Noch keine Ziele angelegt.</p>`;
  }
  if (window.lucide) lucide.createIcons();
}

const formHabit = document.getElementById("form-habit");
const habitInput = document.getElementById("habit-input");
const habitIcon = document.getElementById("habit-icon");
const habitsList = document.getElementById("habits-list");

formHabit.addEventListener("submit", (e) => {
  e.preventDefault();
  if (appData.habits.length >= 5) {
    alert("Maximal 5 Habits gleichzeitig für vollen Fokus!");
    return;
  }

  const title = habitInput.value.trim();
  if (!title) return;

  appData.habits.push({
    id: "h_" + Date