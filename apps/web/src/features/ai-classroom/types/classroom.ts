export interface QualityBreakdown {
  topic_relevance: number;
  conceptual_coverage: number;
  educational_clarity: number;
  creator_reliability: number;
  audience_feedback: number | null;
  freshness: number;
  overall_score: number;
  weights_used: Record<string, number>;
  comments_disabled: boolean;
  is_heuristic: boolean;
  evaluation_note: string;
}

export interface CommentInsights {
  sampled_count: number;
  comments_disabled: boolean;
  summary: string;
  themes: Record<string, string[]>;
  caveat: string;
}

export interface DiscoveredVideo {
  youtube_video_id: string;
  title: string;
  description: string;
  channel_name: string;
  channel_id: string;
  published_at: string;
  duration: string;
  duration_seconds: number;
  thumbnail_url: string;
  video_url: string;
  view_count: number | null;
  like_count: number | null;
  comment_count: number | null;
  requested_language: string;
  detected_spoken_language: string;
  language_detection_source: string;
  relevance_reason: string;
  recommendation_badge: string;
  quality_breakdown: QualityBreakdown;
  comment_insights: CommentInsights;
  is_demo: boolean;
}

export interface VideoSearchResponse {
  topic: string;
  preferred_language: string;
  discovery_mode: "live_api" | "demo";
  mode_notice: string;
  recommendation_summary: {
    preferred_language: string;
    primary_recommendation_type: string;
    primary_label: string;
    alternative_label: string;
    explanation: string;
    preferred_language_video: DiscoveredVideo | null;
    english_alternative_video: DiscoveredVideo | null;
  };
  preferred_language_videos: DiscoveredVideo[];
  english_videos: DiscoveredVideo[];
}

export interface AlternativeVideo {
  youtube_video_id: string;
  title: string;
  channel_name: string;
  language: string;
  detected_spoken_language: string;
  duration: string;
  duration_seconds: number;
  published_at: string;
  thumbnail_url: string;
  video_url: string;
  relevance_reason: string;
  overall_score: number;
  is_demo: boolean;
}

export interface VideoResource {
  id: string;
  module_id: string;
  youtube_video_id: string;
  title: string;
  channel_name: string;
  channel_id: string;
  language: string;
  detected_spoken_language: string;
  language_detection_source: string;
  duration: string;
  duration_seconds: number;
  published_at: string;
  thumbnail_url: string;
  video_url: string;
  relevance_reason: string;
  recommendation_badge: string;
  quality_breakdown: Partial<QualityBreakdown>;
  comment_insights: Partial<CommentInsights>;
  alternative_videos: AlternativeVideo[];
  concept_tags: string[];
  is_demo: boolean;
  sequence_number: number;
  last_position: number;
  watched_seconds: number;
  completion_status: "not_started" | "in_progress" | "completed";
}

export interface CourseModule {
  id: string;
  course_id: string;
  title: string;
  description: string;
  learning_objective: string;
  sequence_number: number;
  videos: VideoResource[];
}

export interface Course {
  id: string;
  user_id: string;
  subject: string;
  topic: string;
  language: string;
  knowledge_level: "Beginner" | "Intermediate" | "Advanced";
  learning_objective: string;
  available_time_minutes: number;
  prerequisites: string[];
  personalisation_summary: string;
  language_recommendation: {
    preferred_language?: string;
    primary_label?: string;
    alternative_label?: string;
    explanation?: string;
    preferred_language_video?: DiscoveredVideo | null;
    english_alternative_video?: DiscoveredVideo | null;
  };
  discovery_mode: "live_api" | "demo";
  completion_status: string;
  created_at: string;
  modules: CourseModule[];
}

export interface TranscriptSegment {
  id: string;
  start_seconds: number;
  end_seconds: number;
  timestamp_label: string;
  speaker: string | null;
  section_title: string;
  text: string;
  key_terms: string[];
  has_code_snippet: boolean;
}

export interface Transcript {
  id: string;
  video_id: string;
  source_type: string;
  language: string;
  transcript_status: "available" | "unavailable" | "processing" | "failed";
  status_message: string;
  segments: TranscriptSegment[];
  raw_text: string;
  updated_at?: string;
}

