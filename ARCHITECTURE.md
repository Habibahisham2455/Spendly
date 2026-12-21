# SmartSpend AI

A personal finance manager that helps students and young professionals track income, expenses, installments and savings goals in one place.

**Live demo:** _add your deployed link here_

## Features

- **Dashboard:** balance, income vs. expenses, spending by category, 3-month cash flow, tips, and bank accounts.
- **Transactions:** add income and expenses, search and filter, delete with an Undo option.
- **Budgets:** monthly limits per category, with warnings at 80% and 100%.
- **Savings goals:** create goals, add deposits, follow progress.
- **Installments:** due dates, multiple alerts before the deadline, a week / month / year calendar, and Mark Paid (adds a linked expense) with Mark Unpaid undo.
- **Routine expenses:** plan recurring costs per month (times per day, times per month, chosen weekdays), create them for several months at once, and edit one month or all upcoming months.
- **Profile and bank accounts:** monthly salary logged automatically, bank accounts with balances, and a bank SMS parsing simulator.
- **AI assistant:** a chat drawer to check the balance and add or delete transactions in plain sentences.
- **Light and dark theme**, with a sidebar on desktop and a bottom bar on mobile.

## Tech Stack

| Part | Technology |
| :--- | :--- |
| Frontend | React 19, Vite, Tailwind CSS v4, React Router, Recharts |
| State and storage | React Context + `useReducer`, saved in the browser (`localStorage`) |
| Backend | Python, FastAPI, Pydantic (data saved in `backend/data.json`) |
| Testing | Vitest (frontend), pytest (backend) |
| CI | GitHub Actions |

## How It Works

```text
Browser (React app)                      Python backend (FastAPI)
  Pages and components                     REST routes: /api/*
    -> FinanceContext (state)                -> backend/logic/*.py
      -> src/utils/*.js (calculations)         -> backend/data.json
      -> localStorage
```

The React app runs entirely in the browser and keeps its data in `localStorage`. The FastAPI backend has the same business logic in Python and exposes it as a REST API.

## Project Structure

```text
SmartSpend-AI/
├── .github/        CI workflow and issue / pull request templates
├── backend/        FastAPI server, Python logic and tests
├── public/         Icons
├── src/
│   ├── components/ Feature components, layout and UI parts
│   ├── context/    Global state
│   ├── data/       Categories and sample data
│   ├── hooks/      Custom hooks
│   ├── pages/      One file per page
│   ├── styles/     Tailwind and theme variables
│   └── utils/      Calculations, budgets, goals, insights, SMS parser
└── tests/          Vitest tests
```

## Getting Started

You need Node.js (current LTS) and Python 3.11 or newer.

### Frontend

```bash
npm install
npm run dev
```

Open http://localhost:5173.

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run lint` | Check the code style |
| `npm test` | Run the frontend tests |

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows (macOS / Linux: source .venv/bin/activate)
pip install -r requirements.txt
uvicorn main:app --reload
```

The API runs at http://localhost:8000, and the interactive docs are at http://localhost:8000/docs.

### Run the tests

```bash
npm test                      # frontend
cd backend && pytest          # backend
```

## Team Workflow

- Every feature is built on its own branch (for example `feature/installments-calendar`).
- A branch is merged into `main` only through a reviewed pull request that links its issue.
- GitHub Actions runs `npm ci`, `npm run lint`, `npm test` and `npm run build` on every push and pull request.
- Tasks, milestones and the backlog are tracked on the GitHub Project board.

## Roadmap

- Chatbot powered by a language model that can read the user's data and run confirmed actions.
- Voice input for adding expenses (for example "spent 120 on food").
- Mobile app wrapper (Capacitor or React Native) to read bank SMS messages with the user's permission.
- Export, import and sync of data between the web app and mobile.
- Further UI polish.

## Team

_Add the team members' names and the feature each one built._