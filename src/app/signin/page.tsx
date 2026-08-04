import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import SignInForm from "./SignInForm";

export const metadata = { title: "Sign in · Sanchar Saathi Bot Studio" };

export default async function SignInPage() {
  if (await getSession()) redirect("/overview");

  return (
    <main className="min-h-screen grid lg:grid-cols-2">
      <section className="hidden lg:flex flex-col justify-between bg-navy-900 text-white p-12 relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-[28rem] h-[28rem] rounded-full bg-navy-700/60" />
        <div className="absolute right-16 top-24 w-64 h-64 rounded-full border border-white/20" />
        <p className="tracking-[0.3em] text-xs text-white/70 relative">
          SANCHAR SAATHI · BOT STUDIO
        </p>
        <div className="relative">
          <h1 className="text-5xl font-bold leading-tight">
            Build citizen
            <br />
            services on WhatsApp
          </h1>
          <p className="mt-6 text-white/80 max-w-md leading-relaxed">
            Design a bot&apos;s conversation visually by dragging blocks onto a canvas and
            joining them, then publish and share it. No code needed.
          </p>
        </div>
        <p className="relative text-xs text-white/60">
          Government of India · Department of Telecommunications
        </p>
      </section>

      <section className="flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-8">
            <p className="tracking-[0.2em] text-xs text-teal-600 font-semibold">
              SANCHAR SAATHI
            </p>
            <h1 className="text-2xl font-bold text-navy-900">Bot Studio</h1>
          </div>
          <h2 className="text-2xl font-bold text-navy-900">Sign in</h2>
          <p className="text-sm text-muted mt-1">
            Use the email and password your team was given.
          </p>
          <SignInForm />
        </div>
      </section>
    </main>
  );
}
