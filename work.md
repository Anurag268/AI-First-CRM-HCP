# AI-First CRM – HCP Interaction Module
## Task Response Document

---

## 1. Project Overview

This project is an AI-First CRM (Customer Relationship Management) system focused on the **Healthcare Professional (HCP) Interaction Module**. It is designed for pharmaceutical field representatives who need to quickly and accurately log their interactions with doctors, specialists, and other healthcare professionals — either through a traditional structured form or a conversational AI chat interface.

The system is built with a split-screen layout:
- **Left panel** — a read-only structured form that auto-populates as the AI processes input
- **Right panel** — a conversational AI chat where the rep simply describes the meeting in plain language

---

## 2. What I Understood from the Task

The task asks to build a "Log Interaction Screen" for a pharmaceutical CRM where:

1. A field representative visits a doctor (HCP) and needs to record the interaction details.
2. Instead of filling out a form manually, the rep can simply **describe the meeting in natural language** to an AI assistant.
3. The AI (powered by a LangGraph agent + Groq LLM) **extracts structured data** from the conversation — names, dates, products discussed, sentiment, outcomes, follow-up plans — and automatically populates the CRM form.
4. The rep can then **refine, edit, or extend** the entry through follow-up chat messages.

This approach removes friction from data entry, improves data quality, and lets field reps focus on selling rather than admin.

---

## 3. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 (Vite), Redux Toolkit, MUI v9, Axios |
| Backend | Python, FastAPI, SQLAlchemy |
| AI Agent | LangGraph |
| LLM | Groq — `llama-3.3-70b-versatile` (tool-use capable; `gemma2-9b-it` was decommissioned) |
| Database | PostgreSQL (SQLite fallback for local dev) |
| Font | Google Inter |

---

## 4. Project Structure

```
Round/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── endpoints.py        # POST /chat, GET /interaction/:id
│   │   ├── database/
│   │   │   └── session.py          # SQLAlchemy engine + session
│   │   ├── langgraph/
│   │   │   ├── agent.py            # LangGraph graph definition
│   │   │   └── tools.py            # 5 CRM tools
│   │   ├── models/
│   │   │   └── interaction.py      # SQLAlchemy ORM model
│   │   ├── schemas/
│   │   │   └── interaction.py      # Pydantic request/response schemas
│   │   └── main.py                 # FastAPI app + CORS
│   ├── .env                        # GROQ_API_KEY, DATABASE_URL
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AiChat.jsx          # Chat panel (right side)
│   │   │   └── InteractionForm.jsx # Read-only form (left side)
│   │   ├── pages/
│   │   │   └── MainPage.jsx        # Split-screen layout
│   │   ├── redux/
│   │   │   ├── interactionSlice.js # Redux state + smart merge reducer
│   │   │   └── store.js
│   │   └── services/
│   │       └── api.js              # Axios calls to FastAPI
│   └── package.json
│
└── README.md
```

---

## 5. How to Run the Project

### Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL running locally (or use SQLite by leaving `DATABASE_URL` unset)
- A Groq API key from [console.groq.com](https://console.groq.com)

### Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1        # Windows
# source venv/bin/activate          # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Configure environment
# Edit .env and set:
# GROQ_API_KEY=gsk_your_key_here
# DATABASE_URL=postgresql://user:password@localhost:5432/your_db

# Start server
uvicorn app.main:app --reload
# Runs on http://localhost:8000
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173
```

---

## 6. LangGraph Agent — Role and Architecture

### Role

The LangGraph agent acts as the **intelligent brain** of the CRM. When a field rep submits a message, the agent:

1. Receives the natural language prompt
2. Routes it to the correct tool based on intent (log, edit, summarize, follow-up, suggest)
3. Extracts structured fields using the LLM (entity extraction, sentiment analysis, summarization)
4. Returns a clean, structured data payload that the FastAPI endpoint persists to the database

### Graph Architecture (`agent.py`)

```
START → [agent node] → should_continue?
                           ↓ yes (tool_calls present)
                       [tools node] → END
                           ↓ no
                          END
```

The graph has two nodes:

- **`process_intent`** — Invokes `llama-3.3-70b-versatile` with the system prompt and all bound tools. The LLM decides which tool to call and with what arguments.
- **`execute_tools`** — Iterates over tool calls from the LLM response, invokes each tool function, and merges the results into a `final_response` dict containing `action` and `data`.

The `AgentState` TypedDict holds:
- `messages` — the full conversation (uses `add_messages` reducer for append-only updates)
- `final_response` — the structured output passed back to FastAPI

### System Prompt

```
You are an AI CRM assistant for pharmaceutical representatives.
Extract structured healthcare interaction data based on the user's input.
Always use the appropriate tool to log, edit, summarize, follow-up or suggest next actions.
Update only changed fields. Preserve existing values.
Do not ask follow-up questions, just execute the tool and extract as much information as possible.
```

---

## 7. The Five LangGraph Tools

### Tool 1 — `log_interaction`

**Purpose:** Captures a brand-new HCP interaction from a natural language description.

**How it works:**
- The LLM receives the rep's free-text description (e.g., *"Met Dr. Smith at City Hospital on 19 April, discussed Prodo-X efficacy, positive sentiment, shared brochure"*)
- It performs **entity extraction** to identify: HCP name, speciality, hospital, visit date/time, attendees, topics discussed, products, sentiment, brochure/sample shared, and outcomes
- Only non-null fields are included in the returned data dict so DB defaults are preserved for unmentioned fields
- Returns `{"action": "log", "data": {...}}` which triggers a new `INSERT` in the database

**Input schema fields:**
`hcp_name`, `speciality`, `hospital`, `visit_date`, `visit_time`, `attendees` *(excluding HCP)*, `discussion`, `products`, `sentiment`, `brochure_shared`, `sample_shared`, `outcomes`

---

### Tool 2 — `edit_interaction`

**Purpose:** Modifies specific fields of an existing logged interaction without touching other data.

**How it works:**
- The rep says something like *"Change the sentiment to Neutral"* or *"Add Cardiology as speciality"*
- The LLM identifies only the fields being changed and passes them to this tool
- `None` values are filtered out so only explicitly mentioned fields are updated
- The FastAPI endpoint checks if an `interaction_id` exists in the session — if yes, it performs a targeted `UPDATE` patching only the returned fields
- Returns `{"action": "edit", "data": {...}}` with only the changed fields

---

### Tool 3 — `generate_followup`

**Purpose:** Generates a structured follow-up action plan based on the interaction context.

**How it works:**
- Triggered when the rep asks: *"Generate a follow-up plan"* or *"What should I do next?"*
- The LLM synthesises the discussion and outcomes into a concrete follow-up plan string
- Stored in the `follow_up` column of the interaction record
- Returns `{"action": "update", "data": {"follow_up": "..."}}`

**Example output:** *"Email clinical studies to Dr. Smith by 22 April. Schedule follow-up meeting on 03 May at 11:00 AM. Share digital product materials via the portal."*

---

### Tool 4 — `summarize_interaction`

**Purpose:** Creates a concise AI-generated summary of the entire meeting.

**How it works:**
- Triggered when the rep asks: *"Summarize this meeting"* or *"Give me a brief of today's interaction"*
- The LLM condenses all interaction details into a short, professional paragraph
- Stored in the `summary` column and rendered as a highlighted purple box in the UI
- Returns `{"action": "update", "data": {"summary": "..."}}`

**Example output:** *"Productive meeting with Dr. Smith (Cardiologist, City Hospital) on 19 April 2025. Discussed Prodo-X efficacy and safety profile. Dr. Smith showed positive interest and agreed to evaluate for suitable patients. Brochure and clinical summary shared."*

---

### Tool 5 — `suggest_next_action`

**Purpose:** Provides a prioritised list of suggested next best actions for the sales rep.

**How it works:**
- Triggered when the rep asks: *"What are my next best actions?"* or *"Suggest what to do"*
- The LLM returns a list of concrete, actionable suggestions based on the HCP's sentiment, outcomes, and products discussed
- The list is formatted as bullet points and stored in the `follow_up` field
- Returns `{"action": "suggest", "data": {"follow_up": "- Send clinical data\n- Schedule demo\n..."}}`

**Example output:**
```
- Send the latest Prodo-X clinical studies via email
- Share digital product materials through the CRM portal
- Schedule a follow-up meeting for 03 May 2025 at 11:00 AM
- Flag Dr. Smith as a high-potential prescriber in the CRM
```

---

## 8. Key Design Decisions

### Smart Merge in Redux
The `updateInteractionData` reducer uses a **non-destructive merge** — it only overwrites a field in state if the incoming API value is non-empty. This prevents follow-up edits (which return empty strings for unchanged fields from the Pydantic schema defaults) from wiping previously populated form fields.

```js
// Only overwrite if incoming value is meaningful
if (val !== null && val !== undefined && val !== '') {
  merged[key] = val;
}
```

### Session-Aware Updates in FastAPI
The `/api/chat` endpoint checks for `interaction_id` in the request. If present, it always performs an `UPDATE` on the existing record — regardless of whether the LLM chose `log_interaction` or `edit_interaction`. This prevents a second message from accidentally creating a duplicate record.

```python
if request.interaction_id:
    # Always update the existing record
    for key, value in data.items():
        if hasattr(db_interaction, key):
            setattr(db_interaction, key, value)
```

### Dual Input Modes
The screen supports two input methods as required:
1. **Structured form** (left panel) — read-only display, auto-populated by the AI
2. **Conversational chat** (right panel) — natural language input processed by the LangGraph agent

---

## 9. API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/chat` | Process a chat message, run the agent, persist and return updated interaction |
| `GET` | `/api/interaction/{id}` | Fetch a specific interaction by ID |
| `GET` | `/health` | Health check |

---

## 10. Database Schema

**Table: `interactions`**

| Column | Type | Description |
|---|---|---|
| `id` | Integer PK | Auto-increment primary key |
| `hcp_name` | String | Healthcare Professional name |
| `speciality` | String | HCP medical speciality |
| `hospital` | String | Hospital or clinic name |
| `interaction_type` | String | Meeting / Call / Email |
| `visit_date` | String | Date of visit |
| `visit_time` | String | Time of visit |
| `attendees` | String | Other attendees (excluding HCP) |
| `discussion` | String | Topics discussed |
| `products` | JSON | List of products discussed |
| `sentiment` | String | Positive / Neutral / Negative |
| `brochure_shared` | Boolean | Whether brochure was shared |
| `sample_shared` | Boolean | Whether samples were distributed |
| `outcomes` | String | Key outcomes and agreements |
| `follow_up` | String | Follow-up actions / plan |
| `summary` | String | AI-generated meeting summary |
| `created_at` | DateTime | Record creation timestamp |
