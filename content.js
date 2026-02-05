// content.js - Incremental & Optimized Edition
const CONFIG = {
  chatgpt: {
    name: "ChatGPT",
    messageSelector: "[data-testid^='conversation-turn-']", 
    textSelector: ".markdown, .whitespace-pre-wrap",
    inputSelector: "#prompt-textarea" // <--- Added
  },
  claude: {
    name: "Claude",
    messageSelector: ".font-claude-message, .font-user-message", 
    textSelector: "div.grid",
    inputSelector: "[contenteditable='true']" // <--- Added
  },
  gemini: {
    name: "Gemini",
    messageSelector: "message-content, .user-query, .model-response", 
    textSelector: ".message-content-inner, .query-text",
    inputSelector: ".chat-input, [contenteditable='true']" // <--- Added
  }
};
const currentPlatform = detectPlatform();
let lastAnchoredIndex = 0; 
let lastTextLength = 0;
let debounceTimer = null;

if (currentPlatform) {
  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(checkForChanges, 500); 
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

function detectPlatform() {
  const url = window.location.href;
  if (url.includes("chatgpt.com")) return CONFIG.chatgpt;
  if (url.includes("claude.ai")) return CONFIG.claude;
  if (url.includes("gemini.google.com")) return CONFIG.gemini;
  return null;
}

function checkForChanges() {
  if (!currentPlatform) return;
  const allMessages = document.querySelectorAll(currentPlatform.messageSelector);
  if (allMessages.length === 0) return;

  // 1. Total Session Calculation
  let totalText = "";
  allMessages.forEach(m => totalText += (m.textContent || ""));
  
  // 2. Delta Calculation (Since last anchor)
  const newMessages = Array.from(allMessages).slice(lastAnchoredIndex);
  let deltaText = "";
  newMessages.forEach(m => deltaText += (m.textContent || ""));

  if (totalText.length === lastTextLength) return;
  lastTextLength = totalText.length;

  chrome.runtime.sendMessage({
    type: "UPDATE_TOKEN_COUNT",
    tokens: Math.round(totalText.length / 4),
    deltaTokens: Math.round(deltaText.length / 4)
  });
}

function triggerDrafting(allMessages) {
  // ONLY summarize the new delta text
  const deltaMessages = Array.from(allMessages).slice(lastAnchoredIndex);
  
  const textToSummarize = deltaMessages.map(m => {
    let label = "CONTEXT:";
    if (m.classList.contains('user-query') || m.getAttribute('data-testid')?.includes('user')) label = "USER:";
    else if (m.classList.contains('model-response') || m.tagName === 'MESSAGE-CONTENT') label = "AI:";
    
    const text = m.querySelector(currentPlatform.textSelector)?.textContent || m.textContent;
    return `${label}\n${text.trim()}`;
  }).join("\n\n");

  chrome.runtime.sendMessage({ type: "DRAFT_SUMMARY", content: textToSummarize });
}

chrome.runtime.onMessage.addListener((message) => {
  const allMessages = document.querySelectorAll(currentPlatform?.messageSelector);
  if (message.type === 'ANCHOR_SAVED') {
    lastAnchoredIndex = allMessages.length;
    checkForChanges(); 
  }
  if (message.type === 'MANUAL_DRAFT_REQUEST' && allMessages.length > 0) {
    triggerDrafting(allMessages);
  }
});

// content.js - Add this to the very bottom

// --- AUTO-INJECTOR LOGIC ---
function checkAndInjectReboot() {
  if (!currentPlatform) return;

  chrome.storage.local.get(['pendingReboot'], (result) => {
    if (result.pendingReboot) {
      console.log("[Context Anchor] 🚀 Found Reboot Protocol. Injecting...");
      injectText(result.pendingReboot);
      
      // Clear the storage so it doesn't happen on every refresh
      chrome.storage.local.remove('pendingReboot');
    }
  });
}

function injectText(text) {
  const inputField = document.querySelector(currentPlatform.inputSelector || "[contenteditable='true']");
  
  if (inputField) {
    // Focus the field first
    inputField.focus();

    // Strategy 1: The Modern "ExecCommand" (Best for Rich Text Editors like Gemini)
    document.execCommand('insertText', false, text);

    // Strategy 2: Fallback for standard textareas (ChatGPT sometimes prefers this)
    if (inputField.value !== text && inputField.textContent !== text) {
      inputField.value = text;
      inputField.textContent = text;
      // Dispatch events to wake up the UI (React/Angular)
      inputField.dispatchEvent(new Event('input', { bubbles: true }));
      inputField.dispatchEvent(new Event('change', { bubbles: true }));
    }
  } else {
    // Retry once if the DOM wasn't ready
    setTimeout(() => injectText(text), 1000);
  }
}

// Run the check when the page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', checkAndInjectReboot);
} else {
  checkAndInjectReboot();
}