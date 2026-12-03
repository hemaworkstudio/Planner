
"use strict";

const KEYS = {
  year: "planner_year",
  started: "planner_started",
  tasks: "planner_tasks",
  settings: "planner_settings",
  notified: "planner_notified"
};

const MONTHS = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December"
];

const DEFAULT_COLORS = {
  College: "#cfc3df",
  School: "#c8d9e8",
  Work: "#c5d8ca",
  Personal: "#e9cbd4",
  Other: "#e9d8b8"
};

const today = new Date();
today.setHours(0, 0, 0, 0);

let selectedYear = Number(localStorage.getItem(KEYS.year)) || 2026;
let selectedMonth = today.getMonth();
let selectedDate = new Date(today);

let tasks = readJSON(KEYS.tasks, []);
let notified = readJSON(KEYS.notified, []);

let holidaySettings = {
  sunday: true,
  secondSaturday: false,
  ...readJSON(KEYS.settings, {})
};

let activePage = "home";

const $ = id => document.getElementById(id);

function readJSON(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.error("Could not read saved data:", error);
    return fallback;
  }
}

function saveTasks() {
  localStorage.setItem(KEYS.tasks, JSON.stringify(tasks));
}

function saveYear() {
  localStorage.setItem(KEYS.year, String(selectedYear));
}

function saveHolidaySettings() {
  localStorage.setItem(KEYS.settings, JSON.stringify(holidaySettings));
}

function pad(number) {
  return String(number).padStart(2, "0");
}

function dateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function fromDateKey(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function readableDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function isHoliday(date) {
  if (holidaySettings.sunday && date.getDay() === 0) {
    return true;
  }

  if (
    holidaySettings.secondSaturday &&
    date.getDay() === 6 &&
    Math.ceil(date.getDate() / 7) === 2
  ) {
    return true;
  }

  return false;
}

function validYear(value) {
  return Number.isInteger(value) && value >= 1900 && value <= 2200;
}

function setPage(name) {
  activePage = name;

  $("homePage").classList.toggle("hidden", name !== "home");
  $("overviewPage").classList.toggle("hidden", name !== "overview");
  $("dayPage").classList.toggle("hidden", name !== "day");

  document.querySelectorAll("[data-page]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === (name === "day" ? "home" : name)
    );
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// INTRO AND INITIAL SETUP
window.addEventListener("load", () => {
  setTimeout(() => {
    $("intro").remove();
    $("app").classList.remove("hidden");

    const hasStarted = localStorage.getItem(KEYS.started) === "yes";

    $("yearInput").value = selectedYear;
    $("setupYearInput").value = selectedYear;

    if (hasStarted) {
      $("firstYearSetup").classList.add("hidden");
      $("calendarContent").classList.remove("hidden");
      selectedYear = Number(localStorage.getItem(KEYS.year)) || 2026;
      selectedMonth = today.getMonth();
      $("yearInput").value = selectedYear;
      renderCalendar();
    } else {
      $("firstYearSetup").classList.remove("hidden");
      $("calendarContent").classList.add("hidden");
    }

    updateTodayLabel();
    setPage("home");
    populateYearFilter();
    checkReminders();
  }, 2600);
});

function updateTodayLabel() {
  $("todayLabel").textContent = today.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

// FIRST YEAR SETUP
$("setupYearDown").addEventListener("click", () => {
  $("setupYearInput").value = Number($("setupYearInput").value || 2026) - 1;
});

$("setupYearUp").addEventListener("click", () => {
  $("setupYearInput").value = Number($("setupYearInput").value || 2026) + 1;
});

$("startPlanning").addEventListener("click", () => {
  const year = Number($("setupYearInput").value);

  if (!validYear(year)) {
    alert("Please choose a year between 1900 and 2200.");
    return;
  }

  selectedYear = year;
  selectedMonth = today.getMonth();
  selectedDate = new Date(selectedYear, selectedMonth, today.getDate());

  saveYear();
  localStorage.setItem(KEYS.started, "yes");

  $("yearInput").value = selectedYear;
  $("firstYearSetup").classList.add("hidden");
  $("calendarContent").classList.remove("hidden");

  renderCalendar();
});

// YEAR CHANGE
$("applyYear").addEventListener("click", () => {
  const year = Number($("yearInput").value);

  if (!validYear(year)) {
    alert("Please enter a valid year between 1900 and 2200.");
    return;
  }

  selectedYear = year;
  saveYear();
  renderCalendar();
});

$("yearInput").addEventListener("keydown", event => {
  if (event.key === "Enter") $("applyYear").click();
});

// MONTH NAVIGATION
function moveMonth(amount) {
  const newDate = new Date(selectedYear, selectedMonth + amount, 1);
  selectedYear = newDate.getFullYear();
  selectedMonth = newDate.getMonth();

  $("yearInput").value = selectedYear;
  saveYear();
  renderCalendar();
}

$("previousMonth").addEventListener("click", () => moveMonth(-1));
$("nextMonth").addEventListener("click", () => moveMonth(1));

$("todayButton").addEventListener("click", () => {
  selectedYear = today.getFullYear();
  selectedMonth = today.getMonth();
  selectedDate = new Date(today);

  $("yearInput").value = selectedYear;
  saveYear();
  renderCalendar();
});

// CALENDAR RENDERING
function tasksOnDate(key) {
  return tasks.filter(task => task.date === key);
}

function renderCalendar() {
  $("calendarYearLabel").textContent = selectedYear;
  $("monthLabel").textContent = MONTHS[selectedMonth];

  const grid = $("calendarGrid");
  grid.innerHTML = "";

  const firstDay = new Date(selectedYear, selectedMonth, 1).getDay();
  const totalDays = new Date(selectedYear, selectedMonth + 1, 0).getDate();

  // Empty cells before the first day
  for (let i = 0; i < firstDay; i++) {
    const empty = document.createElement("div");
    empty.className = "calendar-day empty-day";
    grid.appendChild(empty);
  }

  for (let day = 1; day <= totalDays; day++) {
    const date = new Date(selectedYear, selectedMonth, day);
    const key = dateKey(date);
    const dayTasks = tasksOnDate(key);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    button.setAttribute("aria-label", readableDate(date));

    if (isHoliday(date)) button.classList.add("sunday");

    if (key === dateKey(today)) button.classList.add("today");

    const number = document.createElement("span");
    number.textContent = day;
    button.appendChild(number);

    const dots = document.createElement("span");
    dots.className = "day-dots";

    // Show each distinct task colour on this date
    const colours = [...new Set(dayTasks.map(task => task.color))].slice(0, 5);

    colours.forEach(colour => {
      const dot = document.createElement("i");
      dot.className = "day-dot";
      dot.style.backgroundColor = colour;
      dots.appendChild(dot);
    });

    button.appendChild(dots);

    if (dayTasks.length) {
      button.title = dayTasks.map(task =>
        `${task.title} (${task.category})${task.time ? " · " + displayTime(task.time, task.timeFormat) : ""}`
      ).join("\n");
    } else {
      button.title = readableDate(date);
    }

    button.addEventListener("click", () => {
      selectedDate = new Date(date);
      renderDayPage();
      setPage("day");
    });

    grid.appendChild(button);
  }

  renderMonthUpcoming();
}

// MONTH TASK SUMMARY
function renderMonthUpcoming() {
  const list = $("monthUpcomingList");
  list.innerHTML = "";

  const monthTasks = tasks
    .filter(task => {
      const date = fromDateKey(task.date);
      return date.getFullYear() === selectedYear &&
        date.getMonth() === selectedMonth;
    })
    .sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      return dateCompare || (a.time || "").localeCompare(b.time || "");
    });

  $("monthTaskCount").textContent =
    `${monthTasks.length} ${monthTasks.length === 1 ? "task" : "tasks"}`;

  if (!monthTasks.length) {
    list.innerHTML = '<p class="empty-message">No saved tasks in this month.</p>';
    return;
  }

  monthTasks.forEach(task => {
    list.appendChild(createTaskCard(task, true, true));
  });
}

// DAY PAGE
function renderDayPage() {
  $("dayWeekday").textContent =
    selectedDate.toLocaleDateString(undefined, { weekday: "long" });

  $("dayDateHeading").textContent =
    selectedDate.toLocaleDateString(undefined, {
      day: "numeric",
      month: "long",
      year: "numeric"
    });

  $("dayHolidayLabel").textContent =
    isHoliday(selectedDate) ? "Holiday" : "";

  const dayTasks = tasksOnDate(dateKey(selectedDate));
  const list = $("dayTaskList");
  list.innerHTML = "";

  $("dayTaskCount").textContent = dayTasks.length;

  if (!dayTasks.length) {
    list.innerHTML = '<p class="empty-message">No tasks saved for this date yet.</p>';
  } else {
    dayTasks.forEach(task => {
      list.appendChild(createTaskCard(task, true, false));
    });
  }

  $("taskForm").reset();
  $("customCategoryArea").classList.add("hidden");
  $("customCategory").required = false;
  $("categoryColor").value = DEFAULT_COLORS.College;
  $("colourName").textContent = "Choose a colour";
  $("formMessage").textContent = "";
}

function moveDay(amount) {
  selectedDate.setDate(selectedDate.getDate() + amount);

  // Keep the displayed year and month in sync with the selected day
  selectedYear = selectedDate.getFullYear();
  selectedMonth = selectedDate.getMonth();

  $("yearInput").value = selectedYear;
  saveYear();

  renderDayPage();
}

// Swipe day view left or right
let touchStartX = 0;
let touchStartY = 0;

$("dayPage").addEventListener("touchstart", event => {
  touchStartX = event.changedTouches[0].screenX;
  touchStartY = event.changedTouches[0].screenY;
}, { passive: true });

$("dayPage").addEventListener("touchend", event => {
  const endX = event.changedTouches[0].screenX;
  const endY = event.changedTouches[0].screenY;

  const deltaX = endX - touchStartX;
  const deltaY = endY - touchStartY;

  if (Math.abs(deltaX) > 65 && Math.abs(deltaX) > Math.abs(deltaY)) {
    moveDay(deltaX < 0 ? 1 : -1);
  }
}, { passive: true });

$("previousDay").addEventListener("click", () => moveDay(-1));
$("nextDay").addEventListener("click", () => moveDay(1));

$("dayBackButton").addEventListener("click", () => {
  selectedYear = selectedDate.getFullYear();
  selectedMonth = selectedDate.getMonth();
  $("yearInput").value = selectedYear;
  renderCalendar();
  setPage("home");
});

// CATEGORY SELECTION
$("taskCategory").addEventListener("change", () => {
  const category = $("taskCategory").value;
  const isOther = category === "Other";

  $("customCategoryArea").classList.toggle("hidden", !isOther);
  $("customCategory").required = isOther;

  $("categoryColor").value = DEFAULT_COLORS[category] || "#d9cfe7";
  $("colourName").textContent = "You can change this colour";
});

$("categoryColor").addEventListener("input", () => {
  $("colourName").textContent = "Custom colour selected";
});

// TIME DISPLAY
function displayTime(value, format) {
  if (!value) return "Time not set";

  const [hours, minutes] = value.split(":").map(Number);

  if (format === "24") {
    return `${pad(hours)}:${pad(minutes)}`;
  }

  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;

  return `${hour12}:${pad(minutes)} ${suffix}`;
}

// SAVE TASK
$("taskForm").addEventListener("submit", async event => {
  event.preventDefault();

  const title = $("taskTitle").value.trim();

  if (!title) {
    alert("A task or event title is required.");
    $("taskTitle").focus();
    return;
  }

  const selectedCategory = $("taskCategory").value;
  let category = selectedCategory;

  if (selectedCategory === "Other") {
    category = $("customCategory").value.trim();

    if (!category) {
      alert("Please enter a name for your category.");
      $("customCategory").focus();
      return;
    }
  }

  const colour = $("categoryColor").value;

  if (!colour) {
    alert("Please choose a category colour.");
    $("categoryColor").focus();
    return;
  }

  const time = $("reminderTime").value;
  const timeFormat = $("timeFormat").value;

  const task = {
    id: createId(),
    date: dateKey(selectedDate),
    title,
    category,
    color: colour,
    time,
    timeFormat,
    notes: $("taskNotes").value.trim(),
    createdAt: new Date().toISOString(),
    notified: false
  };

  tasks.push(task);

  try {
    saveTasks();
  } catch (error) {
    tasks = tasks.filter(item => item.id !== task.id);
    alert("The task could not be saved. Your browser may be out of storage space.");
    console.error(error);
    return;
  }

  $("formMessage").textContent = "Saved successfully.";

  renderDayPage();
  renderCalendar();
  renderOverview();
  populateYearFilter();

  // Ask permission for browser notifications when the user saves a timed task.
  if (time && "Notification" in window && Notification.permission === "default") {
    try {
      await Notification.requestPermission();
    } catch (error) {
      console.log("Notification permission was not granted.", error);
    }
  }

  // Return to calendar after saving
  setPage("home");
});

// CREATE UNIQUE ID
function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// TASK CARD
function createTaskCard(task, allowDelete, showDate) {
  const card = document.createElement("article");
  card.className = "task-card";

  const bar = document.createElement("div");
  bar.className = "task-card-colour";
  bar.style.backgroundColor = task.color || DEFAULT_COLORS.Other;

  const body = document.createElement("div");
  body.className = "task-card-body";

  const title = document.createElement("h3");
  title.className = "task-card-title";
  title.textContent = task.title;

  const meta = document.createElement("div");
  meta.className = "task-card-meta";

  const category = document.createElement("span");
  category.className = "category-pill";
  category.textContent = task.category;

  const date = document.createElement("span");
  date.textContent = showDate
    ? readableDate(fromDateKey(task.date))
    : (task.time ? displayTime(task.time, task.timeFormat) : "No reminder time");

  const time = document.createElement("span");
  time.textContent = showDate
    ? (task.time ? displayTime(task.time, task.timeFormat) : "No reminder time")
    : "";

  meta.append(category, date);
  if (time.textContent) meta.appendChild(time);

  body.append(title, meta);

  if (task.notes) {
    const notes = document.createElement("p");
    notes.className = "task-card-notes";
    notes.textContent = task.notes;
    body.appendChild(notes);
  }

  card.append(bar, body);

  if (allowDelete) {
    const remove = document.createElement("button");
    remove.className = "delete-task";
    remove.type = "button";
    remove.textContent = "×";
    remove.title = "Delete task";

    remove.addEventListener("click", () => {
      if (!confirm(`Delete "${task.title}"?`)) return;

      tasks = tasks.filter(item => item.id !== task.id);
      saveTasks();
      renderCalendar();
      renderDayPage();
      renderOverview();
      populateYearFilter();
    });

    card.appendChild(remove);
  }

  return card;
}

// OVERVIEW
function renderOverview() {
  const list = $("overviewList");
  list.innerHTML = "";

  const search = $("searchTasks").value.trim().toLowerCase();
  const categoryFilter = $("filterCategory").value;
  const yearFilter = $("filterYear").value;

  const filtered = tasks
    .filter(task => {
      const matchesSearch =
        task.title.toLowerCase().includes(search) ||
        task.category.toLowerCase().includes(search) ||
        task.notes.toLowerCase().includes(search);

      const matchesCategory =
        categoryFilter === "all" || task.category === categoryFilter;

      const matchesYear =
        yearFilter === "all" ||
        String(fromDateKey(task.date).getFullYear()) === yearFilter;

      return matchesSearch && matchesCategory && matchesYear;
    })
    .sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      return dateCompare || (a.time || "").localeCompare(b.time || "");
    });

  if (!filtered.length) {
    list.innerHTML = '<p class="empty-message">No saved tasks match your filters.</p>';
    return;
  }

  let previousGroup = "";

  filtered.forEach(task => {
    const date = fromDateKey(task.date);
    const group = `${date.getFullYear()}-${date.getMonth()}`;

    if (group !== previousGroup) {
      const heading = document.createElement("h2");
      heading.className = "overview-date-heading";
      heading.textContent = date.toLocaleDateString(undefined, {
        month: "long",
        year: "numeric"
      });
      list.appendChild(heading);
      previousGroup = group;
    }

    list.appendChild(createTaskCard(task, true, true));
  });
}

