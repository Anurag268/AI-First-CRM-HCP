# AI-First CRM — HCP Interaction Module

A split-screen CRM screen for pharmaceutical field representatives to log Healthcare Professional (HCP) interactions via a **structured form** or a **conversational AI chat**. The AI agent extracts structured data from plain-language descriptions and auto-populates the form in real time.

---

## Demo

| Left Panel | Right Panel |
|---|---|
| Read-only structured form, auto-populated by AI | Conversational chat — describe the meeting in plain English |

**Example prompt:**
> "Met Dr. John Smith (Cardiologist) at City Hospital on 19 April 2025 at 3 PM. Discussed Prodo-X efficacy and safety. Positive sentiment. Shared brochure. Agreed to evaluate for patients."

The form instantly fills with HCP name, speciality, hospital, date, time, discussion, sentiment, and materials shared.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 (Vite), Redux Toolkit, MUI v9, Axios |
| Backend | Python 3.11, FastAPI, SQLAlchemy |
| AI Agent | LangGraph |
| LLM | Groq — `llama-3.3-70b-versatile` |
| Database | PostgreSQL (SQLite fallback) |
| Font | Google Inter |

---

## Project Structure

```
Round/
├── backend/
│   ├── app/
│   │   ├── api/endpoints.py        # POST /chat, GET /interaction/:id
│   │   ├── database/session.py     # SQLAlchemy engine + session factory
│   │   ├── langgraph/
│   │   │   ├── agent.py            # LangGraph graph (agent → tools → END)
│   │   │   └── tools.py            # 5 CRM tools
│   │   ├── models/interaction.py   # SQLAlchemy ORM model
│   │   ├── schemas/interaction.py  # Pydantic schemas
│   │   └── main.py                 # FastAPI app entry point + CORS
│   ├── .env                        # API keys and DB URL (not committed)
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AiChat.jsx          # Chat panel (right)
│   │   │   └── InteractionForm.jsx # Auto-populated form (left)
│   │   ├── pages/MainPage.jsx      # Split-screen layout
│   │   ├── redux/
│   │   │   ├── interactionSlice.js # State + smart merge reducer
│   │   │   └── store.js
│   │   └── services/api.js         # Axios client
│   └── package.json
│
├── README.md
└── work.md                         # Full task response and design document
```

---

## Prerequisites

- Python 3.11+
- Node.js 18+
- PostgreSQL (optional — SQLite is used automatically if no `DATABASE_URL` is set)
- A free Groq API key → [console.groq.com/keys](https://console.groq.com/keys)

---

## Setup & Running

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd Round
```

### 2. Backend

```bash
cd backend

# Create and activate virtual environment
python -m venv venv

# Windows
.\venv\Scripts\Activate.ps1

# Mac / Linux
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

#### Configure environment

Edit `backend/.env`:

```env
# Required — get your key at https://console.groq.com/keys
GROQ_API_KEY=gsk_your_key_here

# Optional — leave commented to use SQLite (crm.db created automatically)
# DATABASE_URL=postgresql://user:password@localhost:5432/your_db
```

#### Start the backend server

```bash
uvicorn app.main:app --reload
```

Backend runs at **http://localhost:8000**  
API docs available at **http://localhost:8000/docs**

---

### 3. Frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at **http://localhost:5173**

---

## LangGraph Agent & Tools

The LangGraph agent receives the rep's natural language message, routes it to the correct tool, and returns structured data that is saved to the database and reflected in the form.

### Graph Flow

```
START → agent (LLM decides which tool) → tools (execute) → END
```

### The 5 Tools

| Tool | Triggered when... | What it does |
|---|---|---|
| `log_interaction` | Rep describes a new meeting | Extracts all structured fields (HCP, date, products, sentiment, etc.) and creates a new record |
| `edit_interaction` | Rep says "change X to Y" | Updates only the specified fields, leaves everything else untouched |
| `generate_followup` | Rep asks for a follow-up plan | Generates a concrete action plan and saves it to `follow_up` |
| `summarize_interaction` | Rep asks for a summary | Writes a concise professional summary of the meeting |
| `suggest_next_action` | Rep asks "what should I do next?" | Returns a prioritised list of next best sales actions |

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/chat` | Run agent on prompt, persist result, return interaction |
| `GET` | `/api/interaction/{id}` | Fetch a saved interaction by ID |
| `GET` | `/health` | Health check |

---

## Key Features

- **Dual input modes** — structured form and conversational AI chat on one screen
- **Smart field merge** — follow-up edits never wipe previously filled fields
- **Session-aware updates** — second and subsequent messages always update the same record
- **Products as chips** — products extracted by AI displayed as visual tags
- **AI Summary box** — generated summaries appear highlighted in the form
- **Sentiment radio** — auto-selected based on AI sentiment analysis

---

## Notes

- The originally specified model `gemma2-9b-it` was decommissioned by Groq in 2025. The project uses `llama-3.3-70b-versatile`, which is Groq's current recommended model for tool use and function calling.
- If using PostgreSQL, run the backend once to auto-create the `interactions` table via SQLAlchemy's `Base.metadata.create_all()`.
