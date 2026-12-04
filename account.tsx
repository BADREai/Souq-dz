import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Empty, Shell } from "@/components/market";
import { UserButton, RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { deleteMyAccount, getDashboard, getMyProfile, saveProfile, setListingStatus } from "@/lib/souq/api";
import { formatPrice } from "@/lib/souq/format";
import { WILAYAS, communesFor } from "@/lib/souq/geo";
import { errText, useI18n } from "@/lib/souq/i18n";
import type { Dashboard, MyListing, Profile } from "@/lib/souq/types";

export const Route = createFileRoute("/account")({ component: AccountPage });

function AccountPage() {
  const { t, lang } = useI18n();
  const { user, isPending } = useCurrentUserState();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<Dashboard | null>(null);
  const [listings, setListings] = useState<MyListing[]>([]);
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState(false);

  const load = () => {
    if (!user) return;
    getMyProfile().then(setProfile).catch(() => setProfile(null));
    getDashboard()
      .then((data) => {
        setStats(data.stats);
        setListings(data.listings);
      })
      .catch(() => undefined);
  };

  useEffect(() => {
    load();
  }, [user]);

  if (isPending) {
    return (
      <Shell>
        <p className="text-sm text-muted">{t("loading")}</p>
      </Shell>
    );
  }
  if (!user) return <Shell><RedirectToSignIn /></Shell>;

  const save = async () => {
    if (!profile) return;
    const result = await saveProfile({
      data: {
        fullName: profile.fullName,
        phone: profile.phone,
        wilayaCode: profile.wilayaCode ?? 0,
        commune: profile.commune,
        avatarUrl: profile.avatarUrl,
      },
    });
    setNote(result.ok ? t("saveProfile") : errText(t, result.error));
  };

  const status = async (id: string, next: "active" | "paused" | "sold" | "removed") => {
    const result = await setListingStatus({ data: { id, status: next } });
    if (!result.ok) setNote(errText(t, result.error));
    else load();
  };

  const communes = communesFor(profile?.wilayaCode ?? 16);

  return (
    <Shell>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("account")}</h1>
        <UserButton />
      </div>
      {profile ? (
        <div className="mb-5 space-y-3 rounded-3xl bg-surface p-4 ring-1 ring-line">
          <p className="text-xs text-muted">{profile.email}</p>
          <label className="block text-sm">
            <span className="mb-1 block font-semibold">{t("name")}</span>
            <input value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} className="h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-semibold">{t("phone")}</span>
            <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line" />
            <span className="mt-1 block text-xs text-muted">{t("notSms")}</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">{t("wilaya")}</span>
              <select
                value={profile.wilayaCode ?? ""}
                onChange={(e) => {
                  const wilayaCode = Number(e.target.value) || null;
                  const commune = wilayaCode ? communesFor(wilayaCode)[0]?.ar ?? "" : "";
                  setProfile({ ...profile, wilayaCode, commune });
                }}
                className="h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line"
              >
                <option value="">{t("any")}</option>
                {WILAYAS.map((row) => (
                  <option key={row.code} value={row.code}>
                    {lang === "ar" ? row.ar : row.fr}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">{t("commune")}</span>
              <select value={profile.commune} onChange={(e) => setProfile({ ...profile, commune: e.target.value })} className="h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line">
                {communes.map((row) => (
                  <option key={row.ar} value={row.ar}>
                    {lang === "ar" ? row.ar : row.fr}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="text-xs text-muted">
            {t("joined")} {profile.createdAt}
          </p>
          <button type="button" onClick={() => void save()} className="h-11 w-full rounded-xl bg-primary font-bold text-primary-ink">
            {t("saveProfile")}
          </button>
          {profile.isOwner ? (
            <div className="space-y-2">
              <p className="rounded-2xl bg-soft px-3 py-2 text-sm leading-relaxed">{t("soleAdmin")}</p>
              <Link to="/admin" className="flex h-11 items-center justify-center rounded-xl bg-ink font-bold text-bg">
                {t("adminTitle")}
              </Link>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-muted">{t("loading")}</p>
      )}

      {stats ? (
        <div className="mb-5 grid grid-cols-3 gap-2 text-center">
          {[
            [t("statsActive"), stats.active],
            [t("statsViews"), stats.views],
            [t("statsContacts"), stats.contacts],
            [t("paused"), stats.paused],
            [t("sold"), stats.sold],
            [t("favorites"), stats.favorites],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-2xl bg-surface p-3 ring-1 ring-line">
              <p className="text-lg font-bold">{value}</p>
              <p className="text-[11px] text-muted">{label}</p>
            </div>
          ))}
        </div>
      ) : null}

      <h2 className="mb-3 text-lg font-bold">{t("myAds")}</h2>
      {listings.length ? (
        <div className="space-y-3">
          {listings.map((item) => (
            <article key={item.id} className="flex gap-3 rounded-2xl bg-surface p-3 ring-1 ring-line">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-soft">
                {item.imageUrl ? <img src={item.imageUrl} alt="" className="h-full w-full object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{item.title}</p>
                <p className="text-sm font-bold text-primary">{formatPrice(item.priceDzd, lang)}</p>
                <p className="text-xs text-muted">
                  {item.status === "active"
                    ? t("active")
                    : item.status === "paused"
                      ? t("paused")
                      : item.status === "sold"
                        ? t("sold")
                        : item.status === "pending"
                          ? t("pendingReview")
                          : item.status === "rejected"
                            ? t("rejected")
                            : item.status}{" "}
                  · {item.viewsCount} {t("viewsShort")} · {item.contactsCount} {t("contact")}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
                  <Link to="/sell/$id" params={{ id: item.id }} className="rounded-full bg-soft px-2 py-1">
                    {t("edit")}
                  </Link>
                  {item.status === "active" ? (
                    <button type="button" onClick={() => void status(item.id, "paused")} className="rounded-full bg-soft px-2 py-1">
                      {t("pause")}
                    </button>
                  ) : null}
                  {item.status === "paused" || item.status === "sold" ? (
                    <button type="button" onClick={() => void status(item.id, "active")} className="rounded-full bg-soft px-2 py-1">
                      {t("resume")}
                    </button>
                  ) : null}
                  {item.status !== "sold" ? (
                    <button type="button" onClick={() => void status(item.id, "sold")} className="rounded-full bg-soft px-2 py-1">
                      {t("markSold")}
                    </button>
                  ) : null}
                  <button type="button" onClick={() => void status(item.id, "removed")} className="rounded-full bg-soft px-2 py-1 text-danger">
                    {t("remove")}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty text={t("emptyMine")} />
      )}

      {note ? <p className="mt-4 text-sm font-semibold text-primary">{note}</p> : null}

      {profile && !profile.isOwner ? (
        <div className="mt-8 space-y-2">
          <p className="text-sm text-muted">{t("deleteHint")}</p>
          {confirm ? (
            <button
              type="button"
              onClick={() =>
                void deleteMyAccount().then((result) => {
                  setNote(result.ok ? t("accountGone") : errText(t, result.error));
                  setConfirm(false);
                })
              }
              className="h-11 w-full rounded-xl bg-danger font-bold text-danger-ink"
            >
              {t("confirmDelete")}
            </button>
          ) : (
            <button type="button" onClick={() => setConfirm(true)} className="h-11 w-full rounded-xl font-bold text-danger ring-1 ring-danger">
              {t("deleteAccount")}
            </button>
          )}
        </div>
      ) : null}
    </Shell>
  );
}
