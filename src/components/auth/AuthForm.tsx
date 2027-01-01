import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, Eye, EyeOff, Lock, Mail, Phone, User, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useSession } from "@/store";
import {
  googleLoginCustomerFn,
  loginCustomerFn,
  registerCustomerFn,
} from "@/lib/api/account.server";
import { cn } from "@/lib/utils";

type Tab = "login" | "signup";
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const mobileRe = /^[6-9]\d{9}$/;

function Field({
  label,
  error,
  icon: Icon,
  type,
  ...p
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  icon: LucideIcon;
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-bold text-foreground/80">
        {label}
      </label>
      <div className="group relative">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-premium" />
        <Input
          {...p}
          id={id}
          type={isPassword && show ? "text" : type}
          className={cn(
            "h-12 rounded-lg bg-secondary/60 pl-10 transition focus-visible:border-premium focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-premium/25",
            isPassword && "pr-11",
            error && "border-red-500",
          )}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground"
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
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
      const g = (
        window as unknown as {
          google?: {
            accounts?: {
              id?: {
                initialize: (c: unknown) => void;
                renderButton: (el: HTMLElement, o: unknown) => void;
              };
            };
          };
        }
      ).google;
      if (!g?.accounts?.id || !googleBtnRef.current) return;
      g.accounts.id.initialize({
        client_id: clientId,
        callback: async (resp: { credential?: string }) => {
          if (!resp.credential) return;
          setSubmitting(true);
          try {
            const { customer } = await googleLoginCustomerFn({
              data: { credential: resp.credential },
            });
            done({
              id: customer.id,
              name: customer.name,
              email: customer.email,
              mobile: customer.phone,
            });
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
        width: Math.min(340, googleBtnRef.current.clientWidth || 340),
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
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setF({ ...f, [k]: e.target.value });
    setErr((old) => ({ ...old, [k]: "" }));
  };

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
        done({
          id: customer.id,
          name: customer.name,
          email: customer.email,
          mobile: customer.phone,
        });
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
        done({
          id: customer.id,
          name: customer.name,
          email: customer.email,
          mobile: customer.phone,
        });
      } catch (error) {
        setErr({ password: error instanceof Error ? error.message : "Invalid email or password" });
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-black">
        {tab === "login" ? "Welcome back" : "Create your account"}
      </h2>
      <p className="mb-5 mt-1 text-sm text-muted-foreground">
        {tab === "login"
          ? "Login to order, track and reorder in seconds."
          : "Join Incarnation to start ordering uniforms."}
      </p>
      <div
        className="mb-5 grid grid-cols-2 rounded-lg bg-secondary p-1 text-sm font-bold"
        role="tablist"
      >
        {(["login", "signup"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => {
              setTab(t);
              setErr({});
            }}
            className={cn(
              "h-10 rounded-md transition",
              tab === t
                ? "bg-neutral-950 text-white shadow-md ring-1 ring-premium/60"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t === "login" ? "Login" : "Sign up"}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {tab === "signup" && (
          <Field
            icon={User}
            label="Full name"
            placeholder="Your full name"
            value={f.name}
            onChange={set("name")}
            error={err.name}
            autoComplete="name"
          />
        )}
        <Field
          icon={Mail}
          label="Email"
          type="email"
          placeholder="you@example.com"
          value={f.id}
          onChange={set("id")}
          error={err.id}
          inputMode="email"
          autoComplete="username"
        />
        {tab === "signup" && (
          <Field
            icon={Phone}
            label="Phone (optional)"
            placeholder="10-digit mobile number"
            value={f.phone}
            onChange={set("phone")}
            error={err.phone}
            inputMode="tel"
            autoComplete="tel"
          />
        )}
        <Field
          icon={Lock}
          label="Password"
          type="password"
          placeholder={tab === "login" ? "Enter your password" : "At least 6 characters"}
          value={f.password}
          onChange={set("password")}
          error={err.password}
          autoComplete={tab === "login" ? "current-password" : "new-password"}
        />
        <Button
          type="submit"
          className="group h-12 w-full rounded-lg bg-gold text-neutral-950 shadow-lg shadow-premium/25 transition hover:brightness-105"
          disabled={submitting}
        >
          {submitting ? "Please wait..." : tab === "login" ? "Login" : "Create account"}
          {!submitting && (
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          )}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          By continuing, you agree to Incarnation's Terms of Use and Privacy Policy.
        </p>
      </form>

      {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
        <div className="mt-4 space-y-3">
          <div className="relative flex items-center justify-center">
            <span className="w-full border-t" />
            <span className="bg-background px-2 text-xs text-muted-foreground">OR</span>
            <span className="w-full border-t" />
          </div>
          <div ref={googleBtnRef} className="flex w-full justify-center" />
        </div>
      )}
    </div>
  );
}
