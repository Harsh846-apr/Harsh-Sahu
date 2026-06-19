# Desktop Habit Tracker: Deployment & Build Manual

Welcome to the production-ready directory for the **Desktop Habit Tracker Windows Application**. 

This application utilizes a modern, lightweight **hybrid architecture** that combines a rich, interactive React 19 Frontend with a native Python 3 wrapper and SQLite3 persistent database. 

---

## 🛠️ Hybrid Architecture Overview

```
 ┌────────────────────────────────────────────────────────┐
 │                      VITE FRONTEND                     │
 │  (React Components: Dashboard, Analytics, Achievements) │
 └───────────────────────────┬────────────────────────────┘
                             │ (Asynchronous IPC Calls)
                             ▼
 ┌────────────────────────────────────────────────────────┐
 │                   PYWEBVIEW BRIDGE                     │
 │   Exposes Api class instance as `window.pywebview`     │
 └───────────────────────────┬────────────────────────────┘
                             │ (Python OOP Methods Execution)
                             ▼
┌──────────────────────────────────────────────────────────┐
│                     PYTHON BACKEND                       │
│  SQLite3 Profiles │ OS-Native Toast Alerts │ OAuth Flow │
└──────────────────────────────────────────────────────────┘
```

1. **Separation of Concerns**: The frontend is responsible purely for rich graphics, typography, responsive card columns, achievements, and data visualization. The Python backend operates the native operating system loops, schedules desktop alarm background notifications, handles authentication redirect loopbacks, and handles persistent records inside SQLite3 relational tables.
2. **Universal Compatibility**: The React code has been designed with a unified bridge fallback service. It automatically checks for `typeof window.pywebview`. When running inside standard Chromium, Firefox, or the AI Studio browser iframe, it gracefully falling back onto a high-fidelity storage proxy based on browser `localStorage` and client-side logic. This guarantees a 100% functional review in browser environments, while fully utilizing SQLite transactions once compiled inside native shell wrappers!

---

## 🏗️ Directory Structures Map

```
├── desktop/
│   ├── database.py       # SQL Database schema, streaks computations, level up criteria
│   ├── api.py            # IPC API bridge mapping JS calls to SQL, notifications & OAuth
│   ├── main.py           # pywebview shell window settings management code
│   ├── app.spec          # PyInstaller bundle compiler descriptor file
│   ├── requirements.txt  # Python package modules prerequisites
│   └── README.md         # Deployment & Build Manual (this document)
├── src/
│   ├── components/       # Premium subviews: Dashboard, Analytics, Achievements, settings
│   ├── services/
│   │   └── bridge.ts     # Asynchronous client-to-native IPC bridging controller
│   ├── App.tsx           # Shell layout, navigation tabs & levelup celebration frames
│   ├── index.css         # Typography styling rules and customs scrollbars
│   ├── main.tsx          # React application entry bootstrapper
│   └── types.ts          # Declarative TypeScript schemas
```

---

## 🚀 Step-by-Step Local Development Workflows

To run the full native application hot-reloaded on your local computer, follow these simple steps:

### Prerequisite Checklist
1. **Python 3.8+** installed on Windows.
2. **Node.js 18+** installed.

### Step 1: Run standard Vite Dev Server
Open your shell terminal in the project root folder and execute:
```bash
# Install frontend packages
npm install

# Boost hot-reloading web container
npm run dev
```
This boots the application on local development port `http://localhost:3000`.

### Step 2: Boot up Python Bridge (Debug Mode)
Open a separate shell terminal inside the `/desktop` folder, configure debug environment targets, and start Python:
```bash
# Shift focus
cd desktop

# Install python modules
pip install -r requirements.txt

# Configure debug environment target to read local Vite server
set HT_DEBUG=true

# Launch desktop wrapper window
python main.py
```
This loads your active Hot-Module-Replacement Vite environment inside the native operating system frame! You can modify your React code in VSCode, and changes instantly reflect inside your Windows application window with active SQLite access.

---

## 🎁 Compiling Standalone Windows `.exe`

Once you are satisfied with your custom changes, package everything into a single, executable desktop binary that can be run on any Windows machine—even offline and without any development software installed.

### Step 1: Compile Production Frontend Bundles
Build and optimize static components to export standard visual structures under `/dist` folder:
```bash
# Run in the root directory
npm run build
```
This bundles lightweight, minified assets directly inside the project root folder directory `/dist`.

### Step 2: Compile native .exe with PyInstaller
Ensure PyInstaller is installed locally, then compile the backend along with `/dist` inside `/desktop` directory:
```bash
cd desktop

# Install pyinstaller locally if not already present
pip install pyinstaller

# Run compilation utilizing configured spec framework
pyinstaller app.spec
```
Upon completion, finding your fully self-contained, optimized standalone visual executable under:
```
desktop/dist/DesktopHabitTracker.exe
```
This executable embeds standard React static code internally, initializes a portable internal local SQLite3 file database `habits.db` automatically in the folder of execution, does not spawn unnecessary and annoying black terminal console popups, and can be shared with clients immediately.

---

## 🔒 Relational Database Schema Architecture

The database initialization schema is engineered with rigorous structural modeling inside `desktop/database.py`:

* **`users` Table**: Partitions XP levels, avatars, and registration identities.
* **`habits` Table**: Models CRUD configurations, priorities (high, medium, low), and streak trackers.
* **`completions` Table**: Tracks historical completion calendar times securely, utilizing unique indices `(habit_id, completed_date)` to prevent double check-off anomalies.
* **`achievements` Table**: Details unlocking statuses of collection badges. Unlocking any achievement triggers bonus XP awards to level up levels securely.
