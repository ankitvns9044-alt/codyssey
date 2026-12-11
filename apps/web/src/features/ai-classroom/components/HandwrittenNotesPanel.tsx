import React, { useEffect, useId, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  Check,
  Copy,
  Edit3,
  Highlighter,
  Lightbulb,
  Printer,
  RefreshCw,
  Save,
  Sparkles,
  StickyNote,
} from "lucide-react";
import type { StudyNotes, UserAnnotation } from "../types/classroom";

const loadDiagramRenderer = (() => {
  let renderer: Promise<typeof import("mermaid").default> | undefined;
  return () => renderer ??= import("mermaid").then(({ default: mermaid }) => {
    mermaid.initialize({
      securityLevel: "strict",
      startOnLoad: false,
      theme: "base",
      themeVariables: {
        primaryColor: "#FFE66D",
        primaryTextColor: "#1A1A2E",
        primaryBorderColor: "#1A1A2E",
        lineColor: "#1A1A2E",
        secondaryColor: "#C8F7DC",
        tertiaryColor: "#E4D9FF",
      },
    });
    return mermaid;
  });
})();

const MermaidDiagram: React.FC<{ code: string }> = ({ code }) => {
  const uid = useId().replace(/:/g, "");
  const [svg, setSvg] = useState<string>("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    loadDiagramRenderer().then((mermaid) => mermaid.render(`mermaid-${uid}`, code))
      .then((res) => {
        if (active) setSvg(res.svg);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [code, uid]);

  if (failed || !svg) {
    return (
      <pre className="p-3 bg-[#FFF9EE] border-2 border-dashed border-[#1A1A2E] rounded-xl text-xs font-mono-code overflow-x-auto">
        {code}
      </pre>
    );
  }
  return (
    <div
      className="p-3 bg-white border-2 border-[#1A1A2E] rounded-xl overflow-x-auto flex justify-center"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
};

interface HandwrittenNotesPanelProps {
  notes: StudyNotes | null;
  loading: boolean;
  detailLevel: "quick" | "detailed" | "exam_revision";
  transcriptAvailable: boolean;
  onChangeDetailLevel: (level: "quick" | "detailed" | "exam_revision") => void;
  onGenerateNotes: (force?: boolean) => Promise<void>;
  onSaveEdits: (patch: {
    structured_content?: StudyNotes["structured_content"];
    user_annotations?: UserAnnotation[];
    bookmarks?: string[];
    highlights?: Array<{ id: string; text: string; color: string }>;
  }) => Promise<void>;
  onSeekTo: (seconds: number) => void;
  onGoToTranscriptTab: () => void;
}

function tsToSeconds(ts: string): number {
  const parts = ts.split(":").map(Number);
  if (parts.length === 2 && !parts.some(Number.isNaN)) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  if (parts.length === 3 && !parts.some(Number.isNaN)) return (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0);
  return 0;
}

export const HandwrittenNotesPanel: React.FC<HandwrittenNotesPanelProps> = ({
  notes,
  loading,
  detailLevel,
  transcriptAvailable,
  onChangeDetailLevel,
  onGenerateNotes,
  onSaveEdits,
  onSeekTo,
  onGoToTranscriptTab,
}) => {
  const [editMode, setEditMode] = useState(false);
  const [draftObjective, setDraftObjective] = useState("");
  const [draftPoints, setDraftPoints] = useState("");
  const [newStickyText, setNewStickyText] = useState("");
  const [newStickySection, setNewStickySection] = useState("Concept Explanation");
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (notes?.structured_content) {
      setDraftObjective(notes.structured_content.learning_objective || "");
      setDraftPoints((notes.structured_content.important_points || []).join("\n"));
    }
  }, [notes]);

  const handleToggleBookmark = async (sectionKey: string) => {
    if (!notes) return;
    const current = notes.bookmarks || [];
    const next = current.includes(sectionKey)
      ? current.filter((b) => b !== sectionKey)
      : [...current, sectionKey];
    await onSaveEdits({ bookmarks: next });
  };

  const handleHighlightSelection = async () => {
    if (!notes) return;
    const selected = window.getSelection()?.toString().trim();
    const textToHighlight = selected || notes.structured_content.learning_objective;
    if (!textToHighlight) return;
    const next = [
      ...(notes.highlights || []),
      { id: `hl-${Date.now()}`, text: textToHighlight.slice(0, 180), color: "yellow" },
    ];
    await onSaveEdits({ highlights: next });
  };

  const handleAddStickyNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes || !newStickyText.trim()) return;
    const next = [
      ...(notes.user_annotations || []),
      { id: `sticky-${Date.now()}`, section: newStickySection, note: newStickyText.trim() },
    ];
    await onSaveEdits({ user_annotations: next });
    setNewStickyText("");
  };

  const handleSaveInlineEdits = async () => {
    if (!notes) return;
    setSaving(true);
    try {
      const updatedContent = {
        ...notes.structured_content,
        learning_objective: draftObjective,
        important_points: draftPoints
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
      };
      await onSaveEdits({ structured_content: updatedContent });
      setEditMode(false);
    } finally {
      setSaving(false);
    }
  };

  const handleCopyMarkdown = () => {
    if (!notes) return;
    const sc = notes.structured_content;
    const md = [
      `# ${sc.topic_title}`,
      `**Learning Objective:** ${sc.learning_objective}`,
      "",
      "## Concept Explanations",
      ...sc.concept_explanation.map((c) => `### ${c.title} (${c.timestamp_ref})\n${c.explanation}`),
      "",
      "## Important Definitions",
      ...sc.important_definitions.map((d) => `- **${d.term}** (${d.timestamp_ref}): ${d.definition}`),
      "",
      "## Code Examples",
      ...sc.code_examples.map((ex) => `### ${ex.title}\n\`\`\`${ex.language}\n${ex.code}\n\`\`\`\n${ex.walkthrough}`),
      "",
      "## Common Mistakes",
      ...sc.common_mistakes.map((m) => `- **Mistake:** ${m.mistake}\n  - **Fix:** ${m.fix}`),
      "",
      "## Quick Revision",
      ...sc.quick_revision.summary_bullets.map((b) => `- ${b}`),
    ].join("\n");
    navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const detailTabs: Array<{ id: "quick" | "detailed" | "exam_revision"; label: string }> = [
    { id: "quick", label: "Quick Notes" },
    { id: "detailed", label: "Detailed Notes" },
    { id: "exam_revision", label: "Exam Revision" },
  ];

  return (
    <div className="space-y-4">
      {/* Detail Level + Student Notebook Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex flex-wrap gap-1.5">
          {detailTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeDetailLevel(t.id)}
              className={`px-3 py-1.5 text-xs font-extrabold rounded-xl border-2 border-[#1A1A2E] cursor-pointer transition ${
                detailLevel === t.id
                  ? "bg-[#FFE66D] shadow-[2px_2px_0px_#1A1A2E]"
                  : "bg-white hover:bg-[#FFF9EE]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {notes && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleHighlightSelection}
              title="Select any text in your notes and click to highlight"
              className="px-2.5 py-1.5 text-xs font-bold bg-[#FFF6A3] border-2 border-[#1A1A2E] rounded-lg inline-flex items-center gap-1 cursor-pointer"
            >
              <Highlighter className="w-3.5 h-3.5" />
              Highlight
            </button>
            <button
              type="button"
              onClick={() => setEditMode(!editMode)}
              className={`px-2.5 py-1.5 text-xs font-bold border-2 border-[#1A1A2E] rounded-lg inline-flex items-center gap-1 cursor-pointer ${
                editMode ? "bg-[#C8F7DC]" : "bg-white"
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              {editMode ? "Cancel Edit" : "Edit"}
            </button>
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="px-2.5 py-1.5 text-xs font-bold bg-white border-2 border-[#1A1A2E] rounded-lg inline-flex items-center gap-1 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-2.5 py-1.5 text-xs font-bold bg-white border-2 border-[#1A1A2E] rounded-lg inline-flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => onGenerateNotes(true)}
              className="px-2.5 py-1.5 text-xs font-bold bg-[#E4D9FF] border-2 border-[#1A1A2E] rounded-lg inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Regenerate
            </button>
          </div>
        )}
      </div>

      {/* Empty / Unavailable Transcript State */}
      {!notes && !loading && (
        <div className="p-6 bg-[#FFFDF9] border-[2.5px] border-[#1A1A2E] rounded-2xl text-center space-y-3">
          {transcriptAvailable ? (
            <>
              <Sparkles className="w-8 h-8 mx-auto text-[#D95D39]" />
              <h3 className="font-hand text-3xl font-bold">Ready to Craft Your Notebook!</h3>
              <p className="text-xs text-[#5B5B7A] max-w-md mx-auto">
                We&apos;ll transform the verified lesson transcript into handwritten-style notes with
                code walkthroughs, diagrams, common mistakes, and clickable video timestamps.
              </p>
              <button
                type="button"
                onClick={() => onGenerateNotes(false)}
                className="codyssey-btn px-5 py-2.5 bg-[#FFE66D] font-extrabold text-sm cursor-pointer"
              >
                Generate {detailLevel.replace("_", " ").toUpperCase()} Notebook
              </button>
            </>
          ) : (
            <>
              <AlertCircle className="w-8 h-8 mx-auto text-[#D95D39]" />
              <h3 className="font-hand text-3xl font-bold">Transcript Needed First</h3>
              <p className="text-xs text-[#5B5B7A] max-w-md mx-auto">
                To prevent hallucinated summaries, CODYSSEY grounds study notes strictly in an
                authorised or student-provided transcript.
              </p>
              <button
                type="button"
                onClick={onGoToTranscriptTab}
                className="codyssey-btn px-5 py-2 bg-[#E4D9FF] font-extrabold text-xs cursor-pointer"
              >
                Go to Transcript Tab →
              </button>
            </>
          )}
        </div>
      )}

      {loading && (
        <div className="p-8 notebook-paper border-[2.5px] border-[#1A1A2E] rounded-2xl text-center space-y-2">
          <Sparkles className="w-7 h-7 mx-auto animate-spin text-[#D95D39]" />
          <p className="font-hand text-2xl font-bold">Writing your notebook notes from transcript...</p>
        </div>
      )}

      {/* Notebook Paper Render */}
      {notes && !loading && (
        <article className="notebook-paper border-[3px] border-[#1A1A2E] rounded-2xl shadow-[4px_4px_0px_#1A1A2E] pl-14 pr-5 py-6 space-y-6 max-h-[680px] overflow-y-auto">
          {/* 1. Topic Title & Source Provenance */}
          <header className="border-b-2 border-[#1A1A2E] pb-3 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold px-2.5 py-0.5 bg-[#C8F7DC] border border-[#1A1A2E] rounded-full">
                {notes.structured_content.source_notice}
              </span>
              <button
                type="button"
                onClick={() => handleToggleBookmark("topic-overview")}
                className={`p-1 rounded border border-[#1A1A2E] cursor-pointer ${
                  notes.bookmarks?.includes("topic-overview") ? "bg-[#FFE66D]" : "bg-white"
                }`}
                title="Bookmark page"
              >
                <Bookmark className="w-4 h-4" />
              </button>
            </div>

            <h2 className="font-hand text-3xl sm:text-4xl font-bold text-[#1A1A2E] leading-tight">
              {notes.structured_content.topic_title}
            </h2>

            {/* 2. Learning Objective */}
            <div className="p-2.5 bg-[#FFE66D]/45 border-2 border-[#1A1A2E] rounded-xl text-sm">
              <span className="font-hand-note text-base font-bold mr-1.5 underline">
                Learning Objective:
              </span>
              {editMode ? (
                <textarea
                  rows={2}
                  value={draftObjective}
                  onChange={(e) => setDraftObjective(e.target.value)}
                  className="w-full mt-1 p-2 bg-white border-2 border-[#1A1A2E] rounded-lg text-xs"
                />
              ) : (
                <span>{notes.structured_content.learning_objective}</span>
              )}
            </div>
          </header>

          {/* Student Highlights Bar */}
          {notes.highlights && notes.highlights.length > 0 && (
            <div className="p-3 bg-[#FFF8B8] border-2 border-dashed border-[#1A1A2E] rounded-xl space-y-1">
              <div className="font-hand-note text-base font-bold">Your Highlighted Snippets:</div>
              <ul className="list-disc pl-5 text-xs space-y-1">
                {notes.highlights.map((hl) => (
                  <li key={hl.id}>
                    <span className="highlighter-yellow">{hl.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 3. Concept Explanations */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-hand text-2xl font-bold underline decoration-[#D95D39] decoration-2">
                1. Concept Explanations
              </h3>
              <button
                type="button"
                onClick={() => handleToggleBookmark("concepts")}
                className={`p-1 rounded border border-[#1A1A2E] cursor-pointer ${
                  notes.bookmarks?.includes("concepts") ? "bg-[#FFE66D]" : "bg-white"
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
              </button>
            </div>

            {notes.structured_content.concept_explanation.map((item, idx) => (
              <div key={idx} className="p-3.5 bg-white/90 border-2 border-[#1A1A2E] rounded-xl space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-sm">{item.title}</h4>
                  <div className="flex items-center gap-1.5">
                    {item.is_ai_clarification && (
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-[#E4D9FF] border border-[#1A1A2E] rounded">
                        AI Clarification
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onSeekTo(tsToSeconds(item.timestamp_ref))}
                      className="text-[11px] font-mono-code font-bold px-2 py-0.5 bg-[#FFE66D] border border-[#1A1A2E] rounded hover:bg-[#FFD93D] cursor-pointer"
                    >
                      ▶ {item.timestamp_ref}
                    </button>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-[#23233A]">{item.explanation}</p>
                {item.highlighted_terms?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.highlighted_terms.map((term) => (
                      <span key={term} className="highlighter-mint text-xs font-bold">
                        {term}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>

          {/* 4. Important Definitions */}
          {notes.structured_content.important_definitions?.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="font-hand text-2xl font-bold underline decoration-[#52C48D] decoration-2">
                2. Important Definitions
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {notes.structured_content.important_definitions.map((def, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-[#FFFDF2] border-2 border-[#1A1A2E] rounded-xl flex items-start justify-between gap-2"
                  >
                    <div className="text-sm">
                      <span className="highlighter-yellow font-extrabold mr-1.5">{def.term}:</span>
                      <span>{def.definition}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSeekTo(tsToSeconds(def.timestamp_ref))}
                      className="shrink-0 text-[10px] font-mono-code font-bold px-1.5 py-0.5 bg-white border border-[#1A1A2E] rounded cursor-pointer"
                    >
                      {def.timestamp_ref}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 5. Step-by-Step Explanations */}
          {notes.structured_content.step_by_step_explanations?.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="font-hand text-2xl font-bold underline decoration-[#9E7EFF] decoration-2">
                3. Step-by-Step Breakdown
              </h3>
              <div className="space-y-2">
                {notes.structured_content.step_by_step_explanations.map((st) => (
                  <div key={st.step_number} className="flex gap-3 items-start">
                    <span className="w-7 h-7 shrink-0 rounded-full bg-[#E4D9FF] border-2 border-[#1A1A2E] font-extrabold text-xs flex items-center justify-center">
                      {st.step_number}
                    </span>
                    <div className="flex-1 text-sm">
                      <div className="font-bold flex items-center gap-2">
                        {st.title}
                        <button
                          type="button"
                          onClick={() => onSeekTo(tsToSeconds(st.timestamp_ref))}
                          className="text-[10px] font-mono-code px-1.5 py-0.5 bg-[#FFE66D] border border-[#1A1A2E] rounded cursor-pointer"
                        >
                          {st.timestamp_ref}
                        </button>
                      </div>
                      <p className="text-[#3D3D5C]">{st.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 6. Code Examples */}
          {notes.structured_content.code_examples?.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="font-hand text-2xl font-bold underline decoration-[#1A1A2E] decoration-2">
                4. Code Examples from Lesson
              </h3>
              {notes.structured_content.code_examples.map((ex, idx) => (
                <div key={idx} className="border-2 border-[#1A1A2E] rounded-xl overflow-hidden bg-[#1A1A2E] text-white">
                  <div className="px-3 py-2 bg-[#2B2B45] flex items-center justify-between text-xs font-bold">
                    <span>{ex.title}</span>
                    <button
                      type="button"
                      onClick={() => onSeekTo(tsToSeconds(ex.timestamp_ref))}
                      className="px-2 py-0.5 bg-[#FFE66D] text-[#1A1A2E] rounded font-mono-code cursor-pointer"
                    >
                      ▶ {ex.timestamp_ref}
                    </button>
                  </div>
                  <pre className="p-3 text-xs font-mono-code overflow-x-auto leading-relaxed">
                    <code>{ex.code}</code>
                  </pre>
                  <div className="px-3 py-2 bg-[#FFF6E5] text-[#1A1A2E] text-xs border-t-2 border-[#1A1A2E]">
                    <strong>Walkthrough:</strong> {ex.walkthrough}
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* 7. Diagrams & Flowcharts */}
          {notes.structured_content.diagrams_and_flowcharts?.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="font-hand text-2xl font-bold underline decoration-[#D95D39] decoration-2">
                5. Visual Flowcharts
              </h3>
              {notes.structured_content.diagrams_and_flowcharts.map((diag, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="text-xs font-extrabold">{diag.title}</div>
                  <MermaidDiagram code={diag.mermaid_code} />
                  <p className="font-hand-note text-sm text-[#5B5B7A]">{diag.caption}</p>
                </div>
              ))}
            </section>
          )}

          {/* 8. Real-World Analogies */}
          {notes.structured_content.real_world_analogies?.length > 0 && (
            <section className="space-y-2">
              <h3 className="font-hand text-2xl font-bold underline decoration-[#52C48D] decoration-2">
                6. Real-World Analogy
              </h3>
              {notes.structured_content.real_world_analogies.map((an, idx) => (
                <div key={idx} className="p-3.5 bg-[#E4D9FF]/45 border-2 border-[#1A1A2E] rounded-xl text-sm space-y-1">
                  <div className="font-extrabold flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-[#D95D39]" />
                    {an.analogy_title}
                  </div>
                  <p>{an.explanation}</p>
                  <p className="text-xs text-[#3D3D5C] font-semibold">
                    Connection: {an.connection_to_concept}
                  </p>
                </div>
              ))}
            </section>
          )}

          {/* 9. Important Points & 10. Common Mistakes */}
          <div className="grid grid-cols-1 gap-4">
            <section className="p-3.5 bg-[#FFF6A3]/60 border-2 border-[#1A1A2E] rounded-xl space-y-2">
              <h3 className="font-hand text-2xl font-bold">★ Important Takeaways</h3>
              {editMode ? (
                <textarea
                  rows={4}
                  value={draftPoints}
                  onChange={(e) => setDraftPoints(e.target.value)}
                  className="w-full p-2 bg-white border-2 border-[#1A1A2E] rounded-lg text-xs"
                />
              ) : (
                <ul className="list-disc pl-5 text-sm space-y-1">
                  {notes.structured_content.important_points.map((pt, i) => (
                    <li key={i} className="font-medium">
                      {pt}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {notes.structured_content.common_mistakes?.length > 0 && (
              <section className="p-3.5 bg-[#FFB5A7]/35 border-2 border-[#1A1A2E] rounded-xl space-y-2">
                <h3 className="font-hand text-2xl font-bold">⚠ Common Mistakes to Avoid</h3>
                <div className="space-y-2">
                  {notes.structured_content.common_mistakes.map((m, idx) => (
                    <div key={idx} className="p-2.5 bg-white border border-[#1A1A2E] rounded-lg text-xs space-y-1">
                      <div className="font-extrabold text-[#B8332A] flex justify-between">
                        <span>{m.mistake}</span>
                        <button
                          type="button"
                          onClick={() => onSeekTo(tsToSeconds(m.timestamp_ref))}
                          className="font-mono-code underline cursor-pointer"
                        >
                          {m.timestamp_ref}
                        </button>
                      </div>
                      <div>
                        <strong>Why:</strong> {m.why_it_happens}
                      </div>
                      <div className="text-[#1D6F42]">
                        <strong>Fix:</strong> {m.fix}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {editMode && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveInlineEdits}
              className="codyssey-btn px-4 py-2 bg-[#C8F7DC] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving Edits..." : "Save My Notebook Edits"}
            </button>
          )}

          {/* 11. Quick Revision & 12. Video References */}
          <section className="p-3.5 bg-[#C8F7DC]/45 border-2 border-[#1A1A2E] rounded-xl space-y-2">
            <h3 className="font-hand text-2xl font-bold">Quick Revision &amp; Timestamps</h3>
            <ul className="list-disc pl-5 text-xs space-y-1">
              {notes.structured_content.quick_revision.summary_bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
            <p className="font-hand-note text-base font-bold pt-1 text-[#1A1A2E]">
              Self-Test: {notes.structured_content.quick_revision.self_test_prompt}
            </p>

            <div className="flex flex-wrap gap-1.5 pt-2">
              {notes.structured_content.video_references.map((ref, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onSeekTo(ref.seconds)}
                  className="px-2.5 py-1 text-[11px] font-mono-code font-bold bg-white border border-[#1A1A2E] rounded-lg hover:bg-[#FFE66D] cursor-pointer"
                >
                  ▶ {ref.timestamp} {ref.topic_covered.slice(0, 28)}
                </button>
              ))}
            </div>
          </section>

          {/* Personal Sticky Margin Annotations */}
          <section className="pt-2 border-t-2 border-dashed border-[#1A1A2E] space-y-3 no-print">
            <h4 className="font-hand text-2xl font-bold flex items-center gap-1.5">
              <StickyNote className="w-5 h-5 text-[#D95D39]" />
              My Sticky Margin Notes
            </h4>

            {notes.user_annotations?.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {notes.user_annotations.map((ann) => (
                  <div
                    key={ann.id}
                    className="p-3 bg-[#FFF8A6] border-2 border-[#1A1A2E] rounded-xl shadow-[2px_2px_0px_#1A1A2E] font-hand-note text-base"
                  >
                    <div className="text-[11px] font-sans font-extrabold uppercase text-[#5B5B7A]">
                      {ann.section}
                    </div>
                    <div>{ann.note}</div>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddStickyNote} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newStickyText}
                onChange={(e) => setNewStickyText(e.target.value)}
                placeholder="Add a personal margin note or mnemonic..."
                className="flex-1 px-3 py-2 text-xs bg-white border-2 border-[#1A1A2E] rounded-xl"
              />
              <select
                value={newStickySection}
                onChange={(e) => setNewStickySection(e.target.value)}
                className="px-2.5 py-2 text-xs font-bold bg-white border-2 border-[#1A1A2E] rounded-xl"
              >
                <option value="Concept Explanation">Concept</option>
                <option value="Code Example">Code</option>
                <option value="Common Mistake">Mistake</option>
              </select>
              <button
                type="submit"
                disabled={!newStickyText.trim()}
                className="codyssey-btn px-3.5 py-2 bg-[#FFE66D] text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                Pin Note
              </button>
            </form>
          </section>
        </article>
      )}
    </div>
  );
};
