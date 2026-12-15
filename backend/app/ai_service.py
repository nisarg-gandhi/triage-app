import os
import json
from groq import Groq
from dotenv import load_dotenv

# Load environment variables from .env file (if it exists)
load_dotenv()

# Initialize the Groq client
# The Groq client automatically looks for the GROQ_API_KEY environment variable.
if not os.environ.get("GROQ_API_KEY"):
    raise RuntimeError("GROQ_API_KEY environment variable is missing. Required for AI features.")
client = Groq()

# Model names come from the environment, so we can swap models without editing code.
CLASSIFY_MODEL = os.environ.get("GROQ_CLASSIFY_MODEL") or "openai/gpt-oss-120b"
DRAFT_MODEL = os.environ.get("GROQ_DRAFT_MODEL") or "openai/gpt-oss-20b"

# Whether the latest call of each kind worked. /health/ai reads this, so a monitor can alert us.
last_call_ok = {"classify": True, "draft": True}

# The only values we accept from the AI. Keep these in step with the prompt below.
CATEGORIES = [
    "Billing",
    "Bug Report",
    "Feature Request",
    "Technical Support",
    "Refund Request",
    "Account Access",
    "General Inquiry",
]
URGENCIES = ["Low", "Medium", "High", "Critical"]
SENTIMENTS = ["Positive", "Neutral", "Negative"]

def clean_classification(result: dict) -> dict:
    """Never trust the AI's answer: keep valid values, replace the rest."""
    def pick(value, allowed):
        # Ignores case and spaces, so "billing" becomes "Billing"
        return next((a for a in allowed if a.lower() == str(value).strip().lower()), None)

    category = pick(result.get("category"), CATEGORIES)
    urgency = pick(result.get("urgency"), URGENCIES)
    try:
        confidence = float(result.get("confidence"))
    except (TypeError, ValueError):
        confidence = 0.0

    # A bad answer gets 0 confidence, so a human reviews it
    if not category or not urgency or not 0 <= confidence <= 1:
        confidence = 0.0

    return {
        "category": category or "General Inquiry",
        "urgency": urgency or "Medium",
        "sentiment": pick(result.get("sentiment"), SENTIMENTS) or "Neutral",
        "confidence": confidence,
        "reasoning": str(result.get("reasoning") or "No reasoning provided."),
    }

def classify_ticket(subject: str, message: str) -> dict:
    """
    Calls the Groq API to classify a ticket based on its subject and message.
    Returns a dictionary with 'category', 'urgency', and 'sentiment'.
    """
    if not client:
        return {
            "category": "General Inquiry",
            "urgency": "Medium",
            "sentiment": "Neutral",
            "confidence": 0.0,
            "reasoning": "Groq client not initialized."
        }

    # Prompt Engineering Strategy:
    # 1. System Role: Set a clear persona for the AI (expert customer support AI).
    # 2. Strict Constraints: Explicitly list the allowed categories, urgencies, and sentiments.
    # 3. Few-Shot Prompting: Providing concrete examples vastly improves the model's reliability in categorizing edge cases (like mapping "money back" to Refund Request instead of Billing) and strictly reinforces the expected JSON output format.
    # 4. Output Format: Demand a strict JSON response. Groq supports JSON mode for structured data.
    prompt = f"""
You are an expert customer support AI. Your task is to classify a support ticket.
Please analyze the following ticket subject and message, and categorize it based strictly on the criteria below.

Categories:
- Billing
- Bug Report
- Feature Request
- Technical Support
- Refund Request
- Account Access
- General Inquiry

Urgency:
- Low
- Medium
- High
- Critical

Sentiment:
- Positive
- Neutral
- Negative

IMPORTANT: Be honest about uncertainty. If the ticket is vague, ambiguous, or could belong to multiple categories, confidence MUST reflect that uncertainty and should be below 0.70. Do not default to high confidence scores. Reserve scores above 0.85 only for tickets with very clear, specific, unambiguous issues.

EXAMPLES:
Subject: "I want my money back for the last charge"
Message: "You charged me twice and I demand a return of the funds immediately!"
Output: {{"category": "Refund Request", "urgency": "High", "sentiment": "Negative", "confidence": 0.95, "reasoning": "The user explicitly demands a return of funds for a double charge."}}

Subject: "Invoice for last month"
Message: "Where can I find the invoice for my subscription last month?"
Output: {{"category": "Billing", "urgency": "Low", "sentiment": "Neutral", "confidence": 0.90, "reasoning": "The user is simply asking where to find a past invoice."}}

Subject: "App crashes on login"
Message: "Every time I tap the login button, the app completely freezes and then crashes."
Output: {{"category": "Bug Report", "urgency": "Critical", "sentiment": "Negative", "confidence": 0.98, "reasoning": "The user reports a consistent app crash that prevents login."}}

Subject: "Dark mode"
Message: "It would be really great if you could add a dark mode to the dashboard."
Output: {{"category": "Feature Request", "urgency": "Low", "sentiment": "Positive", "confidence": 0.92, "reasoning": "The user suggests adding a dark mode feature."}}

Subject: "I'm not happy with the service"
Message: "Things haven't been great lately and I wanted to reach out."
Output: {{"category": "General Inquiry", "urgency": "Low", "sentiment": "Negative", "confidence": 0.52, "reasoning": "Message is too vague to determine a specific category with certainty."}}

Subject: "Question about my account"
Message: "Hi, I have a question."
Output: {{"category": "Account Access", "urgency": "Low", "sentiment": "Neutral", "confidence": 0.45, "reasoning": "No specific issue described; category is a best guess based on limited context."}}

Subject: "It's not working"
Message: "The thing I use every day stopped working. Please help."
Output: {{"category": "Technical Support", "urgency": "Medium", "sentiment": "Negative", "confidence": 0.61, "reasoning": "Vague description with no specifics about which feature or error is occurring."}}

Now, please classify the following ticket. Ensure any language requesting money back or a return of funds is mapped to "Refund Request". Return ONLY a valid JSON object with the exact same structure as the examples.

Ticket Subject: "{subject}"
Ticket Message: "{message}"
"""
    
    try:
        # API Flow:
        # 1. We construct a chat completion request to the Groq API.
        # 2. We use CLASSIFY_MODEL, the larger of the two models, because the category decides where a ticket goes.
        # 3. We set response_format to "json_object" to ensure valid JSON is returned.
        # 4. We set temperature to 0.0 to ensure deterministic, consistent results.
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "You are a helpful AI assistant that outputs structured JSON for ticket classification."
                },
                {
                    "role": "user",
                    "content": prompt,
                }
            ],
            model=CLASSIFY_MODEL,
            response_format={"type": "json_object"},
            temperature=0.2,
        )
        
        # Parse the JSON string returned by the LLM into a Python dictionary
        response_content = chat_completion.choices[0].message.content
        result = json.loads(response_content)
        
        answer = clean_classification(result)
        last_call_ok["classify"] = True
        return answer
    except Exception as e:
        last_call_ok["classify"] = False
        print(f"Error classifying ticket with Groq: {e}")
        # Robust Error Handling: Return default values if the API fails for any reason
        return {
            "category": "General Inquiry",
            "urgency": "Medium",
            "sentiment": "Neutral",
            "confidence": 0.0,
            "reasoning": "The AI could not classify this ticket."
        }