export interface StructuredNotesContent {
  topic_title: string;
  detail_level: string;
  source_notice: string;
  learning_objective: string;
  concept_explanation: Array<{
    title: string;
    explanation: string;
    timestamp_ref: string;
    highlighted_terms: string[];
    is_ai_clarification?: boolean;
  }>;
  important_definitions: Array<{
    term: string;
    definition: string;
    timestamp_ref: string;
  }>;
  step_by_step_explanations: Array<{
    step_number: number;
    title: string;
    detail: string;
    timestamp_ref: string;
  }>;
  code_examples: Array<{
    title: string;
    language: string;
    code: string;
    walkthrough: string;
    timestamp_ref: string;
  }>;
  diagrams_and_flowcharts: Array<{
    title: string;
    mermaid_code: string;
    caption: string;
    timestamp_ref: string;
  }>;
  real_world_analogies: Array<{
    analogy_title: string;
    explanation: string;
    connection_to_concept: string;
    is_ai_clarification?: boolean;
  }>;
  important_points: string[];
  common_mistakes: Array<{
    mistake: string;
    why_it_happens: string;
    fix: string;
    timestamp_ref: string;
  }>;
  quick_revision: {
    summary_bullets: string[];
    self_test_prompt: string;
  };
  video_references: Array<{
    timestamp: string;
    seconds: number;
    topic_covered: string;
  }>;
}

export interface UserAnnotation {
  id: string;
  section: string;
  note: string;
}

export interface StudyNotes {
  id: string;
  user_id: string;
  video_id: string;
  detail_level: "quick" | "detailed" | "exam_revision";
  structured_content: StructuredNotesContent;
  user_annotations: UserAnnotation[];
  bookmarks: string[];
  highlights: Array<{ id: string; text: string; color: string }>;
  generated_at: string;
  updated_at: string;
}

export interface AssessmentQuestion {
  id: string;
  category: "Conceptual" | "Application" | "Reasoning" | "Prediction" | "Problem-Solving";
  concept_tag: string;
  prompt: string;
  code_snippet: string | null;
  timestamp_ref: string | null;
  hints: string[];
}

export interface Assessment {
  id: string;
  video_id: string;
  difficulty: string;
  questions: AssessmentQuestion[];
  created_at: string;
}

export interface AssessmentEvaluation {
  assessment_id: string;
  question_id: string;
  attempt_number: number;
  understanding_level: "Strong" | "Developing" | "Needs Practice";
  is_correct: boolean;
  feedback: string;
  identified_misconception: string | null;
  diagnostic_followup_question: string;
  progressive_hint: string | null;
  concept_explanation: string | null;
  recommended_challenge: string | null;
  xp_awarded: number;
}

export interface LearningAnalytics {
  user_id: string;
  display_name: string;
  preferred_language: string;
  knowledge_level: string;
  xp: number;
  completed_videos: number;
  total_videos: number;
  completed_modules: number;
  total_modules: number;
  notes_generated_count: number;
  question_attempts: number;
  correct_responses: number;
  incorrect_responses: number;
  independent_application_score: number | null;
  course_completion_percent: number;
  topics_requiring_revision: string[];
  learning_objectives_achieved: string[];
  concept_mastery_profile: Array<{
    concept: string;
    status: "Strong" | "Developing" | "Needs practice" | "Needs assessment";
    accuracy_rate: number | null;
    attempts: number;
    recommendation: string;
  }>;
  mistake_history: Array<{
    id: string;
    topic: string;
    concept_tag: string;
    misconception: string;
    correction_status: string;
  }>;
  next_recommendations: Array<{
    type: string;
    title: string;
    reason: string;
  }>;
  saved_courses: Array<{
    id: string;
    subject: string;
    topic: string;
    language: string;
    knowledge_level: string;
    discovery_mode: string;
    completed_videos: number;
    total_videos: number;
    created_at: string;
  }>;
}

export interface ClassroomStatus {
  status: string;
  youtube_api_configured: boolean;
  llm_provider: string;
  licensed_transcript_configured: boolean;
  mode: "live" | "demo";
}
