from typing import Annotated, TypedDict, List, Dict, Any
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages
from langchain_core.messages import BaseMessage, HumanMessage, ToolMessage, AIMessage
from langchain_groq import ChatGroq
from .tools import CRM_TOOLS
import json
import os

class AgentState(TypedDict):
    messages: Annotated[List[BaseMessage], add_messages]
    final_response: Dict[str, Any]

# We will initialize ChatGroq dynamically inside the agent to allow env vars to be loaded first,
# but usually it's fine here if load_dotenv() is called in main.py
def get_llm():
    # Provide a fallback if API key is not set to avoid immediate crash on import
    api_key = os.getenv("GROQ_API_KEY", "mock_key")
    return ChatGroq(temperature=0, model_name="llama-3.3-70b-versatile", groq_api_key=api_key)

def process_intent(state: AgentState):
    llm = get_llm()
    llm_with_tools = llm.bind_tools(CRM_TOOLS)
    
    # System prompt to guide the AI
    sys_prompt = """You are an AI CRM assistant for pharmaceutical representatives.
Extract structured healthcare interaction data based on the user's input.
Always use the appropriate tool to log, edit, summarize, follow-up or suggest next actions.
Update only changed fields. Preserve existing values.
Do not ask follow-up questions, just execute the tool and extract as much information as possible from the context.
"""
    messages = [{"role": "system", "content": sys_prompt}] + state["messages"]
    response = llm_with_tools.invoke(messages)
    return {"messages": [response]}

def execute_tools(state: AgentState):
    messages = state["messages"]
    last_message = messages[-1]
    
    final_res = {"action": "none", "data": {}}
    
    if hasattr(last_message, "tool_calls") and last_message.tool_calls:
        tool_calls = last_message.tool_calls
        tool_messages = []
        for tc in tool_calls:
            tool_name = tc["name"]
            tool_args = tc["args"]
            
            # Find and execute tool
            tool_fn = next((t for t in CRM_TOOLS if t.name == tool_name), None)
            if tool_fn:
                result = tool_fn.invoke(tool_args)
                tool_messages.append(ToolMessage(content=json.dumps(result), tool_call_id=tc["id"]))
                
                # Capture the result for our final API response
                # If multiple tools are called, this will merge their data
                final_res["action"] = result.get("action", final_res["action"])
                final_res["data"].update(result.get("data", {}))
                
        return {"messages": tool_messages, "final_response": final_res}
    
    return {"messages": [], "final_response": final_res}

def should_continue(state: AgentState):
    messages = state["messages"]
    last_message = messages[-1]
    if hasattr(last_message, "tool_calls") and last_message.tool_calls:
        return "tools"
    return END

# Build Graph
graph_builder = StateGraph(AgentState)
graph_builder.add_node("agent", process_intent)
graph_builder.add_node("tools", execute_tools)

graph_builder.add_edge(START, "agent")
graph_builder.add_conditional_edges("agent", should_continue, {"tools": "tools", END: END})
graph_builder.add_edge("tools", END) # End after executing the tool, returning the state

agent_executor = graph_builder.compile()

def run_agent(prompt: str, chat_history: List[BaseMessage] = []) -> Dict[str, Any]:
    messages = chat_history + [HumanMessage(content=prompt)]
    result = agent_executor.invoke({"messages": messages, "final_response": {}})
    return result.get("final_response", {"action": "none", "data": {}})
