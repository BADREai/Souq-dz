import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CardGrid, Empty, Shell } from "@/components/market";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { listFavorites } from "@/lib/souq/api";
import { useI18n } from "@/lib/souq/i18n";
import type { ListingCard } from "@/lib/souq/types";

export const Route = createFileRoute("/favorites")({ component: FavoritesPage });

function FavoritesPage() {
  const { t } = useI18n();
  const { user, isPending } = useCurrentUserState();
  const [items, setItems] = useState<ListingCard[] | null>(null);

  useEffect(() => {
    if (!user) return;
    listFavorites().then(setItems).catch(() => setItems([]));
  }, [user]);

  return (
    <Shell>
      <h1 className="mb-4 text-2xl font-bold">{t("favorites")}</h1>
      {isPending || (user && !items) ? (
        <p className="text-sm text-muted">{t("loading")}</p>
      ) : !user ? (
        <RedirectToSignIn />
      ) : items && items.length ? (
        <CardGrid items={items} />
      ) : (
        <Empty text={t("emptyFav")} />
      )}
    </Shell>
  );
}
