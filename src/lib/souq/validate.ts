import type { ListingDraft, SearchInput } from "./types";

const BANNED = [
  "كوكايين",
  "هيروين",
  "حشيش",
  "قنب هندي",
  "سلاح ناري",
  "مسدس",
  "كلاشنيكوف",
  "cocaine",
  "héroïne",
  "heroine",
  "cannabis",
  "arme à feu",
  "arme a feu",
  "pistolet",
  "kalachnikov",
];

export function clip(value: unknown, max: number): string {
  return String(value ?? "")
    .replace(/\u0000/g, "")
    .trim()
    .slice(0, max);
}

export function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[ً-ْ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function containsBanned(text: string): boolean {
  const n = normalizeSearch(text);
  return BANNED.some((word) => n.includes(normalizeSearch(word)));
}

/** Algerian numbers: 10 digits, mobile 05/06/07 or landline 02/03/04. */
export function normalizePhone(input: string): string | null {
  let n = input.replace(/[^\d+]/g, "");
  if (n.startsWith("+213")) n = `0${n.slice(4)}`;
  else if (n.startsWith("00213")) n = `0${n.slice(5)}`;
  else if (n.startsWith("213") && n.length === 12) n = `0${n.slice(3)}`;
  if (!/^0[2-7]\d{8}$/.test(n)) return null;
  return n;
}

export function formatPhone(n: string): string {
  if (n.length !== 10) return n;
  return `${n.slice(0, 4)} ${n.slice(4, 6)} ${n.slice(6, 8)} ${n.slice(8)}`;
}

export function isAllowedImage(url: string): boolean {
  if (/^\/listings\/[a-z0-9.-]+$/i.test(url)) return true;
  if (/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(url) && url.length <= 380_000) {
    return true;
  }
  return false;
}

export function cleanSearch(input: unknown): SearchInput {
  const s = (input ?? {}) as Partial<SearchInput>;
  const condition = s.condition === "new" || s.condition === "used" ? s.condition : "";
  const sort =
    s.sort === "views" || s.sort === "price_asc" || s.sort === "price_desc" ? s.sort : "new";
  return {
    q: clip(s.q, 80),
    categoryId: clip(s.categoryId, 40),
    wilayaCode: Math.max(0, Math.min(58, Math.trunc(Number(s.wilayaCode) || 0))),
    commune: clip(s.commune, 80),
    minPrice: Math.max(0, Math.trunc(Number(s.minPrice) || 0)),
    maxPrice: Math.max(0, Math.trunc(Number(s.maxPrice) || 0)),
    condition,
    sort,
    featuredOnly: Boolean(s.featuredOnly),
    sellerId: clip(s.sellerId, 80),
    limit: Math.min(48, Math.max(1, Math.trunc(Number(s.limit) || 24))),
    offset: Math.min(500, Math.max(0, Math.trunc(Number(s.offset) || 0))),
  };
}

export function validateDraft(input: unknown): { ok: true; data: ListingDraft } | { ok: false; error: string } {
  const raw = (input ?? {}) as Partial<ListingDraft>;
  const title = clip(raw.title, 80);
  const description = clip(raw.description, 2000);
  const categoryId = clip(raw.categoryId, 40);
  const commune = clip(raw.commune, 80);
  const phone = normalizePhone(String(raw.phone ?? ""));
  const price = Math.trunc(Number(raw.priceDzd) || 0);
  const condition = raw.condition === "new" ? "new" : raw.condition === "used" ? "used" : "";
  const delivery = raw.delivery === "delivery" ? "delivery" : raw.delivery === "handoff" ? "handoff" : "";
  const images = Array.isArray(raw.images) ? raw.images.filter((item) => typeof item === "string") : [];
  if (title.length < 4) return { ok: false, error: "title" };
  if (description.length < 10) return { ok: false, error: "description" };
  if (!categoryId) return { ok: false, error: "category" };
  if (price < 1 || price > 2_000_000_000) return { ok: false, error: "price" };
  if (!condition || !delivery) return { ok: false, error: "invalid" };
  if (!phone) return { ok: false, error: "phone" };
  if (!commune || !Number(raw.wilayaCode)) return { ok: false, error: "wilaya" };
  if (images.length < 1 || images.length > 8) return { ok: false, error: "images" };
  if (images.some((url) => !isAllowedImage(url))) return { ok: false, error: "images" };
  if (containsBanned(`${title}\n${description}`)) return { ok: false, error: "banned" };
  return {
    ok: true,
    data: {
      title,
      description,
      categoryId,
      priceDzd: price,
      condition,
      wilayaCode: Math.trunc(Number(raw.wilayaCode)),
      commune,
      phone,
      showPhone: raw.showPhone !== false,
      allowChat: raw.allowChat !== false,
      negotiable: Boolean(raw.negotiable),
      delivery,
      images,
    },
  };
}
