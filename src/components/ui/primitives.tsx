"use client";

import React, { useState } from "react";
import Link from "next/link";
import MuiButton from "@mui/material/Button";
import MuiChip from "@mui/material/Chip";
import MuiTextField from "@mui/material/TextField";
import MuiMenuItem from "@mui/material/MenuItem";
import MuiSwitch from "@mui/material/Switch";
import MuiCheckbox from "@mui/material/Checkbox";
import MuiFormControlLabel from "@mui/material/FormControlLabel";
import MuiTabs from "@mui/material/Tabs";
import MuiTab from "@mui/material/Tab";
import MuiDialog from "@mui/material/Dialog";
import MuiDialogTitle from "@mui/material/DialogTitle";
import MuiDialogContent from "@mui/material/DialogContent";
import MuiDialogActions from "@mui/material/DialogActions";
import MuiDrawer from "@mui/material/Drawer";
import MuiPaper from "@mui/material/Paper";
import MuiIconButton from "@mui/material/IconButton";
import MuiToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import MuiToggleButton from "@mui/material/ToggleButton";
import InputAdornment from "@mui/material/InputAdornment";
import useMediaQuery from "@mui/material/useMediaQuery";
import { ArrowUpRight, ChevronRight, LayoutGrid, List, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* --------------------------------- Button (M3 Pill) --------------------------------- */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "xs" | "sm" | "md";
}

export function Button({
  variant = "secondary",
  size = "sm",
  className,
  children,
  color: _ignoredColor,
  ...props
}: ButtonProps) {
  const muiVariant =
    variant === "primary" || variant === "danger"
      ? "contained"
      : variant === "outline"
        ? "outlined"
        : variant === "ghost"
          ? "text"
          : "contained";

  const muiColor: "primary" | "error" | "inherit" =
    variant === "danger"
      ? "error"
      : variant === "primary"
        ? "primary"
        : "inherit";

  const muiSize = size === "xs" ? "small" : size === "md" ? "large" : "medium";

  const sx =
    variant === "primary"
      ? {
          bgcolor: "var(--accent)",
          color: "var(--accent-fg)",
          "& svg": { color: "currentColor", opacity: 1 },
          "&:hover": { bgcolor: "var(--accent-hover)" },
        }
      : variant === "secondary"
        ? {
            bgcolor: "var(--accent-soft)",
            color: "var(--accent-on-soft)",
            "& svg": { color: "currentColor", opacity: 1 },
            "&:hover": { bgcolor: "var(--nav-active-bg)" },
          }
        : variant === "ghost"
          ? {
              color: "var(--fg-muted)",
              "&:hover": { bgcolor: "var(--surface-subtle)", color: "var(--fg)" },
            }
          : variant === "outline"
            ? {
                color: "var(--fg)",
                borderColor: "var(--border-strong)",
                "&:hover": { bgcolor: "var(--surface-subtle)", borderColor: "var(--fg)" },
              }
            : undefined;

  return (
    <MuiButton
      variant={muiVariant}
      color={muiColor}
      size={muiSize}
      sx={{
        gap: 1,
        whiteSpace: "nowrap",
        ...(size === "xs" && { minHeight: { xs: 36, sm: 32 }, px: 1.75, fontSize: "0.8125rem" }),
        ...(size === "sm" && { minHeight: { xs: 44, sm: 38 }, px: 2.25, fontSize: "0.875rem" }),
        ...(size === "md" && { minHeight: 44, px: 3, fontSize: "0.9375rem" }),
        ...sx,
      }}
      className={className}
      {...props}
    >
      {children}
    </MuiButton>
  );
}

/* ---------------------------------- Badge (M3 Tonal Chip) --------------------------------- */
export type BadgeTone =
  | "neutral"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "info";