$("searchTasks").addEventListener("input", renderOverview);
$("filterCategory").addEventListener("change", renderOverview);
$("filterYear").addEventListener("change", renderOverview);

function populateYearFilter() {
  const select = $("filterYear");
  const previousValue = select.value || "all";

  const years = [...new Set(
    tasks.map(task => String(fromDateKey(task.date).getFullYear()))
  )].sort();

  select.innerHTML = '<option value="all">All years</option>';

  years.forEach(year => {
    const option = document.createElement("option");
    option.value = year;
    option.textContent = year;
    select.appendChild(option);
  });

  if (years.includes(previousValue)) {
    select.value = previousValue;
  } else {
    select.value = "all";
  }
}

// MAIN NAVIGATION
document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    const page = button.dataset.page;

    if (page === "home") {
      setPage("home");
      if (localStorage.getItem(KEYS.started) !== "yes") {
        $("firstYearSetup").classList.remove("hidden");
        $("calendarContent").classList.add("hidden");
      }
    }

    if (page === "overview") {
      populateYearFilter();
      renderOverview();
      setPage("overview");
    }
  });
});

// HOLIDAY SETTINGS
function openSettings() {
  $("sundayToggle").checked = holidaySettings.sunday;
  $("secondSaturdayToggle").checked = holidaySettings.secondSaturday;
  $("settingsModal").classList.remove("hidden");
}

