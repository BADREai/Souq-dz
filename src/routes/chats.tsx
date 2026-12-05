import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Empty, Shell } from "@/components/market";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { listChats } from "@/lib/souq/api";
import { formatPrice, formatWhen } from "@/lib/souq/format";
import { useI18n } from "@/lib/souq/i18n";
import type { ChatSummary } from "@/lib/souq/types";

export const Route = createFileRoute("/chats")({ component: ChatsPage });

function ChatsPage() {
  const { t, lang } = useI18n();
  const { user, isPending } = useCurrentUserState();
  const [items, setItems] = useState<ChatSummary[] | null>(null);

  useEffect(() => {
    if (!user) return;
    listChats().then(setItems).catch(() => setItems([]));
  }, [user]);

  return (
    <Shell>
      <h1 className="mb-4 text-2xl font-bold">{t("messages")}</h1>
      {isPending || (user && !items) ? (
        <p className="text-sm text-muted">{t("loading")}</p>
      ) : !user ? (
        <RedirectToSignIn />
      ) : items && items.length ? (
        <div className="space-y-2">
          {items.map((chat) => (
            <Link key={chat.id} to="/chats/$id" params={{ id: chat.id }} className="flex gap-3 rounded-2xl bg-surface p-3 ring-1 ring-line">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-soft">
                {chat.imageUrl ? <img src={chat.imageUrl} alt="" className="h-full w-full object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-bold">{chat.peerName}</p>
                  {chat.unread ? <span className="rounded-full bg-primary px-2 text-xs font-bold text-primary-ink">{chat.unread}</span> : null}
                </div>
                <p className="truncate text-sm">{chat.listingTitle}</p>
                <p className="truncate text-xs text-muted">
                  {chat.lastType === "offer" ? t("offerMsg") : chat.lastType === "image" ? t("photoMsg") : chat.lastText} · {formatWhen(chat.lastAt, lang)} · {formatPrice(chat.priceDzd, lang)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <Empty text={t("noChats")} />
      )}
    </Shell>
  );
}
