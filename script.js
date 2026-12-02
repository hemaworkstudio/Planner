
const calendar = document.getElementById("calendar");
const calendarTitle = document.getElementById("calendarTitle");
const eventForm = document.getElementById("eventForm");
const eventList = document.getElementById("eventList");

let currentDate = new Date();
let currentView = "year";
let selectedDate = new Date();

let events = [];

try {
  events = JSON.parse(localStorage.getItem("plannerEvents")) || [];
} catch {
  events = [];
}

const emojis = {
  Task: "📝",
  Work: "💻",
  Event: "🎉",
  Reminder: "🔔"
};

function saveEvents() {
  localStorage.setItem("plannerEvents", JSON.stringify(events));
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function safeText(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function renderCalendar() {
  calendar.innerHTML = "";
  document.querySelectorAll("[data-view]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.view === currentView
    );
  });

  if (currentView === "year") renderYear();
  if (currentView === "month") renderMonth();
  if (currentView === "week") renderWeek();
  if (currentView === "day") renderDay();
}

function renderYear() {
  const year = currentDate.getFullYear();
  calendarTitle.textContent = year;

  const grid = document.createElement("div");
  grid.className = "year-grid";

  for (let month = 0; month < 12; month++) {
    const button = document.createElement("button");
    button.className = "year-card";

    const count = events.filter(event => {
      const date = new Date(event.date + "T00:00:00");
      return date.getFullYear() === year &&
        date.getMonth() === month;
    }).length;

    button.innerHTML = `
      <strong>${new Date(year, month).toLocaleString("en", {
        month: "long"
      })}</strong>
      <span>${count} planned moment(s)</span>
    `;

    button.addEventListener("click", () => {
      currentDate = new Date(year, month, 1);
      selectedDate = new Date(year, month, 1);
      currentView = "month";
      renderCalendar();
    });

    grid.appendChild(button);
  }

  calendar.appendChild(grid);
}

function renderMonth() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  calendarTitle.textContent = currentDate.toLocaleString("en", {
    month: "long",
    year: "numeric"
  });

  const grid = document.createElement("div");
  grid.className = "calendar-grid";

  ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    .forEach(day => {
      const label = document.createElement("div");
      label.className = "day-name";
      label.textContent = day;
      grid.appendChild(label);
    });

  const firstDay = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < firstDay; i++) {
    const empty = document.createElement("div");
    empty.className = "calendar-day empty";
    grid.appendChild(empty);
  }

  for (let day = 1; day <= totalDays; day++) {
    const date = new Date(year, month, day);
    const dateString = formatDate(date);

    const dayEvents = events.filter(
      event => event.date === dateString
    );

    const button = document.createElement("button");
    button.className = "calendar-day";

    if (formatDate(selectedDate) === dateString) {
      button.classList.add("selected");
    }

    if (formatDate(new Date()) === dateString) {
      button.classList.add("today");
    }

    button.innerHTML = `
      <span class="day-number">${day}</span>
      ${dayEvents.slice(0, 2).map(event =>
        `<span class="event-dot">${emojis[event.category] || "📌"} ${safeText(event.title)}</span>`
      ).join("")}
    `;

    button.addEventListener("click", () => {
      selectedDate = date;
      currentDate = date;
      currentView = "day";
      renderCalendar();
      renderEvents();
    });

    grid.appendChild(button);
  }

  calendar.appendChild(grid);
}

function renderWeek() {
  const start = new Date(currentDate);
  start.setDate(start.getDate() - start.getDay());

  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  calendarTitle.textContent =
    `${formatDate(start)} — ${formatDate(end)}`;

  const grid = document.createElement("div");
  grid.className = "calendar-grid";

  for (let i = 0; i < 7; i++) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);

    const dateString = formatDate(date);
    const dayEvents = events.filter(
      event => event.date === dateString
    );

    const button = document.createElement("button");
    button.className = "calendar-day";

    button.innerHTML = `
      <span class="day-number">${date.toLocaleDateString("en", {
        weekday: "short"
      })} ${date.getDate()}</span>
      ${dayEvents.map(event =>
        `<span class="event-dot">${emojis[event.category] || "📌"} ${safeText(event.title)}</span>`
      ).join("")}
    `;

    button.addEventListener("click", () => {
      selectedDate = date;
      currentDate = date;
      currentView = "day";
      renderCalendar();
      renderEvents();
    });

    grid.appendChild(button);
  }

  calendar.appendChild(grid);
}

function renderDay() {
  calendarTitle.textContent = currentDate.toLocaleDateString("en", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  const dateString = formatDate(currentDate);

  const dayEvents = events.filter(
    event => event.date === dateString
  );

  const message = document.createElement("p");
  message.className = "empty-message";
  message.textContent = dayEvents.length
    ? `${dayEvents.length} planned moment(s) for this day.`
    : "A fresh day. Add something meaningful to it ✨";

  calendar.appendChild(message);
}

function renderEvents() {
  const sorted = [...events].sort((a, b) => {
    return (a.date + a.time).localeCompare(b.date + b.time);
  });

  eventList.innerHTML = "";

  if (!sorted.length) {
    eventList.innerHTML =
      '<p class="empty-message">No moments planned yet. Add your first one above 🌱</p>';
    return;
  }

  sorted.forEach(event => {
    const card = document.createElement("div");
    card.className = "event-card";

    const details = document.createElement("div");
    details.innerHTML = `
      <h3>${emojis[event.category] || "📌"} ${safeText(event.title)}</h3>
      <p>${safeText(event.date)} ${event.time ? "· " + safeText(event.time) : ""} · ${safeText(event.category)}</p>
    `;

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", () => {
      events = events.filter(item => item.id !== event.id);
      saveEvents();
      renderCalendar();
      renderEvents();
    });

    card.append(details, deleteButton);
    eventList.appendChild(card);
  });
}

eventForm.addEventListener("submit", function(event) {
  event.preventDefault();

  const title = document.getElementById("eventTitle").value.trim();
  const date = document.getElementById("eventDate").value;
  const time = document.getElementById("eventTime").value;
  const category = document.getElementById("eventCategory").value;

  if (!title || !date) return;

  events.push({
    id: Date.now().toString(),
    title,
    date,
    time,
    category
  });

  saveEvents();
  eventForm.reset();
  renderCalendar();
  renderEvents();
});

document.querySelectorAll("[data-view]").forEach(button => {
  button.addEventListener("click", () => {
    currentView = button.dataset.view;
    renderCalendar();
  });
});

document.getElementById("prevBtn").addEventListener("click", () => {
  if (currentView === "year") {
    currentDate.setFullYear(currentDate.getFullYear() - 1);
  } else if (currentView === "month") {
    currentDate.setMonth(currentDate.getMonth() - 1);
  } else if (currentView === "week") {
    currentDate.setDate(currentDate.getDate() - 7);
  } else {
    currentDate.setDate(currentDate.getDate() - 1);
  }

  renderCalendar();
});

document.getElementById("nextBtn").addEventListener("click", () => {
  if (currentView === "year") {
    currentDate.setFullYear(currentDate.getFullYear() + 1);
  } else if (currentView === "month") {
    currentDate.setMonth(currentDate.getMonth() + 1);
  } else if (currentView === "week") {
    currentDate.setDate(currentDate.getDate() + 7);
  } else {
    currentDate.setDate(currentDate.getDate() + 1);
  }

  renderCalendar();
});

renderCalendar();
renderEvents();
