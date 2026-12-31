/** Shared media type definitions (extracted from the deleted media-gallery.tsx). */

export type MediaItemType = "image" | "video" | "document";

export type MediaItem = {
  id: string;
  url: string;
  thumbnailUrl?: string | null;
  alt?: string;
  mediaType?: MediaItemType;
  filename?: string;
};