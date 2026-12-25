"use client";

import React, { useState } from "react";
import { Bot, Send, ShieldAlert, Sparkles } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAppStore } from "@/lib/store";
import { formatJPY } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  KpiStrip,
  PageHeader,
  Select,
  TabBar,
  Textarea,
} from "@/components/ui/primitives";

const DAILY_AI_SPEND = [
  { day: "Dec 13", sunset: 640, aoyama: 410 },
  { day: "Dec 14", sunset: 790, aoyama: 520 },
  { day: "Dec 15", sunset: 520, aoyama: 380 },
  { day: "Dec 16", sunset: 910, aoyama: 610 },
  { day: "Dec 17", sunset: 840, aoyama: 490 },
  { day: "Dec 18", sunset: 1120, aoyama: 720 },
  { day: "Dec 19", sunset: 680, aoyama: 440 },
];

const PROMPT_TEMPLATES = [
  "Draft a polite bilingual EN/JP notice for scheduled water shutoff tomorrow 13:00–14:30.",
  "Write a calm response to a resident noise complaint on Floor 8 reminding about 22:00 quiet hours.",
  "Summarize move-in handover checklist steps for a new international resident.",
];

export default function AiWorkspacePage() {
  const {
    currentUser,
    buildings,
    selectedBuildingId,
    setSelectedBuildingId,
    getBuildingName,
    settings,
  } = useAppStore();

  const [tab, setTab] = useState("assistant");
  const [timeframe, setTimeframe] = useState("30d");
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; text: string }[]>([
    {
      role: "assistant",
      text: "Hello! I'm the Sora Staff Drafting & Thinking Aid. Pick a prompt template below or paste resident notes to draft bilingual EN/JP notices, replies, or checklists.",
    },
  ]);

  const multiplier = timeframe === "7d" ? 1 : timeframe === "30d" ? 3.4 : 8.8;
  const sunsetSpend = Math.round(5500 * multiplier);
  const aoyamaSpend = Math.round(3570 * multiplier);
  const totalSpend =
    selectedBuildingId === "bld-4"
      ? sunsetSpend
      : selectedBuildingId === "bld-5"
        ? aoyamaSpend
        : sunsetSpend + aoyamaSpend;

  const budgetCap = settings.ai.monthlyBudgetJpy;
  const pctUsed = Math.min(100, Math.round((totalSpend / budgetCap) * 100));

  const handleSend = (textToSend?: string) => {
    const content = (textToSend ?? prompt).trim();
    if (!content) return;
    const scopeName = getBuildingName(selectedBuildingId);
    setMessages((prev) => [
      ...prev,
      { role: "user", text: content },
      {
        role: "assistant",
        text: `[Draft for ${scopeName}]\n\nEnglish:\nDear Residents, thank you for your cooperation. ${content.slice(0, 90)}...\n\n日本語:\n居住者の皆様、いつもご協力ありがとうございます。ご案内内容をご確認のうえ、ご不明点がございましたらフロントデスクまでご連絡ください。\n\n(Note: Verify dates & unit details before sending.)`,
      },
    ]);
    setPrompt("");
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "AI & System" }, { label: "AI Workspace" }]}
        title="AI Workspace & Governance"
        description="Staff drafting copilot and real-time AI spend & safety monitoring across all or individual buildings"
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={settings.ai.enabled ? "success" : "danger"} dot>
              {settings.ai.enabled ? "AI Enabled" : "AI Disabled"}
            </Badge>
            {!currentUser?.assignedBuildingId && (
              <Select
                value={selectedBuildingId}
                onChange={(e) => setSelectedBuildingId(e.target.value)}
                className="w-48"
              >
                <option value="all">All Buildings (Aggregate)</option>
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </Select>
            )}
          </div>
        }
      />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "assistant", label: "AI Assistant" },
          { id: "cost", label: "AI Cost & Safety" },
        ]}
      />

      {tab === "assistant" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2 flex flex-col min-h-[480px] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-subtle)]/40 px-4 py-2.5 text-sm">
              <span className="flex items-center gap-1.5 font-medium">
                <Bot className="h-4 w-4 text-[var(--accent)]" />
                Context: {getBuildingName(selectedBuildingId)}
              </span>
              <span className="text-[13px] text-[var(--fg-subtle)]">
                PII Redaction: {settings.ai.redactPersonalData ? "ON" : "OFF"}
              </span>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {messages.map((m, idx) => (
                <div key={idx} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-5 py-3.5 text-sm whitespace-pre-wrap ${
                      m.role === "user"
                        ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg)]"
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-[var(--border)] p-3 space-y-2">
              <div className="flex gap-2">
                <Textarea
                  rows={2}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Ask a question or paste resident notes to draft a bilingual message..."
                />
                <Button variant="primary" className="self-end" onClick={() => handleSend()}>
                  <Send className="h-4 w-4" /> Send
                </Button>
              </div>
              <p className="text-[13px] text-[var(--fg-subtle)]">
                Disclaimer: The assistant cannot directly modify building records and can make mistakes. Always review drafts before sending to residents.
              </p>
            </div>
          </Card>

          <Card className="p-5 space-y-3 h-fit">
            <h2 className="flex items-center gap-1.5 text-base font-semibold">
              <Sparkles className="h-4 w-4 text-[var(--accent)]" />
              Quick Staff Templates
            </h2>
            <div className="space-y-2">
              {PROMPT_TEMPLATES.map((tpl, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSend(tpl)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-2.5 text-left text-sm text-[var(--fg-muted)] hover:border-[var(--accent)] hover:text-[var(--fg)] transition-colors cursor-pointer"
                >
                  {tpl}
                </button>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-[var(--fg-muted)]">
              Showing AI usage & guardrails for <strong>{getBuildingName(selectedBuildingId)}</strong>
            </div>
            <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-1">
              {(["7d", "30d", "90d"] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                    timeframe === tf
                      ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)] font-semibold"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {tf === "7d" ? "7 days" : tf === "30d" ? "30 days" : "90 days"}
                </button>
              ))}
            </div>
          </div>

          <KpiStrip
            items={[
              { label: `Spend (${timeframe})`, value: formatJPY(totalSpend), sub: `of ${formatJPY(budgetCap)} cap`, tone: pctUsed >= 80 ? "warning" : "success" },
              { label: "Budget Utilization", value: `${pctUsed}%`, tone: pctUsed >= 80 ? "danger" : "info" },
              { label: "AI API Calls", value: Math.round(totalSpend / 18), sub: "0.4% error rate" },
              { label: "Denied Tool Requests", value: 2, sub: "Blocked by safety policy", tone: "warning" },
              { label: "PII Redacted Prompts", value: "100%", tone: "success" },
            ]}
          />

          <Card className="p-5 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">Monthly Budget Cap Progress</span>
              <span className="tabular-nums font-medium">{formatJPY(totalSpend)} / {formatJPY(budgetCap)} ({pctUsed}%)</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
              <div
                className={`h-full transition-all ${pctUsed >= 80 ? "bg-amber-500" : "bg-[var(--accent)]"}`}
                style={{ width: `${pctUsed}%` }}
              />
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2 p-5">
              <h2 className="mb-3 text-base font-semibold">Daily AI Spend Breakdown (JPY)</h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={DAILY_AI_SPEND}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 13, fill: "var(--fg-subtle)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 13, fill: "var(--fg-subtle)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `¥${v}`} />
                    <Tooltip contentStyle={{ backgroundColor: "var(--surface)", border: "1px solid var(--border-strong)", borderRadius: 8, fontSize: 13 }} />
                    {(selectedBuildingId === "all" || selectedBuildingId === "bld-4") && (
                      <Bar dataKey="sunset" name="Sunset Residences" fill="#0B57D0" radius={[4, 4, 0, 0]} />
                    )}
                    {(selectedBuildingId === "all" || selectedBuildingId === "bld-5") && (
                      <Bar dataKey="aoyama" name="Aoyama Park Tower" fill="#146C2E" radius={[4, 4, 0, 0]} />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5 space-y-3">
              <h2 className="flex items-center gap-1.5 text-base font-semibold">
                <ShieldAlert className="h-4 w-4 text-amber-500" />
                Spend by Feature
              </h2>
              <div className="divide-y divide-[var(--border)] text-sm">
                {[
                  { name: "Support Chat Copilot", share: 42 },
                  { name: "FAQ & Handbook Q&A", share: 26 },
                  { name: "Admin Announcement Drafting", share: 19 },
                  { name: "Thread Triage & Translation", share: 13 },
                ].map((f) => (
                  <div key={f.name} className="flex items-center justify-between py-2">
                    <span className="text-[var(--fg-muted)]">{f.name}</span>
                    <span className="font-medium tabular-nums">
                      {formatJPY(Math.round((totalSpend * f.share) / 100))} ({f.share}%)
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
