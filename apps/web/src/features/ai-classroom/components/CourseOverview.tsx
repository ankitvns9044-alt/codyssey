import React, { useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Languages,
  MessageSquare,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  ArrowLeftRight,
} from "lucide-react";
import type { Course, VideoResource } from "../types/classroom";

interface CourseOverviewProps {
  course: Course;
  isRegenerating: boolean;
  onSelectLesson: (video: VideoResource) => void;
  onRegenerateCourse: () => Promise<void>;
  onReplaceVideo: (videoId: string, replacementYoutubeId: string) => Promise<void>;
  onToggleComplete: (video: VideoResource) => Promise<void>;
  onBackToEntrance: () => void;
}

export const CourseOverview: React.FC<CourseOverviewProps> = ({
  course,
  isRegenerating,
  onSelectLesson,
  onRegenerateCourse,
  onReplaceVideo,
  onToggleComplete,
  onBackToEntrance,
}) => {
  const [swappingVideoId, setSwappingVideoId] = useState<string | null>(null);

  const allVideos = course.modules.flatMap((m) => m.videos);
  const completedCount = allVideos.filter((v) => v.completion_status === "completed").length;
  const pct = allVideos.length ? Math.round((completedCount / allVideos.length) * 100) : 0;

  const langRec = course.language_recommendation || {};
  const prefRec = langRec.preferred_language_video;
  const engRec = langRec.english_alternative_video;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-classroom-enter">
      {/* Header Card */}
      <div className="codyssey-card p-6 bg-gradient-to-r from-[#FFFDF9] to-[#FFF3DF] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackToEntrance}
              className="px-3 py-1 text-xs font-bold bg-white border-2 border-[#1A1A2E] rounded-lg hover:bg-[#FFE66D]"
            >
              ← Classroom Lobby
            </button>
            <span className="px-3 py-1 text-xs font-bold bg-[#C8F7DC] border-2 border-[#1A1A2E] rounded-lg">
              {course.subject}
            </span>
            <span className="px-3 py-1 text-xs font-bold bg-[#E4D9FF] border-2 border-[#1A1A2E] rounded-lg">
              {course.language} • {course.knowledge_level}
            </span>
            <span
              className={`px-3 py-1 text-xs font-bold border-2 border-[#1A1A2E] rounded-lg ${
                course.discovery_mode === "live_api" ? "bg-[#C8F7DC]" : "bg-[#FFE66D]"
              }`}
            >
              {course.discovery_mode === "live_api" ? "Live YouTube API v3" : "Demo Mode Dataset"}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold">{course.topic}</h1>
          <p className="text-sm text-[#3D3D5C] max-w-3xl">{course.personalisation_summary}</p>

          {course.prerequisites.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#5B5B7A]">
                Prerequisites:
              </span>
              {course.prerequisites.map((pre) => (
                <span
                  key={pre}
                  className="text-xs font-semibold px-2.5 py-0.5 bg-white border-2 border-[#1A1A2E] rounded-full"
                >
                  {pre}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 min-w-[230px]">
          <div className="codyssey-card-sm p-3 w-full bg-white">
            <div className="flex justify-between text-xs font-bold mb-1">
              <span>Course Progress</span>
              <span>
                {completedCount}/{allVideos.length} Lessons ({pct}%)
              </span>
            </div>
            <div className="w-full h-3 bg-[#F0E6D8] border-2 border-[#1A1A2E] rounded-full overflow-hidden">
              <div className="h-full bg-[#52C48D] transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <button
            type="button"
            disabled={isRegenerating}
            onClick={onRegenerateCourse}
            className="codyssey-btn px-4 py-2 bg-white hover:bg-[#FFE66D] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isRegenerating ? "animate-spin" : ""}`} />
            {isRegenerating ? "Regenerating..." : "Regenerate Course"}
          </button>
        </div>
      </div>

      {/* Language-First Recommendation Comparison */}
      {(prefRec || engRec) && (
        <section className="codyssey-card p-5 bg-[#FFFDF9] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Languages className="w-5 h-5 text-[#D95D39]" />
              Language-First Video Discovery Summary
            </h2>
            {course.discovery_mode === "demo" && (
              <span className="text-xs font-bold px-2.5 py-1 bg-[#FFE66D] border-2 border-[#1A1A2E] rounded-lg">
                Demo Mode: Configure YOUTUBE_API_KEY in backend/.env for live YouTube search
              </span>
            )}
          </div>

          {langRec.explanation && (
            <p className="text-sm font-medium bg-[#FFF6E5] p-3 rounded-xl border-2 border-[#1A1A2E]">
              {langRec.explanation}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {prefRec && (
              <div className="p-4 rounded-2xl border-[2.5px] border-[#1A1A2E] bg-[#C8F7DC]/40 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 text-xs font-extrabold bg-[#C8F7DC] border-2 border-[#1A1A2E] rounded-md">
                    {langRec.primary_label || `Best ${course.language} Explanation`}
                  </span>
                  <span className="font-mono-code text-xs font-bold">
                    Score: {prefRec.quality_breakdown?.overall_score}/100
                  </span>
                </div>
                <h3 className="font-extrabold text-base">{prefRec.title}</h3>
                <p className="text-xs text-[#3D3D5C]">
                  {prefRec.channel_name} • {prefRec.duration} • Spoken:{" "}
                  <strong>{prefRec.detected_spoken_language}</strong> ({prefRec.language_detection_source})
                </p>
                <p className="text-xs text-[#2D2D44]">{prefRec.relevance_reason}</p>
              </div>
            )}

            {engRec && (
              <div className="p-4 rounded-2xl border-[2.5px] border-[#1A1A2E] bg-[#E4D9FF]/40 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 text-xs font-extrabold bg-[#E4D9FF] border-2 border-[#1A1A2E] rounded-md">
                    {langRec.alternative_label || "Best English Explanation"}
                  </span>
                  <span className="font-mono-code text-xs font-bold">
                    Score: {engRec.quality_breakdown?.overall_score}/100
                  </span>
                </div>
                <h3 className="font-extrabold text-base">{engRec.title}</h3>
                <p className="text-xs text-[#3D3D5C]">
                  {engRec.channel_name} • {engRec.duration} • Spoken:{" "}
                  <strong>{engRec.detected_spoken_language}</strong> ({engRec.language_detection_source})
                </p>
                <p className="text-xs text-[#2D2D44]">{engRec.relevance_reason}</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Course Modules Progression */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#D95D39]" />
          Personalised Learning Modules
        </h2>

        <div className="space-y-4">
          {course.modules.map((mod) => (
            <div key={mod.id} className="codyssey-card p-5 bg-white space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b-2 border-dashed border-[#E5D4C0] pb-3">
                <div>
                  <h3 className="text-lg font-extrabold">{mod.title}</h3>
                  <p className="text-sm text-[#4A4A68]">{mod.description}</p>
                </div>
                <div className="text-xs font-bold bg-[#FFF6E5] px-3 py-1.5 rounded-xl border-2 border-[#1A1A2E] max-w-sm">
                  Objective: {mod.learning_objective}
                </div>
              </div>

              <div className="space-y-3">
                {mod.videos.map((vid) => {
                  const qb = vid.quality_breakdown || {};
                  const ci = vid.comment_insights || {};
                  const isDone = vid.completion_status === "completed";
                  const showSwap = swappingVideoId === vid.id;

                  return (
                    <div
                      key={vid.id}
                      className="p-4 rounded-2xl border-[2.5px] border-[#1A1A2E] bg-[#FFFDF9] space-y-3"
                    >
                      <div className="flex flex-col md:flex-row gap-4 items-start">
                        <div className="relative w-full md:w-52 shrink-0 rounded-xl overflow-hidden border-2 border-[#1A1A2E]">
                          <img
                            src={vid.thumbnail_url || `https://i.ytimg.com/vi/${vid.youtube_video_id}/hqdefault.jpg`}
                            alt={vid.title}
                            className="w-full h-32 object-cover"
                          />
                          <span className="absolute bottom-2 right-2 px-2 py-0.5 text-[11px] font-mono-code font-bold bg-[#1A1A2E] text-white rounded">
                            {vid.duration}
                          </span>
                          {vid.is_demo && (
                            <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-bold bg-[#FFE66D] border border-[#1A1A2E] rounded">
                              DEMO REF
                            </span>
                          )}
                        </div>

                        <div className="flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 text-[11px] font-extrabold bg-[#FFE66D] border border-[#1A1A2E] rounded-md">
                              {vid.detected_spoken_language}
                            </span>
                            {qb.overall_score !== undefined && (
                              <span className="px-2.5 py-0.5 text-[11px] font-bold bg-[#E4D9FF] border border-[#1A1A2E] rounded-md">
                                Heuristic Rank: {qb.overall_score}/100
                              </span>
                            )}
                            {isDone && (
                              <span className="px-2.5 py-0.5 text-[11px] font-bold bg-[#C8F7DC] border border-[#1A1A2E] rounded-md inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                              </span>
                            )}
                          </div>

                          <h4 className="text-base sm:text-lg font-extrabold">{vid.title}</h4>
                          <p className="text-xs font-semibold text-[#5B5B7A]">
                            Channel: {vid.channel_name} • Detection: {vid.language_detection_source}
                          </p>
                          <p className="text-xs text-[#2D2D44]">{vid.relevance_reason}</p>

                          {/* Quality Breakdown Pills */}
                          {qb.topic_relevance !== undefined && (
                            <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                              <span className="px-2 py-0.5 bg-white border border-[#1A1A2E] rounded">
                                Relevance: {qb.topic_relevance}
                              </span>
                              <span className="px-2 py-0.5 bg-white border border-[#1A1A2E] rounded">
                                Coverage: {qb.conceptual_coverage}
                              </span>
                              <span className="px-2 py-0.5 bg-white border border-[#1A1A2E] rounded">
                                Clarity: {qb.educational_clarity}
                              </span>
                              <span className="px-2 py-0.5 bg-white border border-[#1A1A2E] rounded">
                                Freshness: {qb.freshness}
                              </span>
                            </div>
                          )}

                          {/* Comment Intelligence Signal */}
                          {ci.summary && (
                            <div className="p-2.5 bg-[#FFF6E5] rounded-xl border border-[#1A1A2E] text-xs flex items-start gap-2">
                              {ci.comments_disabled ? (
                                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#D95D39]" />
                              ) : (
                                <MessageSquare className="w-4 h-4 shrink-0 mt-0.5 text-[#1A1A2E]" />
                              )}
                              <div>
                                <span className="font-bold">Viewer Signal: </span>
                                {ci.summary}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-row md:flex-col gap-2 w-full md:w-44 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSelectLesson(vid)}
                            className="codyssey-btn flex-1 bg-[#FFE66D] hover:bg-[#FFD93D] py-2.5 px-3 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Play className="w-4 h-4 fill-current" />
                            Enter Lesson
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleComplete(vid)}
                            className={`codyssey-btn flex-1 py-2 px-3 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer ${
                              isDone ? "bg-[#C8F7DC]" : "bg-white hover:bg-[#E8FFF1]"
                            }`}
                          >
                            <Award className="w-3.5 h-3.5" />
                            {isDone ? "Completed (+50 XP)" : "Mark Complete"}
                          </button>

                          {vid.alternative_videos && vid.alternative_videos.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setSwappingVideoId(showSwap ? null : vid.id)}
                              className="codyssey-btn flex-1 bg-white hover:bg-[#E4D9FF] py-2 px-3 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                              Replace Video
                            </button>
                          )}
                        </div>
                      </div>

                      {showSwap && vid.alternative_videos && (
                        <div className="p-3 bg-[#F6F2FF] border-2 border-[#1A1A2E] rounded-xl space-y-2">
                          <div className="text-xs font-extrabold">
                            Choose an alternative video for this module:
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {vid.alternative_videos.map((alt) => (
                              <button
                                key={alt.youtube_video_id}
                                type="button"
                                onClick={async () => {
                                  await onReplaceVideo(vid.id, alt.youtube_video_id);
                                  setSwappingVideoId(null);
                                }}
                                className="text-left p-2.5 bg-white hover:bg-[#FFE66D] border-2 border-[#1A1A2E] rounded-xl transition cursor-pointer"
                              >
                                <div className="flex justify-between text-[11px] font-bold">
                                  <span>{alt.detected_spoken_language}</span>
                                  <span>Score: {alt.overall_score}/100</span>
                                </div>
                                <div className="font-bold text-xs mt-0.5 line-clamp-1">{alt.title}</div>
                                <div className="text-[11px] text-[#5B5B7A]">
                                  {alt.channel_name} • {alt.duration}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
