/**
 * Camera preflight, acquisition, and error helpers for Webcam Scrying Mirror.
 */

export interface CameraEnv {
  isSecureContext: boolean;
  hasMediaDevices: boolean;
  inIframe: boolean;
  policyAllowsCamera: boolean | null;
}

interface PolicyDocument {
  permissionsPolicy?: {
    allowsFeature?: (feature: string) => boolean;
  };
  featurePolicy?: {
    allowsFeature?: (feature: string) => boolean;
  };
}

export function detectCameraEnvironment(): CameraEnv {
  const isSecureContext = Boolean(globalThis.isSecureContext);
  const hasMediaDevices = typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function";

  let inIframe = false;
  try {
    inIframe = typeof window !== "undefined" &&
      globalThis.self !== globalThis.top;
  } catch {
    // Cross-origin frame access throws SecurityError, which proves we are framed.
    inIframe = true;
  }

  let policyAllowsCamera: boolean | null = null;
  if (typeof document !== "undefined") {
    const policyDoc = document as unknown as PolicyDocument;
    const allows = policyDoc.permissionsPolicy?.allowsFeature ??
      policyDoc.featurePolicy?.allowsFeature;
    if (typeof allows === "function") {
      try {
        policyAllowsCamera = allows.call(
          policyDoc.permissionsPolicy ?? policyDoc.featurePolicy,
          "camera",
        );
      } catch {
        policyAllowsCamera = null;
      }
    }
  }

  return {
    isSecureContext,
    hasMediaDevices,
    inIframe,
    policyAllowsCamera,
  };
}

export function getCameraPreflightError(env: CameraEnv): string | null {
  if (!env.isSecureContext) {
    return "Camera needs HTTPS or localhost to open.";
  }
  if (env.policyAllowsCamera === false) {
    return env.inIframe
      ? "Camera is blocked inside this embed. Open asciifier.app directly."
      : "Camera is blocked by browser permissions policy.";
  }
  if (!env.hasMediaDevices) {
    return "Camera capture is not supported in this browser.";
  }
  return null;
}

export function formatCameraError(
  err: unknown,
  env: Pick<CameraEnv, "inIframe" | "policyAllowsCamera"> = {
    inIframe: false,
    policyAllowsCamera: null,
  },
): string {
  const name = err instanceof Error ? err.name : "";

  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      if (env.policyAllowsCamera === false || env.inIframe) {
        return "Camera is blocked in this embedded view. Open asciifier.app directly.";
      }
      return "Camera permission denied. Allow camera access in browser settings and retry.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No camera detected on this device.";
    case "NotReadableError":
    case "TrackStartError":
      return "Camera is busy in another app. Close it there and retry.";
    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError":
      return "Camera does not match requested resolution. Retry with default settings.";
    case "AbortError":
      return "Camera interrupted while starting. Retry in a moment.";
    case "SecurityError":
      return "Camera blocked by browser security policy.";
    default:
      return "Camera unavailable right now. Check permissions and retry.";
  }
}

export async function requestCameraStream(
  getUserMedia: (constraints: MediaStreamConstraints) => Promise<MediaStream>,
): Promise<MediaStream> {
  try {
    return await getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: { ideal: "user" },
      },
      audio: false,
    });
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    if (
      name === "OverconstrainedError" ||
      name === "ConstraintNotSatisfiedError" ||
      name === "TypeError"
    ) {
      return await getUserMedia({ video: true, audio: false });
    }
    throw err;
  }
}

export function waitForVideoReady(
  video: HTMLVideoElement,
  timeoutMs = 5000,
  signal?: AbortSignal,
): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(new DOMException("Aborted", "AbortError"));
  }
  if (
    video.readyState >= video.HAVE_METADATA &&
    video.videoWidth > 0 &&
    video.videoHeight > 0
  ) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const cleanup = () => {
      video.removeEventListener("loadedmetadata", onReady);
      video.removeEventListener("loadeddata", onReady);
      video.removeEventListener("error", onError);
      signal?.removeEventListener("abort", onAbort);
      clearTimeout(timer);
    };

    const onAbort = () => {
      cleanup();
      reject(new DOMException("Aborted", "AbortError"));
    };

    const onReady = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        cleanup();
        resolve();
      }
    };

    const onError = () => {
      cleanup();
      reject(new Error("Video stream failed to load."));
    };

    const timer = globalThis.setTimeout(() => {
      cleanup();
      if (video.readyState >= video.HAVE_METADATA) {
        resolve();
      } else {
        reject(new Error("Camera timed out before delivering frames."));
      }
    }, timeoutMs);

    video.addEventListener("loadedmetadata", onReady);
    video.addEventListener("loadeddata", onReady);
    video.addEventListener("error", onError);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