def generate_draft_response(
    customer_name: str,
    subject: str,
    message: str,
    category: str,
    urgency: str,
    sentiment: str
) -> str:
    """
    Calls the Groq API to generate a professional support reply draft.
    Takes into account the customer's name, issue, and ticket metadata.
    """
    
    # Robust Fallback Handling: Return a generic acknowledgment if client isn't available
    fallback_response = f"Hi {customer_name},\n\nWe have received your request and our support team will get back to you shortly.\n\nBest,\nSupport Team"
    
    if not client:
        return fallback_response

    # Prompt Engineering Strategy:
    # 1. System Role: We define a clear persona (modern SaaS customer support agent) to set a professional yet approachable tone.
    # 2. Context Provision: We supply the subject, message, and metadata (category, urgency, sentiment) to ground the response.
    # 3. Tone constraints: Instruct the model to avoid excessive apologies, keep it concise (under 120 words), and maintain a modern Intercom/Zendesk style.
    # 4. Hallucination constraints: We explicitly forbid hallucinating solutions or making promises about resolution times to avoid setting wrong expectations.
    # 5. Output: Return ONLY the raw draft text.
    
    prompt = f"""
You are an expert customer support agent for a modern SaaS company writing a draft response for a customer's support ticket.

Guidelines:
- Address the customer by name: {customer_name}.
- Keep the response strictly under 120 words.
- Use a modern SaaS support tone (e.g., Intercom, Zendesk): professional, concise, empathetic, but NOT overly formal or robotic.
- Avoid excessive emotional language or repetitive apologies. One brief apology for the inconvenience is sufficient.
- Acknowledge their specific issue based on the context (Category: {category}, Urgency: {urgency}, Sentiment: {sentiment}).
- You have not investigated this ticket and cannot approve anything. Only say that the request was received and that the support team will review it, describing the issue in the customer's own terms.
- NEVER say or imply that a refund, fix, correction, feature, data recovery or account access will happen, even if the customer asks for it.
- NEVER give a time or deadline, including words like "shortly" or "soon".
- NEVER claim that work has already started or been done, such as flagging, forwarding or investigating.
- NEVER suggest solutions or troubleshooting steps.
- Sign off with "Best,\nSupport Team".

Ticket Context:
- Subject: {subject}
- Message: {message}

Write the draft response now. Return ONLY the exact text of the draft response, with no conversational filler or markdown code blocks.
"""
    
    try:
        # API Flow:
        # 1. We construct a chat completion request to the Groq API.
        # 2. We use DRAFT_MODEL, a smaller model, because an agent reviews the draft before it is sent.
        # 3. We set a low temperature (0.3) because we want a professional, predictable, and conservative response, avoiding overly creative or risky wording.
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "You are a professional customer support agent."
                },
                {
                    "role": "user",
                    "content": prompt,
                }
            ],
            model=DRAFT_MODEL,
            temperature=0.3,
        )
        
        draft = chat_completion.choices[0].message.content.strip()
        last_call_ok["draft"] = True
        return draft
    except Exception as e:
        last_call_ok["draft"] = False
        print(f"Error generating draft response with Groq: {e}")
        # Robust Error Handling: Return a generic response if the LLM call fails
        return fallback_response
