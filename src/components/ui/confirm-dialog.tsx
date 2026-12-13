"use client";

import React from "react";
import { Modal } from "./modal";
import { Button } from "./button";

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "primary" | "secondary";
  isLoading?: boolean;
  icon?: "danger" | "warning" | "logout" | "info";
  maxWidth?: string;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  isLoading = false,
  maxWidth = "460px",
}: ConfirmDialogProps) {

  return (
    <Modal isOpen={isOpen} onClose={() => !isLoading && onClose()} title={title} maxWidth={maxWidth}>
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <div style={{ fontSize: "0.875rem", lineHeight: 1.55, color: "var(--text-secondary)" }}>
          {description}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", justifyContent: "flex-end", marginTop: "0.25rem" }}>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={variant}
            isLoading={isLoading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
