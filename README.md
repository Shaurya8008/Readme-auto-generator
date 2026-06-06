# 📝 README.md AI Generator

A premium, AI-powered web application designed to automatically scan, analyze, generate, edit, preview, and download professional repository documentation. Powered by **Google Gemini AI**, this tool makes writing README files completely effortless.

![MIT License](https://img.shields.io/badge/License-MIT-blue.svg)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)

---

## ✨ Features

- **Dual-Mode Setup:**
  - **Form Entry:** Fill in fields (project name, description, installation steps, tech stack, license) and let the AI write structured documentation.
  - **AI Scanner:** Drag-and-drop source code files (e.g. `package.json`, `index.js`, `main.py`). The application automatically reads and analyzes files to pre-populate details and write a README.
- **Split-Screen Workspace:**
  - **Monospace Editor:** Direct editing support with custom typography.
  - **Live Preview:** A custom client-side Markdown rendering engine supporting headers, code highlighting, tables, links, lists, and GitHub-style alerts.
- **Markdown Toolbox:** Pinned sidebar utility to instantly create custom badges, layouts (collapsible details, tables, code blocks), and visual blockquote callouts.
- **Visual Design:** A dark-mode default glassmorphic layout featuring responsive columns, background glows, transitions, and theme toggles (Sun/Moon).
- **Secure Key Storage:** Store your Google Gemini API key securely inside local browser storage without exposing it to third-party servers.

---

## 🛠️ Tech Stack

| Component | Technology | Description |
| --- | --- | --- |
| **Frontend UI** | HTML5 / CSS3 / ES6 Javascript | Vanilla responsive layouts with backdrop-filter glassmorphism |
| **Backend API** | Node.js / Express.js | Lightweight routing server to proxy Gemini API requests |
| **AI Processing** | Google Gemini API (`gemini-2.5-flash`) | Direct endpoint integrations for text inference & code analysis |
| **Styling Systems** | Custom HSL Variable Tokens | Supports Sun/Moon theme toggles with local storage states |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18.0.0 or higher installed on your system.

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/Shaurya8008/Readme-auto-generator.git
   cd Readme-auto-generator
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open the application:
   Navigate to **[http://localhost:3000](http://localhost:3000)** in your browser.

> [!NOTE]
> To configure your Gemini API Key globally on the server, create a `.env` file in the root folder using `.env.example` as a template and enter your `GEMINI_API_KEY`. Alternatively, you can click **API Settings** in the top-right of the web application to enter it locally.

---

## 📖 Usage

1. Open the UI and click **API Settings** to input your Google Gemini API Key.
2. Select either **Form Entry** or **AI Scanner**.
3. If using the scanner, drag-and-drop files (like `package.json` or `requirements.txt`).
4. Click **Generate README.md**.
5. Switch to **Markdown Source** to customize content, add helpers, then click **Download** to save your file!

---

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
