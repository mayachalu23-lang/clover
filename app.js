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
    id: "h_" + Date.now(),
    title: title,
    icon: habitIcon.value,
    startDate: getTodayString(),
    targetDays: 90,
    requiredDays: 75,
    checkIns: [],
  });

  saveData(appData);
  habitInput.value = "";
  renderHabits();
});

function toggleHabitCheckIn(id) {
  const habit = appData.habits.find((h) => h.id === id);
  if (!habit) return;

  const today = getTodayString();
  const index = habit.checkIns.indexOf(today);

  if (index === -1) {
    habit.checkIns.push(today);
  } else {
    habit.checkIns.splice(index, 1);
  }

  saveData(appData);
  renderHabits();
}

function deleteHabit(id) {
  appData.habits = appData.habits.filter((h) => h.id !== id);
  saveData(appData);
  renderHabits();
}

function renderHabits() {
  habitsList.innerHTML = "";
  const today = getTodayString();

  habitInput.disabled = appData.habits.length >= 5;
  habitInput.placeholder =
    appData.habits.length >= 5
      ? "Limit von 5 Habits erreicht"
      : "Neues Habit (max. 5)...";

  appData.habits.forEach((habit) => {
    const count = habit.checkIns.length;
    const isCheckedToday = habit.checkIns.includes(today);
    const isGoalReached = count >= habit.requiredDays;

    const card = document.createElement("div");
    card.className = "item-card";
    card.innerHTML = `
      <div class="item-left">
        <button class="check-circle ${isCheckedToday ? "checked" : ""}" aria-label="Heute einchecken">
          ${isCheckedToday ? '<i data-lucide="check" style="width:14px;height:14px;"></i>' : ""}
        </button>
        <i data-lucide="${habit.icon}" style="width:18px;height:18px;color:var(--accent);flex-shrink:0;"></i>
        <div>
          <div class="item-title" style="font-weight:600;">${escapeHtml(habit.title)}</div>
          <small style="color:var(--text-muted);">${isGoalReached ? "Ziel erreicht! (75+ Tage)" : "Ziel: 75 von 90 Tagen"}</small>
        </div>
      </div>
      <span class="habit-badge ${isGoalReached ? "goal-reached" : ""}">${count}/${habit.targetDays}</span>
      <button class="delete-btn" aria-label="Habit löschen">
        <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
      </button>
    `;

    card.querySelector(".check-circle").addEventListener("click", () => toggleHabitCheckIn(habit.id));
    card.querySelector(".delete-btn").addEventListener("click", () => deleteHabit(habit.id));
    habitsList.appendChild(card);
  });

  if (appData.habits.length === 0) {
    habitsList.innerHTML = `<p class="subtitle" style="margin-top:20px;">Starte dein erstes 90-Tage-Habit.</p>`;
  }
  if (window.lucide) lucide.createIcons();
}

const quotes = [
  "„Kleine Schritte jeden Tag führen zu großen Ergebnissen.“",
  "„Disziplin ist die Brücke zwischen Zielen und Erfolg.“",
  "„Du musst nicht extrem sein, nur konsequent.“",
  "„75 von 90 Tagen schlägt Perfektionismus jedes Mal.“",
  "„Fokus bedeutet, zu hundert guten Ideen Nein zu sagen.“",
  "„Gewinne den Morgen, gewinne den Tag.“",
  "„Wer nicht reflektiert, wiederholt nur den gestrigen Tag.“",
];

