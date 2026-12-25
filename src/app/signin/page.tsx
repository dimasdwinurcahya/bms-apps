"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import MuiIconButton from "@mui/material/IconButton";
import {
  Building2,
  Eye,
  EyeOff,
  Home,
  Moon,
  ShieldCheck,
  Sun,
  TrendingUp,
  UserCheck,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { DEMO_ACCOUNTS, ROLE_META, UserRole } from "@/lib/rbac";
import { Button, Checkbox, FieldLabel, Input, Modal } from "@/components/ui/primitives";

const ROLE_ICON: Record<UserRole, React.ComponentType<{ className?: string }>> = {
  SUPER_ADMIN: ShieldCheck,
  BUILDING_MANAGER: Building2,
  OPS_STAFF: Wrench,
  TENANT: Home,
};

export default function SignInPage() {
  const router = useRouter();
  const { theme, toggleTheme, login } = useAppStore();
  const [email, setEmail] = useState("admin@sora-bms.com");
  const [password, setPassword] = useState("password");
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetError, setResetError] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const performLogin = async (targetEmail: string, targetPassword: string) => {
    setSubmitting(true);
    setError("");
    const res = await login(targetEmail, targetPassword);
    setSubmitting(false);

    if (!res.ok || !res.user) {
      setError(res.error ?? "Invalid email or password.");
      return;
    }

    const meta = ROLE_META[res.user.role];
    toast.success(`Signed in as ${res.user.name} (${meta.label})`);
    router.push(meta.homePath);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Please enter both your email address and password.");
      return;
    }
    await performLogin(email.trim(), password);
  };

  const handleSendReset = () => {
    if (!resetEmail.trim() || !resetEmail.includes("@")) {
      setResetError("Please enter a valid work email address.");
      return;
    }
    setResetError("");
    toast.success(`Reset instructions sent to ${resetEmail.trim()}`);
    setForgotOpen(false);
  };

  return (
    <div className="min-h-screen w-full bg-[var(--surface)] text-[var(--fg)] grid grid-cols-1 lg:grid-cols-2">
      {/* LEFT COLUMN: Brand Header + Centered Form + Legal Footer */}
      <div className="flex min-h-screen flex-col justify-between px-6 py-6 sm:px-10 lg:px-14 xl:px-16">
        {/* Top Row: Brand Logo + Theme Toggle */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2B44FF] to-[#0B57D0] text-sm font-bold text-white shadow-xs">
              S
            </div>
            <span className="text-lg font-bold tracking-tight text-[var(--fg)]">
              SORA
            </span>
          </div>
          <MuiIconButton
            aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            onClick={toggleTheme}
            sx={{
              width: 44,
              height: 44,
              bgcolor: "var(--surface-subtle)",
              border: "1px solid var(--border)",
            }}
          >
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </MuiIconButton>
        </div>

        {/* Center: Welcome Back Form */}
        <div className="mx-auto my-8 w-full max-w-[400px]">
          <div className="mb-7 text-center">
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[var(--fg)] leading-tight">
              Welcome Back
            </h1>
            <p className="mt-2 text-sm text-[var(--fg-muted)]">
              Enter your email and password to access your account.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <FieldLabel label="Email">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@sora-bms.com"
                autoComplete="email"
              />
            </FieldLabel>

            <FieldLabel label="Password">
              <div className="relative">
                <Input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  aria-label={showPw ? "Hide password" : "Show password"}
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full text-[var(--fg-subtle)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] cursor-pointer"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </FieldLabel>

            {error && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm font-medium text-[#B3261E] dark:text-[#F2B8B5]">
                {error}
              </div>
            )}

            <div className="flex items-center justify-between pt-0.5">
              <Checkbox checked={remember} onChange={setRemember} label="Remember Me" />
              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setResetError("");
                  setForgotOpen(true);
                }}
                className="min-h-[40px] px-1 text-sm font-medium text-[#2B44FF] dark:text-[var(--accent)] hover:underline cursor-pointer"
              >
                Forgot Your Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 flex h-12 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#2B44FF] to-[#1D4ED8] text-[15px] font-semibold text-white shadow-sm shadow-blue-600/20 transition-all hover:brightness-105 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Signing in..." : "Log In"}
            </button>
          </form>

          {/* Divider: Or Quick Login By Role (matching the clean 2-col button grid in reference) */}
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[var(--border)]" />
            <span className="text-xs font-medium text-[var(--fg-subtle)]">
              Or Quick Login By Role
            </span>
            <div className="h-px flex-1 bg-[var(--border)]" />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = ROLE_ICON[acc.role];
              const meta = ROLE_META[acc.role];
              return (
                <button
                  key={acc.role}
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.password);
                    void performLogin(acc.email, acc.password);
                  }}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm font-medium text-[var(--fg)] transition-all hover:border-[#2B44FF] hover:bg-[var(--surface-subtle)] cursor-pointer disabled:opacity-60"
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#2B44FF] dark:text-[var(--accent)]" />
                  <span className="truncate">{meta.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <p className="mt-6 text-center text-xs text-[var(--fg-muted)]">
            Need a team account?{" "}
            <button
              type="button"
              onClick={() =>
                toast.info("Contact your Building Administrator to provision a new workspace account.")
              }
              className="font-semibold text-[#2B44FF] dark:text-[var(--accent)] hover:underline cursor-pointer"
            >
              Request Access
            </button>
          </p>
        </div>

        {/* Bottom Footer Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-subtle)]">
          <span>Copyright © 2026 Sora Living Systems.</span>
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="hover:text-[var(--fg)] hover:underline cursor-pointer"
          >
            Privacy Policy
          </button>
        </div>
      </div>

      {/* RIGHT COLUMN: Vibrant Royal Blue Showcase Panel with Floating BMS Dashboard Mockup */}
      <div className="hidden lg:flex p-4 pl-0">
        <div className="relative flex w-full flex-col justify-between overflow-hidden rounded-[28px] bg-gradient-to-br from-[#2B44FF] via-[#2638E8] to-[#1A29C7] p-10 xl:p-12 text-white">
          {/* Subtle Architectural Geometric Arcs (kept ultra-subtle so headline stays razor-sharp) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-36 -top-36 h-80 w-80 rounded-full border-[36px] border-white/[0.035]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full border-[44px] border-white/[0.035]"
          />

          {/* Top Hero Copy */}
          <div className="relative z-10 max-w-lg pt-4">
            <h2 className="text-[30px] xl:text-[36px] font-semibold tracking-tight leading-[1.18] text-white">
              Effortlessly manage your buildings and operations.
            </h2>
            <p className="mt-3 text-sm xl:text-[15px] leading-relaxed text-white/80">
              Log in to access your Sora BMS dashboard, resident requests, and smart building controls.
            </p>
          </div>

          {/* Center-Bottom Floating Dashboard Preview Composition */}
          <div className="relative z-10 my-auto pt-8 pb-4">
            <div className="relative mx-auto max-w-[520px]">
              {/* Primary White Dashboard Card */}
              <div className="rounded-2xl bg-white p-4 text-[#1F1F1F] shadow-2xl shadow-indigo-950/35">
                {/* Top 3 Mini Widgets */}
                <div className="grid grid-cols-12 gap-2.5">
                  {/* Left Purple/Blue Metric Card + Secondary Card */}
                  <div className="col-span-4 space-y-2.5">
                    <div className="rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#2B44FF] p-3 text-white">
                      <div className="text-[10px] font-medium text-white/80">Monthly Revenue</div>
                      <div className="mt-1 text-base font-bold tabular-nums">¥1,745,000</div>
                      <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/15 px-1.5 py-0.5 text-[9px] font-semibold">
                        <TrendingUp className="h-2.5 w-2.5" /> +8.4%
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3">
                      <div className="text-[10px] font-medium text-[#6B7280]">Active Leases</div>
                      <div className="mt-0.5 text-sm font-bold tabular-nums text-[#111827]">¥653,000</div>
                      <div className="mt-1 text-[9px] font-medium text-emerald-700">92% collected</div>
                    </div>
                  </div>

                  {/* Middle Sparkline Widget */}
                  <div className="col-span-4 rounded-xl border border-[#E5E7EB] bg-white p-3 flex flex-col justify-between">
                    <div>
                      <div className="text-[10px] font-semibold text-[#111827]">SLA Response</div>
                      <div className="mt-1 text-base font-bold tabular-nums text-[#111827]">00:14:20</div>
                    </div>
                    <svg viewBox="0 0 120 44" className="my-2 h-11 w-full">
                      <defs>
                        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2B44FF" stopOpacity="0.22" />
                          <stop offset="100%" stopColor="#2B44FF" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M0 34 C18 30, 28 18, 44 24 C60 30, 74 10, 92 14 C106 17, 112 8, 120 6 L120 44 L0 44 Z"
                        fill="url(#sparkFill)"
                      />
                      <path
                        d="M0 34 C18 30, 28 18, 44 24 C60 30, 74 10, 92 14 C106 17, 112 8, 120 6"
                        fill="none"
                        stroke="#2B44FF"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                      <circle cx="92" cy="14" r="3" fill="#2B44FF" />
                    </svg>
                    <div className="text-[9px] font-semibold text-emerald-700">+12% faster SLA</div>
                  </div>

                  {/* Right Bar Mini Chart */}
                  <div className="col-span-4 rounded-xl border border-[#E5E7EB] bg-white p-3 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-[#111827]">Occupancy</span>
                      <span className="rounded bg-[#EEF2FF] px-1.5 py-0.5 text-[8px] font-semibold text-[#2B44FF]">
                        Live
                      </span>
                    </div>
                    <div className="mt-2 flex items-end justify-between gap-1.5 h-16 px-1">
                      {[45, 65, 58, 82, 92, 76].map((h, i) => (
                        <div
                          key={i}
                          className="w-full rounded-t-md"
                          style={{
                            height: `${h}%`,
                            background: i === 4 ? "linear-gradient(180deg, #2B44FF, #6366F1)" : "#E0E7FF",
                          }}
                        />
                      ))}
                    </div>
                    <div className="mt-1 flex justify-between text-[8px] text-[#9CA3AF]">
                      <span>Jul</span>
                      <span>Sep</span>
                      <span>Dec</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Live Operations Mini Table */}
                <div className="mt-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#111827]">Live Building Activity</span>
                    <span className="text-[9px] text-[#6B7280]">Sunset Residences · Aoyama Tower</span>
                  </div>
                  <div className="space-y-1.5 text-[10px]">
                    {[
                      { code: "INV-1201", label: "Rylee Zulauf · Unit 108", val: "¥195,000", status: "Paid", tone: "bg-emerald-100 text-emerald-800" },
                      { code: "WO-2612", label: "HVAC Filter Service · Unit 402", val: "Kenji Sato", status: "Scheduled", tone: "bg-amber-100 text-amber-800" },
                      { code: "VP-9621", label: "Visitor Pass · Daiki Yamada", val: "Unit 108", status: "Approved", tone: "bg-blue-100 text-blue-800" },
                      { code: "KNX-108", label: "Smart Climate & Shades Sync", val: "23.5°C", status: "Online", tone: "bg-indigo-100 text-indigo-800" },
                    ].map((row) => (
                      <div
                        key={row.code}
                        className="grid grid-cols-12 items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 border border-[#F1F5F9]"
                      >
                        <span className="col-span-2 font-mono text-[9px] text-[#6B7280]">{row.code}</span>
                        <span className="col-span-5 truncate font-medium text-[#111827]">{row.label}</span>
                        <span className="col-span-3 text-right tabular-nums text-[#4B5563]">{row.val}</span>
                        <span className="col-span-2 text-right">
                          <span className={`inline-block rounded-full px-1.5 py-0.5 text-[8px] font-semibold ${row.tone}`}>
                            {row.status}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Floating Overlapping Semi-Donut Card (signature Sellora accent!) */}
              <div className="absolute -right-5 top-10 w-44 rounded-2xl border border-white/60 bg-white p-3.5 text-[#111827] shadow-xl shadow-indigo-950/30">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-[#111827]">Portfolio Units</span>
                  <span className="rounded-md border border-[#E5E7EB] px-1.5 py-0.5 text-[8px] font-medium text-[#6B7280]">
                    Monthly
                  </span>
                </div>
                <div className="relative mx-auto mt-2 flex flex-col items-center">
                  <svg viewBox="0 0 120 68" className="h-16 w-28">
                    <path
                      d="M 14 60 A 46 46 0 0 1 106 60"
                      fill="none"
                      stroke="#E0E7FF"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 14 60 A 46 46 0 0 1 94 28"
                      fill="none"
                      stroke="#2B44FF"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="-mt-6 text-center">
                    <div className="text-[8px] text-[#6B7280]">Occupancy</div>
                    <div className="text-sm font-bold tabular-nums text-[#111827]">92% Active</div>
                  </div>
                </div>
                <div className="mt-2.5 space-y-1 text-[9px]">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[#4B5563]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2B44FF]" />
                      Residential
                    </span>
                    <span className="font-semibold tabular-nums">84%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[#4B5563]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#818CF8]" />
                      Smart KNX
                    </span>
                    <span className="font-semibold tabular-nums">100%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Subtle Bottom Trust Strip */}
          <div className="relative z-10 flex items-center justify-between text-xs text-white/70">
            <span className="flex items-center gap-1.5">
              <UserCheck className="h-4 w-4 text-white/90" />
              4 Role-Based Portals · Admin &amp; Resident Sync
            </span>
            <span>Tokyo · JPY (¥)</span>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset your password"
        subtitle="Enter your account email and we will send reset instructions."
        maxWidth="max-w-md"
        compactMobile
        footer={
          <>
            <Button variant="ghost" onClick={() => setForgotOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSendReset}>
              Send Reset Link
            </Button>
          </>
        }
      >
        <FieldLabel label="Work Email Address" required error={resetError}>
          <Input
            type="email"
            value={resetEmail}
            onChange={(e) => {
              setResetEmail(e.target.value);
              if (resetError) setResetError("");
            }}
            placeholder="admin@sora-bms.com"
          />
        </FieldLabel>
      </Modal>

      {/* Privacy Policy Modal */}
      <Modal
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        title="Privacy Policy"
        subtitle="Sora Building Management System"
        maxWidth="max-w-md"
        compactMobile
        footer={
          <Button variant="primary" onClick={() => setPrivacyOpen(false)}>
            Close
          </Button>
        }
      >
        <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
          Sora Living Systems protects resident, staff, and property records with role-based access control, encrypted sessions, and strict building-level data isolation. Resident smart-home and maintenance data is only accessible to authorized building personnel.
        </p>
      </Modal>
    </div>
  );
}
