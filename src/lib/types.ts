export interface MoodLocation {
  mood: string;
  shelf: string;
}

export interface ShelfInfo {
  title: string;
  playlistCount: number;
  songCount: number;
  thumbnailId?: string;
}

export interface CuratedPlaylist {
  playlistId: string;
  playlistTitle: string;
  thumbnailId: string;
  subtitle?: string;
  appearances: number;
  shelves: string[];
  locations: MoodLocation[];
}

export interface ArtistCredit {
  name: string;
  id?: string;
}

export interface NormalizedTrack {
  title: string;
  author: string;
  authorId?: string;
  artists?: ArtistCredit[];
  albumTitle?: string;
  albumId?: string;
  thumbnailId: string;
  durationStr?: string;
}

export interface TrackRef {
  id: string;
  rank: number;
  appearances: number;
  shelves: string[];
}

export interface ATVTrack extends NormalizedTrack {
  id: string;
  appearances: number;
  shelves: string[];
  rank: number;
}

export interface MoodCatalog {
  moodSlug: string;
  moodTitle: string;
  thumbnailId: string;
  scrapedAt: string;
  shelves: ShelfInfo[];
  playlists: CuratedPlaylist[];
  trackRefs: TrackRef[];
  tracks?: ATVTrack[];
}

export interface MoodMeta {
  slug: string;
  title: string;
  thumbnailId: string;
  shelfCount: number;
  playlistCount: number;
  trackCount: number;
}
