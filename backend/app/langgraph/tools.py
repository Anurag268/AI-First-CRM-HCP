from langchain_core.tools import tool
from pydantic import BaseModel, Field
from typing import List, Optional

class LogInteractionInput(BaseModel):
    hcp_name: Optional[str] = Field(None, description="Name of the Healthcare Professional")
    speciality: Optional[str] = Field(None, description="Speciality of the HCP")
    hospital: Optional[str] = Field(None, description="Hospital or clinic name")
    visit_date: Optional[str] = Field(None, description="Date of the visit")
    visit_time: Optional[str] = Field(None, description="Time of the visit")
    attendees: Optional[str] = Field(None, description="Names of people who attended the meeting, comma-separated. Do NOT include the HCP (doctor) name here — only other attendees such as nurses, reps, or colleagues.")
    discussion: Optional[str] = Field(None, description="Main discussion points")
    products: Optional[List[str]] = Field(None, description="List of products discussed")
    sentiment: Optional[str] = Field(None, description="Sentiment of the interaction (e.g. Positive, Negative, Neutral)")
    brochure_shared: Optional[bool] = Field(None, description="Whether a brochure was shared")
    sample_shared: Optional[bool] = Field(None, description="Whether a sample was shared")
    outcomes: Optional[str] = Field(None, description="Key outcomes or agreements from the interaction")

@tool("log_interaction", args_schema=LogInteractionInput)
def log_interaction(
    hcp_name: Optional[str] = None,
    speciality: Optional[str] = None,
    hospital: Optional[str] = None,
    visit_date: Optional[str] = None,
    visit_time: Optional[str] = None,
    attendees: Optional[str] = None,
    discussion: Optional[str] = None,
    products: Optional[List[str]] = None,
    sentiment: Optional[str] = None,
    brochure_shared: Optional[bool] = None,
    sample_shared: Optional[bool] = None,
    outcomes: Optional[str] = None,
) -> dict:
    """Use this tool to extract and log a new interaction with a healthcare professional."""
    data = {
        "hcp_name": hcp_name,
        "speciality": speciality,
        "hospital": hospital,
        "visit_date": visit_date,
        "visit_time": visit_time,
        "attendees": attendees,
        "discussion": discussion,
        "products": products,
        "sentiment": sentiment,
        "brochure_shared": brochure_shared,
        "sample_shared": sample_shared,
        "outcomes": outcomes,
    }
    # Remove None values so DB defaults are used
    data = {k: v for k, v in data.items() if v is not None}
    return {"action": "log", "data": data}

class EditInteractionInput(BaseModel):
    hcp_name: Optional[str] = Field(None, description="Updated name of the HCP")
    speciality: Optional[str] = Field(None, description="Updated speciality")
    hospital: Optional[str] = Field(None, description="Updated hospital")
    visit_date: Optional[str] = Field(None, description="Updated visit date")
    visit_time: Optional[str] = Field(None, description="Updated visit time")
    attendees: Optional[str] = Field(None, description="Updated attendees, comma-separated. Do NOT include the HCP (doctor) name here — only other attendees such as nurses, reps, or colleagues.")
    discussion: Optional[str] = Field(None, description="Updated discussion points")
    products: Optional[List[str]] = Field(None, description="Updated list of products")
    sentiment: Optional[str] = Field(None, description="Updated sentiment")
    brochure_shared: Optional[bool] = Field(None, description="Updated brochure shared status")
    sample_shared: Optional[bool] = Field(None, description="Updated sample shared status")
    outcomes: Optional[str] = Field(None, description="Updated outcomes or agreements")

@tool("edit_interaction", args_schema=EditInteractionInput)
def edit_interaction(
    hcp_name: Optional[str] = None,
    speciality: Optional[str] = None,
    hospital: Optional[str] = None,
    visit_date: Optional[str] = None,
    visit_time: Optional[str] = None,
    attendees: Optional[str] = None,
    discussion: Optional[str] = None,
    products: Optional[List[str]] = None,
    sentiment: Optional[str] = None,
    brochure_shared: Optional[bool] = None,
    sample_shared: Optional[bool] = None,
    outcomes: Optional[str] = None,
) -> dict:
    """Use this tool to edit or correct an existing interaction. Only include fields that need to be updated."""
    data = {
        "hcp_name": hcp_name,
        "speciality": speciality,
        "hospital": hospital,
        "visit_date": visit_date,
        "visit_time": visit_time,
        "attendees": attendees,
        "discussion": discussion,
        "products": products,
        "sentiment": sentiment,
        "brochure_shared": brochure_shared,
        "sample_shared": sample_shared,
        "outcomes": outcomes,
    }
    # Filter out None values — only update fields explicitly provided
    data = {k: v for k, v in data.items() if v is not None}
    return {"action": "edit", "data": data}

class GenerateFollowUpInput(BaseModel):
    follow_up_plan: str = Field(description="The proposed follow-up plan based on the interaction")

@tool("generate_followup", args_schema=GenerateFollowUpInput)
def generate_followup(follow_up_plan: str) -> dict:
    """Use this tool when the user asks to generate a follow-up plan based on the discussion."""
    return {"action": "update", "data": {"follow_up": follow_up_plan}}

class SummarizeInteractionInput(BaseModel):
    summary: str = Field(description="A concise summary of the interaction")

@tool("summarize_interaction", args_schema=SummarizeInteractionInput)
def summarize_interaction(summary: str) -> dict:
    """Use this tool when the user asks to summarize the meeting or interaction."""
    return {"action": "update", "data": {"summary": summary}}

class SuggestNextBestActionInput(BaseModel):
    suggestions: List[str] = Field(description="List of suggested next best actions")

@tool("suggest_next_action", args_schema=SuggestNextBestActionInput)
def suggest_next_action(suggestions: List[str]) -> dict:
    """Use this tool when the user asks for suggestions or next best actions to take."""
    # Format the suggestions list as a newline-separated string for the follow_up field
    follow_up_text = "\n".join(f"- {s}" for s in suggestions)
    return {"action": "suggest", "data": {"follow_up": follow_up_text}}

CRM_TOOLS = [
    log_interaction,
    edit_interaction,
    generate_followup,
    summarize_interaction,
    suggest_next_action
]
