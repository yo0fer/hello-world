"""The model that agent.py and team.py talk to when you use them yourself: whatever is connected in lab/.env.

The checks do not need this. There a script plays the model.
"""
from academy import setting


def connected_model():
    """A model for OpenAI's Agents SDK. It takes OpenAI, or a model on this computer."""
    from agents import AsyncOpenAI, OpenAIChatCompletionsModel, OpenAIResponsesModel

    wish, url, name, key = setting("AI", "").lower(), setting("MODEL_URL", ""), setting("MODEL", ""), setting("OPENAI_API_KEY", "")
    kind = wish or ("local" if url else "openai" if key else "anthropic" if setting("ANTHROPIC_API_KEY", "") else "none")
    if kind == "local" and url and name:
        # Ollama, LM Studio and others understand the older way of asking.
        return OpenAIChatCompletionsModel(model=name, openai_client=AsyncOpenAI(base_url=url, api_key=setting("MODEL_KEY", "none")))
    if kind == "openai" and key:
        return OpenAIResponsesModel(model=name or "gpt-6.2-sol", openai_client=AsyncOpenAI(api_key=key))
    if kind == "anthropic":
        raise SystemExit("This exercise uses OpenAI's Agents SDK. To talk to it yourself, connect OpenAI or a local model in lab/.env.\nThe checks work without any model: python check.py")
    raise SystemExit("No model is connected yet. lab/.env.example shows how.\nThe checks work without one: python check.py")
