export interface Track {
  id: string;
  path: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  coverPath: string | null;
  trackNumber: number | null;
  format: string;
}

export interface ScanResult {
  tracks: Track[];
  scannedFolders: string[];
  totalErrors: number;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
}

export type RepeatMode = "off" | "all" | "one";
export type NavSection = "all" | "albums" | "artists" | "favorites" | "playlist";
