export type RecentItem = {
  id: string;
  title: string;
  priceDzd: number;
  imageUrl: string | null;
  place: string;
};

const KEY = "souq-recent";

export function readRecent(): RecentItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]") as RecentItem[];
    if (!Array.isArray(raw)) return [];
    return raw.filter((item) => item && typeof item.id === "string" && typeof item.title === "string").slice(0, 8);
  } catch {
    return [];
  }
}

export function pushRecent(item: RecentItem) {
  const next = [item, ...readRecent().filter((row) => row.id !== item.id)].slice(0, 8);
  localStorage.setItem(KEY, JSON.stringify(next));
}
