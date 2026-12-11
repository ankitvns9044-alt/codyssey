import React, { useEffect, useState } from "react";
import {
  Atom,
  BookOpen,
  Brain,
  Clock,
  Code2,
  Cpu,
  Database,
  Globe2,
  GraduationCap,
  Layers,
  Search,
  Sparkles,
  Target,
  Terminal,
} from "lucide-react";
import type { ClassroomStatus, LearningAnalytics, VideoSearchResponse } from "../types/classroom";
import { classroomApi } from "../api/classroomApi";
import { PixelSparkBadge, VoxelClassroomScene } from "./VoxelClassroomArt";

interface ClassroomEntranceProps {
  userId: string;
  status: ClassroomStatus | null;
  analytics: LearningAnalytics | null;
  isGenerating: boolean;
  onGenerateCourse: (form: {
    subject: string;
    topic: string;
    preferred_language: string;
    knowledge_level: "Beginner" | "Intermediate" | "Advanced";
    learning_objective: string;
    available_time_minutes: number;
  }) => Promise<void>;
  onOpenSavedCourse: (courseId: string) => void;
}

const SUBJECT_ROOMS = [
  { name: "Programming", icon: Code2, color: "bg-[#FFE66D]", sampleTopic: "Python Decorators" },
  { name: "Data Structures and Algorithms", icon: Layers, color: "bg-[#C8F7DC]", sampleTopic: "Dynamic Programming" },
  { name: "Mathematics", icon: BookOpen, color: "bg-[#E4D9FF]", sampleTopic: "Linear Algebra Eigenvalues" },
  { name: "Artificial Intelligence", icon: Brain, color: "bg-[#FFB5A7]", sampleTopic: "Transformer Attention" },
  { name: "Machine Learning", icon: Sparkles, color: "bg-[#FFE66D]", sampleTopic: "Gradient Descent" },
  { name: "Computer Science Fundamentals", icon: Terminal, color: "bg-[#C8F7DC]", sampleTopic: "Computer Networks TCP/IP" },
  { name: "Database Management", icon: Database, color: "bg-[#E4D9FF]", sampleTopic: "SQL Indexing & B-Trees" },
  { name: "Operating Systems", icon: Cpu, color: "bg-[#FFB5A7]", sampleTopic: "Process Deadlocks" },
  { name: "Physics", icon: Atom, color: "bg-[#FFE66D]", sampleTopic: "Quantum Superposition" },
  { name: "Other subjects", icon: Globe2, color: "bg-[#C8F7DC]", sampleTopic: "Macroeconomics" },
];

const LANGUAGES = ["Hindi", "English", "Hinglish", "Tamil", "Telugu", "Spanish"];
const LEVELS: Array<"Beginner" | "Intermediate" | "Advanced"> = ["Beginner", "Intermediate", "Advanced"];
const OBJECTIVES = [
  "Understand concepts and implement them independently",
  "Build strong conceptual intuition from scratch",
  "Prepare for coding interviews or exams",
  "Apply quickly in a real-world project",
];
const TIME_OPTIONS = [
  { label: "45 mins (Sprint)", value: 45 },
  { label: "60 mins (Focused)", value: 60 },
  { label: "120 mins (Recommended)", value: 120 },
  { label: "180 mins (Deep Mastery)", value: 180 },
];

