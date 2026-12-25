"use client";

import React, { useState } from "react";
import { CheckCircle2, Save } from "lucide-react";
import { toast } from "sonner";
import { SystemSettingsState } from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  Input,
  PageHeader,
  Select,
  Switch,
} from "@/components/ui/primitives";

const TABS = [
  { id: "payments", label: "Payments" },
  { id: "email", label: "Email" },
  { id: "sms", label: "SMS" },
  { id: "storage", label: "Storage" },
  { id: "features", label: "Feature Flags" },
  { id: "security", label: "Security" },
  { id: "localization", label: "Localization" },
  { id: "notifications", label: "Notifications" },
  { id: "layout", label: "Layout" },
  { id: "ai", label: "AI Controls" },
] as const;

export default function SettingsPage() {
  const { settings, updateSettings } = useAppStore();
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]["id"]>("payments");
  const [draft, setDraft] = useState<SystemSettingsState>(settings);

  const handleSave = () => {
    updateSettings(draft);
    toast.success("System settings saved and applied live");
  };

  const testConn = (name: string) => {
    toast.success(`${name} connection verified (HTTP 200 OK · 42ms)`);
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "AI & System" }, { label: "System Settings" }]}
        title="System Settings"
        description="Configure billing gateways, email & SMS alerts, security policies, and feature flags"
        actions={
          <Button variant="primary" onClick={handleSave}>
            <Save className="h-4 w-4" />
            Save Settings
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Mobile Horizontal Scrollable Pill Strip (< lg — form immediately above the fold!) */}
        <div className="flex lg:hidden gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                activeTab === t.id
                  ? "border-transparent bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)] font-semibold"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
              }`}
            >
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Desktop 10 Vertical Tabs (lg+) */}
        <Card className="hidden lg:block lg:col-span-3 p-2 h-fit space-y-0.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex w-full items-center justify-between rounded-full px-4 py-2.5 text-left text-sm font-medium cursor-pointer transition-colors ${
                activeTab === t.id
                  ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)] font-semibold"
                  : "text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)]"
              }`}
            >
              <span>{t.label}</span>
              {t.id === "features" && <Badge tone="accent">Live</Badge>}
            </button>
          ))}
        </Card>

        {/* Settings Panel */}
        <Card className="lg:col-span-9 p-5 space-y-4">
          {activeTab === "payments" && (
            <>
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <div>
                  <h2 className="text-base font-semibold">Payments & Gateway</h2>
                  <p className="text-sm text-[var(--fg-muted)]">Currency, late fees, and Stripe credentials</p>
                </div>
                <Button variant="outline" size="xs" onClick={() => testConn("Stripe API")}>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Test Connection
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Validated dropdowns instead of error-prone free text! */}
                <FieldLabel label="Default Currency" required>
                  <Select
                    value={draft.payments.defaultCurrency}
                    onChange={(e) => setDraft((d) => ({ ...d, payments: { ...d.payments, defaultCurrency: e.target.value as SystemSettingsState["payments"]["defaultCurrency"] } }))}
                  >
                    <option value="JPY">JPY (¥ Japanese Yen)</option>
                    <option value="USD">USD ($ US Dollar)</option>
                    <option value="SGD">SGD (S$ Singapore Dollar)</option>
                    <option value="IDR">IDR (Rp Indonesian Rupiah)</option>
                  </Select>
                </FieldLabel>
                <FieldLabel label="Payment Gateway" required>
                  <Select
                    value={draft.payments.paymentGateway}
                    onChange={(e) => setDraft((d) => ({ ...d, payments: { ...d.payments, paymentGateway: e.target.value as SystemSettingsState["payments"]["paymentGateway"] } }))}
                  >
                    <option value="Stripe">Stripe</option>
                    <option value="GMO-PG">GMO Payment Gateway</option>
                    <option value="Manual">Manual Bank Transfer</option>
                  </Select>
                </FieldLabel>
                <FieldLabel label="Late Fee (%)">
                  <Input type="number" min={0} max={50} value={draft.payments.lateFeePct} onChange={(e) => setDraft((d) => ({ ...d, payments: { ...d.payments, lateFeePct: Number(e.target.value) } }))} />
                </FieldLabel>
                <div className="flex items-end pb-1">
                  <Switch checked={draft.payments.lateFeeEnabled} onChange={(v) => setDraft((d) => ({ ...d, payments: { ...d.payments, lateFeeEnabled: v } }))} label="Enable Automatic Late Fees" />
                </div>
                <FieldLabel label="Stripe Publishable Key">
                  <Input value={draft.payments.stripePublishableKey} onChange={(e) => setDraft((d) => ({ ...d, payments: { ...d.payments, stripePublishableKey: e.target.value } }))} />
                </FieldLabel>
                <FieldLabel label="Stripe Secret Key">
                  <Input type="password" value={draft.payments.stripeSecretKey} onChange={(e) => setDraft((d) => ({ ...d, payments: { ...d.payments, stripeSecretKey: e.target.value } }))} />
                </FieldLabel>
                <FieldLabel label="Stripe Webhook Secret" className="sm:col-span-2">
                  <Input type="password" value={draft.payments.stripeWebhookSecret} onChange={(e) => setDraft((d) => ({ ...d, payments: { ...d.payments, stripeWebhookSecret: e.target.value } }))} />
                </FieldLabel>
              </div>
            </>
          )}

          {activeTab === "email" && (
            <>
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <h2 className="text-base font-semibold">Email Delivery</h2>
                <Button variant="outline" size="xs" onClick={() => testConn("SMTP Mail")}>Test Email</Button>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <FieldLabel label="Mail Driver">
                  <Select value={draft.email.mailDriver} onChange={(e) => setDraft((d) => ({ ...d, email: { ...d.email, mailDriver: e.target.value as SystemSettingsState["email"]["mailDriver"] } }))}>
                    <option value="SMTP">SMTP</option>
                    <option value="Amazon SES">Amazon SES</option>
                    <option value="Postmark">Postmark</option>
                    <option value="Resend">Resend</option>
                  </Select>
                </FieldLabel>
                <FieldLabel label="From Address"><Input value={draft.email.fromAddress} onChange={(e) => setDraft((d) => ({ ...d, email: { ...d.email, fromAddress: e.target.value } }))} /></FieldLabel>
                <FieldLabel label="From Name"><Input value={draft.email.fromName} onChange={(e) => setDraft((d) => ({ ...d, email: { ...d.email, fromName: e.target.value } }))} /></FieldLabel>
                <FieldLabel label="SMTP Host"><Input value={draft.email.smtpHost} onChange={(e) => setDraft((d) => ({ ...d, email: { ...d.email, smtpHost: e.target.value } }))} /></FieldLabel>
                <FieldLabel label="SMTP Port"><Input value={draft.email.smtpPort} onChange={(e) => setDraft((d) => ({ ...d, email: { ...d.email, smtpPort: e.target.value } }))} /></FieldLabel>
                <FieldLabel label="SMTP Password"><Input type="password" value={draft.email.smtpPassword} onChange={(e) => setDraft((d) => ({ ...d, email: { ...d.email, smtpPassword: e.target.value } }))} /></FieldLabel>
              </div>
            </>
          )}

          {activeTab === "sms" && (
            <>
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <h2 className="text-base font-semibold">SMS Gateway</h2>
                <Button variant="outline" size="xs" onClick={() => testConn("Twilio SMS")}>Test SMS</Button>
              </div>
              <Switch checked={draft.sms.smsEnabled} onChange={(v) => setDraft((d) => ({ ...d, sms: { ...d.sms, smsEnabled: v } }))} label="Enable SMS Notifications" />
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <FieldLabel label="SMS Provider">
                  <Select value={draft.sms.smsProvider} onChange={(e) => setDraft((d) => ({ ...d, sms: { ...d.sms, smsProvider: e.target.value as SystemSettingsState["sms"]["smsProvider"] } }))}>
                    <option value="Twilio">Twilio</option>
                    <option value="Vonage">Vonage</option>
                    <option value="AWS SNS">AWS SNS</option>
                  </Select>
                </FieldLabel>
                <FieldLabel label="From Number"><Input value={draft.sms.fromNumber} onChange={(e) => setDraft((d) => ({ ...d, sms: { ...d.sms, fromNumber: e.target.value } }))} /></FieldLabel>
                <FieldLabel label="Account SID"><Input value={draft.sms.twilioAccountSid} onChange={(e) => setDraft((d) => ({ ...d, sms: { ...d.sms, twilioAccountSid: e.target.value } }))} /></FieldLabel>
                <FieldLabel label="Auth Token"><Input type="password" value={draft.sms.twilioAuthToken} onChange={(e) => setDraft((d) => ({ ...d, sms: { ...d.sms, twilioAuthToken: e.target.value } }))} /></FieldLabel>
              </div>
            </>
          )}

          {activeTab === "storage" && (
            <>
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <h2 className="text-base font-semibold">Object Storage & Media CORS</h2>
                <Button variant="outline" size="xs" onClick={() => testConn("Amazon S3")}>Test Bucket</Button>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <FieldLabel label="Storage Driver">
                  <Select value={draft.storage.storageDriver} onChange={(e) => setDraft((d) => ({ ...d, storage: { ...d.storage, storageDriver: e.target.value as SystemSettingsState["storage"]["storageDriver"] } }))}>
                    <option value="Amazon S3">Amazon S3</option>
                    <option value="Cloudflare R2">Cloudflare R2</option>
                    <option value="Local">Local Disk</option>
                  </Select>
                </FieldLabel>
                <FieldLabel label="Max Upload Size (MB)">
                  <Input type="number" value={draft.storage.maxUploadSizeMb} onChange={(e) => setDraft((d) => ({ ...d, storage: { ...d.storage, maxUploadSizeMb: Number(e.target.value) } }))} />
                </FieldLabel>
                <FieldLabel label="S3 Bucket"><Input value={draft.storage.s3Bucket} onChange={(e) => setDraft((d) => ({ ...d, storage: { ...d.storage, s3Bucket: e.target.value } }))} /></FieldLabel>
                <FieldLabel label="S3 Region"><Input value={draft.storage.s3Region} onChange={(e) => setDraft((d) => ({ ...d, storage: { ...d.storage, s3Region: e.target.value } }))} /></FieldLabel>
                <FieldLabel label="Access Key"><Input type="password" value={draft.storage.s3AccessKey} onChange={(e) => setDraft((d) => ({ ...d, storage: { ...d.storage, s3AccessKey: e.target.value } }))} /></FieldLabel>
                <FieldLabel label="Secret Key"><Input type="password" value={draft.storage.s3SecretKey} onChange={(e) => setDraft((d) => ({ ...d, storage: { ...d.storage, s3SecretKey: e.target.value } }))} /></FieldLabel>
              </div>
            </>
          )}

          {activeTab === "features" && (
            <>
              <div className="border-b border-[var(--border)] pb-3">
                <h2 className="text-base font-semibold">Feature Flags (Synced Live to Sidebar)</h2>
                <p className="text-sm text-[var(--fg-muted)]">Toggling any module flag immediately updates sidebar navigation in real time.</p>
              </div>
              <div className="space-y-3.5">
                {([
                  { key: "visitorPasses", label: "Visitor Passes", desc: "Dedicated QR visitor pass issuance and check-in page" },
                  { key: "foodService", label: "Food Service (Smart Menu)", desc: "Bilingual dining catalog with nutrition, allergens & modifiers" },
                  { key: "maintenanceRequests", label: "Maintenance & Preventive Ops", desc: "Work orders, schedules, inspections & parts inventory" },
                  { key: "conciergeServices", label: "Concierge Services", desc: "On-demand concierge fulfillment in Service Catalog" },
                  { key: "chat", label: "Resident Live Chat", desc: "Two-way resident messaging with AI Copilot handovers" },
                  { key: "iotIntegration", label: "IoT & Alarm Integration (Beta)", desc: "Enable smart building sensors and alarm monitoring" },
                ] as const).map((item) => (
                  <div key={item.key} className="rounded-2xl border border-[var(--border)] p-3">
                    <Switch
                      checked={draft.features[item.key]}
                      onChange={(v) => {
                        const next = { ...draft, features: { ...draft.features, [item.key]: v } };
                        setDraft(next);
                        updateSettings(next);
                        toast.info(`${item.label} ${v ? "enabled" : "disabled"} in sidebar`);
                      }}
                      label={item.label}
                      description={item.desc}
                    />
                  </div>
                ))}
              </div>
            </>
          )}

          {activeTab === "security" && (
            <div className="space-y-3.5">
              <h2 className="border-b border-[var(--border)] pb-3 text-base font-semibold">Security & Authentication Policies</h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <FieldLabel label="Lockout Duration (min)"><Input type="number" value={draft.security.lockoutDurationMin} onChange={(e) => setDraft((d) => ({ ...d, security: { ...d.security, lockoutDurationMin: Number(e.target.value) } }))} /></FieldLabel>
                <FieldLabel label="Max Login Attempts"><Input type="number" value={draft.security.maxLoginAttempts} onChange={(e) => setDraft((d) => ({ ...d, security: { ...d.security, maxLoginAttempts: Number(e.target.value) } }))} /></FieldLabel>
                <FieldLabel label="Min Password Length"><Input type="number" value={draft.security.minPasswordLength} onChange={(e) => setDraft((d) => ({ ...d, security: { ...d.security, minPasswordLength: Number(e.target.value) } }))} /></FieldLabel>
                <FieldLabel label="Session Timeout (min)"><Input type="number" value={draft.security.sessionTimeoutMin} onChange={(e) => setDraft((d) => ({ ...d, security: { ...d.security, sessionTimeoutMin: Number(e.target.value) } }))} /></FieldLabel>
              </div>
              <Switch checked={draft.security.twoFactorAuth} onChange={(v) => setDraft((d) => ({ ...d, security: { ...d.security, twoFactorAuth: v } }))} label="Enforce Two-Factor Authentication (2FA)" />
            </div>
          )}

          {activeTab === "localization" && (
            <div className="space-y-3.5">
              <h2 className="border-b border-[var(--border)] pb-3 text-base font-semibold">Localization & Formatting</h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <FieldLabel label="Default Locale">
                  <Select value={draft.localization.defaultLocale} onChange={(e) => setDraft((d) => ({ ...d, localization: { ...d.localization, defaultLocale: e.target.value as "en" | "ja" } }))}>
                    <option value="en">English (EN)</option>
                    <option value="ja">日本語 (JA)</option>
                  </Select>
                </FieldLabel>
                <FieldLabel label="Date Format">
                  <Select value={draft.localization.dateFormat} onChange={(e) => setDraft((d) => ({ ...d, localization: { ...d.localization, dateFormat: e.target.value as SystemSettingsState["localization"]["dateFormat"] } }))}>
                    <option value="MMM D, YYYY">Dec 19, 2026</option>
                    <option value="YYYY-MM-DD">2026-12-19</option>
                    <option value="DD/MM/YYYY">19/12/2026</option>
                  </Select>
                </FieldLabel>
                <FieldLabel label="Time Format">
                  <Select value={draft.localization.timeFormat} onChange={(e) => setDraft((d) => ({ ...d, localization: { ...d.localization, timeFormat: e.target.value as "24-hour" | "12-hour" } }))}>
                    <option value="24-hour">24-hour (14:30)</option>
                    <option value="12-hour">12-hour (2:30 PM)</option>
                  </Select>
                </FieldLabel>
                <FieldLabel label="Timezone">
                  <Select value={draft.localization.timezone} onChange={(e) => setDraft((d) => ({ ...d, localization: { ...d.localization, timezone: e.target.value as SystemSettingsState["localization"]["timezone"] } }))}>
                    <option value="Asia/Tokyo">Asia/Tokyo (JST +09:00)</option>
                    <option value="UTC">UTC (+00:00)</option>
                    <option value="America/Los_Angeles">America/Los_Angeles</option>
                  </Select>
                </FieldLabel>
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="space-y-3.5">
              <h2 className="border-b border-[var(--border)] pb-3 text-base font-semibold">Alert & Digest Preferences</h2>
              <FieldLabel label="Maintenance Alert Email">
                <Input value={draft.notifications.maintenanceAlertEmail} onChange={(e) => setDraft((d) => ({ ...d, notifications: { ...d.notifications, maintenanceAlertEmail: e.target.value } }))} />
              </FieldLabel>
              <Switch checked={draft.notifications.dailyDigest} onChange={(v) => setDraft((d) => ({ ...d, notifications: { ...d.notifications, dailyDigest: v } }))} label="Daily Operations Digest" />
              <Switch checked={draft.notifications.emailNotifications} onChange={(v) => setDraft((d) => ({ ...d, notifications: { ...d.notifications, emailNotifications: v } }))} label="Email Notifications" />
              <Switch checked={draft.notifications.pushNotifications} onChange={(v) => setDraft((d) => ({ ...d, notifications: { ...d.notifications, pushNotifications: v } }))} label="Browser & Mobile Push Notifications" />
              <Switch checked={draft.notifications.smsNotifications} onChange={(v) => setDraft((d) => ({ ...d, notifications: { ...d.notifications, smsNotifications: v } }))} label="Critical SMS Escalations" />
            </div>
          )}

          {activeTab === "layout" && (
            <div className="space-y-3.5">
              <h2 className="border-b border-[var(--border)] pb-3 text-base font-semibold">Table & Layout Defaults</h2>
              <FieldLabel label="Default Items Per Page">
                <Select value={String(draft.layout.itemsPerPage)} onChange={(e) => setDraft((d) => ({ ...d, layout: { ...d.layout, itemsPerPage: Number(e.target.value) } }))} className="w-48">
                  <option value="12">12 items</option>
                  <option value="25">25 items</option>
                  <option value="50">50 items</option>
                </Select>
              </FieldLabel>
              {/* Default single bottom pagination avoids legacy clutter */}
              <Switch checked={draft.layout.paginationOnBottom} onChange={(v) => setDraft((d) => ({ ...d, layout: { ...d.layout, paginationOnBottom: v } }))} label="Show Pagination on Bottom (Recommended)" />
              <Switch checked={draft.layout.paginationOnTop} onChange={(v) => setDraft((d) => ({ ...d, layout: { ...d.layout, paginationOnTop: v } }))} label="Show Pagination on Top" />
              <Switch checked={draft.layout.showBreadcrumbs} onChange={(v) => setDraft((d) => ({ ...d, layout: { ...d.layout, showBreadcrumbs: v } }))} label="Show Standardized Page Breadcrumbs" />
            </div>
          )}

          {activeTab === "ai" && (
            <div className="space-y-4">
              <h2 className="border-b border-[var(--border)] pb-3 text-base font-semibold">AI Master Controls & Safety</h2>
              <Switch checked={draft.ai.enabled} onChange={(v) => setDraft((d) => ({ ...d, ai: { ...d.ai, enabled: v } }))} label="Master AI Switch" description="Globally enable or pause AI drafting, triage, and chat copilot" />
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <FieldLabel label="Monthly Budget Cap (¥)"><Input type="number" value={draft.ai.monthlyBudgetJpy} onChange={(e) => setDraft((d) => ({ ...d, ai: { ...d.ai, monthlyBudgetJpy: Number(e.target.value) } }))} /></FieldLabel>
                <FieldLabel label="Warning Threshold (0–1)"><Input type="number" step="0.05" min={0.1} max={1} value={draft.ai.budgetWarningThreshold} onChange={(e) => setDraft((d) => ({ ...d, ai: { ...d.ai, budgetWarningThreshold: Number(e.target.value) } }))} /></FieldLabel>
                <FieldLabel label="Max Prompt Length"><Input type="number" value={draft.ai.maxPromptLength} onChange={(e) => setDraft((d) => ({ ...d, ai: { ...d.ai, maxPromptLength: Number(e.target.value) } }))} /></FieldLabel>
              </div>
              <Switch checked={draft.ai.redactPersonalData} onChange={(v) => setDraft((d) => ({ ...d, ai: { ...d.ai, redactPersonalData: v } }))} label="Automatically Redact Personal Data (PII)" />
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-2 border-t border-[var(--border)]">
                {([
                  { key: "analyticsReporting", label: "Analytics & Reporting" },
                  { key: "adminDrafting", label: "Admin Drafting" },
                  { key: "threadTriage", label: "Thread Triage" },
                  { key: "supportChatCopilot", label: "Support Chat Copilot" },
                  { key: "faqHandbookQa", label: "FAQ & Handbook Q&A" },
                  { key: "maintenanceIntake", label: "Maintenance Intake" },
                  { key: "guidedServiceOrdering", label: "Guided Service Ordering" },
                  { key: "translation", label: "EN/JA Translation" },
                ] as const).map((item) => (
                  <div key={item.key} className="rounded border border-[var(--border)] px-3 py-2">
                    <Switch
                      checked={draft.ai[item.key]}
                      onChange={(v) => setDraft((d) => ({ ...d, ai: { ...d.ai, [item.key]: v } }))}
                      label={item.label}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