export function Badge({
  children,
  tone = "neutral",
  dot = false,
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}) {
  const toneStyles: Record<BadgeTone, string> = {
    neutral:
      "bg-[#E9EEF6] text-[#3C4043] dark:bg-[#2E3135] dark:text-[#E3E3E3]",
    accent:
      "bg-[#D3E3FD] text-[#041E49] dark:bg-[#0842A0] dark:text-[#D3E3FD]",
    success:
      "bg-[#C4EED0] text-[#072711] dark:bg-[#0F5223] dark:text-[#C4EED0]",
    warning:
      "bg-[#FEEFC3] text-[#5F3C00] dark:bg-[#5E3A00] dark:text-[#FCE186]",
    danger:
      "bg-[#F9DEDC] text-[#410E0B] dark:bg-[#8C1D18] dark:text-[#F9DEDC]",
    info:
      "bg-[#C2E7FF] text-[#001D35] dark:bg-[#004A77] dark:text-[#C2E7FF]",
  };
  const dotColor: Record<BadgeTone, string> = {
    neutral: "bg-[#5E6368] dark:bg-[#9AA0A6]",
    accent: "bg-[#0B57D0] dark:bg-[#A8C7FA]",
    success: "bg-[#146C2E] dark:bg-[#6DD58C]",
    warning: "bg-[#B45309] dark:bg-[#FCD34D]",
    danger: "bg-[#B3261E] dark:bg-[#F2B8B5]",
    info: "bg-[#00639B] dark:bg-[#7FCFFF]",
  };

  return (
    <MuiChip
      size="small"
      sx={{
        maxWidth: "100%",
        "& .MuiChip-label": {
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          whiteSpace: "nowrap",
        },
      }}
      label={
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          {dot && <span className={cn("h-2 w-2 rounded-full shrink-0", dotColor[tone])} />}
          <span className="inline-flex items-center gap-1 whitespace-nowrap">{children}</span>
        </span>
      }
      className={cn(
        "!rounded-lg !font-medium !text-[13px] !h-7",
        toneStyles[tone],
        className
      )}
    />
  );
}

export function statusToTone(status: string): BadgeTone {
  const s = status.toLowerCase();
  if (
    ["active", "occupied", "paid", "completed", "confirmed", "approved", "published", "available", "passed", "checked in", "resolved", "signed"].includes(s)
  ) {
    return "success";
  }
  if (
    ["pending", "pending signature", "pending approval", "scheduled", "in progress", "notice given", "reserved", "on hold", "triaged", "partially paid", "high", "medium", "sent"].includes(s)
  ) {
    return "warning";
  }
  if (
    ["overdue", "urgent", "critical", "maintenance", "under maintenance", "expired", "terminated", "cancelled", "sold out", "action required", "emergency"].includes(s)
  ) {
    return "danger";
  }
  if (["open", "new", "converted to wo", "to do", "assigned", "activation"].includes(s)) {
    return "info";
  }
  return "neutral";
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge tone={statusToTone(status)} dot className={className}>
      {status}
    </Badge>
  );
}

