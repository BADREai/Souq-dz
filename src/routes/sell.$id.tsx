import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ListingForm } from "@/components/listing-form";
import { Shell } from "@/components/market";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { getOwnedListing } from "@/lib/souq/api";
import { useI18n } from "@/lib/souq/i18n";
import type { ListingDraft } from "@/lib/souq/types";

export const Route = createFileRoute("/sell/$id")({ component: EditPage });

function EditPage() {
  const { id } = Route.useParams();
  const { t } = useI18n();
  const { user, isPending } = useCurrentUserState();
  const [draft, setDraft] = useState<ListingDraft | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!user) return;
    let live = true;
    getOwnedListing({ data: { id } })
      .then((row) => {
        if (!live) return;
        if (!row) {
          setMissing(true);
          return;
        }
        setDraft({
          title: row.title,
          description: row.description,
          categoryId: row.categoryId,
          priceDzd: row.priceDzd,
          condition: row.condition,
          wilayaCode: row.wilayaCode,
          commune: row.commune,
          phone: row.phone,
          showPhone: row.showPhone,
          allowChat: row.allowChat,
          negotiable: row.negotiable,
          delivery: row.delivery,
          images: row.images,
        });
      })
      .catch(() => {
        if (live) setMissing(true);
      });
    return () => {
      live = false;
    };
  }, [id, user]);

  return (
    <Shell>
      <h1 className="mb-4 text-2xl font-bold">{t("edit")}</h1>
      {isPending ? (
        <p className="text-sm text-muted">{t("loading")}</p>
      ) : !user ? (
        <RedirectToSignIn />
      ) : missing ? (
        <p>{t("notFound")}</p>
      ) : draft ? (
        <ListingForm initial={draft} listingId={id} />
      ) : (
        <p className="text-sm text-muted">{t("loading")}</p>
      )}
    </Shell>
  );
}
