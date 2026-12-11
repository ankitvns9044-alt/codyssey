import React from "react";
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  FileText,
  Target,
  Trash2,
  TrendingUp,
} from "lucide-react";
import type { LearningAnalytics } from "../types/classroom";

interface AnalyticsDashboardProps {
  analytics: LearningAnalytics | null;
  onOpenCourse: (courseId: string) => void;
  onClearData: () => Promise<void>;
  onBackToClassroom: () => void;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  analytics,
  onOpenCourse,
  onClearData,
  onBackToClassroom,
}) => {
  if (!analytics) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10 text-center font-bold">
        Loading your learning mastery profile...
      </div>
    );
  }

  const statusBadge = (status: string) => {
    switch (status) {
      case "Strong":
        return "bg-[#C8F7DC] text-[#1A1A2E]";
      case "Developing":
        return "bg-[#FFE66D] text-[#1A1A2E]";
      case "Needs practice":
        return "bg-[#FFB5A7] text-[#1A1A2E]";
      default:
        return "bg-[#E4D9FF] text-[#1A1A2E]";
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-classroom-enter">
      {/* Header */}
      <div className="codyssey-card p-6 bg-gradient-to-r from-[#FFFDF9] to-[#E4D9FF]/45 flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToClassroom}
            className="px-3 py-1 text-xs font-bold bg-white border-2 border-[#1A1A2E] rounded-lg hover:bg-[#FFE66D] mb-2"
          >
            ← Back to Classroom
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            Learning Analytics &amp; Concept Mastery Profile
          </h1>
          <p className="text-sm text-[#3D3D5C]">
            Mastery is measured by assessment reasoning and independent application — never by passive video watching alone.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="codyssey-card-sm px-4 py-2.5 bg-[#FFE66D] text-center">
            <div className="font-pixel text-xs">TOTAL XP</div>
            <div className="text-2xl font-extrabold">{analytics.xp}</div>
          </div>

          <button
            type="button"
            onClick={async () => {
              if (window.confirm("Clear all saved courses, notes, and assessment history for this profile?")) {
                await onClearData();
              }
            }}
            className="codyssey-btn px-3.5 py-2.5 bg-white hover:bg-[#FFB5A7] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Manage / Clear Data
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="codyssey-card p-4 bg-white space-y-1">
          <div className="text-xs font-bold text-[#5B5B7A] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#52C48D]" />
            Lessons &amp; Modules
          </div>
          <div className="text-2xl font-extrabold">
            {analytics.completed_videos}/{analytics.total_videos}
          </div>
          <div className="text-xs text-[#5B5B7A]">
            {analytics.completed_modules}/{analytics.total_modules} modules completed ({analytics.course_completion_percent}%)
          </div>
        </div>

        <div className="codyssey-card p-4 bg-white space-y-1">
          <div className="text-xs font-bold text-[#5B5B7A] flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-[#D95D39]" />
            Handwritten Notebooks
          </div>
          <div className="text-2xl font-extrabold">{analytics.notes_generated_count}</div>
          <div className="text-xs text-[#5B5B7A]">Generated &amp; saved study notes</div>
        </div>

        <div className="codyssey-card p-4 bg-white space-y-1">
          <div className="text-xs font-bold text-[#5B5B7A] flex items-center gap-1.5">
            <Target className="w-4 h-4 text-[#7C5DFA]" />
            Question Attempts
          </div>
          <div className="text-2xl font-extrabold">{analytics.question_attempts}</div>
          <div className="text-xs text-[#5B5B7A]">
            {analytics.correct_responses} strong • {analytics.incorrect_responses} need practice
          </div>
        </div>

        <div className="codyssey-card p-4 bg-white space-y-1">
          <div className="text-xs font-bold text-[#5B5B7A] flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#1A1A2E]" />
            Independent Application
          </div>
          <div className="text-2xl font-extrabold">
            {analytics.independent_application_score !== null
              ? `${analytics.independent_application_score}%`
              : "Pending"}
          </div>
          <div className="text-xs text-[#5B5B7A]">Application, prediction &amp; coding checks</div>
        </div>
      </div>

      {/* Concept Mastery Profile & Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 codyssey-card p-5 bg-white space-y-4">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <Award className="w-5 h-5 text-[#D95D39]" />
            Concept Mastery Profile
          </h2>

          {analytics.concept_mastery_profile.length === 0 ? (
            <p className="text-sm text-[#5B5B7A]">
              Generate a course and attempt Understanding Checks to build your Concept Mastery Profile.
            </p>
          ) : (
            <div className="space-y-2.5">
              {analytics.concept_mastery_profile.map((item) => (
                <div
                  key={item.concept}
                  className="p-3.5 bg-[#FFFDF9] border-2 border-[#1A1A2E] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="font-extrabold text-sm">{item.concept}</div>
                    <div className="text-xs text-[#5B5B7A]">{item.recommendation}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.accuracy_rate !== null && (
                      <span className="text-xs font-mono-code font-bold">
                        {item.accuracy_rate}% ({item.attempts})
                      </span>
                    )}
                    <span
                      className={`px-3 py-1 text-xs font-extrabold border-2 border-[#1A1A2E] rounded-lg ${statusBadge(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 space-y-5">
          {/* What to Revise Next */}
          <div className="codyssey-card p-5 bg-[#FFFDF9] space-y-3">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#7C5DFA]" />
              Recommended Next Steps
            </h2>
            {analytics.next_recommendations.length === 0 ? (
              <p className="text-xs text-[#5B5B7A]">
                Start a lesson or complete an assessment to receive personalised revision guidance.
              </p>
            ) : (
              <div className="space-y-2">
                {analytics.next_recommendations.map((rec, i) => (
                  <div key={i} className="p-3 bg-white border-2 border-[#1A1A2E] rounded-xl text-xs space-y-0.5">
                    <div className="font-extrabold">{rec.title}</div>
                    <div className="text-[#5B5B7A]">{rec.reason}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mistake History */}
          <div className="codyssey-card p-5 bg-white space-y-3">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#D95D39]" />
              Misconception &amp; Revision Tracker
            </h2>
            {analytics.mistake_history.length === 0 ? (
              <p className="text-xs text-[#5B5B7A]">No unresolved misconceptions logged yet.</p>
            ) : (
              <div className="space-y-2">
                {analytics.mistake_history.map((m) => (
                  <div key={m.id} className="p-2.5 bg-[#FFB5A7]/25 border-2 border-[#1A1A2E] rounded-xl text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{m.concept_tag}</span>
                      <span className="uppercase text-[10px] px-1.5 py-0.5 bg-white border border-[#1A1A2E] rounded">
                        {m.correction_status}
                      </span>
                    </div>
                    <p className="text-[#3D3D5C] mt-0.5">{m.misconception}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Saved Courses */}
      {analytics.saved_courses.length > 0 && (
        <section className="codyssey-card p-5 bg-white space-y-3">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Your Saved AI Classroom Courses
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {analytics.saved_courses.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onOpenCourse(c.id)}
                className="text-left p-4 bg-[#FFFDF9] hover:bg-[#FFE66D]/40 border-2 border-[#1A1A2E] rounded-2xl transition space-y-1 cursor-pointer"
              >
                <div className="text-[11px] font-bold uppercase text-[#5B5B7A]">
                  {c.subject} • {c.language}
                </div>
                <div className="font-extrabold text-base">{c.topic}</div>
                <div className="text-xs font-semibold">
                  {c.completed_videos}/{c.total_videos} lessons completed
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
