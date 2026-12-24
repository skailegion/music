import { create } from "zustand";
import { persist } from "zustand/middleware";
import { NavSection, Playlist, RepeatMode, Track } from "../types/music";

interface PlayerState {
  tracks: Track[];
  folders: string[];
  favorites: string[];
  playlists: Playlist[];

  activeSection: NavSection;
  selectedPlaylistId: string | null;
  selectedAlbum: string | null;
  selectedArtist: string | null;
  searchQuery: string;
  isQueueOpen: boolean;
  isScanning: boolean;

  queue: Track[];
  originalQueue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  prevVolume: number;
  shuffle: boolean;
  repeat: RepeatMode;

  setLibrary: (tracks: Track[], folders: string[]) => void;
  setIsScanning: (val: boolean) => void;
  setSection: (section: NavSection, playlistId?: string | null) => void;
  setSelectedAlbum: (album: string | null) => void;
  setSelectedArtist: (artist: string | null) => void;
  setSearchQuery: (q: string) => void;
  toggleQueueDrawer: () => void;

  playTrackList: (list: Track[], startIndex: number) => void;
  togglePlay: () => void;
  setIsPlaying: (playing: boolean) => void;
  nextTrack: (auto?: boolean) => void;
  prevTrack: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;

  toggleFavorite: (trackId: string) => void;
  createPlaylist: (name: string) => void;
  deletePlaylist: (id: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      tracks: [],
      folders: [],
      favorites: [],
      playlists: [],

      activeSection: "all",
      selectedPlaylistId: null,
      selectedAlbum: null,
      selectedArtist: null,
      searchQuery: "",
      isQueueOpen: false,
      isScanning: false,

      queue: [],
      originalQueue: [],
      currentIndex: -1,
      isPlaying: false,
      volume: 0.8,
      isMuted: false,
      prevVolume: 0.8,
      shuffle: false,
      repeat: "off",

      setLibrary: (tracks, folders) => set({ tracks, folders }),
      setIsScanning: (isScanning) => set({ isScanning }),

      setSection: (section, playlistId = null) =>
        set({
          activeSection: section,
          selectedPlaylistId: playlistId,
          selectedAlbum: null,
          selectedArtist: null,
        }),

      setSelectedAlbum: (selectedAlbum) => set({ selectedAlbum }),
      setSelectedArtist: (selectedArtist) => set({ selectedArtist }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),
      toggleQueueDrawer: () => set((s) => ({ isQueueOpen: !s.isQueueOpen })),

      playTrackList: (list, startIndex) => {
        if (!list.length) return;
        const target = list[startIndex] || list[0];
        const { shuffle } = get();

        if (shuffle) {
          const rest = list.filter((t) => t.id !== target.id);
          const shuffled = [target, ...shuffleArray(rest)];
          set({
            originalQueue: list,
            queue: shuffled,
            currentIndex: 0,
            isPlaying: true,
          });
        } else {
          set({
            originalQueue: list,
            queue: list,
            currentIndex: startIndex,
            isPlaying: true,
          });
        }
      },

      togglePlay: () => {
        const { queue, tracks, currentIndex, isPlaying, playTrackList } = get();
        if (queue.length === 0 && tracks.length > 0) {
          playTrackList(tracks, 0);
          return;
        }
        if (currentIndex >= 0 && queue[currentIndex]) {
          set({ isPlaying: !isPlaying });
        }
      },

      setIsPlaying: (isPlaying) => set({ isPlaying }),

      nextTrack: (auto = false) => {
        const { queue, currentIndex, repeat } = get();
        if (!queue.length) return;

        if (auto && repeat === "one") {
          set({ isPlaying: true });
          return;
        }

        if (currentIndex + 1 < queue.length) {
          set({ currentIndex: currentIndex + 1, isPlaying: true });
        } else if (repeat === "all") {
          set({ currentIndex: 0, isPlaying: true });
        } else {
          set({ isPlaying: false });
        }
      },

      prevTrack: () => {
        const { queue, currentIndex, repeat } = get();
        if (!queue.length) return;

        if (currentIndex > 0) {
          set({ currentIndex: currentIndex - 1, isPlaying: true });
        } else if (repeat === "all") {
          set({ currentIndex: queue.length - 1, isPlaying: true });
        } else {
          set({ currentIndex: 0, isPlaying: true });
        }
      },

      toggleShuffle: () => {
        const { shuffle, queue, originalQueue, currentIndex } = get();
        const currentTrack = queue[currentIndex];
        const nextShuffle = !shuffle;

        if (!currentTrack) {
          set({ shuffle: nextShuffle });
          return;
        }

        if (nextShuffle) {
          const rest = originalQueue.filter((t) => t.id !== currentTrack.id);
          const shuffled = [currentTrack, ...shuffleArray(rest)];
          set({ shuffle: true, queue: shuffled, currentIndex: 0 });
        } else {
          const idx = originalQueue.findIndex((t) => t.id === currentTrack.id);
          set({
            shuffle: false,
            queue: originalQueue,
            currentIndex: idx >= 0 ? idx : 0,
          });
        }
      },

      cycleRepeat: () => {
        const order: RepeatMode[] = ["off", "all", "one"];
        const current = get().repeat;
        const next = order[(order.indexOf(current) + 1) % order.length];
        set({ repeat: next });
      },

      setVolume: (vol) => {
        const clamped = Math.max(0, Math.min(1, vol));
        set({
          volume: clamped,
          isMuted: clamped === 0,
          prevVolume: clamped > 0 ? clamped : get().prevVolume,
        });
      },

      toggleMute: () => {
        const { isMuted, volume, prevVolume } = get();
        if (isMuted) {
          const restore = prevVolume > 0 ? prevVolume : 0.7;
          set({ isMuted: false, volume: restore });
        } else {
          set({ isMuted: true, prevVolume: volume > 0 ? volume : 0.7, volume: 0 });
        }
      },

      toggleFavorite: (trackId) =>
        set((s) => ({
          favorites: s.favorites.includes(trackId)
            ? s.favorites.filter((id) => id !== trackId)
            : [...s.favorites, trackId],
        })),

      createPlaylist: (name) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const newPl: Playlist = {
          id: `pl_${Date.now()}`,
          name: trimmed,
          trackIds: [],
          createdAt: Date.now(),
        };
        set((s) => ({
          playlists: [...s.playlists, newPl],
          activeSection: "playlist",
          selectedPlaylistId: newPl.id,
        }));
      },

      deletePlaylist: (id) =>
        set((s) => ({
          playlists: s.playlists.filter((p) => p.id !== id),
          activeSection: s.selectedPlaylistId === id ? "all" : s.activeSection,
          selectedPlaylistId: s.selectedPlaylistId === id ? null : s.selectedPlaylistId,
        })),

      addTrackToPlaylist: (playlistId, trackId) =>
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id === playlistId && !p.trackIds.includes(trackId)
              ? { ...p, trackIds: [...p.trackIds, trackId] }
              : p
          ),
        })),

      removeTrackFromPlaylist: (playlistId, trackId) =>
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id === playlistId
              ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId) }
              : p
          ),
        })),
    }),
    {
      name: "auramusic-storage-v1",
      partialize: (state) => ({
        tracks: state.tracks,
        folders: state.folders,
        favorites: state.favorites,
        playlists: state.playlists,
        volume: state.volume,
        isMuted: state.isMuted,
        prevVolume: state.prevVolume,
        shuffle: state.shuffle,
        repeat: state.repeat,
      }),
    }
  )
);
