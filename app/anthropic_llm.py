import os
from langchain_anthropic import ChatAnthropic
from langchain_core.prompts import ChatPromptTemplate

anthropic_api_key = os.environ.get("ANTHROPIC_API_KEY")

chat = ChatAnthropic(temperature=0, model_name="claude-3-opus-20240229")

system = (
    "You are a helpful assistant that translates {input_language} to {output_language}."
)
human = "{text}"
prompt = ChatPromptTemplate.from_messages([("system", system), ("human", human)])

chain = prompt | chat
chain.invoke(
    {
        "input_language": "English",
        "output_language": "Korean",
        "text": "I love Python",
    }
)