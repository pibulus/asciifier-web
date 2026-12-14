// ===================================================================
// DROPZONE & RESIZE RESILIENCE GUARDS
// ===================================================================
// Ported from SoftStack _shared-modules/dropzone-guard:
// 1. Missing the dropzone never navigates the browser tab away.
// 2. Stamps html.is-resizing during window resize to stop CSS transition drag.

export function isOutsideDropzone(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object") return true;
  const candidate = target as {
    closest?: (selector: string) => Element | null;
  };
  if (typeof candidate.closest === "function") {
    return !candidate.closest("[data-dropzone]");
  }
  return true;
}

export function installDropzoneGuard(
  win: typeof globalThis = globalThis,
): () => void {
  if (!win || typeof win.addEventListener !== "function") {
    return () => {};
  }

  const handleDragOver = (e: DragEvent) => {
    if (isOutsideDropzone(e.target)) {
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = "none";
      }
    }
  };

  const handleDrop = (e: DragEvent) => {
    if (isOutsideDropzone(e.target)) {
      e.preventDefault();
    }
  };

  win.addEventListener("dragover", handleDragOver, false);
  win.addEventListener("drop", handleDrop, false);

  return () => {
    win.removeEventListener("dragover", handleDragOver, false);
    win.removeEventListener("drop", handleDrop, false);
  };
}

export function installResizeGuard(
  win: typeof globalThis = globalThis,
  debounceMs = 150,
): () => void {
  if (
    !win || typeof win.addEventListener !== "function" ||
    !win.document?.documentElement
  ) {
    return () => {};
  }

  let timer: ReturnType<typeof setTimeout> | null = null;
  const docEl = win.document.documentElement;

  const handleResize = () => {
    docEl.classList.add("is-resizing");
    if (timer !== null) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      docEl.classList.remove("is-resizing");
      timer = null;
    }, debounceMs);
  };

  win.addEventListener("resize", handleResize, { passive: true });

  return () => {
    win.removeEventListener("resize", handleResize);
    if (timer !== null) {
      clearTimeout(timer);
    }
    docEl.classList.remove("is-resizing");
  };
}
