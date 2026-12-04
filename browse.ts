export type BrowseSearch = {
  q: string;
  category: string;
  wilaya: number;
  condition: "" | "new" | "used";
  sort: "new" | "views" | "price_asc" | "price_desc";
  min: number;
  max: number;
  featured: boolean;
};

export function browseSearch(partial: Partial<BrowseSearch> = {}): BrowseSearch {
  return {
    q: "",
    category: "",
    wilaya: 0,
    condition: "",
    sort: "new",
    min: 0,
    max: 0,
    featured: false,
    ...partial,
  };
}

export function parseBrowse(search: Record<string, unknown>): BrowseSearch {
  const condition = search.condition === "new" || search.condition === "used" ? search.condition : "";
  const sort =
    search.sort === "views" || search.sort === "price_asc" || search.sort === "price_desc" ? search.sort : "new";
  return {
    q: typeof search.q === "string" ? search.q.slice(0, 80) : "",
    category: typeof search.category === "string" ? search.category.slice(0, 40) : "",
    wilaya: Math.max(0, Math.min(58, Math.trunc(Number(search.wilaya) || 0))),
    condition,
    sort,
    min: Math.max(0, Math.trunc(Number(search.min) || 0)),
    max: Math.max(0, Math.trunc(Number(search.max) || 0)),
    featured: search.featured === true || search.featured === "1" || search.featured === "true",
  };
}
