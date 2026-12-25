"use client";

import React, { useEffect, useState } from "react";
import MuiDialog from "@mui/material/Dialog";
import MuiDialogTitle from "@mui/material/DialogTitle";
import MuiDialogContent from "@mui/material/DialogContent";
import MuiDialogActions from "@mui/material/DialogActions";
import MuiIconButton from "@mui/material/IconButton";
import MuiLinearProgress from "@mui/material/LinearProgress";
import MuiStepper from "@mui/material/Stepper";
import MuiStep from "@mui/material/Step";
import MuiStepButton from "@mui/material/StepButton";
import useMediaQuery from "@mui/material/useMediaQuery";
import { X } from "lucide-react";
import { Button } from "./primitives";

export interface WizardStep {
  id: string;
  title: string;
  validate?: () => boolean;
}

/**
 * Material Design 3 Multi-Step Wizard Dialog (Desktop + Mobile-First):
 * - Full-screen solid M3 Dialog on mobile (<640px) with zero bleed-through
 * - Clean M3 Linear Progress + Step Header on mobile (zero horizontal stepper clipping)
 * - Full symmetric MUI Stepper on tablet/desktop
 * - Auto-resets to Step 1 on close; random-access stepper in Edit mode
 */
export function WizardModal({
  open,
  onClose,
  title,
  subtitle,
  steps,
  mode = "create",
  submitLabel,
  onSubmit,
  onSaveDraft,
  maxWidth = "max-w-2xl",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  steps: WizardStep[];
  mode?: "create" | "edit";
  submitLabel?: string;
  onSubmit: () => void;
  onSaveDraft?: () => void;
  maxWidth?: string;
  children: (activeStepIndex: number) => React.ReactNode;
}) {
  const [step, setStep] = useState(0);
  const isMobile = useMediaQuery("(max-width:639px)");

  useEffect(() => {
    if (!open) setStep(0);
  }, [open]);

  const isFirst = step === 0;
  const isLast = step === steps.length - 1;
  const progressPct = Math.round(((step + 1) / steps.length) * 100);

  const muiMax =
    maxWidth.includes("4xl")
      ? "lg"
      : maxWidth.includes("3xl") || maxWidth.includes("2xl")
        ? "md"
        : "sm";

  const handleNext = () => {
    const validator = steps[step]?.validate;
    if (validator && !validator()) return;
    setStep((s) => Math.min(steps.length - 1, s + 1));
  };

  const handleSubmit = () => {
    const validator = steps[step]?.validate;
    if (validator && !validator()) return;
    onSubmit();
  };

  const handleStepClick = (targetIdx: number) => {
    if (mode === "edit" || targetIdx < step) {
      setStep(targetIdx);
      return;
    }
    if (targetIdx === step + 1) {
      handleNext();
    }
  };

  return (
    <MuiDialog
      open={open}
      onClose={onClose}
      fullWidth
      fullScreen={isMobile}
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
            borderRadius: isMobile ? 0 : "28px",
            bgcolor: "var(--surface)",
            backgroundImage: "none",
            opacity: "1 !important",
            maxHeight: isMobile ? "100dvh" : "calc(100vh - 48px)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            m: isMobile ? 0 : 2,
          },
        },
      }}
    >
      <MuiDialogTitle
        sx={{
          pb: 1.5,
          pt: isMobile ? 2 : 3,
          px: isMobile ? 2.5 : 3.5,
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
          <MuiIconButton aria-label="Close wizard" onClick={onClose} sx={{ width: 40, height: 40 }}>
            <X className="h-5 w-5" />
          </MuiIconButton>
        </div>
      </MuiDialogTitle>

      {/* Mobile: Compact M3 Step Progress Bar (zero horizontal clipping!); Desktop: Full MUI Stepper */}
      {isMobile ? (
        <div className="border-b border-[var(--border)] bg-[var(--surface)] px-5 pb-3.5 pt-1 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--accent)]">
              Step {step + 1} of {steps.length} · {steps[step]?.title}
            </span>
            <span className="tabular-nums text-[var(--fg-subtle)]">{progressPct}%</span>
          </div>
          <MuiLinearProgress
            variant="determinate"
            value={progressPct}
            sx={{ height: 6, borderRadius: 9999 }}
          />
        </div>
      ) : (
        <div className="border-b border-[var(--border)] px-7 pb-4 pt-1 bg-[var(--surface)]">
          <MuiStepper
            activeStep={step}
            nonLinear={mode === "edit"}
            sx={{
              width: "100%",
              "& .MuiStepConnector-root": { mx: 1 },
              "& .MuiStepConnector-line": {
                borderColor: "var(--border)",
                borderTopWidth: 1.5,
              },
              "& .MuiStep-root": { px: 0 },
              "& .MuiStepButton-root": {
                m: 0,
                px: 1.25,
                py: 0.75,
                borderRadius: "9999px",
              },
              "& .MuiStepLabel-iconContainer": { pr: 1 },
              "& .MuiStepIcon-root": {
                width: 24,
                height: 24,
                fontSize: "0.75rem",
              },
            }}
          >
            {steps.map((s, idx) => (
              <MuiStep key={s.id} completed={idx < step}>
                <MuiStepButton
                  onClick={() => handleStepClick(idx)}
                  disabled={mode !== "edit" && idx > step + 1}
                >
                  <span
                    className={
                      idx === step
                        ? "text-sm font-semibold text-[var(--fg)] whitespace-nowrap"
                        : "text-sm font-medium text-[var(--fg-muted)] whitespace-nowrap"
                    }
                  >
                    {s.title}
                  </span>
                </MuiStepButton>
              </MuiStep>
            ))}
          </MuiStepper>
        </div>
      )}

      <MuiDialogContent
        sx={{
          px: isMobile ? 2.5 : 3.5,
          py: 2.5,
          bgcolor: "var(--surface)",
          flex: "1 1 auto",
          overflowY: "auto",
        }}
      >
        {children(step)}
      </MuiDialogContent>

      <MuiDialogActions
        sx={{
          px: isMobile ? 2.5 : 3.5,
          py: 2,
          gap: 1,
          flexWrap: "wrap",
          borderTop: "1px solid var(--border)",
          justifyContent: isMobile ? "flex-end" : "space-between",
          bgcolor: "var(--surface)",
          flexShrink: 0,
        }}
      >
        {!isMobile && (
          <span className="text-[13px] tabular-nums text-[var(--fg-subtle)]">
            Step {step + 1} of {steps.length}
          </span>
        )}
        <div className="flex flex-wrap items-center justify-end gap-2 w-full sm:w-auto">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          {!isFirst && (
            <Button type="button" variant="outline" onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          )}
          {onSaveDraft && isLast && (
            <Button type="button" variant="outline" onClick={onSaveDraft}>
              Save Draft
            </Button>
          )}
          {!isLast ? (
            <Button type="button" variant="primary" onClick={handleNext}>
              Next
            </Button>
          ) : (
            <Button type="button" variant="primary" onClick={handleSubmit}>
              {submitLabel ?? (mode === "edit" ? "Save Changes" : "Create")}
            </Button>
          )}
        </div>
      </MuiDialogActions>
    </MuiDialog>
  );
}
