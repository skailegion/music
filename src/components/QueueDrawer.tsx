import React from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import { Music, X } from "lucide-react";
import { usePlayerStore } from "../store/usePlayerStore";

export const QueueDrawer: React.FC = () => {
  const { isQueueOpen, queue, currentIndex, toggleQueueDrawer, playTrackList } =
    usePlayerStore();

  if (!isQueueOpen) return null;

  return (
    <aside className="w-80 h-full bg-[#141414] border-l border-white/[0.08] flex flex-col shrink-0">
      <div
        data-tauri-drag-region
        className="h-11 px-4 border-b border-white/[0.07] flex items-center justify-between shrink-0"
      >
        <span className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
          Очередь ({queue.length})
        </span>
        <button
          onClick={toggleQueueDrawer}
          className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {queue.length === 0 ? (
          <p className="text-xs text-neutral-500 text-center mt-10">
            Очередь пуста. Включите любой трек.
          </p>
        ) : (
          queue.map((track, idx) => {
            const isCurrent = idx === currentIndex;
            return (
              <div
                key={`${track.id}-${idx}`}
                onClick={() => playTrackList(queue, idx)}
                className={`flex items-center gap-2.5 p-2 rounded-xl cursor-pointer transition ${
                  isCurrent
                    ? "bg-rose-500/20 text-rose-400"
                    : "hover:bg-white/[0.06] text-neutral-300"
                }`}
              >
                <div className="w-9 h-9 rounded-lg bg-neutral-800 overflow-hidden shrink-0">
                  {track.coverPath ? (
                    <img
                      src={convertFileSrc(track.coverPath)}
                      alt={track.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-neutral-600">
                      <Music className="w-4 h-4" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium truncate">{track.title}</div>
                  <div className="text-[11px] text-neutral-500 truncate">
                    {track.artist}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
