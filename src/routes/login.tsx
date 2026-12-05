import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Shell } from "@/components/market";
import { GROK_PROVIDERS, authClient, authEnabled, signIn } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useI18n } from "@/lib/souq/i18n";

export const Route = createFileRoute("/login")({ component: LoginPage });

function LoginPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { user, isPending } = useCurrentUserState();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isPending && user) void navigate({ to: "/account" });
  }, [isPending, user, navigate]);

  const submit = async () => {
    setBusy(true);
    setError("");
    const result =
      mode === "up"
        ? await authClient.signUp.email({ email, password, name, callbackURL: "/account" })
        : await authClient.signIn.email({ email, password, callbackURL: "/account" });
    setBusy(false);
    if (result.error) {
      setError(result.error.message ?? t("error"));
      return;
    }
    void navigate({ to: "/account" });
  };

  if (isPending || user) {
    return (
      <Shell>
        <p className="text-sm text-muted">{t("loading")}</p>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="mx-auto max-w-sm space-y-4 py-4">
        <h1 className="text-2xl font-bold">{t("signInTitle")}</h1>
        <p className="text-sm text-muted">{t("signInBody")}</p>
        {authEnabled ? (
          <>
            {GROK_PROVIDERS.map((provider) => (
              <button
                key={provider.providerId}
                type="button"
                onClick={() => void signIn(provider.providerId, { callbackURL: "/account" })}
                className="h-12 w-full rounded-2xl bg-ink font-bold text-bg"
              >
                {provider.providerId === "grok-google" ? t("continueGoogle") : t("continueX")}
              </button>
            ))}
            <p className="text-center text-xs font-semibold text-muted">{t("or")}</p>
            {mode === "up" ? (
              <label className="block text-sm">
                <span className="mb-1 block font-semibold">{t("name")}</span>
                <input value={name} onChange={(e) => setName(e.target.value)} className="h-11 w-full rounded-xl bg-surface px-3 ring-1 ring-line" />
              </label>
            ) : null}
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">{t("email")}</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 w-full rounded-xl bg-surface px-3 ring-1 ring-line" />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-semibold">{t("password")}</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-11 w-full rounded-xl bg-surface px-3 ring-1 ring-line" />
              <span className="mt-1 block text-xs text-muted">{t("passwordHint")}</span>
            </label>
            {error ? <p className="text-sm font-semibold text-danger">{error}</p> : null}
            <button type="button" disabled={busy} onClick={() => void submit()} className="h-12 w-full rounded-2xl bg-primary font-bold text-primary-ink disabled:opacity-60">
              {mode === "up" ? t("createAccount") : t("signIn")}
            </button>
            <button type="button" onClick={() => setMode(mode === "up" ? "in" : "up")} className="w-full text-sm font-semibold text-primary">
              {mode === "up" ? t("haveAccount") : t("noAccount")}
            </button>
          </>
        ) : (
          <p className="text-sm text-muted">{t("error")}</p>
        )}
      </div>
    </Shell>
  );
}
