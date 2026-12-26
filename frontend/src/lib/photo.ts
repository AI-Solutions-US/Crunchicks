/** The same photo in several widths, smallest first. Paths are on the API. */
export type PhotoFile = { url: string; width: number; height: number };

export type Photo = {
  /** What the photo shows, for people who cannot see it. */
  alt: string;
  files: PhotoFile[];
  /** Made with AI, not photographed; customers are told. */
  aiMade?: boolean;
};
