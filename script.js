// ---------- CONFIG ----------
const BACKEND_URL = "https://chat-backend-h2tr.onrender.com"; // replace with your deployed backend later, e.g. "https://chat-backend.onrender.com"
// If running on GitHub Pages and backend is deployed, replace the value above with the Render URL.

// Try to connect
let socket = null;

function connectSocket() {
  // If socket already exists, disconnect and re-create
  if (socket) {
    try { socket.disconnect(); } catch (e) {}
  }
  socket = io(BACKEND_URL, { transports: ["websocket", "polling"] });

  socket.on("connect", () => {
    console.log("connected to backend:", socket.id);
    joinMsg.textContent = "";
  });

  socket.on("message", (payload) => {
    addMessage(payload);
  });

  socket.on("roomUsers", ({ room, users }) => {
    roomName.textContent = room;
    renderUsers(users);
  });

  socket.on("joinError", (err) => {
    joinMsg.textContent = err;
    joinMsg.style.color = "red";
  });

  socket.on("disconnect", () => {
    console.log("socket disconnected");
  });
}

// ---------- DOM ----------
const joinArea = document.getElementById("join-area");
const chatArea = document.getElementById("chat-area");
const usernameInput = document.getElementById("username");
const roomInput = document.getElementById("room");
const btnJoin = document.getElementById("btnJoin");
const btnCreateJoin = document.getElementById("btnCreateJoin");
const btnLeave = document.getElementById("btnLeave");
const joinMsg = document.getElementById("join-msg");

const roomName = document.getElementById("room-name");
const usersList = document.getElementById("users");
const messagesDiv = document.getElementById("messages");
const msgForm = document.getElementById("msg-form");
const msgInput = document.getElementById("msg-input");

let currentUser = null;
let currentRoom = null;

// ---------- UI helpers ----------
function formatTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleTimeString();
}
function addMessage(payload) {
  // payload: { user, text, time }
  const el = document.createElement("div");
  el.className = "msg";
  if (payload.user === "system") el.classList.add("system");
  else if (payload.user === currentUser) el.classList.add("me");
  else el.classList.add("other");

  const who = payload.user === "system" ? "System" : payload.user;
  const time = payload.time ? ` · ${formatTime(payload.time)}` : "";
  el.innerHTML = `<strong>${who}</strong>${time}<div>${escapeHtml(payload.text)}</div>`;
  messagesDiv.appendChild(el);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

function renderUsers(users) {
  usersList.innerHTML = "";
  users.forEach((u) => {
    const li = document.createElement("li");
    li.textContent = u;
    usersList.appendChild(li);
  });
}

function escapeHtml(unsafe) {
  if (!unsafe && unsafe !== 0) return "";
  return String(unsafe)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// ---------- Events ----------
btnJoin.addEventListener("click", () => {
  const username = usernameInput.value.trim();
  const room = roomInput.value.trim();
  if (!username || !room) {
    joinMsg.textContent = "Enter username and room.";
    return;
  }

  currentUser = username;
  currentRoom = room;
  connectSocket();
  socket.emit("joinRoom", { username, room });

  joinArea.classList.add("hidden");
  chatArea.classList.remove("hidden");
  joinMsg.textContent = "";
});

btnCreateJoin.addEventListener("click", () => {
  const username = usernameInput.value.trim();
  const room = roomInput.value.trim();
  if (!username || !room) {
    joinMsg.textContent = "Enter username and room.";
    return;
  }

  currentUser = username;
  currentRoom = room;
  connectSocket();
  // You can choose either event; joinRoom will auto-create if missing
  socket.emit("joinRoom", { username, room });

  joinArea.classList.add("hidden");
  chatArea.classList.remove("hidden");
  joinMsg.textContent = "";
});

btnLeave.addEventListener("click", () => {
  if (socket) {
    socket.emit("leaveRoom");
    socket.disconnect();
    socket = null;
  }
  currentUser = null;
  currentRoom = null;
  messagesDiv.innerHTML = "";
  roomName.textContent = "";
  usersList.innerHTML = "";
  joinArea.classList.remove("hidden");
  chatArea.classList.add("hidden");
});

msgForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = msgInput.value.trim();
  if (!text) return;
  if (!socket || !currentRoom) {
    alert("Not connected to a room.");
    return;
  }
  socket.emit("chatMessage", text);
  msgInput.value = "";
});

// Try automatic connection if BACKEND_URL is localhost (helpful for local dev)
if (BACKEND_URL.includes("localhost") || BACKEND_URL.includes("127.0.0.1")) {
  // do nothing until user clicks Join — we will connect in join handler
} else {
  // Optionally attempt to connect now (won't auto-join any room)
  connectSocket();
}
