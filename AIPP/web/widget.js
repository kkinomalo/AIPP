const API_BASE_URL = "http://localhost:8000";

document.addEventListener("DOMContentLoaded", () => {
  injectChatbotStyles();
  createChatbot();
});

function createChatbot() {
  const root = document.getElementById("chatbot-widget");

  if (!root) {
    console.error("chatbot-widget 요소를 찾을 수 없습니다.");
    return;
  }

  root.innerHTML = `
    <div class="ctf-chatbot" id="ctf-chatbot">
      <button class="ctf-launcher" id="ctf-launcher" type="button">
        <span class="launcher-icon">◈</span>
        <span class="launcher-text">
          <strong>RAG ASSISTANT</strong>
          <small>press to open terminal</small>
        </span>
        <span class="launcher-plus">+</span>
      </button>

      <section class="ctf-panel" id="ctf-panel">
        <header class="ctf-header">
          <div class="ctf-title">
            <span class="ctf-orb"></span>
            <div>
              <strong>AI RESEARCH ASSISTANT</strong>
              <small>JSON · VECTORDB · RAG</small>
            </div>
          </div>

          <button class="ctf-close" id="ctf-close" type="button">—</button>
        </header>

        <div class="ctf-statusbar">
          <span class="status-light"></span>
          <span>CONNECTED TO LOCAL RAG SERVER</span>
        </div>

        <main class="ctf-messages" id="ctf-messages">
          <div class="ctf-message bot">
            <div class="msg-label">SYSTEM</div>
            <div class="msg-bubble">
              프로젝트에 대해 질문하면 VectorDB에서 관련 내용을 검색해서 답변합니다.
              <br />
              <span class="hint">예시: D Plus는 어떤 프로젝트야?</span>
            </div>
          </div>
        </main>

        <form class="ctf-inputbar" id="ctf-form">
          <input id="ctf-input" type="text" autocomplete="off" placeholder="질문을 입력하세요..." />
          <button id="ctf-send" type="submit">SEND</button>
        </form>
      </section>
    </div>
  `;

  const chatbot = document.getElementById("ctf-chatbot");
  const launcher = document.getElementById("ctf-launcher");
  const close = document.getElementById("ctf-close");
  const form = document.getElementById("ctf-form");
  const input = document.getElementById("ctf-input");

  launcher.addEventListener("click", () => {
    chatbot.classList.add("open");
    setTimeout(() => input.focus(), 100);
  });

  close.addEventListener("click", () => {
    chatbot.classList.remove("open");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const question = input.value.trim();

    if (!question) {
      return;
    }

    input.value = "";
    addMessage("user", question);

    const loadingId = addLoadingMessage();

    try {
      const data = await askRag(question);
      removeMessage(loadingId);

      const answer = data.answer || data.response || data.result || "답변을 가져오지 못했습니다.";
      const sources = data.sources || data.source_documents || data.references || [];

      addMessage("bot", answer, sources);
    } catch (error) {
      console.error(error);
      removeMessage(loadingId);

      addMessage(
        "bot",
        "서버 연결에 실패했습니다. API 서버가 켜져 있는지 확인하세요.\n\npython -m uvicorn server.api:app --host 127.0.0.1 --port 8000 --reload"
      );
    }
  });
}

async function askRag(question) {
  const response = await fetch(`${API_BASE_URL}/ask`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ question })
  });

  if (!response.ok) {
    throw new Error(`API 요청 실패: ${response.status}`);
  }

  return await response.json();
}

function addMessage(type, text, sources = []) {
  const messages = document.getElementById("ctf-messages");
  const wrapper = document.createElement("div");

  wrapper.className = `ctf-message ${type}`;

  const label = document.createElement("div");
  label.className = "msg-label";
  label.textContent = type === "user" ? "YOU" : "AI";

  const bubble = document.createElement("div");
  bubble.className = "msg-bubble";
  bubble.textContent = text;

  wrapper.append(label, bubble);

  const normalizedSources = normalizeSources(sources);

  if (type === "bot" && normalizedSources.length > 0) {
    const sourceBox = document.createElement("div");
    sourceBox.className = "source-box";

    const sourceTitle = document.createElement("div");
    sourceTitle.className = "source-title";
    sourceTitle.textContent = "REFERENCES";

    sourceBox.appendChild(sourceTitle);

    normalizedSources.slice(0, 4).forEach((source, index) => {
      const item = document.createElement("div");
      item.className = "source-item";

      const number = document.createElement("span");
      number.className = "source-number";
      number.textContent = String(index + 1).padStart(2, "0");

      const content = document.createElement("span");
      content.textContent = source;

      item.append(number, content);
      sourceBox.appendChild(item);
    });

    wrapper.appendChild(sourceBox);
  }

  messages.appendChild(wrapper);
  scrollToBottom();
}

