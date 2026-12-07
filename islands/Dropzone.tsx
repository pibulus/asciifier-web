import { useSignal } from "@preact/signals";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  ImageProcessor,
  type ProcessOptions,
} from "../utils/image-processor.ts";
import { type CharacterStyle } from "../utils/character-sets.ts";
import { sounds } from "../utils/sounds.ts";
import { easterEggs } from "../utils/easter-eggs.ts";
import { analytics } from "../utils/analytics.ts";
import { showToast } from "../components/Toast.tsx";
import {
  detectCameraEnvironment,
  formatCameraError,
  getCameraPreflightError,
  requestCameraStream,
  waitForVideoReady,
} from "../utils/camera.ts";
import { MagicDropdown } from "../components/MagicDropdown.tsx";
import { TerminalDisplay } from "../components/TerminalDisplay.tsx";

// Preset configurations for quick starts
const PRESETS = [
  {
    name: "CLASSIC",
    style: "classic",
    color: false,
    width: 80,
    enhance: false,
    vibe: "clean and simple",
  },
  {
    name: "COLOR",
    style: "classic",
    color: true,
    width: 80,
    enhance: true,
    vibe: "full spectrum",
  },
  {
    name: "INVERTED",
    style: "classic",
    color: false,
    width: 80,
    enhance: false,
    invert: true,
    vibe: "light on dark",
  },
  {
    name: "DETAILED",
    style: "retro",
    color: false,
    width: 120,
    enhance: false,
    vibe: "maximum texture",
  },
];

// Dropdown options for MagicDropdown components
const STYLE_OPTIONS = [
  { name: "Classic", value: "classic" },
  { name: "Blocks", value: "blocks" },
  { name: "Dots", value: "dots" },
  { name: "Hearts", value: "hearts" },
  { name: "Minimal", value: "minimal" },
  { name: "Retro", value: "retro" },
  { name: "Shades", value: "shades" },
  { name: "Geometric", value: "geometric" },
];

const COLOR_OPTIONS = [
  { name: "None", value: "none" },
  { name: "Color", value: "color" },
  { name: "Rainbow", value: "rainbow" },
];