/* ----------------------------- Form Controls (M3 Outlined) ------------------------------ */
export function FieldLabel({
  label,
  required,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label className="flex items-center justify-between text-sm font-medium text-[var(--fg)]">
        <span>
          {label}
          {required && <span className="ml-0.5 text-[#B3261E] dark:text-[#F2B8B5]">*</span>}
        </span>
        {hint && <span className="text-xs font-normal text-[var(--fg-subtle)]">{hint}</span>}
      </label>
      {children}
      {error && <p className="text-xs font-medium text-[#B3261E] dark:text-[#F2B8B5]">{error}</p>}
    </div>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  const hasWidth = Boolean(className && /(?:^|\s)w-/.test(className));
  return (
    <MuiTextField
      fullWidth={!hasWidth}
      size="small"
      variant="outlined"
      className={className}
      slotProps={{
        htmlInput: props,
      }}
      type={props.type}
      value={props.value}
      defaultValue={props.defaultValue}
      onChange={props.onChange}
      placeholder={props.placeholder}
      disabled={props.disabled}
      required={props.required}
      autoComplete={props.autoComplete}
      sx={{
        "& .MuiOutlinedInput-root": {
          minHeight: 42,
          fontSize: "0.9375rem",
        },
      }}
    />
  );
}

export function Textarea({
  className,
  rows = 3,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <MuiTextField
      fullWidth
      multiline
      rows={rows}
      variant="outlined"
      className={className}
      value={props.value}
      defaultValue={props.defaultValue}
      onChange={props.onChange}
      placeholder={props.placeholder}
      disabled={props.disabled}
      onKeyDown={props.onKeyDown as unknown as React.KeyboardEventHandler<HTMLDivElement>}
      sx={{
        "& .MuiOutlinedInput-root": {
          fontSize: "0.9375rem",
          padding: "10px 14px",
        },
      }}
    />
  );
}

/** Real M3 Outlined Select with floating Material Menu (parses <option> children into MenuItems) */
export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const hasWidth = Boolean(className && /(?:^|\s)w-/.test(className));

  // Recursively extract <option> elements into MUI MenuItem components
  const items: React.ReactNode[] = [];
  const collect = (nodes: React.ReactNode) => {
    React.Children.forEach(nodes, (child) => {
      if (!React.isValidElement(child)) return;
      if (child.type === "option") {
        const optProps = child.props as React.OptionHTMLAttributes<HTMLOptionElement>;
        items.push(
          <MuiMenuItem
            key={String(optProps.value ?? optProps.children)}
            value={optProps.value as string}
            disabled={optProps.disabled}
            sx={{ fontSize: "0.9375rem", borderRadius: "10px", mx: 0.75, my: 0.25 }}
          >
            {optProps.children}
          </MuiMenuItem>
        );
      } else if (child.type === React.Fragment) {
        collect((child.props as { children?: React.ReactNode }).children);
      }
    });
  };
  collect(children);

  return (
    <MuiTextField
      select
      fullWidth={!hasWidth}
      size="small"
      variant="outlined"
      className={className}
      value={props.value ?? ""}
      onChange={props.onChange as unknown as React.ChangeEventHandler<HTMLInputElement>}
      disabled={props.disabled}
      slotProps={{
        select: {
          displayEmpty: true,
          MenuProps: {
            slotProps: {
              paper: {
                sx: {
                  borderRadius: "16px",
                  mt: 0.75,
                  backgroundColor: "background.paper",
                  backgroundImage: "none",
                  opacity: "1 !important",
                  border: "1px solid var(--border)",
                  boxShadow: "0 12px 32px rgba(15, 23, 42, 0.18)",
                },
              },
            },
          },
        },
      }}
      sx={{
        "& .MuiOutlinedInput-root": {
          minHeight: 42,
          fontSize: "0.9375rem",
          bgcolor: "var(--surface)",
        },
        "& .MuiSelect-select": {
          py: "9px",
        },
      }}
    >
      {items}
    </MuiTextField>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  description?: string;
}) {
  return (
    <div
      onClick={() => onChange(!checked)}
      className="flex items-center justify-between gap-4 cursor-pointer select-none"
    >
      {(label || description) && (
        <div className="space-y-0.5">
          {label && <div className="text-sm font-medium text-[var(--fg)]">{label}</div>}
          {description && <div className="text-[13px] text-[var(--fg-muted)]">{description}</div>}
        </div>
      )}
      <MuiSwitch
        checked={checked}
        onChange={(e) => {
          e.stopPropagation();
          onChange(e.target.checked);
        }}
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}

export function Checkbox({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  className?: string;
}) {
  return (
    <MuiFormControlLabel
      className={cn("!m-0", className)}
      control={
        <MuiCheckbox
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          size="small"
          sx={{ p: 0.75 }}
        />
      }
      label={<span className="text-sm text-[var(--fg)] select-none">{label}</span>}
    />
  );
}

/* ------------------------------- Page Chrome (M3 Headline & Surface) ------------------------------ */
export function PageHeader({
  breadcrumbs,
  title,
  description,
  actions,
}: {
  breadcrumbs: { label: string; href?: string }[];
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5 sm:mb-6 sm:flex-nowrap sm:items-end">
      <div className="min-w-0 space-y-1">
        <nav aria-label="Breadcrumb" className="hidden sm:flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] text-[var(--fg-subtle)]">
          {breadcrumbs.map((b, i) => (
            <React.Fragment key={i}>
              {i > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
              {b.href ? (
                <Link href={b.href} className="whitespace-nowrap hover:text-[var(--accent)] transition-colors">
                  {b.label}
                </Link>
              ) : (
                <span className="whitespace-nowrap font-medium text-[var(--fg-muted)]">{b.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
        <h1 className="truncate text-xl sm:text-[26px] font-semibold tracking-tight text-[var(--fg)] leading-tight">
          {title}
        </h1>
        {description && (
          <p className="hidden sm:block text-sm text-[var(--fg-muted)]">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function KpiStrip({
  items,
}: {
  items: {
    label: string;
    value: string | number;
    sub?: string;
    tone?: BadgeTone;
    active?: boolean;
    onClick?: () => void;
  }[];
}) {
  const desktopCols =
    items.length <= 2
      ? "sm:grid-cols-2"
      : items.length === 3
        ? "sm:grid-cols-3"
        : items.length === 4
          ? "sm:grid-cols-2 lg:grid-cols-4"
          : "sm:grid-cols-2 lg:grid-cols-5";

  return (
    <div
      className={cn(
        "mb-4 -mx-3.5 flex gap-2.5 overflow-x-auto no-scrollbar px-3.5 pb-1 sm:mx-0 sm:mb-6 sm:grid sm:gap-3.5 sm:overflow-visible sm:px-0 sm:pb-0",
        desktopCols
      )}
    >
      {items.map((item, idx) => (
        <MuiPaper
          key={idx}
          onClick={item.onClick}
          role={item.onClick ? "button" : undefined}
          tabIndex={item.onClick ? 0 : undefined}
          onKeyDown={
            item.onClick
              ? (e: React.KeyboardEvent) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    item.onClick?.();
                  }
                }
              : undefined
          }
          className="min-w-[146px] shrink-0 sm:min-w-0 sm:shrink"
          sx={{
            borderRadius: { xs: "16px", sm: "20px" },
            p: { xs: 1.5, sm: 2 },
            border: "1px solid",
            borderColor: item.active ? "var(--accent)" : "var(--border)",
            bgcolor: item.active ? "var(--accent-soft)" : "var(--surface)",
            cursor: item.onClick ? "pointer" : "default",
            transition: "all 0.16s ease",
            "&:hover": item.onClick
              ? {
                  borderColor: "var(--accent)",
                  transform: "translateY(-1px)",
                }
              : undefined,
            "&:focus-visible": item.onClick
              ? {
                  outline: "2px solid var(--accent)",
                  outlineOffset: "2px",
                }
              : undefined,
          }}
        >
          <div className="flex items-center justify-between gap-1.5">
            <div className="text-xs sm:text-[13px] font-medium text-[var(--fg-muted)] truncate">
              {item.label}
            </div>
            {item.onClick && (
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--fg-subtle)] opacity-75" />
            )}
          </div>
          <div className="mt-1 sm:mt-2 space-y-0.5 sm:space-y-1">
            <div className="text-xl sm:text-[24px] font-semibold tracking-tight tabular-nums text-[var(--fg)] leading-tight truncate">
              {item.value}
            </div>
            {item.sub && (
              <div
                className={cn(
                  "text-[11px] sm:text-xs font-semibold tabular-nums truncate",
                  item.tone === "danger" && "text-[#B3261E] dark:text-[#F2B8B5]",
                  item.tone === "success" && "text-[#146C2E] dark:text-[#6DD58C]",
                  item.tone === "warning" && "text-[#B45309] dark:text-[#FCD34D]",
                  (!item.tone || item.tone === "neutral" || item.tone === "accent" || item.tone === "info") &&
                    "text-[var(--fg-subtle)]"
                )}
              >
                {item.sub}
              </div>
            )}
          </div>
        </MuiPaper>
      ))}
    </div>
  );
}

export function FilterToolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  children,
  viewMode,
  onViewModeChange,
  extraViews,
  onResetFilters,
  hasActiveFilters,
}: {
  search: string;
  onSearchChange: (v: string) => void;
  searchPlaceholder?: string;
  children?: React.ReactNode;
  viewMode?: string;
  onViewModeChange?: (mode: string) => void;
  extraViews?: { id: string; label: string; icon: React.ReactNode }[];
  onResetFilters?: () => void;
  hasActiveFilters?: boolean;
}) {
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  return (
    <div className="mb-4 sm:mb-5 flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-3">
      {/* Row 1 on Mobile: Search + Filter Bottom-Sheet trigger in ONE compact bar */}
      <div className="flex items-center gap-2 flex-1 min-w-0 md:flex-wrap">
        <MuiTextField
          size="small"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="flex-1 min-w-0 md:flex-none md:w-80"
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search className="h-4 w-4 text-[var(--fg-subtle)]" />
                </InputAdornment>
              ),
              endAdornment: search ? (
                <InputAdornment position="end">
                  <MuiIconButton size="small" aria-label="Clear search" onClick={() => onSearchChange("")}>
                    <X className="h-3.5 w-3.5" />
                  </MuiIconButton>
                </InputAdornment>
              ) : undefined,
            },
          }}
          sx={{
            "& .MuiOutlinedInput-root": {
              borderRadius: "9999px",
              minHeight: 44,
              bgcolor: "var(--surface)",
              fontSize: "0.9375rem",
            },
          }}
        />

        {/* Mobile Filter Bottom Sheet Button (< md, 44px touch target) */}
        {children && (
          <button
            type="button"
            onClick={() => setFilterSheetOpen(true)}
            aria-label="Open filters"
            className={cn(
              "inline-flex md:hidden h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors cursor-pointer",
              hasActiveFilters
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-on-soft)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:bg-[var(--surface-subtle)]"
            )}
          >
            <SlidersHorizontal className="h-4 w-4 text-[var(--accent)]" />
            <span>Filter</span>
          </button>
        )}

        {/* Desktop Inline Filters (md+) */}
        {children && (
          <div className="hidden md:flex md:flex-wrap md:items-center md:gap-2.5">
            {children}
          </div>
        )}
      </div>

      {/* View Switcher: 2-mode List|Card hidden on mobile (mobile auto-uses Cards); multi-view extraViews stays accessible */}
      {viewMode && onViewModeChange && (
        <div
          className={cn(
            "max-w-full overflow-x-auto no-scrollbar",
            !extraViews && "hidden md:block"
          )}
        >
          <MuiToggleButtonGroup
            exclusive
            size="small"
            value={viewMode}
            onChange={(_, next) => {
              if (next) onViewModeChange(next);
            }}
            sx={{
              flexWrap: "nowrap",
              "& .MuiToggleButton-root": {
                whiteSpace: "nowrap",
                flexShrink: 0,
                minHeight: { xs: 40, sm: 36 },
              },
            }}
          >
            {extraViews ? (
              extraViews.map((v) => (
                <MuiToggleButton key={v.id} value={v.id}>
                  {v.icon}
                  <span>{v.label}</span>
                </MuiToggleButton>
              ))
            ) : (
              [
                <MuiToggleButton key="list" value="list">
                  <List className="h-4 w-4" />
                  <span>List</span>
                </MuiToggleButton>,
                <MuiToggleButton key="card" value="card">
                  <LayoutGrid className="h-4 w-4" />
                  <span>Card</span>
                </MuiToggleButton>,
              ]
            )}
          </MuiToggleButtonGroup>
        </div>
      )}

      {/* M3 Bottom Sheet for Mobile Filters */}
      {children && (
        <MuiDrawer
          anchor="bottom"
          open={filterSheetOpen}
          onClose={() => setFilterSheetOpen(false)}
          sx={{ zIndex: 1300 }}
          slotProps={{
            paper: {
              sx: {
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                bgcolor: "var(--surface)",
                backgroundImage: "none",
                p: 3,
                pb: 4,
              },
            },
          }}
        >
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--border-strong)]/40" />
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-[var(--fg)]">Filter Options</h3>
            <MuiIconButton size="medium" aria-label="Close filters" onClick={() => setFilterSheetOpen(false)}>
              <X className="h-5 w-5" />
            </MuiIconButton>
          </div>
          <div className="flex flex-col gap-3 [&>div]:!grid-cols-1 [&_.MuiFormControl-root]:!w-full">
            {children}
          </div>
          <div className="mt-5 flex items-center gap-2.5">
            {onResetFilters && (
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  onResetFilters();
                  onSearchChange("");
                  setFilterSheetOpen(false);
                }}
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>
            )}
            <Button variant="primary" size="md" className="flex-1" onClick={() => setFilterSheetOpen(false)}>
              Apply Filters
            </Button>
          </div>
        </MuiDrawer>
      )}
    </div>
  );
}

