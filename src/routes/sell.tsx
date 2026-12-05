import { createFileRoute } from "@tanstack/react-router";
import { ListingForm } from "@/components/listing-form";
import { Note, Shell } from "@/components/market";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useI18n } from "@/lib/souq/i18n";

export const Route = createFileRoute("/sell")({ component: SellPage });

function SellPage() {
  const { t } = useI18n();
  const { user, isPending } = useCurrentUserState();
  return (
    <Shell>
      <h1 className="mb-2 text-2xl font-bold">{t("sell")}</h1>
      <p className="mb-4 text-sm text-muted">{t("sellPitch")}</p>
      {isPending ? (
        <p className="text-sm text-muted">{t("loading")}</p>
      ) : !user ? (
        <RedirectToSignIn />
      ) : (
        <>
          <div className="mb-4">
            <Note text={t("freeNote")} />
          </div>
          <ListingForm />
        </>
      )}
    </Shell>
  );
}
