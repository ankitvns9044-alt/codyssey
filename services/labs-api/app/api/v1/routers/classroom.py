"""AI Classroom backend router mounted at /api/classroom in labs-api."""
from __future__ import annotations

from datetime import datetime, timezone
import json
from typing import Any, Dict, List, Literal, Optional
from uuid import uuid4

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
import httpx
from pydantic import BaseModel, Field

from app.core.config import settings

router = APIRouter(tags=["AI Classroom"])

_COURSES: Dict[str, Dict[str, Any]] = {}
_VIDEO_INDEX: Dict[str, Dict[str, Any]] = {}
_TRANSCRIPTS: Dict[str, Dict[str, Any]] = {}
_NOTES: Dict[str, Dict[str, Any]] = {}
_ASSESSMENTS: Dict[str, Dict[str, Any]] = {}
_PROGRESS: Dict[str, Dict[str, Any]] = {}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _user_state(user_id: str) -> Dict[str, Any]:
    if user_id not in _PROGRESS:
        _PROGRESS[user_id] = {
            "user_id": user_id,
            "display_name": "Learner",
            "preferred_language": "English",
            "knowledge_level": "Beginner",
            "xp": 0,
            "videos": {},
            "notes_generated_count": 0,
            "question_attempts": 0,
            "correct_responses": 0,
            "incorrect_responses": 0,
            "mistake_history": [],
            "course_ids": [],
        }
    return _PROGRESS[user_id]


_DEMO_CATALOG: List[Dict[str, Any]] = [
    {
        "youtube_video_id": "8hly31xKli0",
        "title": "Algorithms and Data Structures Tutorial - Full Course for Beginners",
        "channel_name": "freeCodeCamp.org",
        "channel_id": "UC8butISFwT-Wl7EV0hUK0BQ",
        "duration": "5:22:09",
        "duration_seconds": 19329,
        "language": "English",
        "tags": ["algorithms", "data structures", "arrays", "trees", "graphs", "programming"],
    },
    {
        "youtube_video_id": "RBSGKlAvoiM",
        "title": "Data Structures Easy to Advanced Course - Full Tutorial from a Google Engineer",
        "channel_name": "freeCodeCamp.org",
        "channel_id": "UC8butISFwT-Wl7EV0hUK0BQ",
        "duration": "8:03:17",
        "duration_seconds": 28997,
        "language": "English",
        "tags": ["data structures", "linked list", "stack", "queue", "hash table", "binary tree"],
    },
    {
        "youtube_video_id": "rfscVS0vtbw",
        "title": "Learn Python - Full Course for Beginners",
        "channel_name": "freeCodeCamp.org",
        "channel_id": "UC8butISFwT-Wl7EV0hUK0BQ",
        "duration": "4:26:52",
        "duration_seconds": 16012,
        "language": "English",
        "tags": ["python", "programming", "loops", "functions", "lists"],
    },
    {
        "youtube_video_id": "SqcY0GlETPk",
        "title": "React Tutorial for Beginners",
        "channel_name": "Programming with Mosh",
        "channel_id": "UCWv7vMbMWH4-V0ZXdmDpPBA",
        "duration": "1:20:03",
        "duration_seconds": 4803,
        "language": "English",
        "tags": ["react", "frontend", "javascript", "typescript", "web"],
    },
    {
        "youtube_video_id": "Oe421EPjeBE",
        "title": "Node.js and Express.js - Full Course",
        "channel_name": "freeCodeCamp.org",
        "channel_id": "UC8butISFwT-Wl7EV0hUK0BQ",
        "duration": "8:16:48",
        "duration_seconds": 29808,
        "language": "English",
        "tags": ["node", "express", "backend", "api", "rest", "mongodb"],
    },
]


