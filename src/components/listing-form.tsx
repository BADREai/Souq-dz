import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { createListing, getMyProfile, updateListing } from "@/lib/souq/api";
import { CATEGORIES } from "@/lib/souq/categories";
import { WILAYAS, communesFor } from "@/lib/souq/geo";
import { errText, useI18n } from "@/lib/souq/i18n";
import { compressPhoto } from "@/lib/souq/photos";
import type { ListingDraft } from "@/lib/souq/types";

const empty: ListingDraft = {
  title: "",
  description: "",
  categoryId: "",
  priceDzd: 0,
  condition: "used",
  wilayaCode: 16,
  commune: "",
  phone: "",
  showPhone: true,
  allowChat: true,
  negotiable: false,
  delivery: "handoff",
  images: [],
};

export function ListingForm({
  initial,
  listingId,
}: {
  initial?: ListingDraft;
  listingId?: string;
}) {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<ListingDraft>(initial ?? empty);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (initial || !draft.commune) {
      const first = communesFor(draft.wilayaCode)[0];
      if (first && !draft.commune) setDraft((prev) => ({ ...prev, commune: first.ar }));
    }
  }, [draft.commune, draft.wilayaCode, initial]);

  useEffect(() => {
    if (initial?.phone) return;
    getMyProfile()
      .then((profile) => {
        setDraft((prev) => ({
          ...prev,
          phone: prev.phone || profile.phone,
          wilayaCode: prev.wilayaCode || profile.wilayaCode || 16,
          commune: prev.commune || profile.commune,
        }));
      })
      .catch(() => undefined);
  }, [initial?.phone]);

  const communes = communesFor(draft.wilayaCode);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const next = [...draft.images];
    for (const file of Array.from(files)) {
      if (next.length >= 8) break;
      try {
        next.push(await compressPhoto(file));
      } catch {
        setError(t("err_images"));
      }
    }
    setDraft({ ...draft, images: next });
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    const payload = { ...draft, priceDzd: Math.trunc(Number(draft.priceDzd) || 0) };
    const result = listingId
      ? await updateListing({ data: { id: listingId, ...payload } })
      : await createListing({ data: payload });
    setBusy(false);
    if (!result.ok) {
      setError(errText(t, result.error));
      return;
    }
    if (result.data.status === "pending") {
      setDone(t("sentReview"));
      return;
    }
    void navigate({ to: "/listing/$id", params: { id: result.data.id } });
  };

  return (
    <div className="space-y-4">
      {done ? <p className="rounded-2xl bg-soft px-4 py-3 text-sm font-semibold">{done}</p> : null}
      <div>
        <p className="mb-2 text-sm font-semibold">{t("photo")}</p>
        <div className="grid grid-cols-4 gap-2">
          {draft.images.map((src, index) => (
            <button
              key={src.slice(0, 40) + index}
              type="button"
              onClick={() => setDraft({ ...draft, images: draft.images.filter((_, i) => i !== index) })}
              className="relative aspect-square overflow-hidden rounded-xl ring-1 ring-line"
            >
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <label className="inline-flex h-11 cursor-pointer items-center rounded-xl bg-soft px-4 text-sm font-bold">
            {t("gallery")}
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => void addFiles(e.target.files)} />
          </label>
          <label className="inline-flex h-11 cursor-pointer items-center rounded-xl bg-soft px-4 text-sm font-bold">
            {t("camera")}
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => void addFiles(e.target.files)} />
          </label>
        </div>
        <p className="mt-1 text-xs text-muted">{t("photosHint")}</p>
      </div>

      <Field label={t("title")}>
        <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={inputCls} />
      </Field>
      <Field label={t("description")}>
        <textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} rows={4} className={inputCls} />
      </Field>
      <Field label={t("category")}>
        <select value={draft.categoryId} onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })} className={inputCls}>
          <option value="">{t("any")}</option>
          {CATEGORIES.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {lang === "ar" ? cat.ar : cat.fr}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("price")}>
          <input
            inputMode="numeric"
            value={draft.priceDzd || ""}
            onChange={(e) => setDraft({ ...draft, priceDzd: Number(e.target.value.replace(/\D/g, "")) || 0 })}
            className={inputCls}
          />
        </Field>
        <Field label={t("phone")}>
          <input value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} className={inputCls} placeholder="05xxxxxxxx" />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("wilaya")}>
          <select
            value={draft.wilayaCode}
            onChange={(e) => {
              const wilayaCode = Number(e.target.value);
              const commune = communesFor(wilayaCode)[0]?.ar ?? "";
              setDraft({ ...draft, wilayaCode, commune });
            }}
            className={inputCls}
          >
            {WILAYAS.map((row) => (
              <option key={row.code} value={row.code}>
                {lang === "ar" ? row.ar : row.fr}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("commune")}>
          <select value={draft.commune} onChange={(e) => setDraft({ ...draft, commune: e.target.value })} className={inputCls}>
            {communes.map((row) => (
              <option key={row.ar} value={row.ar}>
                {lang === "ar" ? row.ar : row.fr}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label={t("condition")}>
        <select
          value={draft.condition}
          onChange={(e) => setDraft({ ...draft, condition: e.target.value === "new" ? "new" : "used" })}
          className={inputCls}
        >
          <option value="used">{t("used")}</option>
          <option value="new">{t("new")}</option>
        </select>
      </Field>
      <Field label={t("delivery")}>
        <select
          value={draft.delivery}
          onChange={(e) => setDraft({ ...draft, delivery: e.target.value === "delivery" ? "delivery" : "handoff" })}
          className={inputCls}
        >
          <option value="handoff">{t("handoff")}</option>
          <option value="delivery">{t("deliveryOpt")}</option>
        </select>
      </Field>
      <Check label={t("negotiable")} checked={draft.negotiable} onChange={(negotiable) => setDraft({ ...draft, negotiable })} />
      <Check label={t("showPhoneOpt")} checked={draft.showPhone} onChange={(showPhone) => setDraft({ ...draft, showPhone })} />
      <Check label={t("allowChat")} checked={draft.allowChat} onChange={(allowChat) => setDraft({ ...draft, allowChat })} />
      <p className="text-xs text-muted">{t("phoneHint")}</p>
      {error ? <p className="text-sm font-semibold text-danger">{error}</p> : null}
      <button type="button" disabled={busy} onClick={() => void submit()} className="h-12 w-full rounded-2xl bg-primary font-bold text-primary-ink disabled:opacity-60">
        {busy ? t("publishing") : listingId ? t("update") : t("publish")}
      </button>
    </div>
  );
}

const inputCls = "h-11 w-full rounded-xl bg-bg px-3 ring-1 ring-line";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-semibold">{label}</span>
      {children}
    </label>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm font-semibold">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}