function closeSettings() {
  $("settingsModal").classList.add("hidden");
}

$("holidaySettingsButton").addEventListener("click", openSettings);
$("sidebarHolidaySettings").addEventListener("click", openSettings);
$("closeSettings").addEventListener("click", closeSettings);

$("settingsModal").addEventListener("click", event => {
  if (event.target === $("settingsModal")) closeSettings();
});

$("saveHolidaySettings").addEventListener("click", () => {
  holidaySettings.sunday = $("sundayToggle").checked;
  holidaySettings.secondSaturday = $("secondSaturdayToggle").checked;

  saveHolidaySettings();
  closeSettings();
  renderCalendar();
  renderDayPage();
});

// WIDE VIEW TOGGLE
function toggleWideMode() {
  $("app").classList.toggle("wide-mode");

  const enabled = $("app").classList.contains("wide-mode");
  localStorage.setItem("planner_wide_mode", enabled ? "yes" : "no");

  // Attempt physical landscape orientation where the browser permits it.
  if (enabled && screen.orientation && screen.orientation.lock) {
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen()
        .then(() => screen.orientation.lock("landscape"))
        .catch(() => {});
    }
  } else if (screen.orientation && screen.orientation.unlock) {
    screen.orientation.unlock();
  }
}

$("wideModeButton").addEventListener("click", toggleWideMode);
$("overviewWideButton").addEventListener("click", toggleWideMode);
$("dayWideButton").addEventListener("click", toggleWideMode);

if (localStorage.getItem("planner_wide_mode") === "yes") {
  $("app").classList.add("wide-mode");
}

// REMINDERS
// Browser notifications work while this page is open.
// They are not guaranteed after the browser has been closed.
function checkReminders() {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }

  const now = new Date();
  const currentDate = dateKey(now);
  const currentTime = `${pad(now.getHours())}:${pad(now.getMinutes())}`;

  tasks.forEach(task => {
    if (!task.time || task.date !== currentDate || task.time !== currentTime) {
      return;
    }

    const notificationKey = `${task.id}-${task.date}-${task.time}`;

    if (notified.includes(notificationKey)) return;

    try {
      new Notification(task.title, {
        body: `${task.category} · ${task.time}`,
        tag: notificationKey
      });

      notified.push(notificationKey);
      localStorage.setItem(KEYS.notified, JSON.stringify(notified));
    } catch (error) {
      console.log("Could not display notification:", error);
    }
  });
}

// Check every 15 seconds while the app remains open.
setInterval(checkReminders, 15000);