export function TabBar({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: string; label: string; count?: number }[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="mb-5 border-b border-[var(--border)]">
      <MuiTabs
        value={active}
        onChange={(_, val) => onChange(val)}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        sx={{
          "& .MuiTab-root": {
            minWidth: "auto",
            px: { xs: 1.5, sm: 2.25 },
          },
        }}
      >
        {tabs.map((t) => (
          <MuiTab
            key={t.id}
            value={t.id}
            label={
              <span className="inline-flex items-center gap-2">
                <span>{t.label}</span>
                {typeof t.count === "number" && (
                  <span className="rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 text-xs font-semibold tabular-nums text-[var(--fg-muted)]">
                    {t.count}
                  </span>
                )}
              </span>
            }
          />
        ))}
      </MuiTabs>
    </div>
  );
}

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <MuiPaper
      sx={{
        borderRadius: "20px",
        border: "1px solid var(--border)",
        bgcolor: "var(--surface)",
      }}
      className={cn("overflow-hidden", className)}
    >
      {children}
    </MuiPaper>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <MuiPaper
      sx={{
        borderRadius: "24px",
        border: "1px dashed var(--border-strong)",
        bgcolor: "var(--surface)",
      }}
      className="flex flex-col items-center justify-center px-6 py-14 text-center"
    >
      {icon && <div className="mb-3 text-[var(--accent)] opacity-80">{icon}</div>}
      <h3 className="text-base font-semibold text-[var(--fg)]">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm text-[var(--fg-muted)]">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </MuiPaper>
  );
}