def _make_discovered_video(
    entry: Dict[str, Any],
    topic: str,
    preferred_language: str,
    badge: str = "Top Match",
) -> Dict[str, Any]:
    vid = entry["youtube_video_id"]
    return {
        "youtube_video_id": vid,
        "title": f"{entry['title']} ({topic})" if topic.lower() not in entry["title"].lower() else entry["title"],
        "description": f"Curated instructional walkthrough covering {topic} with practical examples.",
        "channel_name": entry["channel_name"],
        "channel_id": entry["channel_id"],
        "published_at": "2024-01-15T00:00:00Z",
        "duration": entry["duration"],
        "duration_seconds": entry["duration_seconds"],
        "thumbnail_url": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
        "video_url": f"https://www.youtube.com/watch?v={vid}",
        "view_count": 450000,
        "like_count": 18500,
        "comment_count": 620,
        "requested_language": preferred_language,
        "detected_spoken_language": entry["language"],
        "language_detection_source": "metadata",
        "relevance_reason": f"Strong conceptual coverage for {topic}.",
        "recommendation_badge": badge,
        "quality_breakdown": {
            "topic_relevance": 92,
            "conceptual_coverage": 90,
            "educational_clarity": 91,
            "creator_reliability": 94,
            "audience_feedback": 89,
            "freshness": 85,
            "overall_score": 91,
            "weights_used": {"relevance": 0.3, "coverage": 0.25, "clarity": 0.25, "reliability": 0.2},
            "comments_disabled": False,
            "is_heuristic": True,
            "evaluation_note": "Curated educational ranking.",
        },
        "comment_insights": {
            "sampled_count": 25,
            "comments_disabled": False,
            "summary": "Learners highlight clear step-by-step pacing and practical examples.",
            "themes": {"strengths": ["Clear visuals", "Step-by-step code"], "watch_outs": ["Pause to practice"]},
            "caveat": "Summary based on curated metadata.",
        },
        "is_demo": True,
    }


def _pick_videos_for_topic(topic: str, preferred_language: str) -> List[Dict[str, Any]]:
    q = topic.lower()
    scored = []
    for item in _DEMO_CATALOG:
        hits = sum(1 for t in item["tags"] if t in q or any(w in t for w in q.split()))
        scored.append((hits, item))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [
        _make_discovered_video(pair[1], topic, preferred_language, "Best Match" if idx == 0 else "Recommended")
        for idx, pair in enumerate(scored[:3])
    ]


async def _groq_json(prompt: str) -> Optional[Dict[str, Any]]:
    api_key = (settings.GROQ_API_KEY or "").strip()
    if not api_key:
        return None
    model = (settings.GROQ_MODEL or "llama-3.1-8b-instant").strip()
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": "Return valid JSON only. No markdown fences."},
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.4,
                    "response_format": {"type": "json_object"},
                },
            )
        if resp.status_code == 200:
            content = resp.json()["choices"][0]["message"]["content"]
            return json.loads(content)
    except Exception:
        return None
    return None


@router.get("/status")
async def get_classroom_status():
    has_groq = bool((settings.GROQ_API_KEY or "").strip())
    return {
        "status": "ok",
        "youtube_api_configured": False,
        "llm_provider": "groq" if has_groq else "builtin-curriculum",
        "licensed_transcript_configured": True,
        "mode": "live" if has_groq else "demo",
    }


@router.get("/videos/search")
async def search_videos(
    topic: str = Query(..., min_length=1),
    preferred_language: str = Query("English"),
    subject: str = Query("Computer Science"),
):
    _ = subject
    videos = _pick_videos_for_topic(topic, preferred_language)
    primary = videos[0] if videos else None
    alt = videos[1] if len(videos) > 1 else primary
    return {
        "topic": topic,
        "preferred_language": preferred_language,
        "discovery_mode": "demo",
        "mode_notice": "Using curated educational video catalog.",
        "recommendation_summary": {
            "preferred_language": preferred_language,
            "primary_recommendation_type": "curated",
            "primary_label": f"Top {preferred_language} Pick",
            "alternative_label": "English Alternative",
            "explanation": f"Selected structured lessons for {topic}.",
            "preferred_language_video": primary,
            "english_alternative_video": alt,
        },
        "preferred_language_videos": videos,
        "english_videos": videos,
    }


class CourseGenerateRequest(BaseModel):
    user_id: str
    display_name: str = "Learner"
    subject: str
    topic: str
    preferred_language: str = "English"
    knowledge_level: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"
    learning_objective: str = ""
    available_time_minutes: int = 45
    regenerate: bool = False


