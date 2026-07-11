from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime

class InteractionBase(BaseModel):
    hcp_name: Optional[str] = ""
    speciality: Optional[str] = ""
    hospital: Optional[str] = ""
    interaction_type: Optional[str] = ""
    visit_date: Optional[str] = ""
    visit_time: Optional[str] = ""
    attendees: Optional[str] = ""
    discussion: Optional[str] = ""
    products: Optional[List[str]] = []
    sentiment: Optional[str] = ""
    brochure_shared: Optional[bool] = False
    sample_shared: Optional[bool] = False
    outcomes: Optional[str] = ""
    follow_up: Optional[str] = ""
    summary: Optional[str] = ""

class InteractionCreate(InteractionBase):
    pass

class InteractionUpdate(InteractionBase):
    pass

class InteractionResponse(InteractionBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class ChatResponse(InteractionResponse):
    """Extended response that also surfaces the agent action type to the frontend."""
    agent_action: Optional[str] = None

class ChatRequest(BaseModel):
    prompt: str
    interaction_id: Optional[int] = None
