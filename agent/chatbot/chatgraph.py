
from chatbot.state import ChatbotState
from langgraph.graph import START , END , StateGraph
from langgraph.checkpoint.memory import MemorySaver
from langchain_groq import ChatGroq
from langgraph.prebuilt import ToolNode , tools_condition
from langchain_core.messages import HumanMessage
from app.config import settings
from chatbot.tool.monogdb_tool import mongodb_query , get_collections
from chatbot.tool.interview_tool import schedule_interview_and_send_email  , find_candidate_by_name

checkpointer = MemorySaver()
tools =[mongodb_query  , get_collections  , schedule_interview_and_send_email , find_candidate_by_name]
tool_node = ToolNode(tools)

graph = StateGraph(ChatbotState)
llm = ChatGroq(
        api_key=settings.groq_api_key,
        model=settings.groq_model,
        temperature=0.1,
        max_retries=2,
    )


llm_with_tools = llm.bind_tools(tools=tools)
# node - 1
def chat_node(state):
    response = llm_with_tools.invoke(state["messages"])
    return {
        "messages": [response]
    }

graph.add_node("chat_node" , chat_node)
graph.add_node("tools" , tool_node)
graph.add_edge(START, "chat_node")

graph.add_conditional_edges(
    "chat_node",
    tools_condition,
    {
        "tools": "tools",
        "__end__": END,
    },
)

graph.add_edge("tools", "chat_node")

chatbot = graph.compile(checkpointer=checkpointer)

# thread_id = "1"

# config = {"configurable" : {"thread_id" : thread_id}}

# while True:
#     query = input("YOU : ")
#     if query.lower() == "exit":
#         break

#     res = chatbot.invoke(
#     {"messages": [HumanMessage(content=query)]},
#     config=config
# )

#     print("AI :", res["messages"][-1].content)