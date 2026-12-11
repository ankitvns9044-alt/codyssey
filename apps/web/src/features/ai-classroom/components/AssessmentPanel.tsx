import React, { useState } from "react";
import { Brain, CheckCircle2, HelpCircle, Lightbulb, RefreshCw, Send, Sparkles } from "lucide-react";
import type { Assessment, AssessmentEvaluation } from "../types/classroom";

interface AssessmentPanelProps {
  assessment: Assessment | null;
  loading: boolean;
  onGenerateAssessment: (force?: boolean) => Promise<void>;
  onEvaluateAnswer: (payload: {
    assessment_id: string;
    question_id: string;
    response: string;
    attempt_number: number;
    request_hint_level: number;
  }) => Promise<AssessmentEvaluation>;
  onSeekTo: (seconds: number) => void;
}

function tsToSeconds(ts: string | null): number {
  if (!ts) return 0;
  const parts = ts.split(":").map(Number);
  if (parts.length === 2 && !parts.some(Number.isNaN)) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  return 0;
}

export const AssessmentPanel: React.FC<AssessmentPanelProps> = ({
  assessment,
  loading,
  onGenerateAssessment,
  onEvaluateAnswer,
  onSeekTo,
}) => {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [attempts, setAttempts] = useState<Record<string, number>>({});
  const [hintLevels, setHintLevels] = useState<Record<string, number>>({});
  const [evaluations, setEvaluations] = useState<Record<string, AssessmentEvaluation>>({});
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);

  const handleSubmit = async (qId: string) => {
    if (!assessment) return;
    const text = (answers[qId] || "").trim();
    if (!text) return;
    const nextAttempt = (attempts[qId] || 0) + 1;
    setEvaluatingId(qId);
    try {
      const res = await onEvaluateAnswer({
        assessment_id: assessment.id,
        question_id: qId,
        response: text,
        attempt_number: nextAttempt,
        request_hint_level: hintLevels[qId] || 0,
      });
      setAttempts((prev) => ({ ...prev, [qId]: nextAttempt }));
      setEvaluations((prev) => ({ ...prev, [qId]: res }));
    } finally {
      setEvaluatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center space-y-2">
        <Brain className="w-8 h-8 mx-auto animate-pulse text-[#D95D39]" />
        <p className="text-sm font-bold text-[#5B5B7A]">
          Crafting 5 concept, prediction &amp; problem-solving questions...
        </p>
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="p-6 bg-[#FFFDF9] border-[2.5px] border-[#1A1A2E] rounded-2xl text-center space-y-3">
        <Brain className="w-9 h-9 mx-auto text-[#D95D39]" />
        <h3 className="text-lg font-extrabold">Understanding Check (Socratic Mode)</h3>
        <p className="text-xs text-[#5B5B7A] max-w-md mx-auto">
          No passive multiple-choice spoilers! Attempt conceptual, application, reasoning, output
          prediction, and problem-solving questions grounded in this lesson.
        </p>
        <button
          type="button"
          onClick={() => onGenerateAssessment(false)}
          className="codyssey-btn px-5 py-2.5 bg-[#FFE66D] font-extrabold text-sm cursor-pointer"
        >
          Start Understanding Check
        </button>
      </div>
    );
  }

  const categoryColors: Record<string, string> = {
    Conceptual: "bg-[#FFE66D]",
    Application: "bg-[#C8F7DC]",
    Reasoning: "bg-[#E4D9FF]",
    Prediction: "bg-[#FFB5A7]",
    "Problem-Solving": "bg-[#BDE0FE]",
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-extrabold uppercase tracking-wide">
            5-Stage Thinking Check ({assessment.difficulty})
          </h3>
          <p className="text-[11px] text-[#5B5B7A]">
            Answers are evaluated for reasoning — concepts unlock after your attempt.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEvaluations({});
            setAttempts({});
            onGenerateAssessment(true);
          }}
          className="codyssey-btn px-3 py-1.5 bg-white text-xs font-bold flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          New Questions
        </button>
      </div>

      <div className="space-y-4 max-h-[630px] overflow-y-auto pr-1">
        {assessment.questions.map((q, idx) => {
          const ev = evaluations[q.id];
          const hintStep = hintLevels[q.id] || 0;
          const badgeColor = categoryColors[q.category] || "bg-[#FFE66D]";

          return (
            <div
              key={q.id}
              className="p-4 bg-white border-[2.5px] border-[#1A1A2E] rounded-2xl shadow-[3px_3px_0px_#1A1A2E] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 text-[11px] font-extrabold border border-[#1A1A2E] rounded-md ${badgeColor}`}>
                    Q{idx + 1} • {q.category}
                  </span>
                  <span className="text-[11px] font-bold text-[#5B5B7A]">{q.concept_tag}</span>
                </div>
                {q.timestamp_ref && (
                  <button
                    type="button"
                    onClick={() => onSeekTo(tsToSeconds(q.timestamp_ref))}
                    className="text-[11px] font-mono-code font-bold px-2 py-0.5 bg-[#FFF6E5] border border-[#1A1A2E] rounded cursor-pointer"
                  >
                    ▶ {q.timestamp_ref}
                  </button>
                )}
              </div>

              <p className="text-sm font-bold leading-relaxed">{q.prompt}</p>

              {q.code_snippet && (
                <pre className="p-3 bg-[#1A1A2E] text-white rounded-xl text-xs font-mono-code overflow-x-auto">
                  <code>{q.code_snippet}</code>
                </pre>
              )}

              {/* Progressive pre-submit hint button */}
              {q.hints.length > 0 && hintStep > 0 && (
                <div className="p-2.5 bg-[#FFF8B8] border-2 border-[#1A1A2E] rounded-xl text-xs">
                  <strong>Hint {hintStep}:</strong> {q.hints[Math.min(hintStep - 1, q.hints.length - 1)]}
                </div>
              )}

              <textarea
                rows={3}
                value={answers[q.id] || ""}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                placeholder="Explain your reasoning or write your code solution here..."
                className="w-full p-2.5 text-xs bg-[#FFFDF9] border-2 border-[#1A1A2E] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FFE66D]"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={hintStep >= q.hints.length}
                  onClick={() =>
                    setHintLevels((prev) => ({ ...prev, [q.id]: Math.min(q.hints.length, (prev[q.id] || 0) + 1) }))
                  }
                  className="px-3 py-1.5 text-xs font-bold bg-[#FFF6E5] border-2 border-[#1A1A2E] rounded-lg inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {hintStep === 0 ? "Need a Hint?" : `Next Hint (${hintStep}/${q.hints.length})`}
                </button>

                <button
                  type="button"
                  disabled={evaluatingId === q.id || !(answers[q.id] || "").trim()}
                  onClick={() => handleSubmit(q.id)}
                  className="codyssey-btn px-4 py-1.5 bg-[#FFE66D] text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {evaluatingId === q.id ? "Evaluating..." : ev ? "Re-submit Reasoning" : "Submit Answer"}
                </button>
              </div>

              {/* Socratic Evaluation Result */}
              {ev && (
                <div
                  className={`p-3.5 rounded-xl border-2 border-[#1A1A2E] space-y-2 text-xs ${
                    ev.understanding_level === "Strong"
                      ? "bg-[#C8F7DC]/60"
                      : ev.understanding_level === "Developing"
                      ? "bg-[#FFE66D]/50"
                      : "bg-[#FFB5A7]/45"
                  }`}
                >
                  <div className="flex items-center justify-between font-extrabold">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Understanding: {ev.understanding_level}
                    </span>
                    <span className="px-2 py-0.5 bg-white border border-[#1A1A2E] rounded">
                      +{ev.xp_awarded} XP
                    </span>
                  </div>

                  <p className="font-medium text-[#1A1A2E]">{ev.feedback}</p>

                  {ev.identified_misconception && (
                    <div className="p-2 bg-white/80 border border-[#1A1A2E] rounded-lg">
                      <strong>Misconception Spotted:</strong> {ev.identified_misconception}
                    </div>
                  )}

                  {ev.progressive_hint && (
                    <div className="p-2 bg-[#FFF8B8] border border-[#1A1A2E] rounded-lg flex items-start gap-1.5">
                      <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <strong>Coaching Hint:</strong> {ev.progressive_hint}
                      </div>
                    </div>
                  )}

                  {ev.concept_explanation && (
                    <div className="p-2.5 bg-white border border-[#1A1A2E] rounded-lg">
                      <strong>Concept Explanation (Unlocked Post-Attempt):</strong>{" "}
                      {ev.concept_explanation}
                    </div>
                  )}

                  <div className="p-2 bg-[#E4D9FF]/65 border border-[#1A1A2E] rounded-lg flex items-start gap-1.5">
                    <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <strong>Diagnostic Follow-Up:</strong> {ev.diagnostic_followup_question}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
