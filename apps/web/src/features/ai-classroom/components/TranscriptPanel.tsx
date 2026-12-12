import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, FileText, Upload } from "lucide-react";
import type { Transcript } from "../types/classroom";

interface TranscriptPanelProps {
  transcript: Transcript | null;
  loading: boolean;
  onSeekTo: (seconds: number) => void;
  onSubmitPastedTranscript: (rawText: string, sourceType: "user_provided" | "creator_provided") => Promise<void>;
  onUploadTranscriptFile: (file: File) => Promise<void>;
}

export const TranscriptPanel: React.FC<TranscriptPanelProps> = ({
  transcript,
  loading,
  onSeekTo,
  onSubmitPastedTranscript,
  onUploadTranscriptFile,
}) => {
  const [pasteText, setPasteText] = useState("");
  const [sourceType, setSourceType] = useState<"user_provided" | "creator_provided">("user_provided");
  const [submitting, setSubmitting] = useState(false);

  const handlePasteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pasteText.trim()) return;
    setSubmitting(true);
    try {
      await onSubmitPastedTranscript(pasteText, sourceType);
      setPasteText("");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-center text-sm font-bold text-[#5B5B7A] animate-pulse">
        Checking authorised transcript availability...
      </div>
    );
  }

  const isAvailable = transcript?.transcript_status === "available" && transcript.segments.length > 0;

  return (
    <div className="space-y-4">
      {/* Transcript Status Banner */}
      <div
        className={`p-3.5 rounded-xl border-2 border-[#1A1A2E] text-xs space-y-1 ${
          isAvailable ? "bg-[#C8F7DC]/55" : "bg-[#FFB5A7]/45"
        }`}
      >
        <div className="flex items-center justify-between gap-2 font-extrabold">
          <span className="flex items-center gap-1.5">
            {isAvailable ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            {isAvailable
              ? `Transcript Ready (${transcript.source_type.replace("_", " ")})`
              : "Authorised Transcript Unavailable"}
          </span>
          {transcript?.language && (
            <span className="px-2 py-0.5 bg-white border border-[#1A1A2E] rounded">
              {transcript.language}
            </span>
          )}
        </div>
        <p className="text-[#2D2D44]">{transcript?.status_message}</p>
      </div>

      {/* Timestamped Segments */}
      {isAvailable && (
        <div className="space-y-2.5 max-h-[430px] overflow-y-auto pr-1">
          {transcript.segments.map((seg) => (
            <div
              key={seg.id}
              className="p-3 bg-white border-2 border-[#1A1A2E] rounded-xl hover:bg-[#FFF9EE] transition space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSeekTo(seg.start_seconds)}
                  className="px-2.5 py-0.5 text-xs font-mono-code font-bold bg-[#FFE66D] border border-[#1A1A2E] rounded-md inline-flex items-center gap-1 hover:bg-[#FFD93D] cursor-pointer"
                >
                  <Clock className="w-3 h-3" />
                  {seg.timestamp_label}
                </button>
                <span className="text-[11px] font-bold text-[#5B5B7A] truncate">
                  {seg.speaker ? `${seg.speaker} • ` : ""}
                  {seg.section_title}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-[#1A1A2E]">{seg.text}</p>

              {seg.key_terms.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {seg.key_terms.map((term) => (
                    <span
                      key={term}
                      className="text-[10px] font-bold px-2 py-0.5 bg-[#E4D9FF] border border-[#1A1A2E] rounded-full"
                    >
                      {term}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Paste or Upload Transcript Fallback / Custom Input */}
      <form onSubmit={handlePasteSubmit} className="p-4 bg-[#FFF6E5] border-2 border-[#1A1A2E] rounded-2xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wide flex items-center gap-1.5">
            <FileText className="w-4 h-4" />
            {isAvailable ? "Provide / Replace Custom Transcript" : "Paste or Upload Transcript (.txt / .srt / .vtt)"}
          </h4>

          <label className="codyssey-btn px-3 py-1 bg-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Upload File
            <input
              type="file"
              accept=".txt,.srt,.vtt"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) await onUploadTranscriptFile(file);
              }}
            />
          </label>
        </div>

        <textarea
          rows={4}
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          placeholder="[00:00] Paste lecture transcript, SRT captions, or creator notes here..."
          className="w-full p-2.5 text-xs bg-white border-2 border-[#1A1A2E] rounded-xl font-mono-code focus:outline-none focus:ring-2 focus:ring-[#FFE66D]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <select
            value={sourceType}
            onChange={(e) => setSourceType(e.target.value as "user_provided" | "creator_provided")}
            className="px-2.5 py-1.5 text-xs font-bold bg-white border-2 border-[#1A1A2E] rounded-lg"
          >
            <option value="user_provided">Student-Provided Transcript</option>
            <option value="creator_provided">Creator-Provided Transcript</option>
          </select>

          <button
            type="submit"
            disabled={submitting || !pasteText.trim()}
            className="codyssey-btn px-4 py-1.5 bg-[#FFE66D] text-xs font-extrabold disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Processing..." : "Process Transcript & Ground Notes"}
          </button>
        </div>
      </form>
    </div>
  );
};