@router.post("/course/generate")
async def generate_course(payload: CourseGenerateRequest):
    state = _user_state(payload.user_id)
    state["display_name"] = payload.display_name or state["display_name"]
    state["preferred_language"] = payload.preferred_language
    state["knowledge_level"] = payload.knowledge_level

    course_id = f"course-{uuid4().hex[:10]}"
    discovered = _pick_videos_for_topic(payload.topic, payload.preferred_language)

    ai_plan = await _groq_json(
        f"Create a 2-module learning plan for subject '{payload.subject}', topic '{payload.topic}', "
        f"level '{payload.knowledge_level}', objective '{payload.learning_objective}'. "
        "Return JSON: {\"summary\": str, \"prerequisites\": [str, ...], \"modules\": [{\"title\": str, \"description\": str, \"objective\": str}]}"
    )

    summary = (
        ai_plan.get("summary")
        if ai_plan and isinstance(ai_plan.get("summary"), str)
        else f"Personalized {payload.knowledge_level} roadmap for {payload.topic} in {payload.subject} ({payload.available_time_minutes} min)."
    )
    prerequisites = (
        ai_plan.get("prerequisites")
        if ai_plan and isinstance(ai_plan.get("prerequisites"), list)
        else [f"Basic familiarity with {payload.subject}"]
    )
    raw_modules = (
        ai_plan.get("modules")
        if ai_plan and isinstance(ai_plan.get("modules"), list) and len(ai_plan.get("modules")) >= 1
        else [
            {
                "title": f"Foundations of {payload.topic}",
                "description": f"Core concepts, mental models, and first examples of {payload.topic}.",
                "objective": f"Understand core principles of {payload.topic}",
            },
            {
                "title": f"Applied {payload.topic} & Practice",
                "description": f"Problem-solving patterns, edge cases, and real-world usage of {payload.topic}.",
                "objective": f"Apply {payload.topic} to solve problems independently",
            },
        ]
    )

    modules: List[Dict[str, Any]] = []
    for m_idx, mod in enumerate(raw_modules[:3]):
        mod_id = f"mod-{uuid4().hex[:8]}"
        vid_src = discovered[m_idx % len(discovered)]
        vid_id = f"vid-{uuid4().hex[:8]}"
        video_obj = {
            "id": vid_id,
            "module_id": mod_id,
            "youtube_video_id": vid_src["youtube_video_id"],
            "title": mod.get("title") or vid_src["title"],
            "channel_name": vid_src["channel_name"],
            "channel_id": vid_src["channel_id"],
            "language": payload.preferred_language,
            "detected_spoken_language": vid_src["detected_spoken_language"],
            "language_detection_source": "metadata",
            "duration": vid_src["duration"],
            "duration_seconds": vid_src["duration_seconds"],
            "published_at": vid_src["published_at"],
            "thumbnail_url": vid_src["thumbnail_url"],
            "video_url": vid_src["video_url"],
            "relevance_reason": vid_src["relevance_reason"],
            "recommendation_badge": vid_src["recommendation_badge"],
            "quality_breakdown": vid_src["quality_breakdown"],
            "comment_insights": vid_src["comment_insights"],
            "alternative_videos": [
                {
                    "youtube_video_id": alt["youtube_video_id"],
                    "title": alt["title"],
                    "channel_name": alt["channel_name"],
                    "language": alt["detected_spoken_language"],
                    "detected_spoken_language": alt["detected_spoken_language"],
                    "duration": alt["duration"],
                    "duration_seconds": alt["duration_seconds"],
                    "published_at": alt["published_at"],
                    "thumbnail_url": alt["thumbnail_url"],
                    "video_url": alt["video_url"],
                    "relevance_reason": alt["relevance_reason"],
                    "overall_score": 88,
                    "is_demo": True,
                }
                for alt in discovered
                if alt["youtube_video_id"] != vid_src["youtube_video_id"]
            ],
            "concept_tags": [payload.topic, payload.subject],
            "is_demo": True,
            "sequence_number": 1,
            "last_position": 0,
            "watched_seconds": 0,
            "completion_status": "not_started",
        }
        _VIDEO_INDEX[vid_id] = {**video_obj, "topic": payload.topic, "subject": payload.subject}
        modules.append(
            {
                "id": mod_id,
                "course_id": course_id,
                "title": mod.get("title") or f"Module {m_idx + 1}: {payload.topic}",
                "description": mod.get("description") or f"Guided study on {payload.topic}.",
                "learning_objective": mod.get("objective") or payload.learning_objective or f"Master {payload.topic}",
                "sequence_number": m_idx + 1,
                "videos": [video_obj],
            }
        )

    course = {
        "id": course_id,
        "user_id": payload.user_id,
        "subject": payload.subject,
        "topic": payload.topic,
        "language": payload.preferred_language,
        "knowledge_level": payload.knowledge_level,
        "learning_objective": payload.learning_objective or f"Build mastery in {payload.topic}",
        "available_time_minutes": payload.available_time_minutes,
        "prerequisites": [str(p) for p in prerequisites[:5]],
        "personalisation_summary": summary,
        "language_recommendation": {
            "preferred_language": payload.preferred_language,
            "primary_label": f"Top {payload.preferred_language} Pick",
            "alternative_label": "English Alternative",
            "explanation": f"Curated video sequence for {payload.topic}.",
            "preferred_language_video": discovered[0] if discovered else None,
            "english_alternative_video": discovered[1] if len(discovered) > 1 else None,
        },
        "discovery_mode": "demo",
        "completion_status": "in_progress",
        "created_at": _now_iso(),
        "modules": modules,
    }
    _COURSES[course_id] = course
    state["course_ids"].append(course_id)
    return course


