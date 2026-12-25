"use client";

import React from "react";
import { Toaster } from "sonner";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { ThemeMode } from "@/lib/store";

export function M3Toaster({ theme }: { theme: ThemeMode }) {
  return (
    <Toaster
      theme={theme}
      position="top-center"
      closeButton
      duration={3600}
      gap={10}
      offset={16}
      mobileOffset={{ top: 14, left: 16, right: 16 }}
      icons={{
        success: (
          <span className="m3-toast-icon m3-toast-icon-success">
            <CheckCircle2 className="h-4 w-4" />
          </span>
        ),
        error: (
          <span className="m3-toast-icon m3-toast-icon-error">
            <AlertCircle className="h-4 w-4" />
          </span>
        ),
        warning: (
          <span className="m3-toast-icon m3-toast-icon-warning">
            <AlertTriangle className="h-4 w-4" />
          </span>
        ),
        info: (
          <span className="m3-toast-icon m3-toast-icon-info">
            <Info className="h-4 w-4" />
          </span>
        ),
      }}
      toastOptions={{
        classNames: {
          toast: "m3-toast-pill",
          title: "m3-toast-title",
          description: "m3-toast-desc",
          closeButton: "m3-toast-close",
        },
      }}
    />
  );
}
