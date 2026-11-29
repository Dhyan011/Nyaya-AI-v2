import pytest

from app.core.config import settings
from app.services.llm_service import LLMService, LLMUnavailable
from pydantic import ValidationError


class FakeResponse:
    status_code = 200

    def raise_for_status(self):
        return None

    def json(self):
        return {
            "choices": [
                {"message": {"content": [{"type": "text", "text": "Model reply"}]}}
            ]
        }


class FailedResponse:
    def __init__(self, status_code):
        self.status_code = status_code


class FakeClient:
    def __init__(self, response, **_kwargs):
        self.responses = response if isinstance(response, list) else [response]
        self.calls = 0
        self.request = None

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_args):
        return None

    async def post(self, url, *, headers, json):
        self.request = {"url": url, "headers": headers, "json": json}
        response = self.responses[min(self.calls, len(self.responses) - 1)]
        self.calls += 1
        return response


@pytest.mark.asyncio
async def test_chat_uses_huggingface_chat_completions_and_task_prompt(monkeypatch):
    monkeypatch.setattr(settings, "hf_token", "test-token")
    monkeypatch.setattr(settings, "hf_model", "example/model")
    monkeypatch.setattr(settings, "hf_api_base_url", "https://router.example/v1/")
    client = FakeClient(FakeResponse())
    monkeypatch.setattr("app.services.llm_service.httpx.AsyncClient", lambda **kwargs: client)

    service = LLMService()
    result = await service.chat(
        [{"role": "user", "content": "Analyze this"}],
        context="untrusted reference text",
        system_prompt="Return a structured summary.",
        max_new_tokens=123,
        temperature=0.2,
    )

    assert result == "Model reply"
    assert client.request["url"] == "https://router.example/v1/chat/completions"
    assert client.request["headers"]["Authorization"] == "Bearer test-token"
    payload = client.request["json"]
    assert payload["model"] == "example/model"
    assert payload["max_tokens"] == 123
    assert [message["role"] for message in payload["messages"]] == ["system", "user"]
    assert payload["messages"][0]["content"] == "Return a structured summary."
    assert "untrusted reference text" in payload["messages"][1]["content"]


@pytest.mark.asyncio
async def test_chat_requires_token(monkeypatch):
    monkeypatch.setattr(settings, "hf_token", "")
    monkeypatch.setattr(settings, "hf_model", "example/model")
    service = LLMService()

    with pytest.raises(LLMUnavailable):
        await service.chat([{"role": "user", "content": "Hello"}])


@pytest.mark.asyncio
async def test_chat_uses_openrouter_free_model_router(monkeypatch):
    monkeypatch.setattr(settings, "llm_api_key", "openrouter-test-key")
    monkeypatch.setattr(settings, "llm_model", "openrouter/free")
    monkeypatch.setattr(settings, "llm_base_url", "https://openrouter.ai/api/v1/")
    client = FakeClient(FakeResponse())
    monkeypatch.setattr("app.services.llm_service.httpx.AsyncClient", lambda **kwargs: client)

    result = await LLMService().chat([{"role": "user", "content": "Hello"}])

    assert result == "Model reply"
    assert client.request["url"] == "https://openrouter.ai/api/v1/chat/completions"
    assert client.request["headers"]["Authorization"] == "Bearer openrouter-test-key"
    assert client.request["json"]["model"] == "openrouter/free"


@pytest.mark.asyncio
@pytest.mark.parametrize(("status_code", "message"), [
    (401, "rejected the API key"),
    (402, "requires credits"),
    (429, "rate-limiting"),
    (404, "could not find the configured model"),
])
async def test_chat_returns_actionable_openrouter_errors(monkeypatch, status_code, message):
    monkeypatch.setattr(settings, "llm_api_key", "openrouter-test-key")
    monkeypatch.setattr(settings, "llm_model", "openrouter/free")
    monkeypatch.setattr(settings, "llm_base_url", "https://openrouter.ai/api/v1")
    client = FakeClient(FailedResponse(status_code))
    monkeypatch.setattr("app.services.llm_service.httpx.AsyncClient", lambda **kwargs: client)

    with pytest.raises(LLMUnavailable, match=message):
        await LLMService().chat([{"role": "user", "content": "Hello"}])


@pytest.mark.asyncio
async def test_chat_retries_a_transient_openrouter_provider_error(monkeypatch):
    monkeypatch.setattr(settings, "llm_api_key", "openrouter-test-key")
    monkeypatch.setattr(settings, "llm_model", "openrouter/free")
    monkeypatch.setattr(settings, "llm_base_url", "https://openrouter.ai/api/v1")
    client = FakeClient([FailedResponse(503), FakeResponse()])
    monkeypatch.setattr("app.services.llm_service.httpx.AsyncClient", lambda **kwargs: client)

    async def no_wait(_seconds):
        return None

    monkeypatch.setattr("app.services.llm_service.asyncio.sleep", no_wait)
    assert await LLMService().chat([{"role": "user", "content": "Hello"}]) == "Model reply"
    assert client.calls == 2


def test_production_config_rejects_debug_and_insecure_model_gateway():
    from app.core.config import Settings

    valid_secret = "A5x!K8nQ2vR7mT4pZ9cL1dF6gH3jW0sB"
    with pytest.raises(ValidationError, match="APP_DEBUG"):
        Settings(app_env="production", app_debug=True, jwt_secret=valid_secret)
    with pytest.raises(ValidationError, match="HTTPS"):
        Settings(app_env="production", app_debug=False, jwt_secret=valid_secret,
                 hf_api_base_url="http://inference.example/v1")
