from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Any
from ..database.session import get_db
from ..models.interaction import Interaction
from ..schemas.interaction import InteractionResponse, ChatRequest, InteractionUpdate
from ..langgraph.agent import run_agent

router = APIRouter()

@router.post("/chat", response_model=InteractionResponse)
def process_chat(request: ChatRequest, db: Session = Depends(get_db)) -> Any:
    """
    Takes a natural language prompt, runs the LangGraph agent to extract/update data,
    and returns the updated interaction state.
    """
    result = run_agent(request.prompt)
    action = result.get("action")
    data = result.get("data", {})

    if action == "none":
        # No tool called — return current state if we have an existing interaction
        if request.interaction_id:
            db_interaction = db.query(Interaction).filter(Interaction.id == request.interaction_id).first()
            if db_interaction:
                return db_interaction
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
            return db_interaction

    # No existing interaction — create a new one
    db_interaction = Interaction(**data)
    db.add(db_interaction)
    db.commit()
    db.refresh(db_interaction)
    return db_interaction

@router.get("/interaction/{interaction_id}", response_model=InteractionResponse)
def get_interaction(interaction_id: int, db: Session = Depends(get_db)) -> Any:
    db_interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not db_interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return db_interaction
