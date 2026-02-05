// sidepanel.js - The Brain of the UI
const elements = {
  tokenCount: document.getElementById('tokenCount'),
  deltaCount: document.getElementById('deltaCount'),
  progressBar: document.getElementById('progressBar'),
  deltaBar: document.getElementById('deltaBar'),
  healthMessage: document.getElementById('healthMessage'),
  draftCard: document.getElementById('draftCard'),
  draftText: document.getElementById('draftText'),
  approveBtn: document.getElementById('approveBtn'),
  rejectBtn: document.getElementById('rejectBtn'),
  refreshBtn: document.getElementById('refreshBtn'),
  savedCount: document.getElementById('savedCount'),
  manualDraftBtn: document.getElementById('manualDraftBtn')
};

let savedAnchors = [];
let currentTabId = null;

// 1. Initialize: Identify the active tab and load its specific data
chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
  if (tabs[0]) {
    currentTabId = tabs[0].id;
    loadTabSpecificData();
  }
});

function loadTabSpecificData() {
  const storageKey = `anchors_${currentTabId}`;
  chrome.storage.local.get([storageKey], (result) => {
    savedAnchors = result[storageKey] || [];
    updateSavedCount();
    renderAnchorLog();
  });
}

// 2. Listen for messages from Content and Background scripts
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'UPDATE_TOKEN_COUNT') {
    updateHeatmap(message);
  }
  if (message.type === 'SUMMARY_COMPLETE') {
    elements.draftCard.style.display = 'block';
    elements.draftText.value = message.content;
  }
});

function updateHeatmap(data) {
  // Session Thresholds (30k)
  const totalPercentage = Math.min((data.tokens / 30000) * 100, 100);
  elements.tokenCount.textContent = `${data.tokens.toLocaleString()} tokens`;
  elements.progressBar.style.width = `${totalPercentage}%`;
  
  if (data.tokens > 30000) elements.progressBar.className = 'progress-bar danger';
  else if (data.tokens > 20000) elements.progressBar.className = 'progress-bar warning';
  else elements.progressBar.className = 'progress-bar';

  // Anchor Thresholds (10k)
  const deltaPercentage = Math.min((data.deltaTokens / 10000) * 100, 100);
  elements.deltaCount.textContent = `${data.deltaTokens.toLocaleString()} tokens`;
  elements.deltaBar.style.width = `${deltaPercentage}%`;

  // Dynamic Delta Bar Colors
  if (data.deltaTokens > 10000) elements.deltaBar.style.backgroundColor = '#f56565'; // Red
  else if (data.deltaTokens > 7500) elements.deltaBar.style.backgroundColor = '#ecc94b'; // Yellow
  else elements.deltaBar.style.backgroundColor = '#4299e1'; // Blue
}

// 3. Approve & Save Logic
elements.approveBtn.addEventListener('click', () => {
  const content = elements.draftText.value;
  if (!content || !currentTabId) return;

  const newAnchor = {
    id: Date.now(),
    content: content,
    timestamp: new Date().toLocaleTimeString()
  };

  savedAnchors.push(newAnchor);
  
  const storageKey = `anchors_${currentTabId}`;
  chrome.storage.local.set({ [storageKey]: savedAnchors }, () => {
    // HANDSHAKE: Inform content.js to reset its 'delta' index
    chrome.tabs.sendMessage(currentTabId, { type: 'ANCHOR_SAVED' });
    
    elements.draftCard.style.display = 'none';
    updateSavedCount();
    renderAnchorLog();
  });
});

elements.rejectBtn.addEventListener('click', () => {
  elements.draftCard.style.display = 'none';
});

elements.manualDraftBtn.addEventListener('click', () => {
  chrome.tabs.sendMessage(currentTabId, { type: 'MANUAL_DRAFT_REQUEST' });
});

// 4. Refresh & Bookend Logic
// sidepanel.js - Updated Refresh Logic
elements.refreshBtn.addEventListener('click', () => {
  if (savedAnchors.length === 0) {
    alert("No anchors to refresh!");
    return;
  }

  // 4. Build the Prompt (Same as before)
  const firstAnchor = savedAnchors[0].content;
  const personaMatch = firstAnchor.match(/Persona\/Role \(Prime Directive\):\s*(.*)/i);
  const corePersona = (personaMatch && personaMatch[1] !== "N/A") ? personaMatch[1].trim() : "Senior AI Collaborator";
  const historyText = savedAnchors.map((a, i) => `### Anchor ${i + 1}\n${a.content}`).join('\n\n---\n\n');

  const finalPrompt = `
[SYSTEM_REBOOT_PROTOCOL: START]
CORE_PERSONA: ${corePersona}

--- STATE HISTORY ---
${historyText}

[FINAL_INSTRUCTION]:
Maintain persona: "${corePersona}".
Acknowledge with "State Loaded." and wait for my next command.
[SYSTEM_REBOOT_PROTOCOL: END]
`;

  // 2. THE UPGRADE: Save to Storage for Auto-Injection
  chrome.storage.local.set({ 'pendingReboot': finalPrompt }, () => {
    // We still copy to clipboard as a backup
    navigator.clipboard.writeText(finalPrompt).then(() => {
      chrome.tabs.create({ url: "https://gemini.google.com/app" });
    });
  });
});

// 5. UI Helper Functions
function updateSavedCount() {
  elements.savedCount.textContent = savedAnchors.length;
}

// Updated Render Function with Delete Button
function renderAnchorLog() {
  const logList = document.getElementById('anchorLogList');
  if (savedAnchors.length === 0) {
    logList.innerHTML = "<i>No anchors banked yet.</i>";
    return;
  }

  logList.innerHTML = savedAnchors.map((anchor, index) => `
    <div class="log-item" style="display: flex; justify-content: space-between; align-items: start;">
      <div style="width: 85%;">
        <b>#${index + 1}</b> - ${anchor.timestamp}
        <p style="margin: 4px 0; font-size: 10px; color: #4a5568;">
          ${anchor.content.substring(0, 60)}...
        </p>
      </div>
      <button 
        class="delete-btn" 
        data-index="${index}" 
        style="background: none; color: #e53e3e; border: none; font-size: 14px; padding: 0; cursor: pointer;" 
        title="Delete Anchor">
        🗑️
      </button>
    </div>
  `).join('');

  // Re-attach event listeners to the new delete buttons
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const index = parseInt(e.target.getAttribute('data-index'));
      deleteAnchor(index);
    });
  });
}

// New Helper Function
function deleteAnchor(index) {
  if (!confirm("Are you sure you want to delete this anchor?")) return;

  // Remove the item from the array
  savedAnchors.splice(index, 1);
  
  // Sync with Storage
  const storageKey = `anchors_${currentTabId}`;
  chrome.storage.local.set({ [storageKey]: savedAnchors }, () => {
    updateSavedCount();
    renderAnchorLog();
    
    // Optional: If you deleted the last anchor, you might want to 
    // tell content.js to "rewind" the delta index, but that's complex.
    // For now, we just remove the bad data record.
  });
}