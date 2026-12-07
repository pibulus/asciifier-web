import {
  assertEquals,
  assertMatch,
  assertStringIncludes,
} from "$std/assert/mod.ts";
import { type FreshContext } from "$fresh/server.ts";
import { handler as middlewareHandler } from "../routes/_middleware.ts";
import {
  formatCameraError,
  getCameraPreflightError,
  requestCameraStream,
} from "../utils/camera.ts";
import { ImageProcessor } from "../utils/image-processor.ts";

Deno.test("middleware Permissions-Policy allows self camera for Webcam Scrying Mirror", async () => {
  const req = new Request("https://asciifier.app/", {
    headers: {
      host: "asciifier.app",
      "x-forwarded-proto": "https",
    },
  });
  const ctx = {
    next: () => Promise.resolve(new Response("ok", { status: 200 })),
  } as unknown as FreshContext;

  const res = await middlewareHandler(req, ctx);
  const policy = res.headers.get("Permissions-Policy") ?? "";

  assertStringIncludes(policy, "camera=(self)");
  assertEquals(policy.includes("camera=()"), false);
  assertStringIncludes(policy, "microphone=()");
});

Deno.test("compiled stylesheet hides skip link until focus and defines house scrollbars", async () => {
  const css = await Deno.readTextFile(
    new URL("../static/styles.css", import.meta.url),
  );

  assertMatch(css, /\.sr-only\s*\{/);
  assertMatch(css, /\.skip-link\s*\{/);
  assertMatch(css, /\.skip-link:focus/);
  assertMatch(css, /\.dropdown-scrollbar::-webkit-scrollbar/);
  assertMatch(css, /\.house-scrollbar::-webkit-scrollbar/);
  assertMatch(css, /\.custom-scrollbar::-webkit-scrollbar-corner/);
});

Deno.test("camera preflight detects insecure context, policy block, and unsupported browser", () => {
  assertStringIncludes(
    getCameraPreflightError({
      isSecureContext: false,
      hasMediaDevices: false,
      inIframe: false,
      policyAllowsCamera: null,
    }) ?? "",
    "HTTPS",
  );

  assertStringIncludes(
    getCameraPreflightError({
      isSecureContext: true,
      hasMediaDevices: true,
      inIframe: true,
      policyAllowsCamera: false,
    }) ?? "",
    "embed",
  );

  assertStringIncludes(
    getCameraPreflightError({
      isSecureContext: true,
      hasMediaDevices: false,
      inIframe: false,
      policyAllowsCamera: true,
    }) ?? "",
    "not supported",
  );

  assertEquals(
    getCameraPreflightError({
      isSecureContext: true,
      hasMediaDevices: true,
      inIframe: false,
      policyAllowsCamera: true,
    }),
    null,
  );
});

Deno.test("camera error formatter distinguishes denial, embed block, missing device, and busy camera", () => {
  const denied = new DOMException("Permission denied", "NotAllowedError");
  assertStringIncludes(
    formatCameraError(denied, { inIframe: false, policyAllowsCamera: true }),
    "permission denied",
  );
  assertStringIncludes(
    formatCameraError(denied, { inIframe: true, policyAllowsCamera: null }),
    "embedded",
  );

  const missing = new DOMException("Not found", "NotFoundError");
  assertStringIncludes(formatCameraError(missing), "No camera");

  const busy = new DOMException("Device in use", "NotReadableError");
  assertStringIncludes(formatCameraError(busy), "busy");
});

Deno.test("requestCameraStream retries with basic video constraints on OverconstrainedError", async () => {
  const calls: MediaStreamConstraints[] = [];
  const fakeStream = { getTracks: () => [] } as unknown as MediaStream;

  const result = await requestCameraStream((constraints) => {
    calls.push(constraints);
    if (calls.length === 1) {
      return Promise.reject(
        new DOMException("Overconstrained", "OverconstrainedError"),
      );
    }
    return Promise.resolve(fakeStream);
  });

  assertEquals(result, fakeStream);
  assertEquals(calls.length, 2);
  assertEquals(calls[1], { video: true, audio: false });
});

Deno.test("ImageProcessor.calculateOptimalSize handles valid and zero webcam dimensions safely", () => {
  const processor = new ImageProcessor();

  const normal = processor.calculateOptimalSize(640, 480, 80);
  assertEquals(normal.width, 80);
  assertEquals(normal.height, 30);

  const zeroDims = processor.calculateOptimalSize(0, 0, 80);
  assertEquals(Number.isNaN(zeroDims.width), false);
  assertEquals(Number.isNaN(zeroDims.height), false);
  assertEquals(zeroDims.width, 80);
  assertEquals(zeroDims.height, 30);
});
