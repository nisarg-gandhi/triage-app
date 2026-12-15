"""Checks which Groq model each AI call uses. Run from backend/: python -m unittest discover tests

Uses a fake Groq client, so it needs no API key, quota or database.
"""
import importlib
import os
import unittest
from unittest.mock import MagicMock, patch


def models_used(env):
    """Make both AI calls with the given env variables and return the model names sent to Groq."""
    env = {"GROQ_API_KEY": "fake", "GROQ_CLASSIFY_MODEL": "", "GROQ_DRAFT_MODEL": "", **env}
    with patch.dict(os.environ, env):
        from app import ai_service
        importlib.reload(ai_service)  # model names are read when the module loads

    fake = MagicMock()
    fake.chat.completions.create.return_value.choices[0].message.content = "{}"
    with patch.object(ai_service, "client", fake):
        ai_service.classify_ticket("Subject", "Message")
        ai_service.generate_draft_response("Asha", "Subject", "Message", "Billing", "Low", "Neutral")
    return [call.kwargs["model"] for call in fake.chat.completions.create.call_args_list]


class ModelChoiceTest(unittest.TestCase):
    def test_default_models(self):
        self.assertEqual(models_used({}), ["openai/gpt-oss-120b", "openai/gpt-oss-20b"])

    def test_env_variables_override_defaults(self):
        env = {"GROQ_CLASSIFY_MODEL": "model-a", "GROQ_DRAFT_MODEL": "model-b"}
        self.assertEqual(models_used(env), ["model-a", "model-b"])


if __name__ == "__main__":
    unittest.main()
