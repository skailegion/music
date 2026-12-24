import React, { useState } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import {
  Heart,
  ListOrdered,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { usePlayerStore } from "../store/usePlayerStore";
import { Track } from "../types/music";

interface PlayerBarProps {
  currentTrack?: Track;
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  onPrev: () => void;
  onNext: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(Math.floor(sec % 60)).padStart(2, "0");
  return `${m}:${s}`;
}

const PROGRESS_BARS = 50;
const VOLUME_BARS = 16;

export const PlayerBar: React.FC<PlayerBarProps> = ({
  currentTrack,
  currentTime,
  duration,
  onSeek,
  onPrev,
  onNext,
}) => {
  const {
    isPlaying,
    shuffle,
    repeat,
    volume,
    isMuted,
    favorites,
    isQueueOpen,
    togglePlay,
    toggleShuffle,
    cycleRepeat,
    setVolume,
    toggleMute,
    toggleFavorite,
    toggleQueueDrawer,
  } = usePlayerStore();

  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubValue, setScrubValue] = useState(0);

  const displayedTime = isScrubbing ? scrubValue : currentTime;
  const maxDuration = duration > 0 ? duration : 1;
  const progressRatio = Math.max(0, Math.min(1, displayedTime / maxDuration));
  const activeProgressBars = Math.round(progressRatio * PROGRESS_BARS);

  const currentVol = isMuted ? 0 : volume;
  const activeVolumeBars = Math.round(currentVol * VOLUME_BARS);
  const isFav = currentTrack ? favorites.includes(currentTrack.id) : false;

  return (
    <footer className="h-24 bg-[#0A0A0A] border-t border-[#1C1C1C] px-5 grid grid-cols-[1fr_1.7fr_1fr] items-center gap-4 shrink-0 z-20 select-none">
      {/* Левая часть: Ч/Б обложка + Инфо + Лайк */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-12 h-12 rounded bg-[#141414] border border-[#222222] overflow-hidden shrink-0">
          {currentTrack?.coverPath ? (
            <img
              src={convertFileSrc(currentTrack.coverPath)}
              alt={currentTrack.title}
              className="w-full h-full object-cover grayscale contrast-125"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-neutral-600">
              <Music className="w-5 h-5" />
            </div>
          )}
        </div>

        {currentTrack ? (
          <>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {currentTrack.title}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-neutral-500 truncate mt-0.5">
                {currentTrack.artist}
              </div>
            </div>
            <button
              onClick={() => toggleFavorite(currentTrack.id)}
              className={`p-1.5 transition shrink-0 ${
                isFav ? "text-[#0CBFE9]" : "text-neutral-500 hover:text-white"
              }`}
              title="Favorite"
            >
              <Heart className={`w-3.5 h-3.5 ${isFav ? "fill-current" : ""}`} />
            </button>
          </>
        ) : (
          <div className="font-mono text-[11px] uppercase tracking-wider text-neutral-600">
            NO SIGNAL
          </div>
        )}
      </div>

      {/* Центр: Кнопки + Сегментированный бар из палочек Sony NW-HD5 */}
      <div className="flex flex-col items-center gap-1.5 max-w-xl w-full mx-auto">
        <div className="flex items-center gap-5">
          <button
            onClick={toggleShuffle}
            className={`transition ${
              shuffle ? "text-[#0CBFE9]" : "text-neutral-500 hover:text-white"
            }`}
            title="Shuffle"
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onPrev}
            disabled={!currentTrack}
            className="text-neutral-300 hover:text-white disabled:opacity-30 transition"
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </button>

          <button
            onClick={togglePlay}
            className="w-8 h-8 rounded-full bg-white hover:scale-105 active:scale-95 text-black flex items-center justify-center transition"
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            )}
          </button>

          <button
            onClick={onNext}
            disabled={!currentTrack}
            className="text-neutral-300 hover:text-white disabled:opacity-30 transition"
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>

          <button
            onClick={cycleRepeat}
            className={`transition ${
              repeat !== "off" ? "text-[#0CBFE9]" : "text-neutral-500 hover:text-white"
            }`}
          >
            {repeat === "one" ? (
              <Repeat1 className="w-3.5 h-3.5" />
            ) : (
              <Repeat className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Шкала перемотки в виде вертикальных палочек */}
        <div className="w-full flex items-center gap-2.5 font-mono text-[11px] text-neutral-400">
          <span className="w-10 text-right">{formatTime(displayedTime)}</span>

          <div className="relative flex-1 pt-2.5 pb-1.5 group">
            {/* Треугольный указатель сверху */}
            <div
              className="absolute top-0 -translate-x-1/2 text-[8px] leading-none text-[#0CBFE9] pointer-events-none transition-all duration-75"
              style={{ left: `${progressRatio * 100}%` }}
            >
              ▼
            </div>

            {/* Ряд вертикальных столбиков */}
            <div className="w-full flex items-center justify-between gap-[2px] h-3">
              {Array.from({ length: PROGRESS_BARS }).map((_, i) => (
                <span
                  key={i}
                  className={`flex-1 h-full transition-colors ${
                    i < activeProgressBars
                      ? "bg-[#0CBFE9]"
                      : "bg-[#222222] group-hover:bg-[#2E2E2E]"
                  }`}
                />
              ))}
            </div>

            {/* Центральная засечка как на экране Sony */}
            <div className="w-[2px] h-1 bg-neutral-600 mx-auto mt-1" />

            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              disabled={!currentTrack}
              value={displayedTime}
              onMouseDown={() => {
                setIsScrubbing(true);
                setScrubValue(currentTime);
              }}
              onChange={(e) => setScrubValue(parseFloat(e.target.value))}
              onMouseUp={(e) => {
                setIsScrubbing(false);
                onSeek(parseFloat((e.target as HTMLInputElement).value));
              }}
              className="absolute inset-0 w-full opacity-0 cursor-pointer disabled:cursor-default"
            />
          </div>

          <span className="w-10">{formatTime(duration)}</span>
        </div>
      </div>

      {/* Правая часть: Очередь + Сегментированная громкость Sony NW-HD5 */}
      <div className="flex items-center justify-end gap-3">
        <button
          onClick={toggleQueueDrawer}
          className={`p-1.5 rounded transition ${
            isQueueOpen
              ? "bg-[#181818] text-[#0CBFE9] border border-[#262626]"
              : "text-neutral-500 hover:text-white"
          }`}
          title="Queue"
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={toggleMute}
          className="text-neutral-500 hover:text-white transition"
          title="Mute / Unmute"
        >
          {isMuted || volume === 0 ? (
            <VolumeX className="w-3.5 h-3.5 text-[#0CBFE9]" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
        </button>

        <div className="flex flex-col items-center">
          <div className="relative w-28 pt-2 pb-0.5 group">
            <div
              className="absolute top-0 -translate-x-1/2 text-[7px] leading-none text-[#0CBFE9] pointer-events-none"
              style={{ left: `${currentVol * 100}%` }}
            >
              ▼
            </div>

            <div className="w-full flex items-center justify-between gap-[2px] h-2.5">
              {Array.from({ length: VOLUME_BARS }).map((_, i) => (
                <span
                  key={i}
                  className={`flex-1 h-full transition-colors ${
                    i < activeVolumeBars ? "bg-[#0CBFE9]" : "bg-[#222222]"
                  }`}
                />
              ))}
            </div>

            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={currentVol}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="absolute inset-0 w-full opacity-0 cursor-pointer"
            />
          </div>

          <div className="w-28 flex items-center justify-between font-mono text-[10px] leading-none text-neutral-500 mt-0.5">
            <span>-</span>
            <span className="w-[1.5px] h-1 bg-neutral-600" />
            <span>+</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