function addLoadingMessage() {
  const id = `loading-${Date.now()}`;
  const messages = document.getElementById("ctf-messages");

  const wrapper = document.createElement("div");
  wrapper.className = "ctf-message bot loading-message";
  wrapper.id = id;

  wrapper.innerHTML = `
    <div class="msg-label">AI</div>
    <div class="msg-bubble loading-bubble">
      <span class="loader-dot"></span>
      <span class="loader-dot"></span>
      <span class="loader-dot"></span>
      <span>VectorDB 검색 중...</span>
    </div>
  `;

  messages.appendChild(wrapper);
  scrollToBottom();

  return id;
}

function removeMessage(id) {
  const target = document.getElementById(id);

  if (target) {
    target.remove();
  }
}

function normalizeSources(sources) {
  if (!Array.isArray(sources)) {
    return [];
  }

  return sources
    .map((source) => {
      if (typeof source === "string") {
        return source;
      }

      if (source && typeof source === "object") {
        return (
          source.title ||
          source.source ||
          source.project ||
          source.project_title ||
          source.metadata?.source ||
          source.metadata?.title ||
          source.page_content ||
          JSON.stringify(source)
        );
      }

      return "";
    })
    .filter(Boolean)
    .map((source) => String(source).replace(/\s+/g, " ").trim())
    .filter((source, index, array) => array.indexOf(source) === index);
}

function scrollToBottom() {
  const messages = document.getElementById("ctf-messages");

  if (messages) {
    messages.scrollTop = messages.scrollHeight;
  }
}