export default function Dropzone() {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [asciiOutput, setAsciiOutput] = useState<string>("");
  const [htmlOutput, setHtmlOutput] = useState<string>("");
  const [imageLoaded, setImageLoaded] = useState(false);
  const [currentImage, setCurrentImage] = useState<File | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Track which dropdowns have been changed (for visual feedback)
  const [styleChanged, setStyleChanged] = useState(false);

  const [colorChanged, setColorChanged] = useState(false);
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<string>("0"); // Track selected preset

  // Settings with signals for reactive updates
  const selectedStyle = useSignal<CharacterStyle>("classic");
  const charWidth = useSignal(80);
  const colorMode = useSignal<string>("none"); // "none", "color", or "rainbow"
  const invertBrightness = useSignal(false);

  const [isLiveCamera, setIsLiveCamera] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);
  const lastCameraFrameAtRef = useRef<number>(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const processor = useRef(new ImageProcessor());
  const updateTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);
  const processRequestRef = useRef(0);

  // Detect mobile device
  useEffect(() => {
    isMountedRef.current = true;

    if (typeof window !== "undefined") {
      // Modern best practice: check for touch points instead of userAgent
      const isTouchDevice = navigator.maxTouchPoints > 0;
      setIsMobile(isTouchDevice);
    }

    return () => {
      isMountedRef.current = false;
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
        updateTimeoutRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
        animationFrameIdRef.current = null;
      }
    };
  }, []);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyboard = (e: KeyboardEvent) => {
      // Check for Konami code
      easterEggs.checkKonami(e.key);

      if (!imageLoaded) return;

      // Cmd/Ctrl + Z for reset
      if ((e.metaKey || e.ctrlKey) && e.key === "z") {
        e.preventDefault();
        handleReset();
      }
      // Number keys for presets (1-4)
      if (e.key >= "1" && e.key <= "4") {
        const presetIndex = parseInt(e.key) - 1;
        applyPreset(presetIndex);
      }
    };

    globalThis.addEventListener("keydown", handleKeyboard);
    return () => globalThis.removeEventListener("keydown", handleKeyboard);
  }, [imageLoaded]);

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    sounds.drop();

    const files = e.dataTransfer?.files;
    if (files && files[0]) {
      easterEggs.maybeShowVibe(0.2);
      await processImage(files[0]);
    }
  };

  const handleFileSelect = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      sounds.click();
      easterEggs.maybeShowVibe(0.15);
      await processImage(input.files[0]);
    }
  };

  const handleCameraCapture = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      sounds.click();
      easterEggs.maybeShowVibe(0.2);
      await processImage(input.files[0]);
    }
  };

  const handlePaste = async (e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.indexOf("image") === 0) {
          const blob = item.getAsFile();
          if (blob) {
            await processImage(blob);
          }
        }
      }
    }
  };

  const processImage = async (file: File) => {
    const requestId = ++processRequestRef.current;
    setIsProcessing(true);
    setCurrentImage(file);

    try {
      const img = await processor.current.loadImage(file);

      const useColor = colorMode.value === "color";
      const useRainbow = colorMode.value === "rainbow";

      const options: ProcessOptions = {
        width: charWidth.value,
        style: selectedStyle.value,
        useColor: useColor,
        rainbow: useRainbow,
        invert: invertBrightness.value,
        enhance: false, // Simplified - removed enhance toggle
      };

      const ascii = processor.current.processImage(img, options);
      let formatted = processor.current.formatAscii(
        ascii,
        useColor || useRainbow,
      );

      // Maybe add secret watermark
      formatted = easterEggs.addSecretWatermark(formatted);

      if (!isMountedRef.current || requestId !== processRequestRef.current) {
        return;
      }

      setAsciiOutput(formatted);
      setHtmlOutput(formatted); // Store HTML version for TerminalDisplay
      setImageLoaded(true);
      sounds.success();
      analytics.trackImageConverted(file.size, true);
    } catch (error) {
      if (!isMountedRef.current || requestId !== processRequestRef.current) {
        return;
      }

      console.error("Error processing image:", error);
      showToast("Failed to process image. Please try another file.", "error");
      sounds.error();
      analytics.trackImageConverted(
        file.size,
        false,
        error instanceof Error ? error.message : "unknown",
      );
    } finally {
      if (isMountedRef.current && requestId === processRequestRef.current) {
        setIsProcessing(false);
      }
    }
  };

  // Debounced reprocess for live updates (always auto-update)
  const scheduleReprocess = () => {
    if (!currentImage || !imageLoaded) return;

    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }

    updateTimeoutRef.current = globalThis.setTimeout(() => {
      reprocess();
    }, 150); // Small delay for smooth updates
  };

  const reprocess = async () => {
    if (currentImage) {
      await processImage(currentImage);
    }
  };

  const applyPreset = (presetIndex: number) => {
    const preset = PRESETS[presetIndex];
    if (!preset) return;

    sounds.click();
    selectedStyle.value = preset.style as CharacterStyle;
    colorMode.value = preset.color ? "color" : "none";
    charWidth.value = preset.width;
    invertBrightness.value = preset.invert || false;
    setSelectedPresetIndex(presetIndex.toString());

    if (imageLoaded) {
      scheduleReprocess();
    }
  };

  const stopCameraStream = () => {
    if (animationFrameIdRef.current) {
      cancelAnimationFrame(animationFrameIdRef.current);
      animationFrameIdRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
    lastCameraFrameAtRef.current = 0;
  };

  const startCamera = async () => {
    if (isStartingCamera) return;
    sounds.click();

    const env = detectCameraEnvironment();
    const preflightError = getCameraPreflightError(env);
    if (preflightError) {
      showToast(preflightError, "error");
      sounds.error();
      return;
    }

    setIsStartingCamera(true);
    stopCameraStream();

    let stream: MediaStream | null = null;
    try {
      stream = await requestCameraStream((constraints) =>
        navigator.mediaDevices.getUserMedia(constraints)
      );

      if (!isMountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((track) => track.stop());
        throw new Error("Video preview element unavailable.");
      }

      streamRef.current = stream;
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.onended = () => {
          if (!isMountedRef.current || streamRef.current !== stream) return;
          stopCameraStream();
          setIsLiveCamera(false);
          showToast("Camera stream ended.", "info");
        };
      }

      video.srcObject = stream;
      await waitForVideoReady(video);
      await video.play();

      if (!isMountedRef.current || streamRef.current !== stream) {
        return;
      }

      setCurrentImage(null);
      setIsLiveCamera(true);
      setImageLoaded(true);
      processVideoFrame(video);
      lastCameraFrameAtRef.current = performance.now();
      animationFrameIdRef.current = requestAnimationFrame(tickCamera);
    } catch (err) {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      stopCameraStream();
      console.error("Camera access failed:", err);
      showToast(formatCameraError(err, env), "error");
      sounds.error();
    } finally {
      if (isMountedRef.current) {
        setIsStartingCamera(false);
      }
    }
  };

  const tickCamera = (now: number) => {
    if (!isMountedRef.current || !streamRef.current || !videoRef.current) {
      return;
    }

    const video = videoRef.current;
    // Cap live ASCII redraws to ~15 FPS so controls remain snappy.
    if (
      now - lastCameraFrameAtRef.current >= 66 &&
      video.readyState >= video.HAVE_CURRENT_DATA &&
      video.videoWidth > 0 &&
      video.videoHeight > 0
    ) {
      lastCameraFrameAtRef.current = now;
      processVideoFrame(video);
    }

    animationFrameIdRef.current = requestAnimationFrame(tickCamera);
  };

  const processVideoFrame = (video: HTMLVideoElement) => {
    try {
      const useColor = colorMode.value === "color";
      const useRainbow = colorMode.value === "rainbow";

      const options: ProcessOptions = {
        width: charWidth.value,
        style: selectedStyle.value,
        useColor: useColor,
        rainbow: useRainbow,
        invert: invertBrightness.value,
      };

      const ascii = processor.current.processImage(video, options);
      const formatted = processor.current.formatAscii(
        ascii,
        useColor || useRainbow,
      );

      setAsciiOutput(formatted);
      setHtmlOutput(formatted);
    } catch (err) {
      console.error("Error processing video frame:", err);
    }
  };

  const handleReset = () => {
    processRequestRef.current++;
    sounds.click();
    stopCameraStream();
    setIsLiveCamera(false);

    setImageLoaded(false);
    setAsciiOutput("");
    setHtmlOutput("");
    setCurrentImage(null);
    // Reset all change trackers and settings
    setStyleChanged(false);
    setColorChanged(false);
    setSelectedPresetIndex("0");
    // Reset signals to defaults
    selectedStyle.value = "classic";
    charWidth.value = 80;
    colorMode.value = "none";
    invertBrightness.value = false;
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (cameraInputRef.current) {
      cameraInputRef.current.value = "";
    }
  };

  // Add paste event listener
  useEffect(() => {
    if (typeof window !== "undefined") {
      globalThis.addEventListener("paste", handlePaste);
      return () => globalThis.removeEventListener("paste", handlePaste);
    }
  }, []);

  // React to setting changes and cleanup timeout on unmount
  useEffect(() => {
    if (imageLoaded) {
      scheduleReprocess();
    }

    // Cleanup: clear any pending timeout when component unmounts or dependencies change
    return () => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
        updateTimeoutRef.current = null;
      }
    };
  }, [
    selectedStyle.value,
    charWidth.value,
    colorMode.value,
    invertBrightness.value,
    imageLoaded,
  ]);

  return (
    <div class="space-y-8">
      {/* Visually offscreen video element (not display:none, so browsers keep decoding frames) */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        aria-hidden="true"
        style="position: fixed; width: 1px; height: 1px; opacity: 0.01; pointer-events: none; left: -9999px; top: 0;"
      />

      {/* Empty State — Unified Stage Shell with Interactive Dropzone */}
      {!imageLoaded && (
        <div class="max-w-6xl mx-auto px-2 sm:px-4 py-3 sm:py-6 space-y-5">
          <div class="text-center space-y-2">
            <h2 class="text-2xl md:text-4xl font-black leading-tight wavy-dropzone-title">
              <span
                class="inline-block mr-2"
                style="color: var(--color-text, #1E1714);"
              >
                <span style="--char-index: 0">I</span>
                <span style="--char-index: 1">m</span>
                <span style="--char-index: 2">a</span>
                <span style="--char-index: 3">g</span>
                <span style="--char-index: 4">e</span>
              </span>
              <span
                class="inline-block"
                style="color: var(--color-accent, #FF4FA3);"
              >
                <span style="--char-index: 5">→</span>
                <span style="--char-index: 6">&nbsp;</span>
                <span style="--char-index: 7">A</span>
                <span style="--char-index: 8">S</span>
                <span style="--char-index: 9">C</span>
                <span style="--char-index: 10">I</span>
                <span style="--char-index: 11">I</span>
              </span>
            </h2>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            class="hidden"
            onChange={handleFileSelect}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            class="hidden"
            onChange={handleCameraCapture}
          />

          <TerminalDisplay
            content=""
            terminalPath="~/stage/image-art.txt"
            badge="DROP · PASTE · WEBCAM"
            showExportButtons={false}
            stageHeightClass="min-h-[300px] sm:min-h-[360px]"
            emptyState={
              <div
                class={`w-full h-full min-h-[260px] flex flex-col items-center justify-center gap-5 border-3 border-dashed rounded-2xl p-6 sm:p-10 cursor-pointer transition-all duration-200 ${
                  isDragging ? "scale-[1.01]" : "hover:scale-[1.005]"
                }`}
                style={isDragging
                  ? "border-color: #FF4FA3; background: rgba(255, 79, 163, 0.14);"
                  : "border-color: rgba(56, 242, 255, 0.4); background: rgba(255, 255, 255, 0.02);"}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <pre
                  class="font-mono text-xs sm:text-sm leading-tight text-center select-none pointer-events-none"
                  style="color: #38F2FF; text-shadow: 0 0 10px rgba(56, 242, 255, 0.45);"
                >
                  {`  ╭───────────────────────╮
  │  ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄  │
  │  █  DROP OR PASTE  █  │
  │  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  │
  ╰───────────────────────╯`}
                </pre>
                <div class="text-center space-y-1.5 pointer-events-none">
                  <p class="font-mono font-black text-base sm:text-lg text-[#FFFEF7]">
                    {isDragging
                      ? "Release to render"
                      : "Drop, click, or paste an image"}
                  </p>
                  <p class="font-mono text-xs text-[#9DE8C7]/75">
                    JPG · PNG · GIF · WebP · 10MB max
                  </p>
                </div>

                <div
                  class="flex flex-wrap items-center justify-center gap-3 pt-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => {
                      sounds.click();
                      fileInputRef.current?.click();
                    }}
                    class="px-5 py-2.5 border-3 rounded-xl font-mono font-black text-xs sm:text-sm shadow-brutal hover:-translate-y-0.5 transition-all active:scale-95"
                    style="background-color: var(--color-accent, #FF4FA3); color: #1E1714; border-color: #1E1714;"
                  >
                    CHOOSE IMAGE
                  </button>

                  <button
                    type="button"
                    onClick={startCamera}
                    disabled={isStartingCamera}
                    class="px-5 py-2.5 border-3 rounded-xl font-mono font-black text-xs sm:text-sm shadow-brutal hover:-translate-y-0.5 transition-all active:scale-95 disabled:opacity-60 disabled:cursor-wait"
                    style="background-color: #FFD84D; color: #1E1714; border-color: #1E1714;"
                  >
                    {isStartingCamera
                      ? "OPENING MIRROR..."
                      : "WEBCAM SCRYING MIRROR"}
                  </button>

                  {isMobile && (
                    <button
                      type="button"
                      onClick={() => {
                        sounds.click();
                        cameraInputRef.current?.click();
                      }}
                      class="px-5 py-2.5 border-3 rounded-xl font-mono font-black text-xs sm:text-sm shadow-brutal hover:-translate-y-0.5 transition-all active:scale-95"
                      style="background-color: #38F2FF; color: #1E1714; border-color: #1E1714;"
                    >
                      TAKE PHOTO
                    </button>
                  )}
                </div>
              </div>
            }
          />
        </div>
      )}

      {/* Image Loaded State - Output First! */}
      {imageLoaded && (
        <div class="space-y-6 md:space-y-8 flex flex-col">
          {/* Live scrying mirror indicator */}
          {isLiveCamera && (
            <div
              class="flex items-center gap-2 px-3 py-1.5 border-3 rounded-xl font-mono text-xs font-bold animate-pulse-soft max-w-max self-start"
              style="background-color: var(--color-secondary, #FFE5B4); border-color: var(--color-border, #0A0A0A); color: var(--color-text, #0A0A0A); position: relative;"
            >
              <span class="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping absolute">
              </span>
              <span class="w-2.5 h-2.5 rounded-full bg-red-500"></span>
              <span class="ml-1 uppercase tracking-wide">
                🔮 LIVE SCRYING MIRROR ACTIVE
              </span>
            </div>
          )}

          {/* ASCII Output - Unified Stage! */}
          <TerminalDisplay
            content={asciiOutput.replace(/<[^>]*>/g, "")}
            htmlContent={htmlOutput.includes("<span") ? htmlOutput : undefined}
            isLoading={isProcessing}
            filename="image-ascii-art"
            badge={isLiveCamera
              ? "LIVE SCRYING MIRROR"
              : `${selectedStyle.value.toUpperCase()} · ${charWidth.value} COLS`}
            terminalPath="~/stage/image-art.txt"
            showShuffleButton={false}
            footerLeft={
              <button
                type="button"
                onClick={handleReset}
                class="px-4 py-2.5 sm:px-5 sm:py-3 border-3 sm:border-4 rounded-xl sm:rounded-2xl font-mono font-black text-xs sm:text-sm shadow-brutal-lg hover:shadow-brutal-xl hover:-translate-y-0.5 transition-all active:scale-95"
                style="background-color: #FFD84D; color: #1E1714; border-color: var(--color-border, #1E1714);"
              >
                {isLiveCamera ? "STOP STREAM" : "NEW IMAGE"}
              </button>
            }
          />

          {/* Compact Controls - Below Output */}
          <div class="space-y-4 md:space-y-6">
            {/* Quick Presets Pills Row */}
            <div class="flex flex-wrap items-center gap-2 justify-center sm:justify-start">
              <span class="font-mono text-xs font-bold opacity-60 mr-1 uppercase">
                Presets:
              </span>
              {PRESETS.map((preset, index) => (
                <button
                  type="button"
                  key={preset.name}
                  onClick={() => applyPreset(index)}
                  class={`px-3 py-1.5 text-xs font-mono font-bold border-3 rounded-xl transition-all active:scale-95 shadow-brutal-sm hover:translate-y-[-1px]`}
                  style={selectedPresetIndex === index.toString()
                    ? "background-color: var(--color-accent, #FF69B4); color: var(--color-base, #FAF9F6); border-color: var(--color-border, #0A0A0A);"
                    : "background-color: var(--color-secondary, #FFE5B4); color: var(--color-text, #0A0A0A); border-color: var(--color-border, #0A0A0A);"}
                >
                  {preset.name}
                </button>
              ))}
            </div>

            {/* Two Magic Dropdowns - Style and Color */}
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 md:gap-6">
              <MagicDropdown
                label="Style"
                options={STYLE_OPTIONS}
                value={selectedStyle.value}
                onChange={(value) => {
                  selectedStyle.value = value as CharacterStyle;
                  setStyleChanged(true);
                  setSelectedPresetIndex("-1");
                }}
                changed={styleChanged}
              />

              <MagicDropdown
                label="Color"
                options={COLOR_OPTIONS}
                value={colorMode.value}
                onChange={(value) => {
                  colorMode.value = value;
                  setColorChanged(true);
                  setSelectedPresetIndex("-1");
                }}
                changed={colorChanged}
              />
            </div>

            {/* Width Slider */}
            <div
              class="border-4 rounded-2xl p-4 md:p-6 shadow-brutal"
              style="background-color: var(--color-base, #FAF9F6); border-color: var(--color-border, #0A0A0A)"
            >
              <label
                class="block text-sm md:text-base font-mono font-bold mb-3"
                style="color: var(--color-text, #0A0A0A)"
              >
                WIDTH •{" "}
                <span style="color: var(--color-accent, #FF69B4)">
                  {charWidth.value}
                </span>
              </label>
              <input
                type="range"
                min="20"
                max="200"
                value={charWidth.value}
                class="w-full slider-accent"
                style="accent-color: var(--color-accent, #FF69B4)"
                onInput={(e) => {
                  const value = parseInt((e.target as HTMLInputElement).value);
                  charWidth.value = value;
                  setSelectedPresetIndex("-1");
                  if (Math.random() < 0.1) sounds.slide(value);
                }}
              />
              <div
                class="flex justify-between text-xs font-mono opacity-60 mt-2"
                style="color: var(--color-text, #0A0A0A)"
              >
                <span>smol</span>
                <span>just right</span>
                <span>thicc</span>
              </div>
            </div>

            {/* Bottom Controls: Invert + New Image */}
            <div class="flex items-center gap-4">
              <label class="flex items-center space-x-3 cursor-pointer group flex-1">
                <input
                  type="checkbox"
                  checked={invertBrightness.value}
                  onChange={(e) => {
                    sounds.toggle();
                    invertBrightness.value =
                      (e.target as HTMLInputElement).checked;
                    setSelectedPresetIndex("-1");
                  }}
                  class="w-5 h-5 group-hover:animate-wiggle"
                  style="accent-color: var(--color-accent, #FF69B4)"
                />
                <span
                  class="font-mono font-bold text-sm md:text-base transition-colors group-hover:opacity-80"
                  style="color: var(--color-text, #0A0A0A)"
                >
                  Invert
                </span>
              </label>

              <button
                type="button"
                onClick={handleReset}
                class="px-6 py-3 md:px-8 md:py-4 border-4 rounded-2xl font-mono font-black text-sm md:text-base shadow-brutal hover:shadow-brutal-lg hover:-translate-y-1 transition-all active:scale-95"
                style="background-color: var(--color-accent, #FF69B4); color: var(--color-base, #FAF9F6); border-color: var(--color-border, #0A0A0A)"
              >
                {isLiveCamera ? "STOP STREAM" : "NEW IMAGE"}
              </button>
            </div>

            {/* Keyboard Shortcuts Help */}
            <div
              class="text-xs font-mono opacity-60 text-center space-x-4"
              style="color: var(--color-text, #0A0A0A)"
            >
              <span>
                <kbd
                  class="px-1.5 py-0.5 rounded"
                  style="background-color: var(--color-secondary, #FFE5B4)"
                >
                  Cmd+Z
                </kbd>{" "}
                reset
              </span>
              <span>
                <kbd
                  class="px-1.5 py-0.5 rounded"
                  style="background-color: var(--color-secondary, #FFE5B4)"
                >
                  1-4
                </kbd>{" "}
                presets
              </span>
              <span class="opacity-40">•</span>
              <span class="opacity-40">try: ↑↑↓↓←→←→BA</span>
            </div>
          </div>
        </div>
      )}

      {/* Processing Overlay */}
      {isProcessing && (
        <div class="fixed inset-0 bg-soft-black bg-opacity-50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div class="bg-paper p-8 rounded-xl border-4 border-soft-black shadow-brutal-lg animate-spring">
            <p class="font-mono font-bold text-lg text-soft-black">
              Processing...
            </p>
            <div class="mt-4 h-2 bg-soft-yellow rounded-full overflow-hidden">
              <div class="h-full bg-gradient-to-r from-hot-pink to-terminal-green animate-slide-right">
              </div>
            </div>
          </div>
        </div>
      )}

      <style>
        {`
        /* Processing overlay animation */
        @keyframes slide-right {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        .animate-slide-right {
          animation: slide-right 1.5s ease-in-out infinite;
        }

        /* Smooth interactions */
        input[type="range"]:active {
          transform: scale(1.02);
        }
      `}
      </style>
    </div>
  );
}