function renderProgress() {
  const thisWeekDates = new Set();
  const lastWeekDates = new Set();

  for (let i = 0; i < 7; i++) {
    thisWeekDates.add(getDateOffsetString(-i));
    lastWeekDates.add(getDateOffsetString(-(i + 7)));
  }

  let thisWeekCount = 0;
  let lastWeekCount = 0;

  appData.habits.forEach((habit) => {
    habit.checkIns.forEach((dateStr) => {
      if (thisWeekDates.has(dateStr)) thisWeekCount++;
      if (lastWeekDates.has(dateStr)) lastWeekCount++;
    });
  });

  appData.goals.forEach((goal) => {
    if (goal.completed && goal.completedDate) {
      if (thisWeekDates.has(goal.completedDate)) thisWeekCount++;
      if (lastWeekDates.has(goal.completedDate)) lastWeekCount++;
    }
  });

  const percentageEl = document.getElementById("progress-percentage");
  const detailsEl = document.getElementById("progress-details");

  if (lastWeekCount === 0 && thisWeekCount === 0) {
    percentageEl.textContent = "0 %";
    detailsEl.textContent = "Hake deine ersten Habits & Ziele ab, um deinen Trend zu sehen.";
  } else if (lastWeekCount === 0) {
    percentageEl.textContent = `+${thisWeekCount} Aktionen`;
    detailsEl.textContent = `Starker Start! ${thisWeekCount} Check-ins in deiner ersten Woche.`;
  } else {
    const diffPercent = Math.round(((thisWeekCount - lastWeekCount) / lastWeekCount) * 100);
    const sign = diffPercent > 0 ? "+" : "";
    percentageEl.textContent = `${sign}${diffPercent} %`;
    detailsEl.textContent = `Diese Woche: ${thisWeekCount} vs. Vorwoche: ${lastWeekCount} erledigte Punkte`;
  }

  const dayIndex = Math.floor(Date.now() / 86400000) % quotes.length;
  document.getElementById("daily-quote").textContent = quotes[dayIndex];
}

const reflectionQuestions = {
  morning: [
    "1. Wofür bin ich heute dankbar?",
    "2. Was würde diesen Tag großartig machen?",
    "3. Tägliche Affirmation:",
  ],
  evening: [
    "1. Drei großartige Dinge, die heute passiert sind:",
    "2. Was habe ich heute gelernt?",
    "3. Wie hätte ich den Tag noch besser machen können?",
  ],
};

const q1Label = document.getElementById("q1-label");
const q2Label = document.getElementById("q2-label");
const q3Label = document.getElementById("q3-label");
const q1Input = document.getElementById("q1-input");
const q2Input = document.getElementById("q2-input");
const q3Input = document.getElementById("q3-input");

document.querySelectorAll(".toggle-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".toggle-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentReflectionPeriod = btn.getAttribute("data-period");
    renderReflections();
  });
});

function renderReflections() {
  const today = getTodayString();
  const questions = reflectionQuestions[currentReflectionPeriod];

  q1Label.textContent = questions[0];
  q2Label.textContent = questions[1];
  q3Label.textContent = questions[2];

  const todayEntry = appData.reflections[today] || { morning: ["", "", ""], evening: ["", "", ""] };
  const answers = todayEntry[currentReflectionPeriod] || ["", "", ""];

  q1Input.value = answers[0] || "";
  q2Input.value = answers[1] || "";
  q3Input.value = answers[2] || "";
}

document.getElementById("form-reflection").addEventListener("submit", (e) => {
  e.preventDefault();
  const today = getTodayString();

  if (!appData.reflections[today]) {
    appData.reflections[today] = { morning: ["", "", ""], evening: ["", "", ""] };
  }

  appData.reflections[today][currentReflectionPeriod] = [
    q1Input.value.trim(),
    q2Input.value.trim(),
    q3Input.value.trim(),
  ];

  saveData(appData);

  const submitBtn = e.target.querySelector("button[type='submit']");
  const originalText = submitBtn.textContent;
  submitBtn.textContent = "Gespeichert ✓";
  setTimeout(() => {
    submitBtn.textContent = originalText;
  }, 1500);
});

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[m]));
}

function initApp() {
  const options = { weekday: "short", day: "2-digit", month: "short" };
  headerDate.textContent = new Date().toLocaleDateString("de-DE", options);
  showView("clover");
}

initApp();
    
