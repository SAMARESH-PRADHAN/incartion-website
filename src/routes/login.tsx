import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Login or Signup — Incarnation" },
      {
        name: "description",
        content: "Login or create your Incarnation account to order uniforms.",
      },
      { property: "og:title", content: "Login — Incarnation" },
      { property: "og:description", content: "Access your Incarnation account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  return (
    <div className="grid min-h-[70vh] place-items-center bg-secondary px-4 py-8 md:py-14">
      <h1 className="sr-only">Login or sign up</h1>
      <div className="w-full max-w-4xl overflow-hidden rounded-2xl shadow-pop ring-1 ring-black/5">
        <AuthShell>
          <AuthForm onSuccess={() => navigate({ to: "/" })} />
        </AuthShell>
      </div>
    </div>
  );
}
