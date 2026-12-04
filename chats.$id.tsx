import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Note, Shell } from "@/components/market";
import { RedirectToSignIn } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { createReport, getChat, sendMessage, setChatBlock } from "@/lib/souq/api";
import { formatPrice } from "@/lib/souq/format";
import { errText, useI18n } from "@/lib/souq/i18n";
import { compressPhoto } from "@/lib/souq/photos";
import type { ChatThread } from "@/lib/souq/types";

export const Route = createFileRoute("/chats/$id")({ component: ThreadPage });

function ThreadPage() {
  const { id } = Route.useParams();
  const { t, lang } = useI18n();
  const { user, isPending } = useCurrentUserState();
  const [thread, setThread] = useState<ChatThread | null | undefined>(undefined);
  const [text, setText] = useState("");
  const [offer, setOffer] = useState("");
  const [note, setNote] = useState("");

  const load = () => {
    getChat({ data: { id } })
      .then(setThread)
      .catch(() => setThread(null));
  };

  useEffect(() => {
    if (!user) return;
    load();
    const timer = window.setInterval(load, 4000);
    return () => window.clearInterval(timer);
  }, [user, id]);

  if (isPending || thread === undefined) {
    return (
      <Shell>
        <p className="text-sm text-muted">{t("loading")}</p>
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
  if (!thread) {
    return (
      <Shell>
        <p>{t("notFound")}</p>
      </Shell>
    );
  }

  const send = async (messageType: "text" | "offer" | "image", extra?: { imageUrl?: string; offerDzd?: number; messageText?: string }) => {
    const result = await sendMessage({
      data: {
        chatId: thread.id,
        messageType,
        messageText: extra?.messageText ?? (messageType === "text" ? text : ""),
        imageUrl: extra?.imageUrl,
        offerDzd: extra?.offerDzd,
      },
    });
    if (!result.ok) {
      setNote(errText(t, result.error));
      return;
    }
    setText("");
    setOffer("");
    load();
  };

  const blocked = Boolean(thread.blockedBy);

  return (
    <Shell>
      <Link to="/listing/$id" params={{ id: thread.listingId }} className="mb-3 flex items-center gap-3 rounded-2xl bg-surface p-3 ring-1 ring-line">
        <div className="h-12 w-12 overflow-hidden rounded-xl bg-soft">
          {thread.imageUrl ? <img src={thread.imageUrl} alt="" className="h-full w-full object-cover" /> : null}
        </div>
        <div>
          <p className="font-bold">{thread.listingTitle}</p>
          <p className="text-sm text-primary">{formatPrice(thread.priceDzd, lang)}</p>
        </div>
      </Link>
      <div className="mb-2 flex items-center justify-between">
        <h1 className="text-lg font-bold">{thread.peerName}</h1>
        <button
          type="button"
          className="text-sm font-semibold text-danger"
          onClick={() =>
            void setChatBlock({ data: { chatId: thread.id, block: thread.blockedBy !== user.id } }).then((result) => {
              if (!result.ok) setNote(errText(t, result.error));
              else load();
            })
          }
        >
          {thread.blockedBy === user.id ? t("unblock") : t("block")}
        </button>
      </div>
      {thread.catalogSeller ? <Note text={t("catalogChat")} /> : null}
      {blocked ? <p className="my-2 text-sm font-semibold text-danger">{t("blocked")}</p> : null}
      <div className="my-3 space-y-2">
        {thread.messages.map((message) => (
          <div key={message.id} className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${message.mine ? "ms-auto bg-primary text-primary-ink" : "bg-surface ring-1 ring-line"}`}>
            {message.messageType === "image" && message.imageUrl ? <img src={message.imageUrl} alt="" className="mb-1 max-h-40 rounded-xl" /> : null}
            {message.messageType === "offer" ? <p className="font-bold">{t("offerMsg")}: {formatPrice(message.offerDzd ?? 0, lang)}</p> : null}
            {message.messageText ? <p>{message.messageText}</p> : null}
            <p className={`mt-1 text-[10px] ${message.mine ? "opacity-80" : "text-muted"}`}>{message.readAt ? t("read") : t("sent")}</p>
          </div>
        ))}
      </div>
      {!blocked ? (
        <div className="space-y-2">
          <div className="flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t("typeMessage")} className="h-11 flex-1 rounded-xl bg-surface px-3 ring-1 ring-line" />
            <button type="button" onClick={() => void send("text")} className="h-11 rounded-xl bg-primary px-4 font-bold text-primary-ink">
              {t("send")}
            </button>
          </div>
          <div className="flex gap-2">
            <input inputMode="numeric" value={offer} onChange={(e) => setOffer(e.target.value.replace(/\D/g, ""))} placeholder={t("offerTitle")} className="h-11 flex-1 rounded-xl bg-surface px-3 ring-1 ring-line" />
            <button type="button" onClick={() => void send("offer", { offerDzd: Number(offer) || 0, messageText: "" })} className="h-11 rounded-xl bg-soft px-3 text-sm font-bold">
              {t("offerSend")}
            </button>
            <label className="flex h-11 cursor-pointer items-center rounded-xl bg-soft px-3 text-sm font-bold">
              {t("photo")}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  void compressPhoto(file).then((imageUrl) => send("image", { imageUrl, messageText: "" }));
                }}
              />
            </label>
          </div>
        </div>
      ) : null}
      <button
        type="button"
        className="mt-3 text-sm font-semibold text-muted"
        onClick={() =>
          void createReport({ data: { chatId: thread.id, reportedUserId: thread.sellerId === user.id ? thread.buyerId : thread.sellerId, reason: "harassment", details: "" } }).then((result) =>
            setNote(result.ok ? t("reportSent") : errText(t, result.error)),
          )
        }
      >
        {t("reportChat")}
      </button>
      {note ? <p className="mt-2 text-sm font-semibold">{note}</p> : null}
    </Shell>
  );
}
