import React, { useState } from "react";
import {
  Disc,
  FolderPlus,
  Heart,
  ListMusic,
  Mic2,
  Music,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { invoke } from "@tauri-apps/api/core";
import { usePlayerStore } from "../store/usePlayerStore";
import { NavSection, ScanResult } from "../types/music";

export const Sidebar: React.FC = () => {
  const {
    activeSection,
    selectedPlaylistId,
    searchQuery,
    playlists,
    folders,
    isScanning,
    setSection,
    setSearchQuery,
    setLibrary,
    setIsScanning,
    createPlaylist,
    deletePlaylist,
  } = usePlayerStore();

  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState("");

  const handleImport = async () => {
    const selected = await open({ directory: true, multiple: true });
    if (!selected) return;
    const picked = Array.isArray(selected) ? selected : [selected];
    const merged = Array.from(new Set([...folders, ...picked]));
    setIsScanning(true);
    try {
      const res = await invoke<ScanResult>("scan_music_folders", { folders: merged });
      setLibrary(res.tracks, res.scannedFolders);
    } finally {
      setIsScanning(false);
    }
  };

  const handleRescan = async () => {
    if (!folders.length || isScanning) return;
    setIsScanning(true);
    try {
      const res = await invoke<ScanResult>("scan_music_folders", { folders });
      setLibrary(res.tracks, res.scannedFolders);
    } finally {
      setIsScanning(false);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim()) {
      createPlaylist(newName);
      setNewName("");
      setIsCreating(false);
    }
  };

  const navItems: { id: NavSection; label: string; icon: React.ReactNode; badge?: boolean }[] = [
    { id: "all", label: "Listen Now", icon: <Radio className="w-3.5 h-3.5" />, badge: true },
    { id: "albums", label: "Albums", icon: <Disc className="w-3.5 h-3.5" /> },
    { id: "artists", label: "Artists", icon: <Mic2 className="w-3.5 h-3.5" /> },
    { id: "favorites", label: "Favorites", icon: <Heart className="w-3.5 h-3.5" /> },
  ];

  return (
    <aside className="w-60 h-full bg-[#0A0A0A] border-r border-[#1C1C1C] flex flex-col shrink-0 select-none">
      <div data-tauri-drag-region className="h-10 w-full shrink-0" />

      <div className="px-4 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-[0.2em] text-white">
          <span className="text-[#0CBFE9]">///</span>
          <span>NULL FM</span>
        </div>
        {folders.length > 0 && (
          <button
            onClick={handleRescan}
            disabled={isScanning}
            title="Обновить медиатеку"
            className="p-1 text-neutral-500 hover:text-white transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? "animate-spin text-[#0CBFE9]" : ""}`} />
          </button>
        )}
      </div>

      <div className="px-3 mb-4">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
            className="w-full bg-[#121212] border border-[#1E1E1E] text-xs text-white placeholder-neutral-500 rounded pl-8 pr-2.5 py-1.5 outline-none focus:border-[#0CBFE9] transition"
          />
        </div>
      </div>

      <div className="px-3 space-y-0.5">
        <div className="px-2 pb-1.5 font-mono text-[10px] uppercase tracking-widest text-neutral-500">
          Library
        </div>
        {navItems.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.label}
              onClick={() => setSection(item.id)}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition ${
                active
                  ? "bg-[#181818] text-white font-medium border border-[#262626]"
                  : "text-neutral-400 hover:text-white hover:bg-[#121212]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className={active ? "text-[#0CBFE9]" : "text-neutral-500"}>{item.icon}</span>
                <span>{item.label}</span>
              </div>
              {active && <span className="w-1.5 h-1.5 rounded-full bg-[#0CBFE9]" />}
            </button>
          );
        })}
      </div>

      <div className="px-3 mt-6 flex-1 flex flex-col min-h-0">
        <div className="flex items-center justify-between px-2 pb-1.5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-neutral-500">
            Playlists
          </span>
          <button
            onClick={() => setIsCreating((v) => !v)}
            className="text-neutral-500 hover:text-[#0CBFE9] transition"
            title="New playlist"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {isCreating && (
          <form onSubmit={handleCreateSubmit} className="mb-2">
            <input
              autoFocus
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onBlur={() => !newName.trim() && setIsCreating(false)}
              placeholder="Playlist name..."
              className="w-full bg-[#121212] border border-[#0CBFE9] text-xs text-white px-2.5 py-1 rounded outline-none"
            />
          </form>
        )}

        <div className="flex-1 overflow-y-auto space-y-0.5">
          {playlists.map((pl) => {
            const active = activeSection === "playlist" && selectedPlaylistId === pl.id;
            return (
              <div
                key={pl.id}
                onClick={() => setSection("playlist", pl.id)}
                className={`group flex items-center justify-between px-2.5 py-1.5 rounded text-xs cursor-pointer transition ${
                  active
                    ? "bg-[#181818] text-white font-medium border border-[#262626]"
                    : "text-neutral-400 hover:text-white hover:bg-[#121212]"
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <ListMusic className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                  <span className="truncate">{pl.name}</span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deletePlaylist(pl.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-neutral-500 hover:text-[#0CBFE9] transition"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-3 border-t border-[#1C1C1C] space-y-2">
        <div className="flex items-center gap-2 px-1 font-mono text-[10px] text-neutral-500">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0CBFE9] animate-pulse" />
          <span>STREAMING ONLINE</span>
        </div>
        <button
          onClick={handleImport}
          disabled={isScanning}
          className="w-full flex items-center justify-center gap-2 bg-[#141414] hover:bg-[#1C1C1C] border border-[#262626] text-white font-mono text-[11px] py-2 px-3 rounded transition"
        >
          <FolderPlus className="w-3.5 h-3.5 text-[#0CBFE9]" />
          <span>{isScanning ? "SCANNING..." : "IMPORT FOLDER"}</span>
        </button>
      </div>
    </aside>
  );
};
