"use client";

import { useEffect } from "react";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") {
    return true;
  }
  return Boolean(target.isContentEditable || target.closest("[contenteditable='true']"));
}

/**
 * Client-side anti-download & casual anti-theft deterrents.
 * Allows normal typing, selection, and copy/paste inside form inputs and textareas.
 */
export function SiteProtection() {
  useEffect(() => {
    const handleContextMenu = (event: MouseEvent) => {
      if (isEditableTarget(event.target)) return;
      event.preventDefault();
    };

    const handleDragStart = (event: DragEvent) => {
      if (isEditableTarget(event.target)) return;
      event.preventDefault();
    };

    const handleCopyOrCut = (event: ClipboardEvent) => {
      if (isEditableTarget(event.target)) return;
      event.preventDefault();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const ctrlOrMeta = event.ctrlKey || event.metaKey;

      // Block DevTools shortcut keys (F12, Ctrl/Cmd+Shift+I/J/C)
      if (
        event.key === "F12" ||
        (ctrlOrMeta && event.shiftKey && (key === "i" || key === "j" || key === "c"))
      ) {
        event.preventDefault();
        return;
      }

      // Block Save Page (Ctrl/Cmd+S), View Source (Ctrl/Cmd+U), and Print (Ctrl/Cmd+P)
      if (ctrlOrMeta && (key === "s" || key === "u" || key === "p")) {
        event.preventDefault();
      }
    };

    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("dragstart", handleDragStart);
    document.addEventListener("copy", handleCopyOrCut);
    document.addEventListener("cut", handleCopyOrCut);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("dragstart", handleDragStart);
      document.removeEventListener("copy", handleCopyOrCut);
      document.removeEventListener("cut", handleCopyOrCut);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return null;
}
