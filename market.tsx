import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Baby,
  Bell,
  BookOpen,
  Briefcase,
  Car,
  Dumbbell,
  Hammer,
  Heart,
  House,
  Laptop,
  MessageCircle,
  Moon,
  Package,
  PawPrint,
  Plus,
  Search,
  Shield,
  Shirt,
  Smartphone,
  Sofa,
  Sun,
  UserRound,
  WashingMachine,
  Wheat,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { browseSearch, type BrowseSearch } from "@/lib/souq/browse";
import { formatPrice } from "@/lib/souq/format";
import { useI18n } from "@/lib/souq/i18n";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { getMyProfile } from "@/lib/souq/api";
import type { ListingCard } from "@/lib/souq/types";

const ICONS: Record<string, LucideIcon> = {
  Smartphone,
  Laptop,
  Car,
  Home: House,
  Sofa,
  Shirt,
  WashingMachine,
  Wrench,
  Wheat,
  PawPrint,
  Dumbbell,
  BookOpen,
  Hammer,
  Baby,
  Briefcase,
  Package,
};

export function categoryIcon(name: string): LucideIcon {
  return ICONS[name] ?? Package;
}

export function placeLabel(item: ListingCard, lang: "ar" | "fr") {
  return lang === "ar" ? `${item.commune} · ${item.wilayaAr}` : `${item.communeFr} · ${item.wilayaFr}`;
}

export function ListingCardView({ item }: { item: ListingCard }) {
  const { t, lang } = useI18n();
  return (
    <Link
      to="/listing/$id"
      params={{ id: item.id }}
      className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line"
    >
      <div className="relative aspect-[4/3] bg-soft">
        {item.imageUrl ? <img src={item.imageUrl} alt="" className="h-full w-full object-cover" /> : null}
        <div className="absolute start-2 top-2 flex gap-1">
          {item.featured ? (
            <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-ink">
              {t("featuredBadge")}
            </span>
          ) : null}
          {item.verified ? (
            <span className="rounded-full bg-surface/90 px-2 py-0.5 text-[11px] font-semibold text-primary">
              {t("verified")}
            </span>
          ) : null}
          <span className="rounded-full bg-surface/90 px-2 py-0.5 text-[11px] font-semibold text-ink">
            {item.condition === "new" ? t("new") : t("used")}
          </span>
        </div>
      </div>
      <div className="space-y-1 p-3">
        <p className="text-[15px] font-bold text-primary">{formatPrice(item.priceDzd, lang)}</p>
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug">{item.title}</h3>
        <p className="truncate text-xs text-muted">{placeLabel(item, lang)}</p>
      </div>
    </Link>
  );
}

export function CardGrid({ items }: { items: ListingCard[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map((item) => (
        <ListingCardView key={item.id} item={item} />
      ))}
    </div>
  );
}

export function Section({
  title,
  search,
  children,
}: {
  title: string;
  search?: BrowseSearch;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold">{title}</h2>
        {search ? (
          <Link to="/search" search={search} className="text-sm font-semibold text-primary">
            {t("seeAll")}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function useTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);
  const toggle = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("souq-theme", next ? "dark" : "light");
    setDark(next);
  };
  return { dark, toggle };
}

export function Shell({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const { dark, toggle } = useTheme();
  const { user } = useCurrentUserState();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [owner, setOwner] = useState(false);

  useEffect(() => {
    if (!user) {
      setOwner(false);
      return;
    }
    let live = true;
    getMyProfile()
      .then((profile) => {
        if (live) setOwner(profile.isOwner);
      })
      .catch(() => {
        if (live) setOwner(false);
      });
    return () => {
      live = false;
    };
  }, [user]);

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    void navigate({ to: "/search", search: browseSearch({ q }) });
  };

  const tabs = [
    { to: "/", label: t("home"), icon: House, match: (p: string) => p === "/" },
    { to: "/search", label: t("search"), icon: Search, match: (p: string) => p.startsWith("/search") },
    { to: "/sell", label: t("sell"), icon: Plus, match: (p: string) => p.startsWith("/sell"), accent: true },
    { to: "/chats", label: t("messages"), icon: MessageCircle, match: (p: string) => p.startsWith("/chats") },
    { to: "/account", label: t("account"), icon: UserRound, match: (p: string) => p.startsWith("/account") },
  ] as const;

  return (
    <div className="mx-auto min-h-dvh w-full min-w-0 max-w-3xl">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
        <div className="flex items-center gap-2 px-4 py-3">
          <Link to="/" className="me-auto text-xl font-bold tracking-tight">
            SOUQ <span className="text-primary">DZ</span>
          </Link>
          <Link to="/favorites" aria-label={t("favorites")} className="grid h-10 w-10 place-items-center rounded-full hover:bg-soft">
            <Heart className="h-5 w-5" />
          </Link>
          {owner ? (
            <Link to="/admin" aria-label={t("adminTitle")} className="grid h-10 w-10 place-items-center rounded-full text-primary hover:bg-soft">
              <Shield className="h-5 w-5" />
            </Link>
          ) : null}
          <Link to="/notifications" aria-label={t("notifications")} className="grid h-10 w-10 place-items-center rounded-full hover:bg-soft">
            <Bell className="h-5 w-5" />
          </Link>
          <button type="button" onClick={toggle} aria-label={dark ? t("themeLight") : t("themeDark")} className="grid h-10 w-10 place-items-center rounded-full hover:bg-soft">
            {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={() => setLang(lang === "ar" ? "fr" : "ar")}
            className="h-10 rounded-full px-3 text-sm font-bold hover:bg-soft"
          >
            {t("lang")}
          </button>
        </div>
        <form onSubmit={onSearch} className="px-4 pb-3">
          <label className="flex items-center gap-2 rounded-2xl bg-surface px-3 ring-1 ring-line">
            <Search className="h-4 w-4 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-11 w-full bg-transparent text-sm outline-none"
            />
          </label>
        </form>
      </header>
      <main className="px-4 pb-28 pt-4">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto grid max-w-3xl grid-cols-5 px-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1">
          {tabs.map((tab) => {
            const active = tab.match(path);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                search={tab.to === "/search" ? browseSearch() : undefined}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-semibold ${
                  "accent" in tab && tab.accent
                    ? "text-primary"
                    : active
                      ? "text-primary"
                      : "text-muted"
                }`}
              >
                <span className={"accent" in tab && tab.accent ? "grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-ink" : ""}>
                  <Icon className="h-5 w-5" />
                </span>
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl bg-surface px-4 py-8 text-center text-sm text-muted ring-1 ring-line">{text}</p>;
}

export function Note({ text }: { text: string }) {
  return <p className="rounded-2xl bg-soft px-4 py-3 text-sm leading-relaxed text-ink">{text}</p>;
}
