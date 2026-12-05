import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CardGrid, Empty, Shell } from "@/components/market";
import { browseSearch, parseBrowse, type BrowseSearch } from "@/lib/souq/browse";
import { searchListings, listCommunes } from "@/lib/souq/api";
import { CATEGORIES } from "@/lib/souq/categories";
import { WILAYAS } from "@/lib/souq/geo";
import { useI18n } from "@/lib/souq/i18n";
import type { CommuneRow, ListingCard } from "@/lib/souq/types";

export const Route = createFileRoute("/search")({
  validateSearch: (search) => parseBrowse(search as Record<string, unknown>),
  component: SearchPage,
});

function SearchPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { t, lang } = useI18n();
  const [draft, setDraft] = useState<BrowseSearch>(search);
  const [items, setItems] = useState<ListingCard[]>([]);
  const [total, setTotal] = useState(0);
  const [communes, setCommunes] = useState<CommuneRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setDraft(search);
  }, [search]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    searchListings({
      data: {
        q: search.q,
        categoryId: search.category,
        wilayaCode: search.wilaya,
        commune: "",
        minPrice: search.min,
        maxPrice: search.max,
        condition: search.condition,
        sort: search.sort,
        featuredOnly: search.featured,
        sellerId: "",
        limit: 24,
        offset: 0,
      },
    })
      .then((result) => {
        if (!live) return;
        setItems(result.items);
        setTotal(result.total);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [search]);

  useEffect(() => {
    if (!draft.wilaya) {
      setCommunes([]);
      return;
    }
    let live = true;
    listCommunes({ data: draft.wilaya })
      .then((rows) => {
        if (live) setCommunes(rows);
      })
      .catch(() => {
        if (live) setCommunes([]);
      });
    return () => {
      live = false;
    };
  }, [draft.wilaya]);

  const apply = () => {
    void navigate({ to: "/search", search: browseSearch(draft) });
  };

  return (
    <Shell>
      <div className="mb-4 flex items-end justify-between">
        <h1 className="text-2xl font-bold">{t("search")}</h1>
        <p className="text-sm text-muted">
          {loading ? t("loading") : `${total} ${t("results")}`}
        </p>
      </div>
      <div className="mb-4 grid gap-3 rounded-3xl bg-surface p-4 ring-1 ring-line sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block font-semibold">{t("category")}</span>
          <select
            value={draft.category}
            onChange={(e) => setDraft({ ...draft, category: e.target.value })}
            className="h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line"
          >
            <option value="">{t("any")}</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {lang === "ar" ? cat.ar : cat.fr}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-semibold">{t("wilaya")}</span>
          <select
            value={draft.wilaya || ""}
            onChange={(e) => setDraft({ ...draft, wilaya: Number(e.target.value) || 0 })}
            className="h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line"
          >
            <option value="">{t("allWilayas")}</option>
            {WILAYAS.map((row) => (
              <option key={row.code} value={row.code}>
                {row.code} — {lang === "ar" ? row.ar : row.fr}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-semibold">{t("commune")}</span>
          <select
            value=""
            onChange={() => undefined}
            className="h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line"
            disabled
          >
            <option value="">{communes.length ? t("any") : t("any")}</option>
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-semibold">{t("condition")}</span>
          <select
            value={draft.condition}
            onChange={(e) => setDraft({ ...draft, condition: e.target.value as BrowseSearch["condition"] })}
            className="h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line"
          >
            <option value="">{t("any")}</option>
            <option value="new">{t("new")}</option>
            <option value="used">{t("used")}</option>
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-semibold">{t("minPrice")}</span>
          <input
            inputMode="numeric"
            value={draft.min || ""}
            onChange={(e) => setDraft({ ...draft, min: Number(e.target.value.replace(/\D/g, "")) || 0 })}
            className="h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-semibold">{t("maxPrice")}</span>
          <input
            inputMode="numeric"
            value={draft.max || ""}
            onChange={(e) => setDraft({ ...draft, max: Number(e.target.value.replace(/\D/g, "")) || 0 })}
            className="h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-semibold">{t("sort")}</span>
          <select
            value={draft.sort}
            onChange={(e) => setDraft({ ...draft, sort: e.target.value as BrowseSearch["sort"] })}
            className="h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line"
          >
            <option value="new">{t("sortNew")}</option>
            <option value="views">{t("sortViews")}</option>
            <option value="price_asc">{t("sortPriceAsc")}</option>
            <option value="price_desc">{t("sortPriceDesc")}</option>
          </select>
        </label>
        <label className="flex items-center gap-2 self-end text-sm font-semibold">
          <input
            type="checkbox"
            checked={draft.featured}
            onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
          />
          {t("featured")}
        </label>
        <button type="button" onClick={apply} className="h-11 rounded-xl bg-primary font-bold text-primary-ink sm:col-span-2">
          {t("apply")}
        </button>
      </div>
      {loading ? <p className="text-sm text-muted">{t("loading")}</p> : items.length ? <CardGrid items={items} /> : <Empty text={t("noResults")} />}
    </Shell>
  );
}
