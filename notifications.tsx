import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Empty, Shell } from "@/components/market";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { listNotifications, markNotificationsRead } from "@/lib/souq/api";
import { formatWhen } from "@/lib/souq/format";
import { useI18n } from "@/lib/souq/i18n";
import type { NotificationItem } from "@/lib/souq/types";

export const Route = createFileRoute("/notifications")({ component: NotesPage });

function NotesPage() {
  const { t, lang } = useI18n();
  const { user, isPending } = useCurrentUserState();
  const [items, setItems] = useState<NotificationItem[] | null>(null);

  const load = () => {
    listNotifications()
      .then((data) => setItems(data.items))
      .catch(() => setItems([]));
  };

  useEffect(() => {
    if (!user) return;
    load();
  }, [user]);

  return (
    <Shell>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("notifications")}</h1>
        <button
          type="button"
          className="text-sm font-semibold text-primary"
          onClick={() => void markNotificationsRead().then(load)}
        >
          {t("markRead")}
        </button>
      </div>
      {isPending || (user && !items) ? (
        <p className="text-sm text-muted">{t("loading")}</p>
      ) : !user ? (
        <RedirectToSignIn />
      ) : items && items.length ? (
        <div className="space-y-2">
          {items.map((item) => (
            <a key={item.id} href={item.href || "/"} className={`block rounded-2xl bg-surface p-3 ring-1 ${item.isRead ? "ring-line" : "ring-primary"}`}>
              <p className="text-sm font-semibold">{item.content || item.type}</p>
              <p className="text-xs text-muted">{formatWhen(item.createdAt, lang)}</p>
            </a>
          ))}
        </div>
      ) : (
        <Empty text={t("noNotif")} />
      )}
    </Shell>
  );
}
