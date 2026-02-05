// options.js - Production Version

// 1. Restore Options on Load
document.addEventListener('DOMContentLoaded', () => {
  chrome.storage.sync.get(['geminiApiKey'], (items) => {
    if (items.geminiApiKey) {
      document.getElementById('apiKey').value = items.geminiApiKey;
    }
  });
});

// 2. Save Options
const saveBtn = document.getElementById('saveBtn');

if (saveBtn) {
  saveBtn.addEventListener('click', () => {
    const apiKey = document.getElementById('apiKey').value.trim();

    if (!apiKey) {
      // Subtle shake or visual cue could go here, but we'll just return
      return;
    }
    
    // Save to Chrome Sync Storage
    chrome.storage.sync.set({ geminiApiKey: apiKey }, () => {
      // VISUAL FEEDBACK: Change button text
      const originalText = saveBtn.textContent;
      saveBtn.textContent = "✅ Settings Saved";
      saveBtn.style.backgroundColor = "#48bb78"; // Green
      
      // Reset after 2 seconds
      setTimeout(() => {
        saveBtn.textContent = originalText;
        saveBtn.style.backgroundColor = "#4299e1"; // Blue
      }, 2000);
    });
  });
}