export const ClassroomEntrance: React.FC<ClassroomEntranceProps> = ({
  status,
  analytics,
  isGenerating,
  onGenerateCourse,
  onOpenSavedCourse,
}) => {
  const [subject, setSubject] = useState("Programming");
  const [topic, setTopic] = useState("Python Decorators");
  const [preferredLanguage, setPreferredLanguage] = useState("Hindi");
  const [knowledgeLevel, setKnowledgeLevel] = useState<"Beginner" | "Intermediate" | "Advanced">("Beginner");
  const [learningObjective, setLearningObjective] = useState<string>(OBJECTIVES[0] ?? "Understand core concepts");
  const [availableTime, setAvailableTime] = useState(120);

  const [previewSearch, setPreviewSearch] = useState<VideoSearchResponse | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Debounced background preview when student types a topic
  useEffect(() => {
    const trimmed = topic.trim();
    if (trimmed.length < 3) {
      setPreviewSearch(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setPreviewLoading(true);
        const res = await classroomApi.searchVideos(trimmed, preferredLanguage, subject);
        setPreviewSearch(res);
      } catch {
        setPreviewSearch(null);
      } finally {
        setPreviewLoading(false);
      }
    }, 550);
    return () => clearTimeout(timer);
  }, [topic, preferredLanguage, subject]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    await onGenerateCourse({
      subject,
      topic: topic.trim(),
      preferred_language: preferredLanguage,
      knowledge_level: knowledgeLevel,
      learning_objective: learningObjective,
      available_time_minutes: availableTime,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 animate-classroom-enter space-y-6">
      {/* Hero Banner */}
      <section className="codyssey-card p-6 sm:p-8 bg-gradient-to-br from-[#FFFDF9] via-[#FFF6E5] to-[#FFEBD6] relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="classroom-lobby-art lg:col-span-5" aria-hidden="true">
            <VoxelClassroomScene className="w-full max-w-[325px]" />
          </div>
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <PixelSparkBadge label="CODYSSEY AI CLASSROOM" color="bg-[#FFE66D]" />
              <PixelSparkBadge
                label={status ? (status.mode === "live" ? "Live YouTube discovery" : "Demo discovery") : "Classroom service status pending"}
                color={status?.mode === "live" ? "bg-[#C8F7DC]" : "bg-[#E4D9FF]"}
              />
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1A1A2E] leading-tight">
              Welcome to Your{" "}
              <span className="highlighter-yellow inline-block">AI Classroom</span>
            </h1>

            <p className="text-base sm:text-lg text-[#3D3D5C] font-medium max-w-2xl">
              Choose what you want to learn. We&apos;ll create your personalised learning journey —
              curating top educational videos in your language, crafting handwritten notebook notes,
              and challenging your understanding step by step.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              {["Python Decorators", "Closures in Python", "Dynamic Programming", "SQL Indexing"].map(
                (chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setTopic(chip);
                      if (chip.includes("SQL")) setSubject("Database Management");
                      else if (chip.includes("Dynamic")) setSubject("Data Structures and Algorithms");
                      else setSubject("Programming");
                    }}
                    className={`px-3 py-1.5 text-xs font-bold rounded-full border-2 border-[#1A1A2E] transition ${
                      topic === chip ? "bg-[#1A1A2E] text-[#FFE66D]" : "bg-white hover:bg-[#FFF0CC]"
                    }`}
                  >
                    Try: {chip}
                  </button>
                )
              )}
            </div>
          </div>


        </div>
      </section>

      {/* Subject-Based Room Navigation */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <GraduationCap className="w-5 h-5" />
            Choose Your Subject Room
          </h2>
          <span className="text-xs font-semibold text-[#5B5B7A]">
            Click a room to tailor curriculum &amp; prerequisites
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {SUBJECT_ROOMS.map((room) => {
            const Icon = room.icon;
            const active = subject === room.name;
            return (
              <button
                key={room.name}
                type="button"
                onClick={() => {
                  setSubject(room.name);
                  if (!topic.trim()) setTopic(room.sampleTopic);
                }}
                className={`text-left p-3.5 rounded-2xl border-[2.5px] border-[#1A1A2E] transition-all ${
                  active
                    ? `${room.color} shadow-[4px_4px_0px_#1A1A2E] -translate-y-0.5`
                    : "bg-white hover:bg-[#FFF9EE] shadow-[2px_2px_0px_#1A1A2E]"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="p-2 bg-white border-2 border-[#1A1A2E] rounded-lg">
                    <Icon className="w-4 h-4 text-[#1A1A2E]" />
                  </div>
                  {active && (
                    <span className="font-pixel text-[10px] px-1.5 py-0.5 bg-[#1A1A2E] text-white rounded">
                      ACTIVE
                    </span>
                  )}
                </div>
                <div className="font-bold text-sm leading-snug">{room.name}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Configuration Panel + Live Discovery Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-8 codyssey-card p-6 space-y-5">
          <div className="flex items-center justify-between border-b-2 border-dashed border-[#E5D4C0] pb-3">
            <div>
              <h2 className="text-xl font-extrabold">Design Your Personalised Course</h2>
              <p className="text-xs text-[#5B5B7A]">
                Sensible defaults are pre-loaded — adjust anything or jump straight in.
              </p>
            </div>
            <span className="font-hand text-2xl font-bold text-[#D95D39]">Step 1</span>
          </div>

          {/* Search Topic */}
          <div className="space-y-1.5">
            <label className="block text-sm font-bold" htmlFor="topic-input">
              What topic do you want to master?
            </label>
            <div className="relative">
              <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B5B7A]" />
              <input
                id="topic-input"
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Python Decorators, Recursion, Neural Networks..."
                className="w-full pl-11 pr-4 py-3 bg-white border-[2.5px] border-[#1A1A2E] rounded-xl font-semibold focus:outline-none focus:ring-4 focus:ring-[#FFE66D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Language Selector */}
            <div className="space-y-1.5">
              <label className="block text-sm font-bold" htmlFor="lang-select">
                Preferred Learning Language
              </label>
              <select
                id="lang-select"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full px-3.5 py-3 bg-white border-[2.5px] border-[#1A1A2E] rounded-xl font-semibold focus:outline-none focus:ring-4 focus:ring-[#C8F7DC]"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang} (Prioritised)
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[#5B5B7A]">
                We search {preferredLanguage} + English in parallel and keep {preferredLanguage} primary.
              </p>
            </div>

            {/* Knowledge Level Selector */}
            <div className="space-y-1.5">
              <span className="block text-sm font-bold">Current Knowledge Level</span>
              <div className="grid grid-cols-3 gap-2">
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setKnowledgeLevel(lvl)}
                    className={`py-2.5 px-2 rounded-xl border-2 border-[#1A1A2E] text-xs font-extrabold transition ${
                      knowledgeLevel === lvl
                        ? "bg-[#E4D9FF] shadow-[2px_2px_0px_#1A1A2E]"
                        : "bg-white hover:bg-[#F8F5FF]"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Learning Objective */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-sm font-bold" htmlFor="objective-select">
                <Target className="w-4 h-4" />
                Learning Goal
              </label>
              <select
                id="objective-select"
                value={learningObjective}
                onChange={(e) => setLearningObjective(e.target.value)}
                className="w-full px-3.5 py-3 bg-white border-[2.5px] border-[#1A1A2E] rounded-xl font-semibold text-sm focus:outline-none focus:ring-4 focus:ring-[#FFE66D]"
              >
                {OBJECTIVES.map((obj) => (
                  <option key={obj} value={obj}>
                    {obj}
                  </option>
                ))}
              </select>
            </div>

            {/* Available Time */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-sm font-bold" htmlFor="time-select">
                <Clock className="w-4 h-4" />
                Available Study Time
              </label>
              <select
                id="time-select"
                value={availableTime}
                onChange={(e) => setAvailableTime(Number(e.target.value))}
                className="w-full px-3.5 py-3 bg-white border-[2.5px] border-[#1A1A2E] rounded-xl font-semibold text-sm focus:outline-none focus:ring-4 focus:ring-[#FFE66D]"
              >
                {TIME_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isGenerating || !topic.trim()}
            className="w-full codyssey-btn bg-[#FFE66D] hover:bg-[#FFD93D] py-4 px-6 font-extrabold text-base sm:text-lg flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="w-5 h-5" />
            {isGenerating ? "Researching Videos & Crafting Your Course..." : "Generate My Course"}
          </button>
        </form>

        {/* Right Column: Live Discovery Preview & Returning Student Saved Courses */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="codyssey-card p-5 bg-[#FFFDF9] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm uppercase tracking-wide flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#D95D39]" />
                Discovery Radar
              </h3>
              {previewLoading && (
                <span className="text-[11px] font-bold text-[#5B5B7A] animate-pulse">Scanning...</span>
              )}
            </div>

            {previewSearch ? (
              <div className="space-y-3 text-xs">
                <div
                  className={`p-2.5 rounded-xl border-2 border-[#1A1A2E] ${
                    previewSearch.discovery_mode === "live_api" ? "bg-[#C8F7DC]" : "bg-[#E4D9FF]"
                  }`}
                >
                  <span className="font-bold block">
                    {previewSearch.discovery_mode === "live_api" ? "Live YouTube API v3" : "Demo Mode Preview"}
                  </span>
                  <span className="text-[#2D2D44]">{previewSearch.mode_notice}</span>
                </div>

                {previewSearch.recommendation_summary.preferred_language_video && (
                  <div className="p-3 bg-white border-2 border-[#1A1A2E] rounded-xl space-y-1">
                    <span className="font-bold text-[#1A1A2E] bg-[#FFE66D] px-2 py-0.5 rounded border border-[#1A1A2E]">
                      {previewSearch.recommendation_summary.primary_label}
                    </span>
                    <p className="font-bold text-sm pt-1">
                      {previewSearch.recommendation_summary.preferred_language_video.title}
                    </p>
                    <p className="text-[#5B5B7A]">
                      {previewSearch.recommendation_summary.preferred_language_video.channel_name} •{" "}
                      {previewSearch.recommendation_summary.preferred_language_video.duration}
                    </p>
                  </div>
                )}

                {previewSearch.recommendation_summary.english_alternative_video && (
                  <div className="p-3 bg-white border-2 border-[#1A1A2E] rounded-xl space-y-1">
                    <span className="font-bold text-[#1A1A2E] bg-[#C8F7DC] px-2 py-0.5 rounded border border-[#1A1A2E]">
                      {previewSearch.recommendation_summary.alternative_label}
                    </span>
                    <p className="font-bold text-sm pt-1">
                      {previewSearch.recommendation_summary.english_alternative_video.title}
                    </p>
                    <p className="text-[#5B5B7A]">
                      {previewSearch.recommendation_summary.english_alternative_video.channel_name} •{" "}
                      {previewSearch.recommendation_summary.english_alternative_video.duration}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#5B5B7A]">
                Type any topic to preview dual-language video discovery ({preferredLanguage} + English).
              </p>
            )}
          </div>

          {analytics && analytics.saved_courses.length > 0 && (
            <div className="codyssey-card p-5 bg-[#FFFDF9] space-y-3">
              <h3 className="font-extrabold text-sm uppercase tracking-wide">Resume Saved Courses</h3>
              <div className="space-y-2">
                {analytics.saved_courses.slice(0, 4).map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => onOpenSavedCourse(sc.id)}
                    className="w-full text-left p-3 bg-white hover:bg-[#FFF5DC] border-2 border-[#1A1A2E] rounded-xl transition flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-sm">{sc.topic}</div>
                      <div className="text-[11px] text-[#5B5B7A]">
                        {sc.language} • {sc.knowledge_level} • {sc.completed_videos}/{sc.total_videos} done
                      </div>
                    </div>
                    <span className="text-xs font-extrabold px-2 py-1 bg-[#FFE66D] border border-[#1A1A2E] rounded-lg">
                      Open
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
