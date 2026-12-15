"""Checks that bad AI answers are cleaned before saving. Run from backend/: python -m unittest discover tests

Uses a fake Groq client, so it needs no API key, quota or database.
"""
import json
import os
import unittest
from unittest.mock import MagicMock, patch

with patch.dict(os.environ, {"GROQ_API_KEY": os.environ.get("GROQ_API_KEY") or "fake"}):
    from app import ai_service

GOOD = {
    "category": "Billing",
    "urgency": "High",
    "sentiment": "Negative",
    "confidence": 0.9,
    "reasoning": "Asks about an invoice.",
}


def classify(**changes):
    """Run classify_ticket as if the AI had returned GOOD with these changes."""
    fake = MagicMock()
    answer = json.dumps({**GOOD, **changes})
    fake.chat.completions.create.return_value.choices[0].message.content = answer
    with patch.object(ai_service, "client", fake):
        return ai_service.classify_ticket("Subject", "Message")


class CleanClassificationTest(unittest.TestCase):
    def test_good_answer_is_unchanged(self):
        self.assertEqual(classify(), GOOD)

    def test_capital_letters_and_spaces_are_fixed(self):
        result = classify(category=" billing ", urgency="HIGH", sentiment="negative")
        self.assertEqual(result, GOOD)

    def test_bad_confidence_becomes_zero(self):
        for bad in [None, "high", 95, -1, [], float("nan")]:
            with self.subTest(confidence=bad):
                self.assertEqual(classify(confidence=bad)["confidence"], 0.0)

    def test_invented_category_goes_to_review(self):
        for bad in ["Shipping", None, ["Billing"]]:
            with self.subTest(category=bad):
                result = classify(category=bad)
                self.assertEqual(result["category"], "General Inquiry")
                self.assertEqual(result["confidence"], 0.0)

    def test_invented_urgency_goes_to_review(self):
        result = classify(urgency="Extreme")
        self.assertEqual(result["urgency"], "Medium")
        self.assertEqual(result["confidence"], 0.0)

    def test_bad_sentiment_keeps_confidence(self):
        result = classify(sentiment="Angry")
        self.assertEqual(result["sentiment"], "Neutral")
        self.assertEqual(result["confidence"], 0.9)

    def test_groq_error_details_are_not_saved(self):
        fake = MagicMock()
        fake.chat.completions.create.side_effect = RuntimeError("secret account details")
        with patch.object(ai_service, "client", fake), patch("builtins.print"):
            result = ai_service.classify_ticket("Subject", "Message")
        self.assertEqual(result["confidence"], 0.0)
        self.assertNotIn("secret", result["reasoning"])

    def test_empty_answer_gets_safe_values(self):
        result = ai_service.clean_classification({})
        self.assertEqual(result, {
            "category": "General Inquiry",
            "urgency": "Medium",
            "sentiment": "Neutral",
            "confidence": 0.0,
            "reasoning": "No reasoning provided.",
        })


if __name__ == "__main__":
    unittest.main()
