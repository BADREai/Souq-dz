import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CardGrid, Section, Shell, categoryIcon, Note } from "@/components/market";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { browseSearch } from "@/lib/souq/browse";
import { getHome, getMyProfile, searchListings } from "@/lib/souq/api";
import { formatPrice } from "@/lib/souq/format";
import { POPULAR_WILAYAS, WILAYAS } from "@/lib/souq/geo";
import { useI18n } from "@/lib/souq/i18n";
import { readRecent, type RecentItem } from "@/lib/souq/recent";
import type { ListingCard } from "@/lib/souq/types";

export const Route = createFileRoute("/")({
  loader: () => getHome(),
  component: Home,
});

function Home() {
  const { t, lang } = useI18n();
  const home = Route.useLoaderData();
  const { user, isPending } = useCurrentUserState();
  const [nearby, setNearby] = useState<ListingCard[] | null>(null);
  const [recent, setRecent] = useState<RecentItem[]>([]);

  useEffect(() => {
    setRecent(readRecent());
  }, []);

  useEffect(() => {
    if (isPending || !user) return;
    let live = true;
    getMyProfile()
      .then(async (profile) => {
        if (!profile.wilayaCode) {
          if (live) setNearby([]);
          return;
        }
        const result = await searchListings({
          data: {
            q: "",
            categoryId: "",
            wilayaCode: profile.wilayaCode,
            commune: "",
            minPrice: 0,
            maxPrice: 0,
            condition: "",
            sort: "new",
            featuredOnly: false,
            sellerId: "",
            limit: 4,
            offset: 0,
          },
        });
        if (live) setNearby(result.items);
      })
      .catch(() => {
        if (live) setNearby([]);
      });
    return () => {
      live = false;
    };
  }, [user, isPending]);

  return (
    <Shell>
      <div className="mb-5 overflow-hidden rounded-3xl bg-primary px-5 py-6 text-primary-ink">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-80">SOUQ DZ</p>
        <h1 className="mt-1 text-2xl font-bold leading-tight">{t("slogan")}</h1>
        <p className="mt-2 max-w-md text-sm opacity-90">{t("sellPitch")}</p>
        <Link
          to="/sell"
          className="mt-4 inline-flex h-11 items-center rounded-full bg-surface px-5 text-sm font-bold text-primary"
        >
          {t("sell")}
        </Link>
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-primary-ink/15 px-3 py-1">{t("trustFree")}</span>
          <span className="rounded-full bg-primary-ink/15 px-3 py-1">{t("trustDirect")}</span>
          <span className="rounded-full bg-primary-ink/15 px-3 py-1">{t("trustPlaces")}</span>
        </div>
      </div>

      {lang === "ar" && home.noticeAr ? <div className="mb-5"><Note text={home.noticeAr} /></div> : null}
      {lang === "fr" && home.noticeFr ? <div className="mb-5"><Note text={home.noticeFr} /></div> : null}

      <section className="mb-6">
        <h2 className="mb-3 text-lg font-bold">{t("categories")}</h2>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {(home?.categories ?? []).map((cat) => {
            const Icon = categoryIcon(cat.icon);
            const label = lang === "ar" ? cat.nameAr : cat.nameFr;
            return (
              <Link
                key={cat.id}
                to="/search"
                search={browseSearch({ category: cat.id })}
                className="flex flex-col items-center gap-1 rounded-2xl bg-surface px-1 py-3 text-center ring-1 ring-line"
              >
                <Icon className="h-5 w-5 text-primary" />
                <span className="line-clamp-2 text-[11px] font-semibold leading-tight">{label}</span>
                <span className="text-[11px] text-muted">{cat.count}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mb-6">
        <h2 className="mb-3 text-lg font-bold">{t("wilaya")}</h2>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {POPULAR_WILAYAS.map((code) => {
            const row = WILAYAS.find((item) => item.code === code);
            if (!row) return null;
            return (
              <Link
                key={code}
                to="/search"
                search={browseSearch({ wilaya: code })}
                className="shrink-0 rounded-full bg-surface px-3 py-2 text-sm font-semibold ring-1 ring-line"
              >
                {lang === "ar" ? row.ar : row.fr}
              </Link>
            );
          })}
        </div>
      </section>

      <div className="space-y-8">
          {recent.length ? (
            <section>
              <h2 className="mb-3 text-lg font-bold">{t("recent")}</h2>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {recent.map((item) => (
                  <Link key={item.id} to="/listing/$id" params={{ id: item.id }} className="w-36 shrink-0 overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
                    <div className="aspect-[4/3] bg-soft">
                      {item.imageUrl ? <img src={item.imageUrl} alt="" className="h-full w-full object-cover" /> : null}
                    </div>
                    <div className="space-y-1 p-2">
                      <p className="text-sm font-bold text-primary">{formatPrice(item.priceDzd, lang)}</p>
                      <p className="line-clamp-2 text-xs font-semibold">{item.title}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
          <Section title={t("featured")} search={browseSearch({ featured: true })}>
            <CardGrid items={home.featured} />
          </Section>
          <Section title={t("nearby")}>
            {!user ? (
              <Note text={t("nearbyEmptyOut")} />
            ) : nearby && nearby.length === 0 ? (
              <Note text={t("nearbyEmptyIn")} />
            ) : (
              <CardGrid items={nearby ?? []} />
            )}
          </Section>
          <Section title={t("latest")} search={browseSearch()}>
            <CardGrid items={home.latest} />
          </Section>
          <Section title={t("popular")} search={browseSearch({ sort: "views" })}>
            <CardGrid items={home.popular} />
          </Section>
          <Section title={t("affordable")} search={browseSearch({ sort: "price_asc" })}>
            <CardGrid items={home.affordable} />
          </Section>
          <Note text={t("demoNote")} />
          <Note text={t("safetyNote")} />
        </div>
    </Shell>
  );
}