/* ---------------------------------- Modal (M3 Dialog 28px) --------------------------------- */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = "max-w-xl",
  compactMobile = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
  compactMobile?: boolean;
}) {
  const isMobile = useMediaQuery("(max-width:639px)");
  const useFullScreen = isMobile && !compactMobile;
  const muiMax =
    maxWidth.includes("4xl")
      ? "lg"
      : maxWidth.includes("3xl") || maxWidth.includes("2xl")
        ? "md"
        : "sm";

  return (
    <MuiDialog
      open={open}
      onClose={onClose}
      fullWidth
      fullScreen={useFullScreen}
      maxWidth={muiMax}
      transitionDuration={120}
      slotProps={{
        backdrop: {
          sx: {
            bgcolor: "rgba(15, 23, 42, 0.48)",
          },
        },
        paper: {
          sx: {
            borderRadius: useFullScreen ? 0 : "28px",
            bgcolor: "var(--surface)",
            backgroundImage: "none",
            opacity: "1 !important",
            maxHeight: useFullScreen ? "100dvh" : "calc(100vh - 48px)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            m: useFullScreen ? 0 : 2,
          },
        },
      }}
    >
      <MuiDialogTitle
        sx={{
          pb: 1.5,
          pt: useFullScreen ? 2 : 3,
          px: useFullScreen ? 2.5 : 3.5,
          bgcolor: "var(--surface)",
          flexShrink: 0,
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-lg sm:text-xl font-semibold text-[var(--fg)]">{title}</div>
            {subtitle && (
              <p className="mt-1 text-sm font-normal text-[var(--fg-muted)]">{subtitle}</p>
            )}
          </div>
          <MuiIconButton aria-label="Close modal" onClick={onClose} sx={{ width: 40, height: 40 }}>
            <X className="h-5 w-5" />
          </MuiIconButton>
        </div>
      </MuiDialogTitle>
      <MuiDialogContent
        dividers
        sx={{
          px: useFullScreen ? 2.5 : 3.5,
          py: 2.5,
          borderColor: "var(--border)",
          bgcolor: "var(--surface)",
          flex: "1 1 auto",
          overflowY: "auto",
        }}
      >
        {children}
      </MuiDialogContent>
      {footer && (
        <MuiDialogActions
          sx={{
            px: useFullScreen ? 2.5 : 3.5,
            py: 2,
            gap: 1,
            flexWrap: "wrap",
            justifyContent: "flex-end",
            bgcolor: "var(--surface)",
            flexShrink: 0,
          }}
        >
          {footer}
        </MuiDialogActions>
      )}
    </MuiDialog>
  );
}

/* ---------------------------- ConfirmDialog (M3 Confirmation) ----------------------------- */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "primary",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
}) {
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      title={title}
      maxWidth="max-w-sm"
      compactMobile
      footer={
        <>
          <Button variant="ghost" disabled={busy} onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            disabled={busy}
            onClick={handleConfirm}
          >
            {busy ? "Processing..." : confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-[var(--fg-muted)]">{description}</p>
    </Modal>
  );
}

/* --------------------- FormattedMessageText (Safe Lightweight Markdown) ------------------- */
export function FormattedMessageText({ text }: { text: string }) {
  const renderInline = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  };

  // Expand inline " * **" lists into separate bullet lines if written on one line
  const normalized = text
    .replace(/\s+\*\s+(?=\*\*)/g, "\n• ")
    .replace(/\n\s*[-*]\s+/g, "\n• ");
  const lines = normalized.split("\n").filter((l) => l.trim().length > 0);

  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("• ")) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
              <span>{renderInline(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
}

/* ------------------------------- SlideOver (M3 Side Sheet Drawer) -------------------------------- */
export function SlideOver({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <MuiDrawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          role: "dialog",
          "aria-modal": true,
          sx: {
            width: { xs: "100%", sm: 500 },
            borderTopLeftRadius: 24,
            borderBottomLeftRadius: 24,
            display: "flex",
            flexDirection: "column",
          },
        },
      }}
    >
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-6 py-5">
        <div>
          <h2 className="text-lg font-semibold text-[var(--fg)]">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-[var(--fg-muted)]">{subtitle}</p>}
        </div>
        <MuiIconButton aria-label="Close panel" onClick={onClose} size="small">
          <X className="h-5 w-5" />
        </MuiIconButton>
      </div>
      <div className="flex-1 overflow-y-auto p-6">{children}</div>
    </MuiDrawer>
  );
}

/* --------------------------- Architectural Thumb (M3 Expressive Card) -------------------------- */
export function BuildingArtwork({
  name,
  gradient = "from-blue-500/20 via-indigo-500/10 to-sky-500/20",
  className,
}: {
  name: string;
  gradient?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex items-end justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-gradient-to-br p-4",
        gradient,
        className
      )}
    >
      <svg
        viewBox="0 0 120 64"
        className="pointer-events-none absolute right-3 bottom-0 h-20 w-32 opacity-25 text-[var(--fg)]"
        fill="currentColor"
      >
        <rect x="8" y="20" width="22" height="44" rx="2" />
        <rect x="36" y="6" width="30" height="58" rx="2" />
        <rect x="72" y="16" width="24" height="48" rx="2" />
        <rect x="100" y="28" width="16" height="36" rx="2" />
      </svg>
      <span className="relative z-10 rounded-full bg-[var(--surface)]/90 px-3 py-1 text-xs font-mono font-semibold text-[var(--fg)] shadow-xs">
        {name.slice(0, 3).toUpperCase()}
      </span>
    </div>
  );
}