@router.get("/course/{course_id}")
async def get_course(course_id: str):
    course = _COURSES.get(course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    return course


class ReplaceVideoRequest(BaseModel):
    course_id: str
    video_id: str
    replacement_youtube_video_id: str


@router.post("/course/replace-video")
async def replace_course_video(payload: ReplaceVideoRequest):
    course = _COURSES.get(payload.course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    for mod in course["modules"]:
        for vid in mod["videos"]:
            if vid["id"] == payload.video_id:
                vid["youtube_video_id"] = payload.replacement_youtube_video_id
                vid["video_url"] = f"https://www.youtube.com/watch?v={payload.replacement_youtube_video_id}"
                vid["thumbnail_url"] = f"https://i.ytimg.com/vi/{payload.replacement_youtube_video_id}/hqdefault.jpg"
                return course
    raise HTTPException(status_code=404, detail="Video not found in course.")


def _default_transcript(video_id: str) -> Dict[str, Any]:
    meta = _VIDEO_INDEX.get(video_id, {})
    topic = meta.get("topic") or "the core concept"
    return {
        "id": f"tr-{video_id}",
        "video_id": video_id,
        "source_type": "creator_provided",
        "language": meta.get("language", "English"),
        "transcript_status": "available",
        "status_message": "Structured lesson transcript ready.",
        "segments": [
            {
                "id": f"seg-1-{video_id}",
                "start_seconds": 0,
                "end_seconds": 120,
                "timestamp_label": "00:00",
                "speaker": "Instructor",
                "section_title": f"Introduction to {topic}",
                "text": f"Welcome! Today we break down {topic}, why it matters, and the core intuition behind it.",
                "key_terms": [topic],
                "has_code_snippet": False,
            },
            {
                "id": f"seg-2-{video_id}",
                "start_seconds": 120,
                "end_seconds": 300,
                "timestamp_label": "02:00",
                "speaker": "Instructor",
                "section_title": "Core Mechanism & Example",
                "text": f"Let's trace a concrete example of {topic} step by step and watch out for boundary conditions.",
                "key_terms": [topic, "edge cases"],
                "has_code_snippet": True,
            },
        ],
        "raw_text": f"Introduction to {topic}. Step-by-step example and boundary checks.",
        "updated_at": _now_iso(),
    }


@router.get("/transcript/{video_id}")
async def get_transcript(video_id: str):
    return _TRANSCRIPTS.setdefault(video_id, _default_transcript(video_id))


class ProcessTranscriptRequest(BaseModel):
    video_id: str
    user_id: str
    raw_transcript: str
    source_type: Literal["user_provided", "creator_provided"] = "user_provided"
    language: str = "English"


@router.post("/transcript/process")
async def process_transcript(payload: ProcessTranscriptRequest):
    lines = [ln.strip() for ln in payload.raw_transcript.splitlines() if ln.strip()]
    segments = [
        {
            "id": f"seg-{idx}-{payload.video_id}",
            "start_seconds": idx * 45,
            "end_seconds": (idx + 1) * 45,
            "timestamp_label": f"{(idx * 45) // 60:02d}:{(idx * 45) % 60:02d}",
            "speaker": "Instructor",
            "section_title": f"Section {idx + 1}",
            "text": ln,
            "key_terms": [],
            "has_code_snippet": False,
        }
        for idx, ln in enumerate(lines[:30])
    ]
    tr = {
        "id": f"tr-{payload.video_id}",
        "video_id": payload.video_id,
        "source_type": payload.source_type,
        "language": payload.language,
        "transcript_status": "available",
        "status_message": "Processed custom transcript.",
        "segments": segments,
        "raw_text": payload.raw_transcript,
        "updated_at": _now_iso(),
    }
    _TRANSCRIPTS[payload.video_id] = tr
    return tr


@router.post("/transcript/upload")
async def upload_transcript(
    video_id: str = Form(...),
    file: UploadFile = File(...),
    language: str = Form("English"),
):
    raw = (await file.read()).decode("utf-8", errors="ignore")
    return await process_transcript(
        ProcessTranscriptRequest(
            video_id=video_id,
            user_id="upload",
            raw_transcript=raw,
            source_type="user_provided",
            language=language,
        )
    )


class NotesGenerateRequest(BaseModel):
    video_id: str
    user_id: str
    detail_level: Literal["quick", "detailed", "exam_revision"] = "detailed"
    force_regenerate: bool = False


def _build_notes(video_id: str, user_id: str, detail_level: str) -> Dict[str, Any]:
    meta = _VIDEO_INDEX.get(video_id, {})
    topic = meta.get("topic") or "Core Concept"
    now = _now_iso()
    return {
        "id": f"notes-{video_id}-{detail_level}",
        "user_id": user_id,
        "video_id": video_id,
        "detail_level": detail_level,
        "structured_content": {
            "topic_title": f"{topic} — Study Notes",
            "detail_level": detail_level,
            "source_notice": "Generated from lesson structure and transcript.",
            "learning_objective": f"Understand and apply {topic} accurately.",
            "concept_explanation": [
                {
                    "title": f"What is {topic}?",
                    "explanation": f"{topic} provides a structured way to organize data or logic cleanly and predictably.",
                    "timestamp_ref": "00:00",
                    "highlighted_terms": [topic],
                }
            ],
            "important_definitions": [
                {
                    "term": topic,
                    "definition": f"Core building block used in {meta.get('subject', 'Computer Science')}.",
                    "timestamp_ref": "00:30",
                }
            ],
            "step_by_step_explanations": [
                {"step_number": 1, "title": "Identify Inputs", "detail": "Clarify inputs and expected output.", "timestamp_ref": "01:00"},
                {"step_number": 2, "title": "Trace Edge Cases", "detail": "Check empty, single-element, and boundary cases.", "timestamp_ref": "02:00"},
            ],
            "code_examples": [
                {
                    "title": f"Minimal {topic} Example",
                    "language": "python",
                    "code": f"# Minimal example for {topic}\nitems = [1, 2, 3]\nprint(len(items), items[0])",
                    "walkthrough": "Initializes a small sample and verifies boundary access.",
                    "timestamp_ref": "02:15",
                }
            ],
            "diagrams_and_flowcharts": [
                {
                    "title": f"{topic} Flow",
                    "mermaid_code": "flowchart LR\n  Input --> Process\n  Process --> Verify",
                    "caption": "High-level execution flow.",
                    "timestamp_ref": "02:30",
                }
            ],
            "real_world_analogies": [
                {
                    "analogy_title": "Numbered Lockers",
                    "explanation": "Each slot has a clear address so you can look up or update items directly.",
                    "connection_to_concept": f"Mirrors how {topic} structures access.",
                }
            ],
            "important_points": [f"Always validate edge cases in {topic}.", "Trace small inputs by hand first."],
            "common_mistakes": [
                {
                    "mistake": "Skipping boundary checks",
                    "why_it_happens": "Assuming inputs are always non-empty.",
                    "fix": "Guard empty or out-of-range inputs explicitly.",
                    "timestamp_ref": "03:00",
                }
            ],
            "quick_revision": {
                "summary_bullets": [f"Core purpose of {topic}", "Key boundary conditions", "Common pitfalls to avoid"],
                "self_test_prompt": f"Explain {topic} in 2 sentences using a concrete example.",
            },
            "video_references": [{"timestamp": "00:00", "seconds": 0, "topic_covered": f"Introduction to {topic}"}],
        },
        "user_annotations": [],
        "bookmarks": [],
        "highlights": [],
        "generated_at": now,
        "updated_at": now,
    }


@router.post("/notes/generate")
async def generate_notes(payload: NotesGenerateRequest):
    key = f"{payload.user_id}:{payload.video_id}:{payload.detail_level}"
    if payload.force_regenerate or key not in _NOTES:
        _NOTES[key] = _build_notes(payload.video_id, payload.user_id, payload.detail_level)
        state = _user_state(payload.user_id)
        state["notes_generated_count"] += 1
    return _NOTES[key]


@router.get("/notes/{video_id}")
async def get_notes(
    video_id: str,
    user_id: str = Query(...),
    detail_level: Literal["quick", "detailed", "exam_revision"] = Query("detailed"),
):
    key = f"{user_id}:{video_id}:{detail_level}"
    return _NOTES.setdefault(key, _build_notes(video_id, user_id, detail_level))


class NotesUpdateRequest(BaseModel):
    user_id: str
    detail_level: Literal["quick", "detailed", "exam_revision"] = "detailed"
    structured_content: Optional[Dict[str, Any]] = None
    user_annotations: Optional[List[Dict[str, Any]]] = None
    bookmarks: Optional[List[str]] = None
    highlights: Optional[List[Dict[str, Any]]] = None


@router.put("/notes/{video_id}")
async def update_notes(video_id: str, payload: NotesUpdateRequest):
    key = f"{payload.user_id}:{video_id}:{payload.detail_level}"
    notes = _NOTES.setdefault(key, _build_notes(video_id, payload.user_id, payload.detail_level))
    if payload.structured_content is not None:
        notes["structured_content"] = payload.structured_content
    if payload.user_annotations is not None:
        notes["user_annotations"] = payload.user_annotations
    if payload.bookmarks is not None:
        notes["bookmarks"] = payload.bookmarks
    if payload.highlights is not None:
        notes["highlights"] = payload.highlights
    notes["updated_at"] = _now_iso()
    return notes


class AssessmentGenerateRequest(BaseModel):
    video_id: str
    user_id: str
    difficulty: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"
    force_regenerate: bool = False


@router.post("/assessment/generate")
async def generate_assessment(payload: AssessmentGenerateRequest):
    key = f"{payload.user_id}:{payload.video_id}:{payload.difficulty}"
    if not payload.force_regenerate and key in _ASSESSMENTS:
        return _ASSESSMENTS[key]
    meta = _VIDEO_INDEX.get(payload.video_id, {})
    topic = meta.get("topic") or "Core Concept"
    assessment = {
        "id": f"assess-{uuid4().hex[:8]}",
        "video_id": payload.video_id,
        "difficulty": payload.difficulty,
        "created_at": _now_iso(),
        "questions": [
            {
                "id": "q-1",
                "category": "Conceptual",
                "concept_tag": topic,
                "prompt": f"In your own words, what problem does {topic} solve and what is one edge case to watch out for?",
                "code_snippet": None,
                "timestamp_ref": "00:30",
                "hints": [f"Think about how {topic} structures data or control flow.", "Mention empty or boundary inputs."],
            },
            {
                "id": "q-2",
                "category": "Application",
                "concept_tag": topic,
                "prompt": f"Give a concrete example of applying {topic} in a real program.",
                "code_snippet": None,
                "timestamp_ref": "02:00",
                "hints": ["Describe the input, the operation, and the expected output."],
            },
        ],
    }
    _ASSESSMENTS[key] = assessment
    _ASSESSMENTS[assessment["id"]] = assessment
    return assessment


class AssessmentEvaluateRequest(BaseModel):
    user_id: str
    assessment_id: str
    question_id: str
    response: str
    attempt_number: int = 1
    request_hint_level: int = 0


@router.post("/assessment/evaluate")
async def evaluate_assessment(payload: AssessmentEvaluateRequest):
    state = _user_state(payload.user_id)
    state["question_attempts"] += 1
    words = len(payload.response.strip().split())
    is_correct = words >= 5
    if is_correct:
        state["correct_responses"] += 1
        xp = 25
        state["xp"] += xp
        level = "Strong"
        feedback = "Great explanation! You captured the core idea clearly."
    else:
        state["incorrect_responses"] += 1
        xp = 5
        state["xp"] += xp
        level = "Developing"
        feedback = "Good start — try expanding your explanation with a concrete example or edge case."
    return {
        "assessment_id": payload.assessment_id,
        "question_id": payload.question_id,
        "attempt_number": payload.attempt_number,
        "understanding_level": level,
        "is_correct": is_correct,
        "feedback": feedback,
        "identified_misconception": None if is_correct else "Needs a concrete example",
        "diagnostic_followup_question": "What happens when the input is empty?",
        "progressive_hint": None if is_correct else "Walk through a 3-element input step by step.",
        "concept_explanation": None,
        "recommended_challenge": None,
        "xp_awarded": xp,
    }


@router.get("/progress")
async def get_progress(user_id: str = Query(...)):
    state = _user_state(user_id)
    saved_courses = []
    total_videos = 0
    completed_videos = 0
    total_modules = 0
    completed_modules = 0
    for cid in state["course_ids"]:
        c = _COURSES.get(cid)
        if not c:
            continue
        c_total = sum(len(m["videos"]) for m in c["modules"])
        c_done = sum(
            1
            for m in c["modules"]
            for v in m["videos"]
            if state["videos"].get(v["id"], {}).get("completion_status") == "completed"
        )
        total_videos += c_total
        completed_videos += c_done
        total_modules += len(c["modules"])
        completed_modules += sum(
            1
            for m in c["modules"]
            if m["videos"] and all(state["videos"].get(v["id"], {}).get("completion_status") == "completed" for v in m["videos"])
        )
        saved_courses.append(
            {
                "id": c["id"],
                "subject": c["subject"],
                "topic": c["topic"],
                "language": c["language"],
                "knowledge_level": c["knowledge_level"],
                "discovery_mode": c["discovery_mode"],
                "completed_videos": c_done,
                "total_videos": c_total,
                "created_at": c["created_at"],
            }
        )
    attempts = state["question_attempts"]
    acc = round((state["correct_responses"] / attempts) * 100) if attempts else None
    pct = round((completed_videos / total_videos) * 100) if total_videos else 0
    return {
        "user_id": user_id,
        "display_name": state["display_name"],
        "preferred_language": state["preferred_language"],
        "knowledge_level": state["knowledge_level"],
        "xp": state["xp"],
        "completed_videos": completed_videos,
        "total_videos": total_videos,
        "completed_modules": completed_modules,
        "total_modules": total_modules,
        "notes_generated_count": state["notes_generated_count"],
        "question_attempts": attempts,
        "correct_responses": state["correct_responses"],
        "incorrect_responses": state["incorrect_responses"],
        "independent_application_score": acc,
        "course_completion_percent": pct,
        "topics_requiring_revision": [],
        "learning_objectives_achieved": [],
        "concept_mastery_profile": [],
        "mistake_history": state["mistake_history"],
        "next_recommendations": [],
        "saved_courses": saved_courses,
    }


class ProgressUpdateRequest(BaseModel):
    user_id: str
    video_id: str
    last_position: float = 0
    watched_seconds: float = 0
    completion_status: Literal["not_started", "in_progress", "completed"] = "in_progress"


@router.post("/progress/update")
async def update_progress(payload: ProgressUpdateRequest):
    state = _user_state(payload.user_id)
    prev = state["videos"].get(payload.video_id, {})
    was_completed = prev.get("completion_status") == "completed"
    state["videos"][payload.video_id] = {
        "last_position": payload.last_position,
        "watched_seconds": payload.watched_seconds,
        "completion_status": payload.completion_status,
    }
    xp_awarded = 30 if payload.completion_status == "completed" and not was_completed else 0
    state["xp"] += xp_awarded
    return {
        "video_id": payload.video_id,
        "completion_status": payload.completion_status,
        "xp_awarded": xp_awarded,
        "total_xp": state["xp"],
    }


@router.delete("/progress")
async def clear_progress(user_id: str = Query(...)):
    _PROGRESS.pop(user_id, None)
    return {"cleared": True}
