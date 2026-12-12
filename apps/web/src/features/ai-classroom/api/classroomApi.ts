import type {
  Assessment,
  AssessmentEvaluation,
  ClassroomStatus,
  Course,
  LearningAnalytics,
  StudyNotes,
  Transcript,
  UserAnnotation,
  VideoSearchResponse,
} from "../types/classroom";

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
const BASE =
  env?.VITE_CLASSROOM_API_BASE_URL ||
  (env?.VITE_API_BASE_URL ? `${env.VITE_API_BASE_URL.replace(/\/api\/v1\/?$/, "")}/api/classroom` : "/api/classroom")

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, init);
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      // ignore json parse failure
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const classroomApi = {
  getStatus: () => apiFetch<ClassroomStatus>("/status"),

  searchVideos: (topic: string, preferredLanguage: string, subject: string) => {
    const params = new URLSearchParams({
      topic,
      preferred_language: preferredLanguage,
      subject,
    });
    return apiFetch<VideoSearchResponse>(`/videos/search?${params.toString()}`);
  },

  generateCourse: (payload: {
    user_id: string;
    display_name: string;
    subject: string;
    topic: string;
    preferred_language: string;
    knowledge_level: "Beginner" | "Intermediate" | "Advanced";
    learning_objective: string;
    available_time_minutes: number;
    regenerate?: boolean;
  }) =>
    apiFetch<Course>("/course/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  getCourse: (courseId: string) => apiFetch<Course>(`/course/${courseId}`),

  replaceCourseVideo: (courseId: string, videoId: string, replacementYoutubeVideoId: string) =>
    apiFetch<Course>("/course/replace-video", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        course_id: courseId,
        video_id: videoId,
        replacement_youtube_video_id: replacementYoutubeVideoId,
      }),
    }),

  getTranscript: (videoId: string) => apiFetch<Transcript>(`/transcript/${videoId}`),

  processTranscript: (payload: {
    video_id: string;
    user_id: string;
    raw_transcript: string;
    source_type: "user_provided" | "creator_provided";
    language?: string;
  }) =>
    apiFetch<Transcript>("/transcript/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  uploadTranscriptFile: (videoId: string, file: File, language?: string) => {
    const fd = new FormData();
    fd.append("video_id", videoId);
    fd.append("file", file);
    if (language) fd.append("language", language);
    return apiFetch<Transcript>("/transcript/upload", {
      method: "POST",
      body: fd,
    });
  },

  generateNotes: (payload: {
    video_id: string;
    user_id: string;
    detail_level: "quick" | "detailed" | "exam_revision";
    force_regenerate?: boolean;
  }) =>
    apiFetch<StudyNotes>("/notes/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  getNotes: (videoId: string, userId: string, detailLevel: "quick" | "detailed" | "exam_revision") =>
    apiFetch<StudyNotes>(
      `/notes/${videoId}?user_id=${encodeURIComponent(userId)}&detail_level=${detailLevel}`
    ),

  updateNotes: (
    videoId: string,
    payload: {
      user_id: string;
      detail_level: "quick" | "detailed" | "exam_revision";
      structured_content?: StudyNotes["structured_content"];
      user_annotations?: UserAnnotation[];
      bookmarks?: string[];
      highlights?: Array<{ id: string; text: string; color: string }>;
    }
  ) =>
    apiFetch<StudyNotes>(`/notes/${videoId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  generateAssessment: (payload: {
    video_id: string;
    user_id: string;
    difficulty?: "Beginner" | "Intermediate" | "Advanced";
    force_regenerate?: boolean;
  }) =>
    apiFetch<Assessment>("/assessment/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  evaluateAssessment: (payload: {
    user_id: string;
    assessment_id: string;
    question_id: string;
    response: string;
    attempt_number: number;
    request_hint_level: number;
  }) =>
    apiFetch<AssessmentEvaluation>("/assessment/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  getProgress: (userId: string) =>
    apiFetch<LearningAnalytics>(`/progress?user_id=${encodeURIComponent(userId)}`),

  updateProgress: (payload: {
    user_id: string;
    video_id: string;
    last_position: number;
    watched_seconds: number;
    completion_status?: "not_started" | "in_progress" | "completed";
  }) =>
    apiFetch<{
      video_id: string;
      completion_status: string;
      xp_awarded: number;
      total_xp: number;
    }>("/progress/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  clearProgress: (userId: string) =>
    apiFetch<{ cleared: boolean }>(`/progress?user_id=${encodeURIComponent(userId)}`, {
      method: "DELETE",
    }),
};
