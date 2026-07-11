from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Any
from ..database.session import get_db
from ..models.interaction import Interaction
from ..schemas.interaction import InteractionResponse, ChatRequest, InteractionUpdate, ChatResponse
from ..langgraph.agent import run_agent

router = APIRouter()

@router.post("/chat", response_model=ChatResponse)
def process_chat(request: ChatRequest, db: Session = Depends(get_db)) -> Any:
    """
    Takes a natural language prompt, runs the LangGraph agent to extract/update data,
    and returns the updated interaction state plus the agent action type.
    """
    result = run_agent(request.prompt)
    action = result.get("action")
    data = result.get("data", {})

    if action == "none":
        # No tool called — return current state if we have an existing interaction
        if request.interaction_id:
            db_interaction = db.query(Interaction).filter(Interaction.id == request.interaction_id).first()
            if db_interaction:
                return _to_chat_response(db_interaction, action)
        raise HTTPException(status_code=400, detail="Could not extract information from the prompt.")

    # If we already have an interaction in this session, always UPDATE it —
    # regardless of whether the agent chose log/edit/update/suggest.
    if request.interaction_id:
        db_interaction = db.query(Interaction).filter(Interaction.id == request.interaction_id).first()
        if db_interaction:
            for key, value in data.items():
                if hasattr(db_interaction, key):
                    setattr(db_interaction, key, value)
            db.commit()
            db.refresh(db_interaction)
            return _to_chat_response(db_interaction, action)

    # No existing interaction — create a new one
    db_interaction = Interaction(**data)
    db.add(db_interaction)
    db.commit()
    db.refresh(db_interaction)
    return _to_chat_response(db_interaction, action)


def _to_chat_response(db_interaction: Interaction, action: str) -> dict:
    """Convert a DB interaction object to a ChatResponse dict with agent_action included."""
    data = {c.name: getattr(db_interaction, c.name) for c in db_interaction.__table__.columns}
    data["agent_action"] = action
    return data


@router.get("/interaction/{interaction_id}", response_model=InteractionResponse)
def get_interaction(interaction_id: int, db: Session = Depends(get_db)) -> Any:
    db_interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not db_interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return db_interaction
