
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#10131b">
<title>JIBO - Your AI Companion</title>

<style>
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  background: #10131b;
  color: white;
  font-family: Arial, sans-serif;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 35px 18px;
}

h1 {
  letter-spacing: 6px;
  color: #9de7ff;
  margin: 15px 0 35px;
}

.robot {
  width: min(260px, 70vw);
  height: min(260px, 70vw);
  border-radius: 50%;
  background: linear-gradient(145deg, #333d53, #171d2c);
  border: 5px solid #56647c;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  box-shadow: 0 0 45px #4386ff44;
}

.eyes {
  display: flex;
  gap: 45px;
}

.eye {
  width: 35px;
  height: 45px;
  background: #8deaff;
  border-radius: 50%;
  box-shadow: 0 0 20px #62dfff;
  animation: blink 5s infinite;
}

.mouth {
  width: 55px;
  height: 12px;
  border-bottom: 5px solid #8deaff;
  border-radius: 50%;
  margin-top: 28px;
  transition: all .2s;
}

@keyframes blink {
  0%, 45%, 48%, 100% {
    transform: scaleY(1);
  }
  46%, 47% {
    transform: scaleY(.1);
  }
}

#status {
  margin: 25px 0 12px;
  color: #9de7ff;
  text-align: center;
  overflow-wrap: anywhere;
}

button {
  background: #263b5e;
  border: 1px solid #638dcb;
  color: white;
  border-radius: 30px;
  padding: 15px 28px;
  font-size: 16px;
  margin: 8px;
  cursor: pointer;
}

button:disabled {
  opacity: .5;
}

#chat {
  width: 100%;
  max-width: 420px;
  margin-top: 20px;
}

#messages {
  height: 240px;
  overflow-y: auto;
  text-align: left;
  padding: 12px;
  border: 1px solid #38445a;
  border-radius: 18px;
  background: #171d2b;
}

.message {
  padding: 12px;
  margin: 9px 0;
  border-radius: 14px;
  background: #263b5e;
  overflow-wrap: anywhere;
  line-height: 1.5;
}

.message.jibo {
  background: #202a40;
  border-left: 3px solid #8deaff;
}

#messageInput {
  width: 100%;
  padding: 16px;
  border-radius: 20px;
  border: 1px solid #638dcb;
  background: #202a40;
  color: white;
  font-size: 16px;
  margin-top: 12px;
}

#messageInput::placeholder {
  color: #aab7cc;
}

#sendButton {
  width: 100%;
  margin: 10px 0;
}

#voiceControls {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
}

#connection {
  color: #9de7ff;
  font-size: 12px;
  margin: 12px;
  text-align: center;
}
</style>
</head>

<body>

<h1>JIBO AI</h1>

<div class="robot">
  <div class="eyes">
    <div class="eye"></div>
    <div class="eye"></div>
  </div>
  <div class="mouth"></div>
</div>

<div id="status">Hello! I'm JIBO. What's on your mind?</div>

<div id="voiceControls">
  <button onclick="greet()">Say Hello</button>
  <button onclick="speak()">Test My Voice</button>
</div>

<div id="chat">

  <div id="messages">
    <div class="message jibo">
      <strong>JIBO:</strong> Well, hello there!
      I've been waiting for someone interesting.
      What are we getting into today?
    </div>
  </div>

  <input
    id="messageInput"
    type="text"
    placeholder="Talk to JIBO..."
    autocomplete="off"
  />

  <button id="sendButton" onclick="sendMessage()">
    Send
  </button>

  <div id="connection">Connecting to JIBO's brain...</div>

</div>

<script>

const JIBO_API =
  "https://jibo-brain.michaelray0607.workers.dev";

const conversation = [];

const input = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");
const messages = document.getElementById("messages");
const statusText = document.getElementById("status");
const connection = document.getElementById("connection");

function addMessage(sender, text, isJibo = false) {

  const item = document.createElement("div");

  item.className = isJibo
    ? "message jibo"
    : "message";

  const label = document.createElement("strong");
  label.textContent = sender + ": ";

  item.appendChild(label);
  item.appendChild(document.createTextNode(text));

  messages.appendChild(item);
  messages.scrollTop = messages.scrollHeight;
}

async function sendMessage() {

  const text = input.value.trim();

  if (!text || sendButton.disabled) return;

  input.value = "";

  addMessage("YOU", text);

  conversation.push({
    role: "user",
    content: text
  });

  statusText.textContent = "JIBO is thinking...";
  sendButton.disabled = true;
  input.disabled = true;

  try {

    const response = await fetch(JIBO_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messages: conversation.slice(-20)
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.details || data.error || "Connection failed"
      );
    }

    if (!data.reply) {
      throw new Error("JIBO returned an empty response.");
    }

    conversation.push({
      role: "assistant",
      content: data.reply
    });

    addMessage("JIBO", data.reply, true);

    statusText.textContent = "I'm listening to you!";

    speakText(data.reply);

  } catch (error) {

    addMessage(
      "JIBO",
      "Oops! My brain had a little hiccup. " + error.message,
      true
    );

    statusText.textContent = "Let's try that again.";

    connection.textContent =
      "Connection issue: " + error.message;

  } finally {

    sendButton.disabled = false;
    input.disabled = false;
    input.focus();

  }
}

function speakText(text) {

  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();

  const message =
    new SpeechSynthesisUtterance(text);

  message.rate = 0.9;
  message.pitch = 1.05;
  message.volume = 1;

  window.speechSynthesis.speak(message);
}

function greet() {

  const greeting =
    "Well hello! It's nice to finally meet you. I'm JIBO!";

  statusText.textContent = greeting;

  speakText(greeting);
}

function speak() {

  speakText(
    "Hello! My name is JIBO. I'm excited to meet you!"
  );

}

input.addEventListener("keydown", function(event) {

  if (event.key === "Enter") {
    sendMessage();
  }

});

async function checkConnection() {

  try {

    const response = await fetch(JIBO_API);

    if (!response.ok) {
      throw new Error("Worker unavailable");
    }

    const data = await response.json();

    connection.textContent =
      data.status === "online"
        ? "JIBO's brain is online."
        : "JIBO is connected.";

  } catch (error) {

    connection.textContent =
      "Unable to reach JIBO's brain.";

  }
}

checkConnection();

</script>

</body>
</html>
