"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, Bot, CheckCircle2, Plus, Send, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AnnouncementItem, SurveyItem } from "@/lib/mock-data";
import { useAppStore } from "@/lib/store";
import { formatDate, stripMarkdown } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  FieldLabel,
  FormattedMessageText,
  Input,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  TabBar,
  Textarea,
} from "@/components/ui/primitives";
import { WizardModal } from "@/components/ui/wizard-modal";

export default function CommunicationsPage() {
  const {
    locale,
    buildings,
    selectedBuildingId,
    filterByBuilding,
    getBuildingName,
    chats,
    notifications,
    markThreadNotificationsRead,
    sendChatMessage,
    updateChatStatus,
    announcements,
    addAnnouncement,
    faqs,
    addFaq,
    surveys,
    addSurvey,
    news,
    addNews,
  } = useAppStore();

  const [tab, setTab] = useState("chat");
  const bChats = filterByBuilding(chats);
  const bAnnouncements = filterByBuilding(announcements);
  const bSurveys = filterByBuilding(surveys);
  const bNews = filterByBuilding(news);

  const [selectedChatId, setSelectedChatId] = useState(bChats[0]?.id ?? chats[0]?.id ?? "");
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [chatFilter, setChatFilter] = useState("All");

  const defaultBuilding = selectedBuildingId === "all" ? buildings[0]?.id ?? "" : selectedBuildingId;

  // Announcement 3-step wizard
  const [annOpen, setAnnOpen] = useState(false);
  const [annForm, setAnnForm] = useState({
    buildingId: defaultBuilding,
    targetAudience: "All Residents" as AnnouncementItem["targetAudience"],
    title: "",
    titleJa: "",
    type: "General" as AnnouncementItem["type"],
    priority: "Normal" as AnnouncementItem["priority"],
    content: "",
    contentJa: "",
    channels: ["Portal", "Email"],
    publishAt: "",
    expiresAt: "",
  });

  // FAQ Modal
  const [faqOpen, setFaqOpen] = useState(false);
  const [faqCategory, setFaqCategory] = useState("All");
  const [faqForm, setFaqForm] = useState({ buildingId: "all", category: "Policies & Rules", question: "", answer: "" });

  // Survey 3-step wizard (strict non-empty question validation!)
  const [surOpen, setSurOpen] = useState(false);
  const [surForm, setSurForm] = useState({
    buildingId: defaultBuilding,
    title: "",
    description: "",
    startsAt: "2026-12-20",
    endsAt: "2027-01-20",
    anonymous: true,
    questions: [{ text: "", type: "Rating" as SurveyItem["questions"][number]["type"], required: true }],
  });

  // News Modal
  const [newsOpen, setNewsOpen] = useState(false);
  const [newsForm, setNewsForm] = useState({ buildingId: defaultBuilding, title: "", excerpt: "", content: "" });

  const activeChat = bChats.find((c) => c.id === selectedChatId) ?? bChats[0];
  const filteredChats = bChats.filter((c) => chatFilter === "All" || c.status === chatFilter);

  // Clear unread chat notifications automatically when viewing the active thread
  const activeThreadHasUnread = Boolean(
    activeChat && notifications.some((n) => !n.read && n.threadId === activeChat.id)
  );
  useEffect(() => {
    if (tab === "chat" && activeChat?.id && activeThreadHasUnread) {
      void markThreadNotificationsRead(activeChat.id);
    }
  }, [tab, activeChat?.id, activeThreadHasUnread, markThreadNotificationsRead]);

  const faqCategories = ["All", "Move-In & Move-Out", "Maintenance & Repairs", "Building Amenities", "Parking", "Policies & Rules"];
  const visibleFaqs = faqs.filter((f) => faqCategory === "All" || f.category === faqCategory);

  const handlePrimaryAction = () => {
    if (tab === "announcements") return <Button variant="primary" onClick={() => setAnnOpen(true)}><Plus className="h-4 w-4" /> Create Announcement</Button>;
    if (tab === "faq") return <Button variant="primary" onClick={() => setFaqOpen(true)}><Plus className="h-4 w-4" /> Add FAQ</Button>;
    if (tab === "surveys") return <Button variant="primary" onClick={() => setSurOpen(true)}><Plus className="h-4 w-4" /> Create Survey</Button>;
    if (tab === "news") return <Button variant="primary" onClick={() => setNewsOpen(true)}><Plus className="h-4 w-4" /> Create Article</Button>;
    return null;
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        breadcrumbs={[{ label: "Communications" }, { label: "Communications Hub" }]}
        title="Communications Hub"
        description="Unified resident inbox with AI Copilot, bilingual announcements, FAQ knowledge base, surveys, and building news"
        actions={handlePrimaryAction()}
      />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "chat", label: "Live Chat", count: bChats.filter((c) => c.status === "Open").length },
          { id: "announcements", label: "Announcements", count: bAnnouncements.length },
          { id: "faq", label: "FAQ", count: faqs.length },
          { id: "surveys", label: "Surveys", count: bSurveys.length },
          { id: "news", label: "News", count: bNews.length },
        ]}
      />

      {/* Tab 1: Responsive Master-Detail Live Chat (Mobile drills into thread with Back button; Desktop split-pane) */}
      {tab === "chat" && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 min-h-[520px]">
          <Card className={`lg:col-span-4 flex-col overflow-hidden ${mobileShowThread ? "hidden lg:flex" : "flex"}`}>
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border)] p-3">
              {["All", "Open", "Resolved", "Archived"].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setChatFilter(f)}
                  className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                    chatFilter === f
                      ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)] font-semibold"
                      : "text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="flex-1 divide-y divide-[var(--border)] overflow-y-auto">
              {filteredChats.map((c) => {
                const last = c.messages[c.messages.length - 1];
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedChatId(c.id);
                      setMobileShowThread(true);
                    }}
                    className={`w-full p-3.5 text-left transition-colors cursor-pointer ${
                      activeChat?.id === c.id ? "bg-[var(--accent-soft)]/70" : "hover:bg-[var(--surface-subtle)]/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-[var(--fg)]">
                        {c.tenantName} <span className="font-normal text-[var(--fg-subtle)]">· {c.unitNumber}</span>
                      </span>
                      <span className="text-xs text-[var(--fg-subtle)] shrink-0">{c.updatedAt}</span>
                    </div>
                    <p className="mt-1 truncate text-[13px] text-[var(--fg-muted)]">
                      {stripMarkdown(last?.text ?? "")}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={c.status} />
                      {c.aiHandover && <Badge tone="accent"><Bot className="h-3.5 w-3.5" /> AI Handover</Badge>}
                      {c.unreadCount > 0 && <Badge tone="info">{c.unreadCount} unread</Badge>}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className={`lg:col-span-8 flex-col overflow-hidden ${mobileShowThread ? "flex" : "hidden lg:flex"}`}>
            {activeChat ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Button
                      size="xs"
                      variant="ghost"
                      className="lg:!hidden shrink-0"
                      onClick={() => setMobileShowThread(false)}
                    >
                      <ArrowLeft className="h-4 w-4" /> Chats
                    </Button>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{activeChat.tenantName} · Unit {activeChat.unitNumber}</div>
                      <div className="truncate text-[13px] text-[var(--fg-muted)]">{getBuildingName(activeChat.buildingId)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => {
                        setReplyText(`Hi ${activeChat.tenantName.split(" ")[0]}, I've checked your account — Bay B2-14 is active and ready. Your breakfast order can be placed anytime before 07:30.`);
                        toast.info("AI Copilot drafted a suggested reply");
                      }}
                    >
                      <Sparkles className="h-4 w-4 text-[var(--accent)]" /> AI Draft Reply
                    </Button>
                    {activeChat.status !== "Resolved" && (
                      <Button
                        size="xs"
                        variant="secondary"
                        onClick={() => {
                          updateChatStatus(activeChat.id, "Resolved");
                          toast.success("Conversation marked Resolved");
                        }}
                      >
                        <CheckCircle2 className="h-4 w-4" /> Resolve
                      </Button>
                    )}
                  </div>
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  {activeChat.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex flex-col ${m.sender === "admin" ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                          m.sender === "admin"
                            ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                            : m.sender === "ai"
                              ? "border border-indigo-500/30 bg-indigo-500/10 text-[var(--fg)]"
                              : "border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg)]"
                        }`}
                      >
                        {m.sender === "ai" && (
                          <div className="mb-1 flex items-center gap-1 text-xs font-semibold text-[var(--accent)]">
                            <Bot className="h-3.5 w-3.5" /> AI Assistant
                          </div>
                        )}
                        <FormattedMessageText text={m.text} />
                      </div>
                      <span className="mt-0.5 text-sm text-[var(--fg-subtle)]">{m.timestamp}</span>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!replyText.trim()) return;
                    sendChatMessage(activeChat.id, replyText.trim());
                    setReplyText("");
                  }}
                  className="flex items-center gap-2 border-t border-[var(--border)] p-3"
                >
                  <Input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Reply to ${activeChat.tenantName}...`}
                  />
                  <Button type="submit" variant="primary">
                    <Send className="h-4 w-4" /> Send
                  </Button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center text-sm text-[var(--fg-subtle)]">
                Select a conversation to view messages
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Tab 2: Announcements */}
      {tab === "announcements" && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 text-[13px] text-[var(--fg-subtle)]">
                <th className="px-5 py-3.5">Title</th>
                <th className="px-5 py-3.5">Audience</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">Priority</th>
                <th className="px-5 py-3.5">Channels</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {bAnnouncements.map((a) => (
                <tr key={a.id}>
                  <td className="px-5 py-3.5">
                    <div className="font-medium">{a.title}</div>
                    {a.titleJa && <div className="text-[13px] text-[var(--fg-subtle)]">{a.titleJa}</div>}
                  </td>
                  <td className="px-5 py-3.5 text-[var(--fg-muted)]">{a.targetAudience}</td>
                  <td className="px-5 py-3.5"><Badge>{a.type}</Badge></td>
                  <td className="px-5 py-3.5"><StatusBadge status={a.priority} /></td>
                  <td className="px-5 py-3.5 text-[var(--fg-muted)]">{a.channels.join(", ")}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={a.status} /></td>
                  <td className="px-5 py-3.5 tabular-nums text-[var(--fg-muted)]">{formatDate(a.createdAt, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Tab 3: FAQ */}
      {tab === "faq" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
          <Card className="p-2.5 space-y-1 h-fit">
            <div className="px-2 py-1 text-sm font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">Categories</div>
            {faqCategories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFaqCategory(c)}
                className={`w-full rounded-full px-3.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                  faqCategory === c
                    ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)] font-semibold"
                    : "text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)]"
                }`}
              >
                {c}
              </button>
            ))}
          </Card>
          <div className="lg:col-span-3 space-y-2.5">
            {visibleFaqs.map((f) => (
              <Card key={f.id} className="p-5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[var(--fg)]">{f.question}</h3>
                  <Badge>{f.category}</Badge>
                </div>
                <p className="text-sm text-[var(--fg-muted)] leading-relaxed">{f.answer}</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Surveys */}
      {tab === "surveys" && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {bSurveys.map((s) => (
            <Card key={s.id} className="p-5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold">{s.title}</div>
                  <p className="mt-0.5 text-sm text-[var(--fg-muted)]">{s.description}</p>
                </div>
                <StatusBadge status={s.status} />
              </div>
              <div className="flex flex-wrap gap-1.5 text-[13px]">
                <Badge>{s.questions.length} questions</Badge>
                <Badge tone="info">{s.responsesCount} responses</Badge>
                {s.anonymous && <Badge>Anonymous</Badge>}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Tab 5: News */}
      {tab === "news" && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {bNews.map((n) => (
            <Card key={n.id} className="p-5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-semibold leading-snug">{n.title}</h3>
                <StatusBadge status={n.status} className="shrink-0" />
              </div>
              <p className="text-sm text-[var(--fg-muted)]">{n.excerpt}</p>
              <div className="text-[13px] text-[var(--fg-subtle)]">
                {getBuildingName(n.buildingId)} · {formatDate(n.createdAt, locale)}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Consolidated 3-Step Announcement Wizard with Draft with AI */}
      <WizardModal
        open={annOpen}
        onClose={() => setAnnOpen(false)}
        title="Create Announcement"
        subtitle="3-step bilingual resident announcement with AI drafting"
        submitLabel="Publish Announcement"
        onSaveDraft={() => {
          addAnnouncement({ ...annForm, status: "Draft" });
          toast.success("Saved announcement as Draft");
          setAnnOpen(false);
        }}
        onSubmit={() => {
          addAnnouncement({ ...annForm, status: annForm.publishAt ? "Scheduled" : "Published" });
          toast.success("Announcement published");
          setAnnOpen(false);
        }}
        steps={[
          {
            id: "meta",
            title: "Audience & Metadata",
            validate: () => {
              if (!annForm.title.trim()) {
                toast.error("Title is required");
                return false;
              }
              return true;
            },
          },
          {
            id: "content",
            title: "Content & Channels",
            validate: () => {
              if (!annForm.content.trim()) {
                toast.error("Announcement content is required");
                return false;
              }
              return true;
            },
          },
          { id: "review", title: "Schedule & Review" },
        ]}
      >
        {(step) => {
          if (step === 0) {
            return (
              <div className="space-y-3">
                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      setAnnForm((f) => ({
                        ...f,
                        title: "Scheduled Water Pipe Inspection — Dec 24",
                        titleJa: "給水管定期点検のお知らせ（12月24日）",
                        type: "Maintenance",
                        priority: "High",
                        content: "Dear Residents, routine water pressure testing will occur on Dec 24 between 13:00 and 14:30. Brief pressure fluctuations may occur.",
                        contentJa: "居住者の皆様、12月24日13:00〜14:30に給水管の定期点検を実施いたします。",
                      }));
                      toast.success("Drafted bilingual notice with AI");
                    }}
                  >
                    <Sparkles className="h-4 w-4 text-[var(--accent)]" /> Draft with AI
                  </Button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FieldLabel label="Building" required>
                    <Select value={annForm.buildingId} onChange={(e) => setAnnForm((f) => ({ ...f, buildingId: e.target.value }))}>
                      {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Target Audience" required>
                    <Select value={annForm.targetAudience} onChange={(e) => setAnnForm((f) => ({ ...f, targetAudience: e.target.value as AnnouncementItem["targetAudience"] }))}>
                      {["All Residents", "By Unit Type", "By Ownership Type", "By Floor", "Custom Units"].map((a) => <option key={a} value={a}>{a}</option>)}
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Title (English)" required>
                    <Input value={annForm.title} onChange={(e) => setAnnForm((f) => ({ ...f, title: e.target.value }))} />
                  </FieldLabel>
                  <FieldLabel label="Title (日本語)">
                    <Input value={annForm.titleJa} onChange={(e) => setAnnForm((f) => ({ ...f, titleJa: e.target.value }))} />
                  </FieldLabel>
                  <FieldLabel label="Type">
                    <Select value={annForm.type} onChange={(e) => setAnnForm((f) => ({ ...f, type: e.target.value as AnnouncementItem["type"] }))}>
                      {["General", "Maintenance", "Event", "Emergency", "Policy"].map((t) => <option key={t} value={t}>{t}</option>)}
                    </Select>
                  </FieldLabel>
                  <FieldLabel label="Priority">
                    <Select value={annForm.priority} onChange={(e) => setAnnForm((f) => ({ ...f, priority: e.target.value as AnnouncementItem["priority"] }))}>
                      {["Low", "Normal", "High", "Urgent"].map((p) => <option key={p} value={p}>{p}</option>)}
                    </Select>
                  </FieldLabel>
                </div>
              </div>
            );
          }
          if (step === 1) {
            return (
              <div className="space-y-3">
                <FieldLabel label="Content (English)" required hint={`${annForm.content.length} characters`}>
                  <Textarea rows={4} value={annForm.content} onChange={(e) => setAnnForm((f) => ({ ...f, content: e.target.value }))} />
                </FieldLabel>
                <FieldLabel label="Body (日本語)" hint={`${annForm.contentJa.length} characters`}>
                  <Textarea rows={3} value={annForm.contentJa} onChange={(e) => setAnnForm((f) => ({ ...f, contentJa: e.target.value }))} />
                </FieldLabel>
                <div className="space-y-1.5">
                  <div className="text-sm font-medium">Delivery Channels *</div>
                  <div className="flex flex-wrap gap-5">
                    {["Portal", "Push Notification", "Email", "SMS"].map((ch) => (
                      <Checkbox
                        key={ch}
                        checked={annForm.channels.includes(ch)}
                        onChange={() =>
                          setAnnForm((f) => ({
                            ...f,
                            channels: f.channels.includes(ch) ? f.channels.filter((x) => x !== ch) : [...f.channels, ch],
                          }))
                        }
                        label={ch}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          }
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldLabel label="Publish At" hint="Leave empty to publish immediately">
                  <Input type="datetime-local" value={annForm.publishAt} onChange={(e) => setAnnForm((f) => ({ ...f, publishAt: e.target.value }))} />
                </FieldLabel>
                <FieldLabel label="Expires At" hint="Optional">
                  <Input type="datetime-local" value={annForm.expiresAt} onChange={(e) => setAnnForm((f) => ({ ...f, expiresAt: e.target.value }))} />
                </FieldLabel>
              </div>
              <Card className="p-5 text-sm space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{annForm.title}</span>
                  <StatusBadge status={annForm.priority} />
                </div>
                <p className="text-[var(--fg-muted)]">{annForm.content}</p>
                <div className="text-[13px] text-[var(--fg-subtle)]">
                  Audience: {annForm.targetAudience} · Channels: {annForm.channels.join(", ")}
                </div>
              </Card>
            </div>
          );
        }}
      </WizardModal>

      {/* 3-Step Survey Wizard WITH strict non-empty question validation (fixes legacy audit bug!) */}
      <WizardModal
        open={surOpen}
        onClose={() => setSurOpen(false)}
        title="Create Resident Survey"
        subtitle="Validates that every question has non-empty text before advancing to Review"
        submitLabel="Create Survey"
        onSubmit={() => {
          addSurvey({ ...surForm, status: "Active" });
          toast.success(`Published survey "${surForm.title}"`);
          setSurOpen(false);
        }}
        steps={[
          {
            id: "info",
            title: "Basic Info",
            validate: () => {
              if (!surForm.title.trim()) {
                toast.error("Survey title is required");
                return false;
              }
              return true;
            },
          },
          {
            id: "questions",
            title: "Questions",
            validate: () => {
              if (surForm.questions.length === 0 || surForm.questions.some((q) => !q.text.trim())) {
                toast.error("Every question must have text before continuing to Review");
                return false;
              }
              return true;
            },
          },
          { id: "review", title: "Review" },
        ]}
      >
        {(step) => {
          if (step === 0) {
            return (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FieldLabel label="Building" required>
                  <Select value={surForm.buildingId} onChange={(e) => setSurForm((f) => ({ ...f, buildingId: e.target.value }))}>
                    {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </Select>
                </FieldLabel>
                <FieldLabel label="Survey Title" required>
                  <Input value={surForm.title} onChange={(e) => setSurForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g., Annual Amenity Survey" />
                </FieldLabel>
                <FieldLabel label="Starts At"><Input type="date" value={surForm.startsAt} onChange={(e) => setSurForm((f) => ({ ...f, startsAt: e.target.value }))} /></FieldLabel>
                <FieldLabel label="Ends At"><Input type="date" value={surForm.endsAt} onChange={(e) => setSurForm((f) => ({ ...f, endsAt: e.target.value }))} /></FieldLabel>
                <FieldLabel label="Description" className="sm:col-span-2">
                  <Textarea rows={2} value={surForm.description} onChange={(e) => setSurForm((f) => ({ ...f, description: e.target.value }))} />
                </FieldLabel>
                <Checkbox checked={surForm.anonymous} onChange={(v) => setSurForm((f) => ({ ...f, anonymous: v }))} label="Anonymous responses" />
              </div>
            );
          }
          if (step === 1) {
            return (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold">Survey Questions ({surForm.questions.length})</span>
                  <Button type="button" size="xs" variant="outline" onClick={() => setSurForm((f) => ({ ...f, questions: [...f.questions, { text: "", type: "Text", required: false }] }))}>
                    <Plus className="h-4 w-4" /> Add Question
                  </Button>
                </div>
                {surForm.questions.map((q, idx) => (
                  <Card key={idx} className="p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder={`Question ${idx + 1} text *`}
                        value={q.text}
                        onChange={(e) => {
                          const next = [...surForm.questions];
                          next[idx] = { ...q, text: e.target.value };
                          setSurForm((f) => ({ ...f, questions: next }));
                        }}
                      />
                      <Select
                        className="w-40 shrink-0"
                        value={q.type}
                        onChange={(e) => {
                          const next = [...surForm.questions];
                          next[idx] = { ...q, type: e.target.value as SurveyItem["questions"][number]["type"] };
                          setSurForm((f) => ({ ...f, questions: next }));
                        }}
                      >
                        {["Text", "Single Choice", "Multiple Choice", "Rating", "Scale"].map((t) => <option key={t} value={t}>{t}</option>)}
                      </Select>
                      <Button type="button" size="xs" variant="ghost" onClick={() => setSurForm((f) => ({ ...f, questions: f.questions.filter((_, i) => i !== idx) }))}>
                        <Trash2 className="h-4 w-4 text-rose-500" />
                      </Button>
                    </div>
                    <Checkbox
                      checked={q.required}
                      onChange={(v) => {
                        const next = [...surForm.questions];
                        next[idx] = { ...q, required: v };
                        setSurForm((f) => ({ ...f, questions: next }));
                      }}
                      label="Required question"
                    />
                  </Card>
                ))}
              </div>
            );
          }
          return (
            <div className="space-y-2 text-sm">
              <div className="font-semibold text-sm">{surForm.title}</div>
              <p className="text-[var(--fg-muted)]">{surForm.description}</p>
              <div className="space-y-1 pt-2">
                {surForm.questions.map((q, i) => (
                  <div key={i} className="flex items-center justify-between rounded border border-[var(--border)] px-3 py-1.5">
                    <span>{i + 1}. {q.text} {q.required ? "*" : ""}</span>
                    <Badge>{q.type}</Badge>
                  </div>
                ))}
              </div>
            </div>
          );
        }}
      </WizardModal>

      {/* Add FAQ Modal (with clear * required markers) */}
      <Modal
        open={faqOpen}
        onClose={() => setFaqOpen(false)}
        title="Add FAQ Entry"
        footer={
          <>
            <Button variant="ghost" onClick={() => setFaqOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!faqForm.question.trim() || !faqForm.answer.trim()) return toast.error("Question and Answer are required");
                addFaq(faqForm);
                toast.success("FAQ added and synced to AI Knowledge Base");
                setFaqOpen(false);
              }}
            >
              Save FAQ
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FieldLabel label="Question" required>
            <Input value={faqForm.question} onChange={(e) => setFaqForm((f) => ({ ...f, question: e.target.value }))} placeholder="e.g., How do I book the BBQ terrace?" />
          </FieldLabel>
          <FieldLabel label="Answer" required>
            <Textarea rows={3} value={faqForm.answer} onChange={(e) => setFaqForm((f) => ({ ...f, answer: e.target.value }))} />
          </FieldLabel>
          <div className="grid grid-cols-2 gap-3">
            <FieldLabel label="Category">
              <Select value={faqForm.category} onChange={(e) => setFaqForm((f) => ({ ...f, category: e.target.value }))}>
                {faqCategories.filter((c) => c !== "All").map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="Building Scope">
              <Select value={faqForm.buildingId} onChange={(e) => setFaqForm((f) => ({ ...f, buildingId: e.target.value }))}>
                <option value="all">All Buildings</option>
                {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            </FieldLabel>
          </div>
        </div>
      </Modal>

      {/* Create News Article Modal (fixed common.selectBuilding leak) */}
      <Modal
        open={newsOpen}
        onClose={() => setNewsOpen(false)}
        title="Create News Article"
        footer={
          <>
            <Button variant="ghost" onClick={() => setNewsOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!newsForm.title.trim() || !newsForm.content.trim()) return toast.error("Title and Content are required");
                addNews({ ...newsForm, status: "Published" });
                toast.success("News article published");
                setNewsOpen(false);
              }}
            >
              Publish Article
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FieldLabel label="Building" required>
            <Select value={newsForm.buildingId} onChange={(e) => setNewsForm((f) => ({ ...f, buildingId: e.target.value }))}>
              <option value="">Select a building</option>
              {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </FieldLabel>
          <FieldLabel label="Title" required>
            <Input value={newsForm.title} onChange={(e) => setNewsForm((f) => ({ ...f, title: e.target.value }))} />
          </FieldLabel>
          <FieldLabel label="Excerpt">
            <Textarea rows={2} value={newsForm.excerpt} onChange={(e) => setNewsForm((f) => ({ ...f, excerpt: e.target.value }))} />
          </FieldLabel>
          <FieldLabel label="Content" required>
            <Textarea rows={4} value={newsForm.content} onChange={(e) => setNewsForm((f) => ({ ...f, content: e.target.value }))} />
          </FieldLabel>
        </div>
      </Modal>
    </div>
  );
}
