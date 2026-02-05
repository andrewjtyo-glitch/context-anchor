# Context Anchor (Haw River AI) ⚓

**Context Anchor** is a Chrome Extension designed to solve "Context Rot" in LLMs. It transitions from simple summarization to **State Persistence**, capturing the "Persona," technical artifacts, and project state to ensure a seamless handoff between chat sessions.

## 🚀 Features
* **Vacuum Mode:** Monitors token usage in real-time across Gemini, ChatGPT, and Claude.
* **Dual-Bar Dashboard:** Tracks "Session Total" vs. "Current Anchor" density.
* **Auto-Reboot:** Automatically injects your "Persona" and "Project State" into a new tab when you refresh.
* **Secure Config:** Bring your own API Key via a secure Options page.

## 🛠️ Installation Guide (For New Users)

1.  **Download & Extract**
    * Download the `context-anchor.zip` file.
    * Unzip it to a folder on your computer.

2.  **Load into Chrome**
    * Open Chrome and navigate to `chrome://extensions`.
    * Toggle **Developer mode** (top right corner).
    * Click **Load unpacked**.
    * Select the unzipped folder.

3.  **Setup API Key**
    * Right-click the **Context Anchor** icon ⚓ in your browser toolbar.
    * Select **Options**.
    * Paste your **Google Gemini API Key** (Get one free [here](https://aistudio.google.com/app/apikey)).
    * Click **Save**.

## 📖 How to Use
1.  **Initialize:** Start a chat with your standard prompt (e.g., "Act as a Senior Python Dev").
2.  **Monitor:** Watch the **Blue Bar** (Delta). When it hits Yellow/Red (~7k tokens), it's time to anchor.
3.  **Anchor:** Click **⚡ Generate Draft**. The AI will compress your conversation into a "State Log."
4.  **Refresh:** When the **Green Bar** (Session) gets full, click **🔄 Refresh Session**.
5.  **Resume:** The extension opens a new tab and automatically types your "Reboot Protocol." Just hit Enter!

---
*Created by Andrew Tyo for Haw River AI.*