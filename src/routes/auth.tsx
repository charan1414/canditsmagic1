import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Mail, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Sign in — C & It's Magic" },
      { name: "description", content: "Sign in or create your account with C & It's Magic to save cakes, addresses and orders." },
      { property: "og:title", content: "Sign in — C & It's Magic" },
      { property: "og:description", content: "Your account for the C & It's Magic experience." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [code, setCode] = useState("");
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();

  useEffect(() => {
    if (user && !otpStep) navigate({ to: "/account" });
  }, [user, otpStep, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "sign-up") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: `${window.location.origin}/account`,
            data: { full_name: fullName, phone },
          },
        });
        if (error) throw error;
        toast.success("Welcome. Check your inbox to verify.");
      } else {
        // Step 1: check the password, then require an emailed code before the session is kept.
        setOtpStep(true);
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) { setOtpStep(false); throw error; }
        await supabase.auth.signOut();
        const { error: otpErr } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/account` } });
        if (otpErr) { setOtpStep(false); throw otpErr; }
        toast.success("Password OK. Check your email to finish signing in.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: "email" });
    setLoading(false);
    if (error) return toast.error(error.message);
    setOtpStep(false);
    toast.success("Signed in");
    navigate({ to: "/account" });
  };

  const resend = async () => {
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/account` } });
    if (error) toast.error(error.message);
    else toast.success("New code sent");
  };

  return (
    <div className="grid min-h-screen grid-cols-1 pt-24 md:grid-cols-2">
      {/* Poster */}
      <div className="relative hidden overflow-hidden md:block">
        <div className="absolute inset-0 bg-gradient-to-br from-cocoa/40 via-ink to-ink" />
        <div className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-primary/20 blur-[100px]" />
        <div className="relative z-10 flex h-full flex-col justify-between p-12">
          <div className="flex items-center gap-2 text-cream">
            <span className="grid h-9 w-9 place-items-center rounded-full border border-primary/40 text-primary"><Sparkles className="h-4 w-4" /></span>
            <span className="font-display text-lg">C &amp; It's <span className="italic gold-text">Magic</span></span>
          </div>
          <div>
            <p className="eyebrow">Welcome</p>
            <h1 className="mt-4 font-display text-6xl leading-[1.02] text-cream">
              Your seat at the <span className="italic gold-text">chef's table</span>.
            </h1>
            <p className="mt-5 max-w-md text-sm text-muted-foreground">
              Save your favourite cakes, track orders in real time, and unlock loyalty rewards.
            </p>
          </div>
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} C &amp; It's Magic — Malur</p>
        </div>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center px-6 py-16 md:px-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex gap-1 rounded-full border border-border p-1">
            <button onClick={() => setMode("sign-in")} className={`flex-1 rounded-full py-2.5 text-sm font-medium transition-all ${mode === "sign-in" ? "bg-primary text-primary-foreground" : "text-cream/70"}`}>Sign in</button>
            <button onClick={() => setMode("sign-up")} className={`flex-1 rounded-full py-2.5 text-sm font-medium transition-all ${mode === "sign-up" ? "bg-primary text-primary-foreground" : "text-cream/70"}`}>Create account</button>
          </div>

          {otpStep ? (
            <form onSubmit={verifyCode} className="space-y-4">
              <p className="text-xs text-muted-foreground">We emailed a sign-in link to <span className="text-cream">{email}</span>. Open the email and click the button to finish signing in. If the email shows a 6-digit code instead, enter it below.</p>
              <Field label="Login code" value={code} onChange={setCode} required minLength={6} />
              <button type="submit" disabled={loading || code.trim().length < 6} className="btn-gold btn-gold-hover w-full rounded-full py-3 text-sm font-semibold disabled:opacity-60">
                {loading ? "Please wait…" : "Verify & sign in"}
              </button>
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <button type="button" onClick={resend} className="hover:text-primary">Resend code</button>
                <button type="button" onClick={() => { setOtpStep(false); setCode(""); }} className="hover:text-primary">Back</button>
              </div>
            </form>
          ) : (
          <form onSubmit={submit} className="space-y-4">
            {mode === "sign-up" && (
              <>
                <Field label="Full name" value={fullName} onChange={setFullName} required />
                <Field label="Phone" type="tel" value={phone} onChange={setPhone} />
              </>
            )}
            <Field label="Email" type="email" value={email} onChange={setEmail} required icon={<Mail className="h-4 w-4" />} />
            <Field label="Password" type="password" value={password} onChange={setPassword} required minLength={6} />
            <button type="submit" disabled={loading} className="btn-gold btn-gold-hover w-full rounded-full py-3 text-sm font-semibold disabled:opacity-60">
              {loading ? "Please wait…" : mode === "sign-in" ? "Sign in" : "Create account"}
            </button>
          </form>
          )}

          <p className="mt-6 text-center text-xs text-muted-foreground">
            By continuing you agree to our <Link to="/terms" className="text-primary hover:underline">Terms</Link> and <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", required, minLength, icon }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean; minLength?: number; icon?: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">{icon}</span>}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          minLength={minLength}
          className={`w-full rounded-xl border border-border bg-input/50 py-3 text-sm text-cream placeholder:text-muted-foreground focus:border-primary focus:outline-none ${icon ? "pl-10 pr-3" : "px-3"}`}
        />
      </div>
    </label>
  );
}