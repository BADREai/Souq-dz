import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Note, Shell } from "@/components/market";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { adminAct, getAdminData, saveMarketSettings } from "@/lib/souq/api";
import { formatPrice } from "@/lib/souq/format";
import { errText, useI18n } from "@/lib/souq/i18n";
import type { AdminCategoryStat, AdminListing, AdminOverview, AdminReport, AdminUser, MarketSettings } from "@/lib/souq/types";

export const Route = createFileRoute("/admin")({ component: AdminPage });

function AdminPage() {
  const { t, lang } = useI18n();
  const { user, isPending } = useCurrentUserState();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [categories, setCategories] = useState<AdminCategoryStat[]>([]);
  const [settings, setSettings] = useState<MarketSettings>({ noticeAr: "", noticeFr: "", reviewRequired: false });
  const [note, setNote] = useState("");
  const [forbidden, setForbidden] = useState(false);

  const load = () => {
    getAdminData()
      .then((result) => {
        if (!result.ok) {
          setForbidden(true);
          setNote(errText(t, result.error));
          return;
        }
        setForbidden(false);
        setOverview(result.data.overview);
        setReports(result.data.reports);
        setUsers(result.data.users);
        setListings(result.data.listings);
        setCategories(result.data.categories);
        setSettings(result.data.settings);
      })
      .catch(() => setForbidden(true));
  };

  useEffect(() => {
    if (user) load();
  }, [user]);

  const act = async (action: string, id: string) => {
    const result = await adminAct({ data: { action, id } });
    setNote(result.ok ? t("resolve") : errText(t, result.error));
    if (result.ok) load();
  };

  const saveSettings = async () => {
    const result = await saveMarketSettings({ data: settings });
    setNote(result.ok ? t("saveNotice") : errText(t, result.error));
  };

  if (isPending) {
    return (
      <Shell>
        <p>{t("loading")}</p>
      </Shell>
    );
  }
  if (!user) {
    return (
      <Shell>
        <RedirectToSignIn />
      </Shell>
    );
  }

  const maxCat = Math.max(1, ...categories.map((row) => row.count));
  const statusLabel = (status: string) =>
    status === "active"
      ? t("active")
      : status === "pending"
        ? t("pendingReview")
        : status === "rejected"
          ? t("rejected")
          : status === "sold"
            ? t("sold")
            : status === "paused"
              ? t("paused")
              : status;

  return (
    <Shell>
      <h1 className="mb-2 text-2xl font-bold">{t("adminTitle")}</h1>
      <p className="mb-4 text-sm leading-relaxed text-muted">{t("soleAdmin")}</p>
      {forbidden ? <Note text={t("adminOnly")} /> : null}
      {overview ? (
        <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            [t("totalUsers"), overview.users],
            [t("activeAds"), overview.active],
            [t("pendingAds"), overview.pending],
            [t("openReports"), overview.openReports],
            [t("soldAds"), overview.sold],
            [t("chatsCount"), overview.chats],
            [t("bannedUsers"), overview.banned],
            [t("verifiedSellers"), overview.verified],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-2xl bg-surface p-3 ring-1 ring-line">
              <p className="text-xl font-bold">{value}</p>
              <p className="text-xs text-muted">{label}</p>
            </div>
          ))}
        </div>
      ) : null}

      {categories.length ? (
        <section className="mb-5 rounded-3xl bg-surface p-4 ring-1 ring-line">
          <h2 className="mb-3 font-bold">{t("categoriesChart")}</h2>
          <div className="space-y-2">
            {categories.map((row) => (
              <div key={row.nameAr}>
                <div className="mb-1 flex justify-between text-xs">
                  <span>{lang === "ar" ? row.nameAr : row.nameFr}</span>
                  <span className="font-bold">{row.count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-soft">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((row.count / maxCat) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mb-5 space-y-3 rounded-3xl bg-surface p-4 ring-1 ring-line">
        <h2 className="font-bold">{t("marketSettings")}</h2>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={settings.reviewRequired}
            onChange={(e) => setSettings({ ...settings, reviewRequired: e.target.checked })}
            className="mt-1 h-4 w-4"
          />
          <span>
            <span className="block font-semibold">{t("reviewBefore")}</span>
            <span className="text-muted">{t("reviewBeforeHint")}</span>
          </span>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-semibold">{t("announcement")}</span>
          <input
            value={settings.noticeAr}
            onChange={(e) => setSettings({ ...settings, noticeAr: e.target.value })}
            placeholder={t("announcementPh")}
            className="mb-2 h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line"
          />
          <input
            value={settings.noticeFr}
            onChange={(e) => setSettings({ ...settings, noticeFr: e.target.value })}
            placeholder="FR"
            className="h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line"
          />
        </label>
        <button type="button" onClick={() => void saveSettings()} className="h-11 w-full rounded-xl bg-primary font-bold text-primary-ink">
          {t("saveNotice")}
        </button>
      </section>

      <h2 className="mb-2 font-bold">{t("reports")}</h2>
      <div className="mb-5 space-y-2">
        {reports.length ? (
          reports.map((report) => (
            <article key={report.id} className="rounded-2xl bg-surface p-3 text-sm ring-1 ring-line">
              <p className="font-bold">
                {report.reason} · {report.status === "open" ? t("open") : t("resolve")}
              </p>
              <p>{report.listingTitle || report.details || t("none")}</p>
              {report.status === "open" ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" onClick={() => void act("resolve", report.id)} className="rounded-full bg-soft px-3 py-2 text-xs font-bold">
                    {t("resolve")}
                  </button>
                  {report.listingId ? (
                    <button type="button" onClick={() => void act("remove", report.listingId!)} className="rounded-full bg-soft px-3 py-2 text-xs font-bold text-danger">
                      {t("hideListing")}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </article>
          ))
        ) : (
          <p className="text-sm text-muted">{t("noReports")}</p>
        )}
      </div>

      <h2 className="mb-2 font-bold">{t("users")}</h2>
      <div className="mb-5 space-y-2">
        {users.map((row) => (
          <article key={row.userId} className="rounded-2xl bg-surface p-3 text-sm ring-1 ring-line">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-bold">
                  {row.fullName || t("guest")}
                  {row.role === "admin" ? ` · ${t("ownerBadge")}` : ""}
                  {row.verified ? ` · ${t("verified")}` : ""}
                </p>
                <p className="text-xs text-muted">
                  {row.accountStatus} · {row.phone || t("none")}
                </p>
              </div>
            </div>
            {row.role !== "admin" ? (
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void act(row.accountStatus === "banned" ? "unban" : "ban", row.userId)}
                  className="rounded-full bg-soft px-3 py-2 text-xs font-bold"
                >
                  {row.accountStatus === "banned" ? t("unban") : t("ban")}
                </button>
                <button
                  type="button"
                  onClick={() => void act(row.verified ? "unverify" : "verify", row.userId)}
                  className="rounded-full bg-soft px-3 py-2 text-xs font-bold"
                >
                  {row.verified ? t("unverifySeller") : t("verifySeller")}
                </button>
              </div>
            ) : null}
          </article>
        ))}
      </div>

      <h2 className="mb-2 font-bold">{t("ads")}</h2>
      <div className="space-y-2">
        {listings.map((row) => (
          <article key={row.id} className="rounded-2xl bg-surface p-3 text-sm ring-1 ring-line">
            <p className="font-bold">{row.title}</p>
            <p className="line-clamp-2 text-xs text-muted">{row.description}</p>
            <p className="mt-1 text-xs text-muted">
              {formatPrice(row.priceDzd, lang)} · {statusLabel(row.status)}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {row.status === "pending" || row.status === "rejected" ? (
                <button type="button" onClick={() => void act("approve", row.id)} className="rounded-full bg-primary px-3 py-2 text-xs font-bold text-primary-ink">
                  {t("approve")}
                </button>
              ) : null}
              {row.status !== "rejected" && row.status !== "sold" ? (
                <button type="button" onClick={() => void act("reject", row.id)} className="rounded-full bg-soft px-3 py-2 text-xs font-bold">
                  {t("reject")}
                </button>
              ) : null}
              {row.status === "active" ? (
                <button type="button" onClick={() => void act(row.featured ? "unfeature" : "feature", row.id)} className="rounded-full bg-soft px-3 py-2 text-xs font-bold">
                  {row.featured ? t("unfeature") : t("feature")}
                </button>
              ) : null}
              <button type="button" onClick={() => void act("remove", row.id)} className="rounded-full bg-soft px-3 py-2 text-xs font-bold text-danger">
                {t("remove")}
              </button>
            </div>
          </article>
        ))}
      </div>
      {note ? <p className="mt-4 text-sm font-semibold">{note}</p> : null}
    </Shell>
  );
}
