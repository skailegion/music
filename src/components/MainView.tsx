import React, { useEffect, useMemo, useState } from "react";
import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import {
  ArrowLeft,
  Check,
  Disc,
  FolderOpen,
  Heart,
  Mic2,
  Music,
  Pause,
  Play,
  Plus,
} from "lucide-react";
import { usePlayerStore } from "../store/usePlayerStore";
import { ScanResult, Track } from "../types/music";

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function getCountdownToMidnight(): string {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diff = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  const h = String(Math.floor(diff / 3600)).padStart(2, "0");
  const m = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
  const s = String(diff % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export const MainView: React.FC = () => {
  const {
    tracks,
    folders,
    favorites,
    playlists,
    activeSection,
    selectedPlaylistId,
    selectedAlbum,
    selectedArtist,
    searchQuery,
    queue,
    currentIndex,
    isPlaying,
    isScanning,
    setLibrary,
    setIsScanning,
    setSelectedAlbum,
    setSelectedArtist,
    playTrackList,
    togglePlay,
    toggleFavorite,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
  } = usePlayerStore();

  const [menuTrackId, setMenuTrackId] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(getCountdownToMidnight);
  const [isPreSaved, setIsPreSaved] = useState(false);
  const currentTrack = currentIndex >= 0 ? queue[currentIndex] : undefined;

  useEffect(() => {
    const timer = setInterval(() => setCountdown(getCountdownToMidnight()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleEmptyImport = async () => {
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
  const searchedTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
    );
  }, [tracks, searchQuery]);

  const albums = useMemo(() => {
    const map = new Map<
      string,
      { name: string; artist: string; coverPath: string | null; tracks: Track[] }
    >();
    for (const t of searchedTracks) {
      const key = `${t.album}___${t.artist}`;
      if (!map.has(key)) {
        map.set(key, {
          name: t.album,
          artist: t.artist,
          coverPath: t.coverPath,
          tracks: [],
        });
      }
      const entry = map.get(key)!;
      if (!entry.coverPath && t.coverPath) entry.coverPath = t.coverPath;
      entry.tracks.push(t);
    }
    return Array.from(map.values());
  }, [searchedTracks]);

  const artists = useMemo(() => {
    const map = new Map<string, { name: string; coverPath: string | null; tracks: Track[] }>();
    for (const t of searchedTracks) {
      if (!map.has(t.artist)) {
        map.set(t.artist, { name: t.artist, coverPath: t.coverPath, tracks: [] });
      }
      const entry = map.get(t.artist)!;
      if (!entry.coverPath && t.coverPath) entry.coverPath = t.coverPath;
      entry.tracks.push(t);
    }
    return Array.from(map.values());
  }, [searchedTracks]);

  const visibleTracks = useMemo(() => {
    if (selectedAlbum) return searchedTracks.filter((t) => t.album === selectedAlbum);
    if (selectedArtist) return searchedTracks.filter((t) => t.artist === selectedArtist);
    if (activeSection === "favorites") {
      return searchedTracks.filter((t) => favorites.includes(t.id));
    }
    if (activeSection === "playlist" && selectedPlaylistId) {
      const pl = playlists.find((p) => p.id === selectedPlaylistId);
      if (!pl) return [];
      return pl.trackIds
        .map((id) => searchedTracks.find((t) => t.id === id))
        .filter((t): t is Track => Boolean(t));
    }
    return searchedTracks;
  }, [
    activeSection,
    selectedPlaylistId,
    selectedAlbum,
    selectedArtist,
    searchedTracks,
    favorites,
    playlists,
  ]);

  const sectionTitle = useMemo(() => {
    if (selectedAlbum) return selectedAlbum;
    if (selectedArtist) return selectedArtist;
    if (activeSection === "albums") return "Albums";
    if (activeSection === "artists") return "Artists";
    if (activeSection === "favorites") return "Favorites";
    if (activeSection === "playlist") {
      return playlists.find((p) => p.id === selectedPlaylistId)?.name || "Playlist";
    }
    return "Listen Now";
  }, [activeSection, selectedPlaylistId, selectedAlbum, selectedArtist, playlists]);

  if (tracks.length === 0) {
    return (
      <main className="flex-1 h-full bg-[#050505] flex flex-col">
        <div data-tauri-drag-region className="h-10 w-full shrink-0" />
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
          <div className="w-16 h-16 rounded bg-[#121212] border border-[#222222] flex items-center justify-center mb-5">
            <Music className="w-7 h-7 text-[#0CBFE9]" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white mb-2">
            NO SIGNAL IN LIBRARY
          </h2>
          <p className="font-mono text-xs text-neutral-500 max-w-md mb-6">
            Select a local folder with audio files (MP3, FLAC, WAV, M4A) to initialize NULL FM.
          </p>
          <button
            onClick={handleEmptyImport}
            disabled={isScanning}
            className="flex items-center gap-2 bg-[#0CBFE9] hover:bg-[#0CBFE9]/90 text-black font-mono font-bold text-xs px-5 py-2.5 rounded transition"
          >
            <FolderOpen className="w-4 h-4" />
            {isScanning ? "SCANNING..." : "IMPORT FOLDER"}
          </button>
        </div>
      </main>
    );
  }

  const showAlbumGrid = activeSection === "albums" && !selectedAlbum;
  const showArtistGrid = activeSection === "artists" && !selectedArtist;
  const showHeroBanner =
    activeSection === "all" && !selectedAlbum && !selectedArtist && !searchQuery.trim();
  const featuredCover = tracks.find((t) => t.coverPath)?.coverPath;

  return (
    <main
      className="flex-1 h-full bg-[#050505] flex flex-col min-w-0"
      onClick={() => setMenuTrackId(null)}
    >
      <div data-tauri-drag-region className="h-10 w-full shrink-0" />

      <div className="flex-1 overflow-y-auto px-7 pb-10">
        <div className="flex items-end justify-between mb-5">
          <div>
            {(selectedAlbum || selectedArtist) && (
              <button
                onClick={() => {
                  setSelectedAlbum(null);
                  setSelectedArtist(null);
                }}
                className="flex items-center gap-1.5 font-mono text-[11px] text-[#0CBFE9] hover:underline mb-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                BACK
              </button>
            )}
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500 mb-1">
              DISCOVER
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">{sectionTitle}</h1>
          </div>

          {!showAlbumGrid && !showArtistGrid && visibleTracks.length > 0 && (
            <button
              onClick={() => playTrackList(visibleTracks, 0)}
              className="flex items-center gap-2 bg-[#141414] hover:bg-[#1E1E1E] border border-[#262626] text-white font-mono text-xs px-4 py-2 rounded transition"
            >
              <Play className="w-3.5 h-3.5 text-[#0CBFE9] fill-current" />
              PLAY ALL
            </button>
          )}
        </div>

        {showHeroBanner && (
          <div className="mb-7 rounded-md bg-[#0E0E0E] border border-[#1E1E1E] overflow-hidden grid grid-cols-[1.35fr_1fr] min-h-[210px]">
            <div className="p-6 flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-[#0CBFE9] text-black font-mono text-[10px] font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-black animate-ping" />
                  LIVE DROP
                </span>
                <h2 className="text-3xl font-black tracking-tight text-white mt-3">
                  NO SIGNAL
                </h2>
                <div className="font-mono text-xs text-neutral-400 mt-1">
                  VANTA <span className="text-neutral-600 mx-1">/</span> A midnight release ·{" "}
                  {tracks.length} tracks
                </div>
              </div>

              <div className="mt-5">
                <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-neutral-500 mb-1">
                  DROPS AT 00:00
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xl font-bold tracking-wider text-white">
                    {countdown}
                  </span>
                  <button
                    onClick={() => setIsPreSaved((v) => !v)}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono transition border ${
                      isPreSaved
                        ? "bg-[#0CBFE9]/15 border-[#0CBFE9] text-[#0CBFE9]"
                        : "bg-[#161616] border-[#2A2A2A] text-neutral-300 hover:border-white"
                    }`}
                  >
                    {isPreSaved ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    {isPreSaved ? "Pre-saved" : "Pre-save"}
                  </button>
                </div>
              </div>
            </div>

            <div className="relative bg-[#141414] border-l border-[#1E1E1E] overflow-hidden">
              {featuredCover ? (
                <img
                  src={convertFileSrc(featuredCover)}
                  alt="Midnight Drop"
                  className="w-full h-full object-cover grayscale contrast-150 brightness-90"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-mono text-xs text-neutral-600">
                  [00:00 // ARCHIVE]
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-[#0E0E0E] via-transparent to-transparent" />
            </div>
          </div>
        )}
        {showAlbumGrid && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {albums.map((alb) => (
              <div
                key={`${alb.name}-${alb.artist}`}
                onClick={() => setSelectedAlbum(alb.name)}
                className="group bg-[#0E0E0E] hover:bg-[#151515] border border-[#1B1B1B] p-3 rounded transition cursor-pointer"
              >
                <div className="aspect-square rounded bg-[#141414] overflow-hidden mb-2.5 relative">
                  {alb.coverPath ? (
                    <img src={convertFileSrc(alb.coverPath)} alt={alb.name} className="w-full h-full object-cover grayscale contrast-125 group-hover:grayscale-0 transition" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-neutral-700"><Disc className="w-10 h-10" /></div>
                  )}
                  <button
                    onClick={(e) => { e.stopPropagation(); playTrackList(alb.tracks, 0); }}
                    className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-[#0CBFE9] text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </button>
                </div>
                <div className="font-semibold text-xs text-white truncate">{alb.name}</div>
                <div className="font-mono text-[10px] text-neutral-500 truncate mt-0.5">{alb.artist}</div>
              </div>
            ))}
          </div>
        )}

        {showArtistGrid && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {artists.map((art) => (
              <div
                key={art.name}
                onClick={() => setSelectedArtist(art.name)}
                className="group bg-[#0E0E0E] hover:bg-[#151515] border border-[#1B1B1B] p-4 rounded transition cursor-pointer text-center"
              >
                <div className="w-24 h-24 mx-auto rounded-full bg-[#141414] border border-[#222222] overflow-hidden mb-3">
                  {art.coverPath ? (
                    <img src={convertFileSrc(art.coverPath)} alt={art.name} className="w-full h-full object-cover grayscale contrast-125" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-neutral-700"><Mic2 className="w-8 h-8" /></div>
                  )}
                </div>
                <div className="font-semibold text-xs text-white truncate">{art.name}</div>
                <div className="font-mono text-[10px] text-neutral-500 mt-0.5">{art.tracks.length} TRACKS</div>
              </div>
            ))}
          </div>
        )}

        {!showAlbumGrid && !showArtistGrid && (
          <div className="w-full">
            <div className="flex items-baseline gap-2.5 mb-3">
              <h3 className="text-base font-bold text-white">In rotation</h3>
              <span className="font-mono text-[10px] text-neutral-500 uppercase">{visibleTracks.length} TRACKS</span>
            </div>

            <div className="grid grid-cols-[36px_1fr_1fr_70px_55px] gap-4 px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-neutral-500 border-b border-[#1A1A1A]">
              <span>#</span><span>TITLE</span><span>ALBUM</span><span className="text-right">ACTIONS</span><span className="text-right">TIME</span>
            </div>

            <div className="divide-y divide-[#111111]">
              {visibleTracks.map((track, idx) => {
                const isCurrent = currentTrack?.id === track.id;
                const isFav = favorites.includes(track.id);
                return (
                  <div
                    key={track.id}
                    onDoubleClick={() => playTrackList(visibleTracks, idx)}
                    className={`group grid grid-cols-[36px_1fr_1fr_70px_55px] gap-4 items-center px-3 py-2 text-xs transition ${
                      isCurrent ? "bg-[#121212] text-[#0CBFE9]" : "hover:bg-[#0D0D0D] text-neutral-300"
                    }`}
                  >
                    <button onClick={() => (isCurrent ? togglePlay() : playTrackList(visibleTracks, idx))} className="flex items-center justify-center w-5 text-neutral-500 hover:text-white">
                      {isCurrent && isPlaying ? <Pause className="w-3.5 h-3.5 text-[#0CBFE9] fill-current" /> : <><span className={`group-hover:hidden font-mono text-[11px] ${isCurrent ? "text-[#0CBFE9]" : ""}`}>{String(idx + 1).padStart(2, "0")}</span><Play className="w-3.5 h-3.5 hidden group-hover:block fill-current" /></>}
                    </button>

                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded bg-[#141414] border border-[#222222] overflow-hidden shrink-0">
                        {track.coverPath ? <img src={convertFileSrc(track.coverPath)} alt={track.title} className="w-full h-full object-cover grayscale contrast-125" /> : <div className="w-full h-full flex items-center justify-center text-neutral-700"><Music className="w-3.5 h-3.5" /></div>}
                      </div>
                      <div className="min-w-0">
                        <div className={`font-medium truncate ${isCurrent ? "text-[#0CBFE9]" : "text-white"}`}>{track.title}</div>
                        <div className="font-mono text-[10px] uppercase text-neutral-500 truncate">{track.artist}</div>
                      </div>
                    </div>

                    <div className="text-xs text-neutral-500 truncate">{track.album}</div>

                    <div className="flex items-center justify-end gap-1 relative">
                      <button onClick={() => toggleFavorite(track.id)} className={`p-1 transition ${isFav ? "text-[#0CBFE9] opacity-100" : "text-neutral-600 opacity-0 group-hover:opacity-100 hover:text-white"}`}>
                        <Heart className={`w-3.5 h-3.5 ${isFav ? "fill-current" : ""}`} />
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); setMenuTrackId(menuTrackId === track.id ? null : track.id); }} className="p-1 text-neutral-600 opacity-0 group-hover:opacity-100 hover:text-white transition">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      {menuTrackId === track.id && (
                        <div onClick={(e) => e.stopPropagation()} className="absolute right-0 top-7 z-30 w-44 bg-[#141414] border border-[#262626] rounded shadow-2xl py-1 text-xs">
                          <div className="px-3 py-1 font-mono text-[10px] text-neutral-500 uppercase">Add to playlist:</div>
                          {playlists.length === 0 ? <div className="px-3 py-1 text-neutral-500">No playlists yet</div> : playlists.map((pl) => (
                            <button key={pl.id} onClick={() => { addTrackToPlaylist(pl.id, track.id); setMenuTrackId(null); }} className="w-full text-left px-3 py-1 text-neutral-300 hover:bg-[#1E1E1E] truncate">{pl.name}</button>
                          ))}
                          {activeSection === "playlist" && selectedPlaylistId && (
                            <button onClick={() => { removeTrackFromPlaylist(selectedPlaylistId, track.id); setMenuTrackId(null); }} className="w-full text-left px-3 py-1 text-[#0CBFE9] hover:bg-[#1E1E1E] border-t border-[#222222] mt-1">Remove from playlist</button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="text-right font-mono text-[11px] text-neutral-500">{formatTime(track.duration)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
