import { BrandLogo } from '../../components/ui/BrandLogo'
import './index.css'
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Brain,
  CheckCircle2,
  FileText,
  ArrowLeft,
  Layers,
  Sparkles,
} from "lucide-react";
import { classroomApi } from "./api/classroomApi";
import { AnalyticsDashboard } from "./components/AnalyticsDashboard";
import { AssessmentPanel } from "./components/AssessmentPanel";
import { ClassroomEntrance } from "./components/ClassroomEntrance";
import { CourseOverview } from "./components/CourseOverview";
import { HandwrittenNotesPanel } from "./components/HandwrittenNotesPanel";
import { TranscriptPanel } from "./components/TranscriptPanel";
import { YouTubePlayerPanel } from "./components/YouTubePlayerPanel";
import type {
  Assessment,
  ClassroomStatus,
  Course,
  LearningAnalytics,
  StudyNotes,
  Transcript,
  UserAnnotation,
  VideoResource,
} from "./types/classroom";

const STUDENT_ID_KEY = "codyssey_classroom_student_id";
const LAST_COURSE_KEY = "codyssey_classroom_last_course_id";

function getOrCreateStudentId(): string {
  const existing = localStorage.getItem(STUDENT_ID_KEY);
  if (existing) return existing;
  const fresh = "student-" + Math.random().toString(36).slice(2, 10);
  localStorage.setItem(STUDENT_ID_KEY, fresh);
  return fresh;
}

type ViewScreen = "entrance" | "course" | "lesson" | "analytics";
type RightTab = "notes" | "transcript" | "assessment";

