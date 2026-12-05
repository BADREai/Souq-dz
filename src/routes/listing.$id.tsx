import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { CardGrid, Empty, Note, Shell } from "@/components/market";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import {
  createReport,
  createReview,
  getListing,
  myFavoriteIds,
  recordContact,
  recordView,
  startChat,
  toggleFavorite,
} from "@/lib/souq/api";
import { browseSearch } from "@/lib/souq/browse";
import { formatDay, formatPrice, formatWhen, whatsappHref } from "@/lib/souq/format";
import { errText, useI18n } from "@/lib/souq/i18n";
import { pushRecent } from "@/lib/souq/recent";
import { formatPhone } from "@/lib/souq/validate";
import type { ListingDetail } from "@/lib/souq/types";

export const Route = createFileRoute("/listing/$id")({ component: ListingPage });

function ListingPage() {
  const { id } = Route.useParams();
  const { t, lang } = useI18n();
  const { user } = useCurrentUserState();
  const navigate = useNavigate();
  const [item, setItem] = useState<ListingDetail | null | undefined>(undefined);
  const [photo, setPhoto] = useState(0);
  const [phoneOn, setPhoneOn] = useState(false);
  const [fav, setFav] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("fraud");
  const [details, setDetails] = useState("");
  const [note, setNote] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  useEffect(() => {
    let live = true;
    setItem(undefined);
    getListing({ data: { id } })
      .then((row) => {
        if (!live) return;
        setItem(row);
        setPhoto(0);
        if (row) {
          const place = lang === "ar" ? `${row.commune} · ${row.wilayaAr}` : `${row.communeFr} · ${row.wilayaFr}`;
          pushRecent({
            id: row.id,
            title: row.title,
            priceDzd: row.priceDzd,
            imageUrl: row.imageUrl,
            place,
          });
        }
      })
      .catch(() => {
        if (live) setItem(null);
      });
    recordView({ data: { id } }).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [id, lang]);

  useEffect(() => {
    if (!user) return;
    myFavoriteIds()
      .then((ids) => setFav(ids.includes(id)))
      .catch(() => undefined);
  }, [user, id]);

  if (item === undefined) {
    return (
      <Shell>
        <p className="text-sm text-muted">{t("loading")}</p>
      </Shell>
    );
  }
  if (!item) {
    return (
      <Shell>
        <Empty text={t("notFound")} />
      </Shell>
    );
  }

  const images = item.images.length ? item.images : item.imageUrl ? [item.imageUrl] : [];
  const place = lang === "ar" ? `${item.commune}، ${item.wilayaAr}` : `${item.communeFr}, ${item.wilayaFr}`;

  const chat = async () => {
    if (!user) {
      void navigate({ to: "/login" });
      return;
    }
    const result = await startChat({ data: { listingId: item.id } });
    if (!result.ok) {
      setNote(errText(t, result.error));
      return;
    }
    void navigate({ to: "/chats/$id", params: { id: result.data.id } });
  };

  const heart = async () => {
    if (!user) {
      void navigate({ to: "/login" });
      return;
    }
    const result = await toggleFavorite({ data: { id: item.id } });
    if (result.ok) setFav(result.data.on);
  };

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: item.title, url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(url);
    setNote(t("copied"));
  };

  const report = async () => {
    if (!user) {
      void navigate({ to: "/login" });
      return;
    }
    const result = await createReport({
      data: { listingId: item.id, reportedUserId: item.seller.id, reason, details },
    });
    setReportOpen(false);
    setNote(result.ok ? t("reportSent") : errText(t, result.error));
  };

  const review = async () => {
    const result = await createReview({ data: { listingId: item.id, rating, comment } });
    setNote(result.ok ? t("publishReview") : errText(t, result.error));
  };

  return (
    <Shell>
      <div className="overflow-hidden rounded-3xl bg-surface ring-1 ring-line">
        <div className="relative aspect-[4/3] bg-soft">
          {images[photo] ? <img src={images[photo]} alt="" className="h-full w-full object-cover" /> : null}
        </div>
        {images.length > 1 ? (
          <div className="flex gap-2 overflow-x-auto p-3">
            {images.map((src, index) => (
              <button
                key={src.slice(-24) + index}
                type="button"
                onClick={() => setPhoto(index)}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl ring-2 ${index === photo ? "ring-primary" : "ring-transparent"}`}
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        ) : null}
        <div className="space-y-3 p-4">
          <p className="text-2xl font-bold text-primary">{formatPrice(item.priceDzd, lang)}</p>
          <h1 className="text-xl font-bold leading-snug">{item.title}</h1>
          <p className="text-sm text-muted">
            {place} · {formatWhen(item.createdAt, lang)} · {item.viewsCount} {t("viewsShort")}
          </p>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full bg-soft px-2 py-1">{item.condition === "new" ? t("new") : t("used")}</span>
            {item.negotiable ? <span className="rounded-full bg-soft px-2 py-1">{t("negotiable")}</span> : null}
            <span className="rounded-full bg-soft px-2 py-1">{item.delivery === "delivery" ? t("deliveryOpt") : t("handoff")}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {item.showPhone && item.phone ? (
              phoneOn ? (
                <a
                  href={`tel:${item.phone}`}
                  onClick={() => void recordContact({ data: { id: item.id } })}
                  className="flex h-11 items-center justify-center rounded-xl bg-primary font-bold text-primary-ink"
                >
                  {formatPhone(item.phone)}
                </a>
              ) : (
                <button type="button" onClick={() => setPhoneOn(true)} className="h-11 rounded-xl bg-primary font-bold text-primary-ink">
                  {t("showPhone")}
                </button>
              )
            ) : (
              <p className="col-span-2 text-sm text-muted">{t("phoneHidden")}</p>
            )}
            {item.allowChat ? (
              <button type="button" onClick={() => void chat()} className="h-11 rounded-xl bg-ink font-bold text-bg">
                {t("chat")}
              </button>
            ) : null}
            {phoneOn && item.phone ? (
              <a
                href={whatsappHref(item.phone, item.title)}
                target="_blank"
                rel="noreferrer"
                onClick={() => void recordContact({ data: { id: item.id } })}
                className="col-span-2 flex h-11 items-center justify-center rounded-xl bg-soft font-bold text-primary"
              >
                {t("whatsapp")}
              </a>
            ) : null}
          </div>
          <div className="flex gap-2 text-sm font-semibold">
            <button type="button" onClick={() => void heart()} className="flex h-10 items-center gap-1 rounded-xl bg-soft px-3">
              <Heart className={`h-4 w-4 ${fav ? "fill-primary text-primary" : ""}`} />
              {t("favorites")}
            </button>
            <button type="button" onClick={() => void share()} className="h-10 rounded-xl bg-soft px-3">
              {t("share")}
            </button>
            <button type="button" onClick={() => setReportOpen((v) => !v)} className="h-10 rounded-xl bg-soft px-3">
              {t("report")}
            </button>
          </div>
          {note ? <p className="text-sm font-semibold text-primary">{note}</p> : null}
          {reportOpen ? (
            <div className="space-y-2 rounded-2xl bg-bg p-3">
              <p className="font-bold">{t("reportTitle")}</p>
              <select value={reason} onChange={(e) => setReason(e.target.value)} className="h-11 w-full rounded-xl bg-surface px-3 ring-1 ring-line">
                <option value="fraud">{t("reasonFraud")}</option>
                <option value="prohibited">{t("reasonBanned")}</option>
                <option value="spam">{t("reasonSpam")}</option>
                <option value="harassment">{t("reasonHarassment")}</option>
                <option value="other">{t("reasonOther")}</option>
              </select>
              <textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder={t("reportDetails")} className="w-full rounded-xl bg-surface p-3 ring-1 ring-line" rows={3} />
              <button type="button" onClick={() => void report()} className="h-11 w-full rounded-xl bg-danger font-bold text-danger-ink">
                {t("report")}
              </button>
            </div>
          ) : null}
          <h2 className="pt-2 font-bold">{t("description")}</h2>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{item.description}</p>
        </div>
      </div>

      <section className="mt-4 rounded-3xl bg-surface p-4 ring-1 ring-line">
        <h2 className="font-bold">{t("seller")}</h2>
        <p className="mt-1 text-lg font-semibold">{item.seller.name}</p>
        <p className="text-sm text-muted">
          {item.seller.isCatalog ? t("demoSeller") : t("realSeller")}
          {item.seller.verified ? ` · ${t("verified")}` : ""} · {t("memberSince")} {formatDay(item.seller.memberSince)}
        </p>
        <p className="text-sm">
          {item.seller.rating ? `${item.seller.rating.toFixed(1)} ★ · ` : ""}
          {item.seller.reviewCount} {t("reviews")} · {item.seller.activeCount} {t("activeAds")}
        </p>
      </section>

      {user && !item.seller.isCatalog && user.id !== item.seller.id ? (
        <section className="mt-4 space-y-2 rounded-3xl bg-surface p-4 ring-1 ring-line">
          <h2 className="font-bold">{t("yourReview")}</h2>
          <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} ★
              </option>
            ))}
          </select>
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("comment")} rows={3} className="w-full rounded-xl bg-bg p-3 ring-1 ring-line" />
          <button type="button" onClick={() => void review()} className="h-11 w-full rounded-xl bg-primary font-bold text-primary-ink">
            {t("publishReview")}
          </button>
        </section>
      ) : null}

      <section className="mt-6 space-y-3">
        <h2 className="text-lg font-bold">{t("reviews")}</h2>
        {item.reviews.length ? (
          item.reviews.map((review) => (
            <article key={review.id} className="rounded-2xl bg-surface p-3 ring-1 ring-line">
              <p className="text-sm font-bold">
                {review.reviewerName} · {review.rating} ★
              </p>
              <p className="text-sm">{review.comment}</p>
            </article>
          ))
        ) : (
          <Empty text={t("noReviews")} />
        )}
      </section>

      {item.moreFromSeller.length ? (
        <section className="mt-8 space-y-3">
          <h2 className="text-lg font-bold">{t("moreFromSeller")}</h2>
          <CardGrid items={item.moreFromSeller} />
        </section>
      ) : null}
      {item.similar.length ? (
        <section className="mt-8 space-y-3">
          <h2 className="text-lg font-bold">{t("similar")}</h2>
          <CardGrid items={item.similar} />
        </section>
      ) : null}
      <div className="mt-6 space-y-2">
        <h2 className="font-bold">{t("safetyTitle")}</h2>
        <Note text={`${t("safetyMeet")} · ${t("safetyPay")} · ${t("safetyReport")}`} />
      </div>
      <Link to="/search" search={browseSearch()} className="mt-4 inline-block text-sm font-semibold text-primary">
        {t("back")}
      </Link>
    </Shell>
  );
}
