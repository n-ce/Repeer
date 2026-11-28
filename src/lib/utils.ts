/**
 * Format thumbnail URL proxied via wsrv.nl using only the ?url query parameter.
 * - For Google User Content: https://lh3.googleusercontent.com/{id}=w720-h720-l90-ra
 * - For YouTube Video ID (11 chars): https://i.ytimg.com/vi/{id}/hq720.jpg
 */
export function getThumbnailUrl(thumbnailId: string | undefined): string {
  if (!thumbnailId) return "";
  let rawUrl: string;
  if (thumbnailId.length === 11) {
    rawUrl = `https://i.ytimg.com/vi/${thumbnailId}/hq720.jpg`;
  } else {
    rawUrl = `https://lh3.googleusercontent.com/${thumbnailId}=w720-h720-l90-ra`;
  }
  return `https://wsrv.nl/?url=${encodeURIComponent(rawUrl)}`;
}

/**
 * Clean playlist ID (strips VL or RDCLAK5uy_ prefixes if present)
 */
export function cleanPlaylistId(rawId: string | undefined): string {
  if (!rawId) return "";
  let id = rawId.trim();
  if (id.startsWith("VL_")) id = id.substring(3);
  else if (id.startsWith("VL-")) id = id.substring(3);
  else if (id.startsWith("VL")) id = id.substring(2);
  if (id.startsWith("RDCLAK5uy_")) id = id.substring(10);
  return id;
}

/**
 * Generate ytify redirect URL for ATV songs:
 * Splits 11-char videoId into /{firstChar}/{remaining10Chars}
 * e.g. TUnEJM6W-Fw -> https://ytify.pp.ua/T/UnEJM6W-Fw
 * e.g. i1OatmatkMs -> https://ytify.pp.ua/i/1OatmatkMs
 */
export function getYtifySongUrl(songId: string): string {
  if (!songId) return "https://ytify.pp.ua";
  const clean = songId.trim();
  if (clean.length === 11) {
    return `https://ytify.pp.ua/${clean[0]}/${clean.slice(1)}`;
  }
  return `https://ytify.pp.ua/${clean}`;
}

/**
 * Generate ytify redirect URL for curated playlists: https://ytify.pp.ua/?playlist=VLRDCLAK5uy_...
 */
export function getYtifyPlaylistUrl(playlistId: string): string {
  let fullId = playlistId.trim();
  if (!fullId.startsWith("VL")) {
    if (fullId.startsWith("RDCLAK5uy_")) {
      fullId = `VL${fullId}`;
    } else {
      fullId = `VLRDCLAK5uy_${fullId}`;
    }
  }
  return `https://ytify.pp.ua/?playlist=${encodeURIComponent(fullId)}`;
}

/**
 * Generate ytify redirect URL for albums: https://ytify.pp.ua/?album=MPREb_...
 */
export function getYtifyAlbumUrl(albumId: string): string {
  return `https://ytify.pp.ua/?album=${encodeURIComponent(albumId)}`;
}

/**
 * Extract thumbnail ID from full image URL
 */
export function extractThumbnailId(url: string | undefined): string {
  if (!url) return "";
  const googleMatch = url.match(
    /(?:googleusercontent\.com|ggpht\.com)\/([^=?/]+)/,
  );
  if (googleMatch?.[1]) return googleMatch[1];
  const ytMatch = url.match(/i\.ytimg\.com\/vi\/([^/?]+)/);
  if (ytMatch?.[1]) return ytMatch[1];
  return "";
}
