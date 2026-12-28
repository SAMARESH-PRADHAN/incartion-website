import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useSession } from "@/store";
import { googleLoginCustomerFn, loginCustomerFn, registerCustomerFn } from "@/lib/api/account.server";
import { cn } from "@/lib/utils";

type Tab = "login" | "signup";
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const mobileRe = /^[6-9]\d{9}$/;

function Field({ label, error, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-muted-foreground">{label}</span>
      <Input {...p} className={cn("h-11 rounded-sm", error && "border-destructive")} aria-invalid={!!error} />
      {error && <span className="mt-1 block text-xs text-destructive">{error}</span>}
    </label>
  );
}

export function AuthForm({ onSuccess }: { onSuccess: () => void }) {
  const [tab, setTab] = useState<Tab>("login");
  const [f, setF] = useState({ name: "", id: "", phone: "", password: "" });
  const [err, setErr] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const googleBtnRef = useRef<HTMLDivElement>(null);

useEffect(() => {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
  if (!clientId || !googleBtnRef.current) return;

  const initGoogle = () => {
    const g = (window as unknown as { google?: { accounts?: { id?: { initialize: (c: unknown) => void; renderButton: (el: HTMLElement, o: unknown) => void } } } }).google;
    if (!g?.accounts?.id || !googleBtnRef.current) return;
    g.accounts.id.initialize({
      client_id: clientId,
      callback: async (resp: { credential?: string }) => {
        if (!resp.credential) return;
        setSubmitting(true);
        try {
          const { customer } = await googleLoginCustomerFn({ data: { credential: resp.credential } });
          done({ id: customer.id, name: customer.name, email: customer.email, mobile: customer.phone });
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Google login failed");
        } finally {
          setSubmitting(false);
        }
      },
    });
    googleBtnRef.current.innerHTML = "";
    g.accounts.id.renderButton(googleBtnRef.current, {
      theme: "outline",
      size: "large",
      width: 340,
      text: tab === "signup" ? "signup_with" : "signin_with",
    });
  };

  if ((window as unknown as { google?: unknown }).google) {
    initGoogle();
    return;
  }
  const script = document.createElement("script");
  script.src = "https://accounts.google.com/gsi/client";
  script.async = true;
  script.defer = true;
  script.onload = initGoogle;
  document.body.appendChild(script);
}, [tab]);

  const login = useSession((s) => s.login);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const done = (u: { id: string; name: string; email: string; mobile?: string }) => {
    login(u);
    toast.success(`Welcome, ${u.name.split(" ")[0]}!`);
    onSuccess();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    const id = f.id.trim().toLowerCase();
    const validEmail = emailRe.test(id);
    if (tab === "signup") {
      if (f.name.trim().length < 2) er.name = "Please enter your full name";
      if (!validEmail) er.id = "Enter a valid email address";
      if (f.password.length < 6) er.password = "Password must be at least 6 characters";
      setErr(er);
      if (Object.keys(er).length) return;
      setSubmitting(true);
      try {
        const { customer } = await registerCustomerFn({
          data: {
            name: f.name.trim(),
            email: id,
            phone: f.phone.trim() || "0000000000",
            password: f.password,
          },
        });
        done({ id: customer.id, name: customer.name, email: customer.email, mobile: customer.phone });
      } catch (error) {
        setErr({ id: error instanceof Error ? error.message : "Registration failed" });
      } finally {
        setSubmitting(false);
      }
    } else {
      if (!validEmail) er.id = "Enter a valid email address";
      if (!f.password) er.password = "Enter your password";
      setErr(er);
      if (Object.keys(er).length) return;
      setSubmitting(true);
      try {
        const { customer } = await loginCustomerFn({
          data: { email: id, password: f.password },
        });
        done({ id: customer.id, name: customer.name, email: customer.email, mobile: customer.phone });
      } catch (error) {
        setErr({ password: error instanceof Error ? error.message : "Invalid email or password" });
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div>
      <div className="mb-5 grid grid-cols-2 rounded-sm bg-secondary p-1 text-xs font-bold uppercase" role="tablist">
        {(["login", "signup"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => { setTab(t); setErr({}); }}
            className={cn("h-10 rounded-sm transition", tab === t ? "bg-background text-primary shadow-card" : "text-muted-foreground")}
          >
            {t}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {tab === "signup" && <Field label="Full name" value={f.name} onChange={set("name")} error={err.name} autoComplete="name" />}
        <Field
          label="Email"
          value={f.id}
          onChange={set("id")}
          error={err.id}
          inputMode="email"
          autoComplete="username"
        />
        {tab === "signup" && <Field label="Phone" value={f.phone} onChange={set("phone")} error={err.phone} inputMode="tel" autoComplete="tel" />}
        <Field label="Password" type="password" value={f.password} onChange={set("password")} error={err.password} autoComplete={tab === "login" ? "current-password" : "new-password"} />
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? "Please wait..." : tab === "login" ? "Login" : "Create account"}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          By continuing, you agree to Incartion's Terms of Use and Privacy Policy.
        </p>
      </form>

      {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
  <div className="mt-4 space-y-3">
    <div className="relative flex items-center justify-center">
      <span className="w-full border-t" />
      <span className="bg-background px-2 text-xs text-muted-foreground">OR</span>
      <span className="w-full border-t" />
    </div>
    <div ref={googleBtnRef} className="flex justify-center" />
  </div>
)}
    </div>
  );
}