function injectChatbotStyles() {
  const oldStyle = document.getElementById("ctf-chatbot-style");

  if (oldStyle) {
    oldStyle.remove();
  }

  const style = document.createElement("style");
  style.id = "ctf-chatbot-style";

  style.textContent = `
    #chatbot-widget {
      position: fixed !important;
      right: 22px !important;
      bottom: 22px !important;
      width: auto !important;
      height: auto !important;
      max-width: calc(100vw - 28px) !important;
      background: transparent !important;
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      overflow: visible !important;
      z-index: 30000 !important;
      font-family: Consolas, "Segoe UI", "Noto Sans KR", monospace !important;
    }

    .ctf-chatbot {
      position: relative !important;
      width: 390px !important;
      max-width: calc(100vw - 28px) !important;
    }

    .ctf-launcher {
      width: 100% !important;
      height: 62px !important;
      display: grid !important;
      grid-template-columns: 42px 1fr 32px !important;
      align-items: center !important;
      gap: 12px !important;
      padding: 0 14px !important;
      border: 1px solid rgba(0, 255, 157, 0.45) !important;
      border-radius: 18px !important;
      color: #f2f7ff !important;
      background:
        radial-gradient(circle at 20% 20%, rgba(0, 255, 157, 0.16), transparent 35%),
        rgba(7, 10, 18, 0.96) !important;
      box-shadow:
        0 0 34px rgba(0, 255, 157, 0.14),
        6px 6px 0 rgba(0, 0, 0, 0.7) !important;
      cursor: pointer !important;
      font-family: inherit !important;
      text-align: left !important;
    }

    .launcher-icon {
      width: 38px !important;
      height: 38px !important;
      display: grid !important;
      place-items: center !important;
      border-radius: 12px !important;
      color: #00110a !important;
      background: linear-gradient(135deg, #00ff9d, #00d9ff) !important;
      font-size: 1.1rem !important;
      font-weight: 1000 !important;
      box-shadow: 0 0 18px rgba(0, 255, 157, 0.35) !important;
    }

    .launcher-text {
      display: flex !important;
      flex-direction: column !important;
      gap: 2px !important;
      min-width: 0 !important;
    }

    .launcher-text strong {
      color: #f2f7ff !important;
      font-size: 0.95rem !important;
      letter-spacing: 0.04em !important;
    }

    .launcher-text small {
      color: #94a3b8 !important;
      font-size: 0.72rem !important;
    }

    .launcher-plus {
      width: 28px !important;
      height: 28px !important;
      display: grid !important;
      place-items: center !important;
      border: 1px solid rgba(0, 255, 157, 0.3) !important;
      border-radius: 9px !important;
      color: #00ff9d !important;
      background: rgba(0, 255, 157, 0.08) !important;
      font-size: 1.1rem !important;
      font-weight: 1000 !important;
    }

    .ctf-panel {
      display: none !important;
      width: 100% !important;
      height: 520px !important;
      max-height: min(720px, calc(100vh - 42px)) !important;
      border: 1px solid rgba(0, 255, 157, 0.48) !important;
      border-radius: 18px !important;
      overflow: hidden !important;
      background:
        radial-gradient(circle at 18% 12%, rgba(0, 255, 157, 0.11), transparent 32%),
        radial-gradient(circle at 92% 88%, rgba(0, 217, 255, 0.08), transparent 30%),
        rgba(5, 8, 18, 0.98) !important;
      box-shadow:
        0 0 38px rgba(0, 255, 157, 0.16),
        8px 8px 0 rgba(0, 0, 0, 0.75) !important;
    }

    .ctf-chatbot.open .ctf-launcher {
      display: none !important;
    }

    .ctf-chatbot.open .ctf-panel {
      display: flex !important;
      flex-direction: column !important;
    }

    .ctf-header {
      height: 60px !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 12px !important;
      padding: 0 15px !important;
      border-bottom: 1px solid rgba(0, 255, 157, 0.22) !important;
      background:
        linear-gradient(90deg, rgba(0, 255, 157, 0.13), rgba(0, 217, 255, 0.08)),
        #0c1020 !important;
    }

    .ctf-title {
      display: flex !important;
      align-items: center !important;
      gap: 11px !important;
      min-width: 0 !important;
    }

    .ctf-title strong {
      display: block !important;
      color: #eafff5 !important;
      font-size: 0.92rem !important;
      font-weight: 1000 !important;
      letter-spacing: 0.04em !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
    }

    .ctf-title small {
      display: block !important;
      color: #94a3b8 !important;
      font-size: 0.7rem !important;
      margin-top: 2px !important;
    }

    .ctf-orb {
      width: 34px !important;
      height: 34px !important;
      flex: 0 0 auto !important;
      border-radius: 12px !important;
      background: linear-gradient(135deg, #00ff9d, #00d9ff) !important;
      box-shadow: 0 0 20px rgba(0, 255, 157, 0.35) !important;
      position: relative !important;
    }

    .ctf-orb::after {
      content: "" !important;
      position: absolute !important;
      width: 10px !important;
      height: 10px !important;
      border-radius: 50% !important;
      background: #00110a !important;
      left: 12px !important;
      top: 12px !important;
    }

    .ctf-close {
      width: 30px !important;
      height: 30px !important;
      display: grid !important;
      place-items: center !important;
      border: 1px solid rgba(0, 255, 157, 0.35) !important;
      border-radius: 9px !important;
      color: #00ff9d !important;
      background: rgba(0, 255, 157, 0.07) !important;
      cursor: pointer !important;
      font-family: inherit !important;
      font-weight: 1000 !important;
    }

    .ctf-statusbar {
      height: 34px !important;
      display: flex !important;
      align-items: center !important;
      gap: 8px !important;
      padding: 0 15px !important;
      color: #94a3b8 !important;
      background: rgba(0, 0, 0, 0.22) !important;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
      font-size: 0.72rem !important;
      font-weight: 900 !important;
      letter-spacing: 0.04em !important;
    }

    .status-light {
      width: 8px !important;
      height: 8px !important;
      border-radius: 50% !important;
      background: #00ff9d !important;
      box-shadow: 0 0 13px #00ff9d !important;
    }

    .ctf-messages {
      flex: 1 !important;
      min-height: 0 !important;
      overflow-y: auto !important;
      padding: 15px !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 12px !important;
      scrollbar-width: thin !important;
      scrollbar-color: rgba(0, 255, 157, 0.55) rgba(255, 255, 255, 0.06) !important;
    }

    .ctf-message {
      display: flex !important;
      flex-direction: column !important;
      gap: 5px !important;
    }

    .ctf-message.user {
      align-items: flex-end !important;
    }

    .ctf-message.bot {
      align-items: flex-start !important;
    }

    .msg-label {
      color: #ffd85c !important;
      font-size: 0.7rem !important;
      font-weight: 1000 !important;
      letter-spacing: 0.08em !important;
    }

    .ctf-message.user .msg-label {
      color: #00d9ff !important;
      margin-right: 4px !important;
    }

    .msg-bubble {
      max-width: 100% !important;
      padding: 11px 12px !important;
      border-radius: 13px !important;
      line-height: 1.55 !important;
      white-space: pre-wrap !important;
      word-break: keep-all !important;
      overflow-wrap: break-word !important;
      font-size: 0.88rem !important;
    }

    .ctf-message.bot .msg-bubble {
      color: #f2f7ff !important;
      background: rgba(255, 255, 255, 0.06) !important;
      border: 1px solid rgba(255, 255, 255, 0.12) !important;
    }

    .ctf-message.user .msg-bubble {
      color: #00110a !important;
      background: linear-gradient(135deg, #00ff9d, #00d9ff) !important;
      border: none !important;
      font-weight: 900 !important;
    }

    .hint {
      display: inline-block !important;
      margin-top: 7px !important;
      color: #00ff9d !important;
      font-size: 0.78rem !important;
      font-weight: 900 !important;
    }

    .source-box {
      width: 100% !important;
      margin-top: 7px !important;
      padding: 10px !important;
      border-radius: 13px !important;
      border: 1px solid rgba(0, 255, 157, 0.25) !important;
      background: rgba(0, 255, 157, 0.07) !important;
    }

    .source-title {
      color: #00ff9d !important;
      font-size: 0.72rem !important;
      font-weight: 1000 !important;
      letter-spacing: 0.08em !important;
      margin-bottom: 8px !important;
    }

    .source-item {
      display: grid !important;
      grid-template-columns: 34px 1fr !important;
      gap: 8px !important;
      color: #cde9dd !important;
      font-size: 0.78rem !important;
      line-height: 1.45 !important;
      padding: 6px 0 !important;
      border-top: 1px solid rgba(255, 255, 255, 0.06) !important;
    }

    .source-item:first-of-type {
      border-top: none !important;
    }

    .source-number {
      color: #ffd85c !important;
      font-weight: 1000 !important;
    }

    .loading-bubble {
      display: flex !important;
      align-items: center !important;
      gap: 6px !important;
      color: #baffdd !important;
    }

    .loader-dot {
      width: 7px !important;
      height: 7px !important;
      border-radius: 50% !important;
      background: #00ff9d !important;
      animation: dotPulse 0.8s infinite alternate !important;
    }

    .loader-dot:nth-child(2) {
      animation-delay: 0.15s !important;
    }

    .loader-dot:nth-child(3) {
      animation-delay: 0.3s !important;
    }

    @keyframes dotPulse {
      from {
        transform: translateY(0);
        opacity: 0.45;
      }

      to {
        transform: translateY(-4px);
        opacity: 1;
      }
    }

    .ctf-inputbar {
      display: grid !important;
      grid-template-columns: 1fr 74px !important;
      border-top: 1px solid rgba(0, 255, 157, 0.2) !important;
      background: #0c1020 !important;
    }

    .ctf-inputbar input {
      min-width: 0 !important;
      height: 48px !important;
      padding: 0 13px !important;
      border: none !important;
      outline: none !important;
      color: #f2f7ff !important;
      background: transparent !important;
      font-family: inherit !important;
      font-size: 0.92rem !important;
    }

    .ctf-inputbar input::placeholder {
      color: #64748b !important;
    }

    .ctf-inputbar button {
      height: 48px !important;
      border: none !important;
      color: #00110a !important;
      background: linear-gradient(135deg, #00ff9d, #00d9ff) !important;
      font-family: inherit !important;
      font-weight: 1000 !important;
      cursor: pointer !important;
    }

    @media (max-width: 560px) {
      #chatbot-widget {
        right: 10px !important;
        bottom: 10px !important;
      }

      .ctf-chatbot {
        width: calc(100vw - 20px) !important;
      }

      .ctf-panel {
        height: min(520px, calc(100vh - 28px)) !important;
      }
    }
  `;

  document.head.appendChild(style);
}