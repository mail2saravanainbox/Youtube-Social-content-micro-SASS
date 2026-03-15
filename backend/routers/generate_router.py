import json
import anthropic
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.config import settings
from backend.database import get_db
from backend.dependencies import get_current_user
from backend.models import User, Generation
from backend.schemas import GenerateRequest, GenerationOut

router = APIRouter(prefix="/api/generate", tags=["generate"])

client = anthropic.Anthropic(api_key=settings.anthropic_api_key)

SYSTEM_PROMPT = """You are a social media content expert specializing in repurposing YouTube content.
Given a YouTube video URL or topic, generate engaging social media content for each platform.

Return ONLY a valid JSON object with exactly these four keys (no markdown, no explanation):
{
  "twitter_post": "Max 280 chars. Punchy hook, 2-3 relevant hashtags at end.",
  "linkedin_post": "Professional tone. 150-300 words. Use line breaks for readability. End with a question to drive engagement.",
  "instagram_caption": "Engaging and energetic. Use relevant emojis naturally throughout. End with 5-8 hashtags on a new line.",
  "short_description": "1-2 sentences. Platform-neutral summary suitable for newsletters or blog posts."
}"""


def call_claude(input_type: str, input_value: str) -> dict:
    if input_type == "url":
        user_content = f"Generate social media content for this YouTube video: {input_value}"
    else:
        user_content = f"Generate social media content about this topic: {input_value}"

    message = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1500,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_content}],
    )

    raw = message.content[0].text.strip()
    # Strip markdown code fences if present
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    return json.loads(raw)


@router.post("", response_model=GenerationOut)
def generate(
    body: GenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if body.input_type not in ("url", "topic"):
        raise HTTPException(status_code=400, detail="input_type must be 'url' or 'topic'")
    if not body.input_value.strip():
        raise HTTPException(status_code=400, detail="input_value cannot be empty")

    # Credit check for free tier
    if current_user.tier == "free" and current_user.credits_remaining <= 0:
        raise HTTPException(
            status_code=402,
            detail="No credits remaining. You've used all your free generations.",
        )

    try:
        result = call_claude(body.input_type, body.input_value)
    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="Failed to parse AI response. Please try again.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")

    generation = Generation(
        user_id=current_user.id,
        input_type=body.input_type,
        input_value=body.input_value,
        twitter_post=result.get("twitter_post"),
        linkedin_post=result.get("linkedin_post"),
        instagram_caption=result.get("instagram_caption"),
        short_description=result.get("short_description"),
    )
    db.add(generation)

    # Decrement credits for free users
    if current_user.tier == "free":
        current_user.credits_remaining -= 1

    db.commit()
    db.refresh(generation)

    out = GenerationOut.model_validate(generation)
    out.credits_remaining = current_user.credits_remaining
    return out
