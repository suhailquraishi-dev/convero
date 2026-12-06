"use client";

import { useEffect, useRef } from "react";
import { isEmbedded, onParentMessage, toParent } from "@/lib/embed";

/**
 * Inside the converter iframe, an open dialog or sheet asks the page to dim the rest of the
 * window, and closes when the dimmed page is clicked. Does nothing outside the iframe.
 */
export function useEmbedModal(kind: "dialog" | "sheet" | null, onDismiss: () => void) {
  const dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  });
  useEffect(() => {
    if (!kind || !isEmbedded()) return;
    toParent({ t: "modal", kind });
    const off = onParentMessage((m) => m.t === "dismiss" && dismiss.current());
    return () => {
      off();
      toParent({ t: "modal", kind: null });
    };
  }, [kind]);
}
