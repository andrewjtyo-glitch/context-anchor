// background.js - The Manager & API Handler

// --- SYSTEM CONFIG ---
const SYSTEM_PROMPT = `
You are the 'Context Persistence Engine' for Haw River AI. 
Compress the provided chat log into a 'State Anchor' that prevents context rot.

**CRITICAL INSTRUCTION: PERSONA/ROLE EXTRACTION**
Locate the "Prime Directive"—the specific identity, role, or persona the user has assigned to you (e.g., "Act as a Senior Developer," "You are a Pirate Accountant," "acting as a career consultant"). 
You MUST capture this verbatim. If the persona was established in an earlier chunk and is not explicitly changed in this one, you may still reference the active role.

**ARTIFACT-FIRST COMPRESSION**
If the raw log is technically dense or approaching the 10,000-token anchor limit, you MUST prioritize 'Key Artifacts' (logic rules, schemas, variables, formulas, or code structures) over conversational summary. Focus on the 'state' of the project.

Format strictly as:
* **Persona/Role (Prime Directive):** [Identify the active persona. If no role is defined, write "N/A"]
* **Current State:** [Brief summary of project status]
* **Key Artifacts:** [High-density list of technical artifacts or logic]
* **Constraints:** [Rules, stack choices, or limitations established]
* **Next Action:** [The immediate instruction to resume the task]

Constraint: Max 150 words. Absolute information density. No conversational filler.
`;

// --- LISTENERS ---

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  
  // 1. Handle Token Updates
  if (message.type === 'UPDATE_TOKEN_COUNT') {
    updateBadge(message.tokens);
  }

  // 2. Handle Summarization Requests
  if (message.type === 'DRAFT_SUMMARY') {
    const estimatedDelta = Math.round(message.content.length / 4);
    let intensityHint = "";
    
    if (estimatedDelta > 7500) {
      intensityHint = "\n\n[STATE PROTOCOL: ANCHOR LIMIT DETECTED. ACTIVATE MAXIMUM ARTIFACT COMPRESSION. DISCARD ALL NARRATIVE.]";
    }
    
    // We assume the async function handles the API Key retrieval
    generateSummary(message.content, intensityHint).then(summary => {
      chrome.runtime.sendMessage({
        type: 'SUMMARY_COMPLETE',
        content: summary
      });
      // Optional: Store draft just in case
      chrome.storage.local.set({ pendingDraft: summary });
    });
  }
  // Return true to indicate we will respond asynchronously (standard practice)
  return true; 
});

// --- HELPER FUNCTIONS ---

function updateBadge(tokens) {
  const text = tokens > 1000 ? (tokens / 1000).toFixed(1) + 'k' : tokens.toString();
  chrome.action.setBadgeText({ text: text });
  
  if (tokens < 20000) chrome.action.setBadgeBackgroundColor({ color: '#48bb78' }); // Green
  else if (tokens < 30000) chrome.action.setBadgeBackgroundColor({ color: '#ecc94b' }); // Yellow
  else chrome.action.setBadgeBackgroundColor({ color: '#f56565' }); // Red
}

// Retrieves key from secure storage and calls API
async function generateSummary(rawText, hint = "") {
  
  // 1. Retrieve the API Key safely
  const storage = await chrome.storage.sync.get(['geminiApiKey']);
  const apiKey = storage.geminiApiKey;

  if (!apiKey) {
    return "⚠️ Setup Required: Right-click the extension icon, select 'Options', and enter your Google Gemini API Key.";
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`;

  const payload = {
    contents: [{
      parts: [{
        text: `${SYSTEM_PROMPT}${hint}\n\nRAW CHAT LOG:\n${rawText}`
      }]
    }]
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (data.error) {
      console.error("Gemini API Error:", data.error);
      return `API Error: ${data.error.message}`;
    }

    if (!data.candidates || !data.candidates[0].content) {
      return "⚠️ Summary blocked by safety filters.";
    }

    return data.candidates[0].content.parts[0].text;

  } catch (error) {
    console.error("Network Error:", error);
    return "Error generating summary. Check console.";
  }
}