export function App() {
  const [userId] = useState<string>(getOrCreateStudentId);
  const [screen, setScreen] = useState<ViewScreen>("entrance");
  const [status, setStatus] = useState<ClassroomStatus | null>(null);
  const [analytics, setAnalytics] = useState<LearningAnalytics | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

  const [rightTab, setRightTab] = useState<RightTab>("notes");
  const [transcript, setTranscript] = useState<Transcript | null>(null);
  const [transcriptLoading, setTranscriptLoading] = useState(false);

  const [detailLevel, setDetailLevel] = useState<"quick" | "detailed" | "exam_revision">("detailed");
  const [notes, setNotes] = useState<StudyNotes | null>(null);
  const [notesLoading, setNotesLoading] = useState(false);

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [assessmentLoading, setAssessmentLoading] = useState(false);

  const [isGeneratingCourse, setIsGeneratingCourse] = useState(false);
  const [seekRequest, setSeekRequest] = useState<{ seconds: number; nonce: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const refreshAnalytics = useCallback(async () => {
    try {
      const data = await classroomApi.getProgress(userId);
      setAnalytics(data);
    } catch {
      // backend might be starting up
    }
  }, [userId]);

  useEffect(() => {
    classroomApi
      .getStatus()
      .then(setStatus)
      .catch(() => setStatus(null));
    refreshAnalytics();

    const savedCourseId = localStorage.getItem(LAST_COURSE_KEY);
    if (savedCourseId) {
      classroomApi
        .getCourse(savedCourseId)
        .then((c) => setCourse(c))
        .catch(() => localStorage.removeItem(LAST_COURSE_KEY));
    }
  }, [refreshAnalytics]);

  const flatVideos = useMemo(
    () => (course ? course.modules.flatMap((m) => m.videos) : []),
    [course]
  );

  const activeVideoIndex = useMemo(
    () => flatVideos.findIndex((v) => v.id === activeVideoId),
    [flatVideos, activeVideoId]
  );

  const activeVideo: VideoResource | null =
    flatVideos[activeVideoIndex] ?? null;

  // Load transcript + cached notes when entering a lesson
  const loadLessonResources = useCallback(
    async (vid: VideoResource, level: "quick" | "detailed" | "exam_revision") => {
      setErrorBanner(null);
      setTranscriptLoading(true);
      setNotes(null);
      setAssessment(null);

      try {
        const tr = await classroomApi.getTranscript(vid.id);
        setTranscript(tr);

        if (tr.transcript_status === "available") {
          setNotesLoading(true);
          try {
            const generated = await classroomApi.generateNotes({
              video_id: vid.id,
              user_id: userId,
              detail_level: level,
              force_regenerate: false,
            });
            setNotes(generated);
          } finally {
            setNotesLoading(false);
          }
        }
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : "Failed to load lesson resources.");
      } finally {
        setTranscriptLoading(false);
      }
    },
    [userId]
  );

  const handleOpenLesson = async (vid: VideoResource) => {
    setActiveVideoId(vid.id);
    setScreen("lesson");
    setRightTab("notes");
    await loadLessonResources(vid, detailLevel);
  };

  const handleGenerateCourse = async (form: {
    subject: string;
    topic: string;
    preferred_language: string;
    knowledge_level: "Beginner" | "Intermediate" | "Advanced";
    learning_objective: string;
    available_time_minutes: number;
  }) => {
    setErrorBanner(null);
    setIsGeneratingCourse(true);
    try {
      const created = await classroomApi.generateCourse({
        user_id: userId,
        display_name: "Codyssey Explorer",
        ...form,
      });
      setCourse(created);
      localStorage.setItem(LAST_COURSE_KEY, created.id);
      setScreen("course");
      showToast(`Course created: ${created.modules.length} personalised modules!`);
      refreshAnalytics();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Course generation failed.");
    } finally {
      setIsGeneratingCourse(false);
    }
  };

  const handleRegenerateCourse = async () => {
    if (!course) return;
    setIsGeneratingCourse(true);
    try {
      const created = await classroomApi.generateCourse({
        user_id: userId,
        display_name: "Codyssey Explorer",
        subject: course.subject,
        topic: course.topic,
        preferred_language: course.language,
        knowledge_level: course.knowledge_level,
        learning_objective: course.learning_objective,
        available_time_minutes: course.available_time_minutes,
        regenerate: true,
      });
      setCourse(created);
      localStorage.setItem(LAST_COURSE_KEY, created.id);
      showToast("Course regenerated with fresh sequencing!");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to regenerate course.");
    } finally {
      setIsGeneratingCourse(false);
    }
  };

  const handleReplaceVideo = async (videoId: string, replacementYoutubeId: string) => {
    if (!course) return;
    try {
      const updated = await classroomApi.replaceCourseVideo(
        course.id,
        videoId,
        replacementYoutubeId
      );
      setCourse(updated);
      showToast("Lesson video updated!");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to replace video.");
    }
  };

  const handleOpenSavedCourse = async (courseId: string) => {
    try {
      const loaded = await classroomApi.getCourse(courseId);
      setCourse(loaded);
      localStorage.setItem(LAST_COURSE_KEY, loaded.id);
      setScreen("course");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Could not open saved course.");
    }
  };

  const handleProgressSync = async (
    position: number,
    watchedDelta: number,
    completed = false
  ) => {
    if (!activeVideo) return;
    try {
      const res = await classroomApi.updateProgress({
        user_id: userId,
        video_id: activeVideo.id,
        last_position: position,
        watched_seconds: activeVideo.watched_seconds + watchedDelta,
        completion_status: completed ? "completed" : "in_progress",
      });
      if (res.xp_awarded > 0) {
        showToast(`Lesson Completed! +${res.xp_awarded} XP`);
      }
      if (course) {
        const refreshed = await classroomApi.getCourse(course.id);
        setCourse(refreshed);
      }
      refreshAnalytics();
    } catch {
      // silent background sync
    }
  };

  const handleToggleVideoComplete = async (vid: VideoResource) => {
    const nextStatus = vid.completion_status === "completed" ? "in_progress" : "completed";
    try {
      const res = await classroomApi.updateProgress({
        user_id: userId,
        video_id: vid.id,
        last_position: vid.last_position,
        watched_seconds: vid.watched_seconds,
        completion_status: nextStatus,
      });
      if (res.xp_awarded > 0) showToast(`+${res.xp_awarded} XP Earned!`);
      if (course) {
        const refreshed = await classroomApi.getCourse(course.id);
        setCourse(refreshed);
      }
      refreshAnalytics();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to update progress.");
    }
  };

  const handleGenerateNotes = async (force = false) => {
    if (!activeVideo) return;
    setNotesLoading(true);
    setErrorBanner(null);
    try {
      const res = await classroomApi.generateNotes({
        video_id: activeVideo.id,
        user_id: userId,
        detail_level: detailLevel,
        force_regenerate: force,
      });
      setNotes(res);
      refreshAnalytics();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Could not generate notes.");
    } finally {
      setNotesLoading(false);
    }
  };

  const handleChangeDetailLevel = async (level: "quick" | "detailed" | "exam_revision") => {
    setDetailLevel(level);
    if (!activeVideo) return;
    setNotesLoading(true);
    try {
      const gen = await classroomApi.generateNotes({
        video_id: activeVideo.id,
        user_id: userId,
        detail_level: level,
        force_regenerate: false,
      });
      setNotes(gen);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Could not load notes for level.");
    } finally {
      setNotesLoading(false);
    }
  };

  const handleSaveNoteEdits = async (patch: {
    structured_content?: StudyNotes["structured_content"];
    user_annotations?: UserAnnotation[];
    bookmarks?: string[];
    highlights?: Array<{ id: string; text: string; color: string }>;
  }) => {
    if (!activeVideo) return;
    const updated = await classroomApi.updateNotes(activeVideo.id, {
      user_id: userId,
      detail_level: detailLevel,
      ...patch,
    });
    setNotes(updated);
    showToast("Notebook edits saved!");
  };

  const handleGenerateAssessment = async (force = false) => {
    if (!activeVideo) return;
    setAssessmentLoading(true);
    try {
      const res = await classroomApi.generateAssessment({
        video_id: activeVideo.id,
        user_id: userId,
        difficulty: course?.knowledge_level || "Beginner",
        force_regenerate: force,
      });
      setAssessment(res);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Could not generate assessment.");
    } finally {
      setAssessmentLoading(false);
    }
  };

  const handleSubmitTranscript = async (
    rawText: string,
    sourceType: "user_provided" | "creator_provided"
  ) => {
    if (!activeVideo) return;
    const tr = await classroomApi.processTranscript({
      video_id: activeVideo.id,
      user_id: userId,
      raw_transcript: rawText,
      source_type: sourceType,
      language: activeVideo.detected_spoken_language,
    });
    setTranscript(tr);
    showToast("Transcript processed! Generating grounded notes...");
    const generated = await classroomApi.generateNotes({
      video_id: activeVideo.id,
      user_id: userId,
      detail_level: detailLevel,
      force_regenerate: true,
    });
    setNotes(generated);
    setRightTab("notes");
  };

  const handleUploadTranscriptFile = async (file: File) => {
    if (!activeVideo) return;
    const tr = await classroomApi.uploadTranscriptFile(
      activeVideo.id,
      file,
      activeVideo.detected_spoken_language
    );
    setTranscript(tr);
    showToast("Transcript file uploaded! Generating grounded notes...");
    const generated = await classroomApi.generateNotes({
      video_id: activeVideo.id,
      user_id: userId,
      detail_level: detailLevel,
      force_regenerate: true,
    });
    setNotes(generated);
    setRightTab("notes");
  };

  const handleSeekTo = (seconds: number) => {
    setSeekRequest({ seconds, nonce: Date.now() });
  };

  return (
    <div className="classroom-studio min-h-screen flex flex-col">
      {/* Top CODYSSEY Navigation Bar */}
      <header className="classroom-topbar sticky top-0 z-30 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setScreen("entrance")}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <BrandLogo />
            <div className="text-left">
              <div className="font-pixel text-sm font-bold tracking-tight leading-none">CODYSSEY</div>
              <div className="text-[11px] font-extrabold text-[#D95D39]">AI CLASSROOM</div>
            </div>
          </button>

          <nav className="flex flex-wrap items-center gap-2" aria-label="AI Classroom">
            <a href="/dashboard" className="inline-flex items-center gap-1 rounded-xl border border-[#d9c9bc] bg-white px-3 py-1.5 text-xs font-bold"><ArrowLeft size={14} /> Dashboard</a>
            <button
              type="button"
              onClick={() => setScreen("entrance")}
              className={`px-3 py-1.5 text-xs font-extrabold rounded-xl border-2 border-[#1A1A2E] cursor-pointer ${
                screen === "entrance" ? "bg-[#FFE66D]" : "bg-white hover:bg-[#FFF6E5]"
              }`}
            >
              Lobby
            </button>

            {course && (
              <button
                type="button"
                onClick={() => setScreen("course")}
                className={`px-3 py-1.5 text-xs font-extrabold rounded-xl border-2 border-[#1A1A2E] inline-flex items-center gap-1 cursor-pointer ${
                  screen === "course" ? "bg-[#C8F7DC]" : "bg-white hover:bg-[#FFF6E5]"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Course Map
              </button>
            )}

            {activeVideo && (
              <button
                type="button"
                onClick={() => setScreen("lesson")}
                className={`px-3 py-1.5 text-xs font-extrabold rounded-xl border-2 border-[#1A1A2E] inline-flex items-center gap-1 cursor-pointer ${
                  screen === "lesson" ? "bg-[#E4D9FF]" : "bg-white hover:bg-[#FFF6E5]"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Classroom
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                refreshAnalytics();
                setScreen("analytics");
              }}
              className={`px-3 py-1.5 text-xs font-extrabold rounded-xl border-2 border-[#1A1A2E] inline-flex items-center gap-1 cursor-pointer ${
                screen === "analytics" ? "bg-[#FFB5A7]" : "bg-white hover:bg-[#FFF6E5]"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Mastery
            </button>

            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-[#FFE66D] border-2 border-[#1A1A2E] rounded-xl font-pixel text-xs">
              <Sparkles className="w-3.5 h-3.5" />
              {analytics?.xp ?? 0} XP
            </div>
          </nav>
        </div>
      </header>

      {/* Error & Toast Banners */}
      {errorBanner && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-4 no-print">
          <div className="p-3 bg-[#FFB5A7] border-2 border-[#1A1A2E] rounded-xl text-xs font-bold flex justify-between items-center">
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="px-2 py-0.5 bg-white border border-[#1A1A2E] rounded"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 bg-[#C8F7DC] border-[2.5px] border-[#1A1A2E] rounded-xl shadow-[4px_4px_0px_#1A1A2E] font-extrabold text-xs animate-classroom-enter no-print">
          {toast}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 pb-10">
        {screen === "entrance" && (
          <ClassroomEntrance
            userId={userId}
            status={status}
            analytics={analytics}
            isGenerating={isGeneratingCourse}
            onGenerateCourse={handleGenerateCourse}
            onOpenSavedCourse={handleOpenSavedCourse}
          />
        )}

        {screen === "course" && course && (
          <CourseOverview
            course={course}
            isRegenerating={isGeneratingCourse}
            onSelectLesson={handleOpenLesson}
            onRegenerateCourse={handleRegenerateCourse}
            onReplaceVideo={handleReplaceVideo}
            onToggleComplete={handleToggleVideoComplete}
            onBackToEntrance={() => setScreen("entrance")}
          />
        )}

        {screen === "lesson" && course && activeVideo && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5 animate-classroom-enter">
            {/* Breadcrumb Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 no-print">
              <div className="flex items-center gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setScreen("course")}
                  className="px-3 py-1 bg-white border-2 border-[#1A1A2E] rounded-lg hover:bg-[#FFE66D] cursor-pointer"
                >
                  ← Course Map
                </button>
                <span className="text-[#5B5B7A]">{course.topic}</span>
                <span>/</span>
                <span className="font-extrabold">
                  Lesson {activeVideoIndex + 1} of {flatVideos.length}
                </span>
              </div>
            </div>

            {/* Split Learning Workspace: Left Video Player | Right 3 Tabs */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-6 space-y-5 no-print">
                <YouTubePlayerPanel
                  video={activeVideo}
                  seekToRequest={seekRequest}
                  hasPrev={activeVideoIndex > 0}
                  hasNext={activeVideoIndex < flatVideos.length - 1}
                  onPrev={() => {
                    const previous = flatVideos[activeVideoIndex - 1];
                    if (previous) void handleOpenLesson(previous);
                  }}
                  onNext={() => {
                    const next = flatVideos[activeVideoIndex + 1];
                    if (next) void handleOpenLesson(next);
                  }}
                  onProgressSync={handleProgressSync}
                  onMarkComplete={() => handleToggleVideoComplete(activeVideo)}
                />

                {/* Course Module Strip Below Player */}
                <div className="codyssey-card p-4 bg-[#FFFDF9] space-y-3">
                  <h3 className="text-sm font-extrabold uppercase tracking-wide">
                    Course Module Navigation
                  </h3>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {course.modules.map((mod) => (
                      <div key={mod.id} className="space-y-1">
                        <div className="text-xs font-extrabold text-[#5B5B7A]">{mod.title}</div>
                        {mod.videos.map((v) => {
                          const isCurrent = v.id === activeVideo.id;
                          const done = v.completion_status === "completed";
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => handleOpenLesson(v)}
                              className={`w-full text-left p-2.5 rounded-xl border-2 border-[#1A1A2E] text-xs flex items-center justify-between gap-2 cursor-pointer transition ${
                                isCurrent
                                  ? "bg-[#FFE66D] font-extrabold shadow-[2px_2px_0px_#1A1A2E]"
                                  : "bg-white hover:bg-[#FFF6E5] font-semibold"
                              }`}
                            >
                              <span className="truncate">{v.title}</span>
                              <span className="shrink-0 flex items-center gap-1">
                                <span className="text-[10px] px-1.5 py-0.5 bg-[#FFF6E5] border border-[#1A1A2E] rounded">
                                  {v.detected_spoken_language}
                                </span>
                                {done && <CheckCircle2 className="w-4 h-4 text-[#1D6F42]" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right 3-Tab Studio: AI NOTES | TRANSCRIPT | UNDERSTANDING CHECK */}
              <div className="lg:col-span-6 codyssey-card p-4 sm:p-5 bg-[#FFFDF9] space-y-4">
                <div className="grid grid-cols-3 gap-2 no-print">
                  <button
                    type="button"
                    onClick={() => setRightTab("notes")}
                    className={`py-2.5 px-2 rounded-xl border-2 border-[#1A1A2E] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                      rightTab === "notes"
                        ? "bg-[#FFE66D] shadow-[2px_2px_0px_#1A1A2E]"
                        : "bg-white hover:bg-[#FFF9EE]"
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    AI NOTES
                  </button>
                  <button
                    type="button"
                    onClick={() => setRightTab("transcript")}
                    className={`py-2.5 px-2 rounded-xl border-2 border-[#1A1A2E] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                      rightTab === "transcript"
                        ? "bg-[#C8F7DC] shadow-[2px_2px_0px_#1A1A2E]"
                        : "bg-white hover:bg-[#FFF9EE]"
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    TRANSCRIPT
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRightTab("assessment");
                      if (!assessment && !assessmentLoading) handleGenerateAssessment(false);
                    }}
                    className={`py-2.5 px-2 rounded-xl border-2 border-[#1A1A2E] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                      rightTab === "assessment"
                        ? "bg-[#E4D9FF] shadow-[2px_2px_0px_#1A1A2E]"
                        : "bg-white hover:bg-[#FFF9EE]"
                    }`}
                  >
                    <Brain className="w-4 h-4" />
                    UNDERSTANDING CHECK
                  </button>
                </div>

                {rightTab === "notes" && (
                  <HandwrittenNotesPanel
                    notes={notes}
                    loading={notesLoading}
                    detailLevel={detailLevel}
                    transcriptAvailable={transcript?.transcript_status === "available"}
                    onChangeDetailLevel={handleChangeDetailLevel}
                    onGenerateNotes={handleGenerateNotes}
                    onSaveEdits={handleSaveNoteEdits}
                    onSeekTo={handleSeekTo}
                    onGoToTranscriptTab={() => setRightTab("transcript")}
                  />
                )}

                {rightTab === "transcript" && (
                  <TranscriptPanel
                    transcript={transcript}
                    loading={transcriptLoading}
                    onSeekTo={handleSeekTo}
                    onSubmitPastedTranscript={handleSubmitTranscript}
                    onUploadTranscriptFile={handleUploadTranscriptFile}
                  />
                )}

                {rightTab === "assessment" && (
                  <AssessmentPanel
                    assessment={assessment}
                    loading={assessmentLoading}
                    onGenerateAssessment={handleGenerateAssessment}
                    onEvaluateAnswer={async (payload) => {
                      const ev = await classroomApi.evaluateAssessment({
                        user_id: userId,
                        ...payload,
                      });
                      refreshAnalytics();
                      return ev;
                    }}
                    onSeekTo={handleSeekTo}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {screen === "analytics" && (
          <AnalyticsDashboard
            analytics={analytics}
            onOpenCourse={handleOpenSavedCourse}
            onClearData={async () => {
              await classroomApi.clearProgress(userId);
              localStorage.removeItem(LAST_COURSE_KEY);
              setCourse(null);
              setActiveVideoId(null);
              await refreshAnalytics();
              showToast("Saved learning data cleared.");
              setScreen("entrance");
            }}
            onBackToClassroom={() => setScreen(course ? "course" : "entrance")}
          />
        )}
      </main>
    </div>
  );
}

export default App;
