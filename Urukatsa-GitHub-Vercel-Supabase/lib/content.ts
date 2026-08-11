export const categories = [
  "Action",
  "Adventure",
  "Historical",
  "Time travel",
  "Thriller",
  "Romance",
  "Philosophical",
  "Science fiction",
] as const;

export type Category = (typeof categories)[number];
export type MediaType = "comic" | "video";

export type Episode = {
  id: string;
  number: number;
  title: string;
  assetUrl?: string;
  assetPath?: string;
  thumbnailUrl?: string;
  duration?: string;
};

export type MediaItem = {
  id: string;
  slug: string;
  title: string;
  type: MediaType;
  category: Category;
  description: string;
  poster: string;
  posterPath?: string;
  pseudonym: string;
  uploaderId?: string;
  year: number;
  views: string;
  episodes: Episode[];
};

export const sampleItems: MediaItem[] = [
  {
    id: "sample-ember",
    slug: "ember-sky",
    title: "Ember Sky",
    type: "comic",
    category: "Science fiction",
    description: "When the sun begins remembering the future, a young engineer must choose which version of her city deserves to survive.",
    poster: "/posters/ember-sky.png",
    pseudonym: "ZOKO",
    year: 2026,
    views: "28.4K reads",
    episodes: [
      { id: "e1", number: 1, title: "The Second Sunrise" },
      { id: "e2", number: 2, title: "City of Glass" },
      { id: "e3", number: 3, title: "A Message From Tomorrow" },
    ],
  },
  {
    id: "sample-drum",
    slug: "drum-of-tomorrow",
    title: "Drum of Tomorrow",
    type: "video",
    category: "Time travel",
    description: "A museum archivist strikes a forbidden royal drum and wakes in a kingdom that history insists never existed.",
    poster: "/posters/drum-of-tomorrow.png",
    pseudonym: "KOKO",
    year: 2026,
    views: "16.9K views",
    episodes: [
      { id: "d1", number: 1, title: "The Sound Beneath the Floor", duration: "12:18" },
      { id: "d2", number: 2, title: "A King Without a Name", duration: "15:42" },
      { id: "d3", number: 3, title: "Return Before Dawn", duration: "18:05" },
    ],
  },
  {
    id: "sample-silences",
    slug: "between-silences",
    title: "Between Silences",
    type: "comic",
    category: "Philosophical",
    description: "Two strangers discover they share the same recurring memory, but only one of them believes it truly happened.",
    poster: "/posters/between-silences.png",
    pseudonym: "INKWELL",
    year: 2025,
    views: "11.2K reads",
    episodes: [
      { id: "s1", number: 1, title: "The Unsaid Thing" },
      { id: "s2", number: 2, title: "A Memory With Two Owners" },
    ],
  },
  {
    id: "sample-iron",
    slug: "iron-market",
    title: "Iron Market",
    type: "video",
    category: "Thriller",
    description: "A quiet street vendor witnesses a political exchange and has one night to trade the secret before it trades him.",
    poster: "/posters/iron-market.png",
    pseudonym: "NOVA 8",
    year: 2026,
    views: "9.1K views",
    episodes: [
      { id: "i1", number: 1, title: "Closing Time", duration: "09:44" },
      { id: "i2", number: 2, title: "The Red Ledger", duration: "11:02" },
    ],
  },
  {
    id: "sample-river",
    slug: "where-the-river-waits",
    title: "Where the River Waits",
    type: "comic",
    category: "Romance",
    description: "Every rainy season, two childhood friends meet at the same riverbank and pretend that time has not changed them.",
    poster: "/posters/where-the-river-waits.png",
    pseudonym: "MARA",
    year: 2025,
    views: "22.7K reads",
    episodes: [
      { id: "r1", number: 1, title: "First Rain" },
      { id: "r2", number: 2, title: "What We Carried" },
      { id: "r3", number: 3, title: "The Long Way Home" },
    ],
  },
  {
    id: "sample-lion",
    slug: "the-last-lion-banner",
    title: "The Last Lion Banner",
    type: "video",
    category: "Historical",
    description: "A disgraced messenger crosses a fractured kingdom carrying the final letter of a queen history tried to erase.",
    poster: "/posters/last-lion-banner.png",
    pseudonym: "UMUSIZI",
    year: 2026,
    views: "34.5K views",
    episodes: [
      { id: "l1", number: 1, title: "The Queen's Letter", duration: "21:12" },
      { id: "l2", number: 2, title: "Three Roads North", duration: "19:38" },
    ],
  },
];

export function getSampleItem(slug: string) {
  return sampleItems.find((item) => item.slug === slug);
}
