import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import type { VideoResource } from "../types/classroom";

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
            onError?: () => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  destroy: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  playVideo: () => void;
  pauseVideo: () => void;
}

let ytApiPromise: Promise<void> | null = null;
function loadYouTubeIframeAPI(): Promise<void> {
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prev) prev();
      resolve();
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    document.body.appendChild(script);
  });
  return ytApiPromise;
}

interface YouTubePlayerPanelProps {
  video: VideoResource;
  seekToRequest: { seconds: number; nonce: number } | null;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onProgressSync: (position: number, watchedDelta: number, completed?: boolean) => void;
  onMarkComplete: () => Promise<void>;
}

export const YouTubePlayerPanel: React.FC<YouTubePlayerPanelProps> = ({
  video,
  seekToRequest,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onProgressSync,
  onMarkComplete,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const [playerReady, setPlayerReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(video.last_position || 0);
  const [duration, setDuration] = useState(video.duration_seconds || 900);
  const [embedError, setEmbedError] = useState(false);
  const lastSyncRef = useRef<number>(video.last_position || 0);

  useEffect(() => {
    let active = true;
    setPlayerReady(false);
    setEmbedError(false);
    setCurrentTime(video.last_position || 0);
    setDuration(video.duration_seconds || 900);

    loadYouTubeIframeAPI().then(() => {
      if (!active || !containerRef.current || !window.YT?.Player) return;
      containerRef.current.innerHTML = "";
      const mountEl = document.createElement("div");
      containerRef.current.appendChild(mountEl);

      playerRef.current = new window.YT.Player(mountEl, {
        videoId: video.youtube_video_id,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          start: Math.floor(video.last_position || 0),
        },
        events: {
          onReady: (e) => {
            if (!active) return;
            setPlayerReady(true);
            const d = e.target.getDuration();
            if (d > 0) setDuration(d);
          },
          onStateChange: (e) => {
            if (!active) return;
            const playing = e.data === 1;
            const ended = e.data === 0;
            setIsPlaying(playing);
            const pos = e.target.getCurrentTime ? e.target.getCurrentTime() : currentTime;
            if (e.data === 2) {
              const delta = Math.max(0, pos - lastSyncRef.current);
              lastSyncRef.current = pos;
              onProgressSync(pos, delta, false);
            }
            if (ended) {
              onProgressSync(pos, 10, true);
            }
          },
          onError: () => {
            if (active) setEmbedError(true);
          },
        },
      });
    });

    return () => {
      active = false;
      if (playerRef.current && playerRef.current.destroy) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
      }
      playerRef.current = null;
    };
  }, [video.id, video.youtube_video_id]);

  // Periodic playback tracking every 5 seconds while playing
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      if (!playerRef.current?.getCurrentTime) return;
      const pos = playerRef.current.getCurrentTime();
      setCurrentTime(pos);
      const delta = Math.max(0, pos - lastSyncRef.current);
      if (delta >= 4) {
        lastSyncRef.current = pos;
        onProgressSync(pos, delta, false);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying]);

  // Seek when user clicks a timestamp in AI Notes or Transcript
  useEffect(() => {
    if (!seekToRequest || !playerRef.current?.seekTo) return;
    playerRef.current.seekTo(seekToRequest.seconds, true);
    playerRef.current.playVideo();
    setCurrentTime(seekToRequest.seconds);
  }, [seekToRequest]);

  const formatTime = (secs: number) => {
    const t = Math.max(0, Math.floor(secs));
    const m = Math.floor(t / 60);
    const s = t % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const progressPct = duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;

  return (
    <div className="codyssey-card p-4 bg-[#FFFDF9] space-y-4">
      {/* Official YouTube IFrame Player Container */}
      <div className="relative w-full aspect-video bg-[#1A1A2E] rounded-2xl overflow-hidden border-[3px] border-[#1A1A2E]">
        <div ref={containerRef} className="w-full h-full" />
        {embedError && (
          <div className="absolute inset-0 bg-[#1A1A2E]/95 text-white p-6 flex flex-col items-center justify-center text-center gap-3">
            <p className="font-bold text-sm">
              This creator restricted embedded playback or network blocked YouTube IFrame loading.
            </p>
            <a
              href={video.video_url || `https://www.youtube.com/watch?v=${video.youtube_video_id}`}
              target="_blank"
              rel="noreferrer"
              className="codyssey-btn bg-[#FFE66D] text-[#1A1A2E] px-4 py-2 text-xs font-extrabold"
            >
              Open Official Video on YouTube ↗
            </a>
          </div>
        )}
      </div>

      {/* Video Metadata & Player Controls */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 text-xs font-extrabold bg-[#FFE66D] border-2 border-[#1A1A2E] rounded-md">
              {video.detected_spoken_language}
            </span>
            <span className="px-2.5 py-0.5 text-xs font-bold bg-[#E4D9FF] border-2 border-[#1A1A2E] rounded-md">
              {video.duration}
            </span>
            {video.is_demo && (
              <span className="px-2.5 py-0.5 text-[11px] font-bold bg-[#FFF6E5] border border-[#1A1A2E] rounded-md">
                Demo Mode Lesson
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!playerReady}
              onClick={() => (isPlaying ? playerRef.current?.pauseVideo() : playerRef.current?.playVideo())}
              className="codyssey-btn px-3 py-1.5 bg-white text-xs font-bold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? "Pause" : "Play"}
            </button>
            {video.last_position > 5 && (
              <button
                type="button"
                disabled={!playerReady}
                onClick={() => {
                  playerRef.current?.seekTo(video.last_position, true);
                  playerRef.current?.playVideo();
                }}
                className="codyssey-btn px-3 py-1.5 bg-[#C8F7DC] text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Resume {formatTime(video.last_position)}
              </button>
            )}
          </div>
        </div>

        <div>
          <h2 className="text-lg sm:text-xl font-extrabold leading-snug">{video.title}</h2>
          <p className="text-xs font-semibold text-[#5B5B7A] mt-0.5">
            Channel: {video.channel_name}
          </p>
        </div>

        {/* Playback Progress Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-bold text-[#5B5B7A]">
            <span>Playback Position: {formatTime(currentTime)}</span>
            <span>{progressPct}% watched</span>
          </div>
          <div className="w-full h-2.5 bg-[#F0E6D8] border-2 border-[#1A1A2E] rounded-full overflow-hidden">
            <div className="h-full bg-[#FFE66D] transition-all" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {/* Navigation & Completion Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t-2 border-dashed border-[#E5D4C0]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={onPrev}
              className="codyssey-btn px-3 py-2 bg-white text-xs font-extrabold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>
            <button
              type="button"
              disabled={!hasNext}
              onClick={onNext}
              className="codyssey-btn px-3 py-2 bg-white text-xs font-extrabold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              Next Lesson
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onMarkComplete}
            className={`codyssey-btn px-4 py-2 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
              video.completion_status === "completed"
                ? "bg-[#C8F7DC]"
                : "bg-[#FFE66D] hover:bg-[#FFD93D]"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {video.completion_status === "completed" ? "Lesson Completed ✓" : "Mark as Completed (+50 XP)"}
          </button>
        </div>
      </div>
    </div>
  );
};
