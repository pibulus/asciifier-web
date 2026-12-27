// ===================================================================
// ASCIIFIER TERMINAL - Unified Cohesive CRT Terminal Panel Orchestrator
// ===================================================================
// One glowing gradient-framed CRT panel containing the entire studio:
// [1] Drop / Image->ASCII  [2] Scrying Mirror  [3] Text & ANSI Forge
// [4] ASCII Museum         [5] Retro Arcade
// Full keyboard + mouse reactivity, global drag-drop & paste,
// ⌘K / command palette, hardware sound toggle, CRT shader tiers,
// 5 chassis themes, and Fullscreen CRT Display mode.

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "preact/hooks";
import {
  applyCrtThemeToDocument,
  CRT_THEMES,
  type CrtFxTier,
  type CrtThemeId,
  getCrtTheme,
  loadSavedCrtFxTier,
  loadSavedCrtThemeId,
  saveCrtFxTier,
  saveCrtThemeId,
} from "../utils/crt-themes.ts";
import {
  installDropzoneGuard,
  installResizeGuard,
} from "../utils/dropzone-guard.ts";
import { DEMO_SAMPLES, type DemoSampleId } from "../utils/image-processor.ts";
import { sounds } from "../utils/sounds.ts";
import {
  loadSavedTteEffect,
  saveTteEffect,
  TTE_EFFECTS,
  type TteEffectId,
} from "../utils/tte-reveal.ts";
import { easterEggs } from "../utils/easter-eggs.ts";
import { analytics } from "../utils/analytics.ts";
import { DitherBar } from "../components/TuiPrimitives.tsx";
import {
  TerminalHero,
  type TerminalMode,
} from "../components/TerminalHero.tsx";
import { ImageStageView } from "../components/ImageStageView.tsx";
import { ScryingMirrorView } from "../components/ScryingMirrorView.tsx";
import { TextForgeView } from "../components/TextForgeView.tsx";
import { MuseumGalleryView } from "../components/MuseumGalleryView.tsx";
import {
  type PaletteCommand,
  TuiCommandPalette,
} from "../components/TuiCommandPalette.tsx";
import { TuiHelpOverlay } from "../components/TuiHelpOverlay.tsx";
import { showToast } from "../components/Toast.tsx";
// Arcade temporarily commented out (component preserved in components/ArciiArcade.tsx)
// import ArciiArcade from "../components/ArciiArcade.tsx";
import { aboutModalOpen, openAboutModal } from "./AboutModal.tsx";
import { historyModalOpen, openHistoryModal } from "./HistoryModal.tsx";
import { kofiModalOpen, openKofiModal } from "./KofiModal.tsx";

const MODE_TABS: {
  id: TerminalMode;
  key: string;
  label: string;
  shortLabel: string;
  path: string;
  shortPath: string;
}[] = [
  {
    id: "image",
    key: "1",
    label: "DROP",
    shortLabel: "PIC",
    path: "~/asciifier",
    shortPath: "~/pic",
  },
  {
    id: "mirror",
    key: "2",
    label: "MIRROR",
    shortLabel: "CAM",
    path: "~/asciifier/mirror",
    shortPath: "~/cam",
  },
  {
    id: "text",
    key: "3",
    label: "TEXT",
    shortLabel: "TXT",
    path: "~/asciifier/text",
    shortPath: "~/txt",
  },
  {
    id: "gallery",
    key: "4",
    label: "MUSEUM",
    shortLabel: "ART",
    path: "~/asciifier/museum",
    shortPath: "~/art",
  },
  // {
  //   id: "arcade",
  //   key: "5",
  //   label: "PLAY",
  //   shortLabel: "ARC",
  //   path: "~/asciifier/arcade",
  //   shortPath: "~/arc",
  // },
];

const FX_TIERS: CrtFxTier[] = ["subtle", "heavy", "raw"];

export default function AsciifierTerminal() {
  const bezelRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fullscreenBusyRef = useRef(false);

  const [mode, setMode] = useState<TerminalMode>("image");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [sampleId, setSampleId] = useState<DemoSampleId | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragDepthRef = useRef(0);

  const [themeId, setThemeId] = useState<CrtThemeId>("mockup-sunset");
  const [crtFx, setCrtFx] = useState<CrtFxTier>("subtle");
  const [tteEffect, setTteEffect] = useState<TteEffectId>("decrypt");
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [isFlickering, setIsFlickering] = useState(false);
  const flickerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [telemetry, setTelemetry] = useState("READY");

  const theme = useMemo(() => getCrtTheme(themeId), [themeId]);
  const hasImageAsset = Boolean(imageFile || sampleId);
  const anyGlobalModalOpen = aboutModalOpen.value || historyModalOpen.value ||
    kofiModalOpen.value;
  const overlayBlocked = paletteOpen || helpOpen || anyGlobalModalOpen;

  // Hydrate persisted chassis theme, CRT tier, mute state, and dropzone/resize guards
  useEffect(() => {
    analytics.init();
    sounds.init();

    const savedTheme = loadSavedCrtThemeId();
    const savedFx = loadSavedCrtFxTier();
    const savedTte = loadSavedTteEffect();
    setThemeId(savedTheme);
    setCrtFx(savedFx);
    setTteEffect(savedTte);
    setMuted(sounds.isMuted());
    applyCrtThemeToDocument(getCrtTheme(savedTheme));

    const uninstallDrop = installDropzoneGuard(globalThis);
    const uninstallResize = installResizeGuard(globalThis, 150);

    const onFullscreenChange = () => {
      setIsFullscreen(
        Boolean(
          bezelRef.current &&
            document.fullscreenElement === bezelRef.current,
        ),
      );
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);

    return () => {
      uninstallDrop();
      uninstallResize();
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      if (flickerTimerRef.current) clearTimeout(flickerTimerRef.current);
    };
  }, []);

  // Apply theme CSS vars whenever chassis changes
  useEffect(() => {
    applyCrtThemeToDocument(theme);
    saveCrtThemeId(theme.id);
  }, [theme]);

  useEffect(() => {
    saveCrtFxTier(crtFx);
  }, [crtFx]);

  useEffect(() => {
    saveTteEffect(tteEffect);
  }, [tteEffect]);

  const pulseFlicker = useCallback(() => {
    setIsFlickering(false);
    if (flickerTimerRef.current) clearTimeout(flickerTimerRef.current);
    requestAnimationFrame(() => {
      setIsFlickering(true);
      flickerTimerRef.current = setTimeout(() => {
        setIsFlickering(false);
        flickerTimerRef.current = null;
      }, 160);
    });
  }, []);

  const switchMode = useCallback((next: TerminalMode) => {
    sounds.modeSwitch();
    setMode(next);
    pulseFlicker();
    if (next === "image" && !imageFile && !sampleId) {
      setTelemetry("READY");
    } else if (next === "arcade") {
      setTelemetry("ARCII ARCADE");
    }
  }, [imageFile, sampleId, pulseFlicker]);

  const goHome = useCallback(() => {
    sounds.modeSwitch();
    setImageFile(null);
    setSampleId(null);
    setMode("image");
    setTelemetry("READY");
    pulseFlicker();
  }, [pulseFlicker]);

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const loadImageFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) {
      sounds.error();
      showToast("Drop an image file (PNG, JPG, GIF, WebP).", "error");
      return;
    }
    setSampleId(null);
    setImageFile(file);
    setMode("image");
    pulseFlicker();
  }, [pulseFlicker]);

  const loadSample = useCallback((id: DemoSampleId) => {
    setImageFile(null);
    setSampleId(id);
    setMode("image");
    pulseFlicker();
  }, [pulseFlicker]);

  const cycleTheme = useCallback(() => {
    const idx = CRT_THEMES.findIndex((t) => t.id === themeId);
    const next = CRT_THEMES[(idx + 1) % CRT_THEMES.length];
    sounds.click();
    setThemeId(next.id);
    showToast(`Chassis: ${next.name}`, "info");
  }, [themeId]);

  const cycleCrtFx = useCallback(() => {
    const idx = FX_TIERS.indexOf(crtFx);
    const next = FX_TIERS[(idx + 1) % FX_TIERS.length];
    sounds.toggle();
    setCrtFx(next);
    showToast(`CRT Glass: ${next.toUpperCase()}`, "info");
  }, [crtFx]);

  const cycleTteEffect = useCallback(() => {
    const idx = TTE_EFFECTS.findIndex((e) => e.id === tteEffect);
    const next = TTE_EFFECTS[(idx + 1) % TTE_EFFECTS.length];
    sounds.toggle();
    setTteEffect(next.id);
    showToast(`TTE Reveal: ${next.label}`, "info");
  }, [tteEffect]);

  const toggleMute = useCallback(() => {
    const nextMuted = sounds.toggleMute();
    setMuted(nextMuted);
    showToast(nextMuted ? "Audio muted" : "Audio active ♪", "info");
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (fullscreenBusyRef.current) return;
    fullscreenBusyRef.current = true;
    sounds.powerChime();
    const next = !isFullscreen;
    setIsFullscreen(next);
    pulseFlicker();

    try {
      if (
        next && bezelRef.current?.requestFullscreen &&
        !document.fullscreenElement
      ) {
        await bezelRef.current.requestFullscreen();
      } else if (!next && document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback CSS viewport fullscreen still works cleanly!
    } finally {
      fullscreenBusyRef.current = false;
    }
  }, [isFullscreen, pulseFlicker]);

  // Exit native fullscreen cleanly before opening body-mounted modals so they stay visible
  const openModalSafely = useCallback(async (openFn: () => void) => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore exit error
      }
    }
    setIsFullscreen(false);
    openFn();
  }, []);

  // Global clipboard image paste (works in ANY mode!)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith("image/")) {
          const blob = items[i].getAsFile();
          if (blob) {
            e.preventDefault();
            sounds.drop();
            loadImageFile(blob);
            return;
          }
        }
      }
    };
    globalThis.addEventListener("paste", onPaste);
    return () => globalThis.removeEventListener("paste", onPaste);
  }, [loadImageFile]);

  // Global keyboard matrix
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Never intercept keys while About / History / Ko-fi modals are open
      if (anyGlobalModalOpen) return;

      easterEggs.checkKonami(e.key);

      // Cmd+K / Ctrl+K opens command palette from anywhere
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        sounds.click();
        setHelpOpen(false);
        setPaletteOpen((v) => !v);
        return;
      }

      if (e.key === "Escape") {
        if (paletteOpen) {
          setPaletteOpen(false);
          return;
        }
        if (helpOpen) {
          setHelpOpen(false);
          return;
        }
        if (isFullscreen) {
          e.preventDefault();
          toggleFullscreen();
          return;
        }
      }

      // Skip single-key shortcuts while typing in inputs/modals or when palette is open
      const target = e.target as HTMLElement | null;
      const inInput = Boolean(
        target &&
          (target.tagName === "INPUT" || target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" || target.isContentEditable),
      );
      if (
        inInput || paletteOpen || helpOpen || e.metaKey || e.ctrlKey || e.altKey
      ) {
        return;
      }

      // Number keys 1-4 switch terminal modes
      if (e.key === "1") {
        e.preventDefault();
        switchMode("image");
      } else if (e.key === "2") {
        e.preventDefault();
        switchMode("mirror");
      } else if (e.key === "3") {
        e.preventDefault();
        switchMode("text");
      } else if (e.key === "4") {
        e.preventDefault();
        switchMode("gallery");
        // } else if (e.key === "5") {
        //   e.preventDefault();
        //   switchMode("arcade");
      } else if (e.key === "/") {
        e.preventDefault();
        sounds.click();
        setPaletteOpen(true);
      } else if (e.key === "?") {
        e.preventDefault();
        sounds.click();
        setHelpOpen((v) => !v);
      } else if (e.key.toLowerCase() === "f" && mode !== "arcade") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        toggleMute();
      } else if (e.key.toLowerCase() === "t" && mode !== "arcade") {
        e.preventDefault();
        cycleTheme();
      } else if (e.key.toLowerCase() === "g" && mode !== "arcade") {
        e.preventDefault();
        cycleCrtFx();
      } else if (e.key.toLowerCase() === "e" && mode !== "arcade") {
        e.preventDefault();
        cycleTteEffect();
      }
    };

    globalThis.addEventListener("keydown", onKeyDown);
    return () => globalThis.removeEventListener("keydown", onKeyDown);
  }, [
    anyGlobalModalOpen,
    mode,
    paletteOpen,
    helpOpen,
    isFullscreen,
    switchMode,
    toggleFullscreen,
    toggleMute,
    cycleTheme,
    cycleCrtFx,
    cycleTteEffect,
  ]);

  // Unified drag-and-drop handlers across the whole CRT panel
  const handleDragEnter = (e: DragEvent) => {
    e.preventDefault();
    dragDepthRef.current++;
    setIsDragging(true);
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      sounds.drop();
      loadImageFile(file);
    }
  };

  const handleFileInput = (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      sounds.drop();
      loadImageFile(file);
    }
    input.value = "";
  };

  // Command palette registry
  const commands: PaletteCommand[] = useMemo(() => [
    {
      id: "mode-home",
      label: "Home Splash / Drop Pic",
      group: "MODE",
      hint: "Return to signature ASCIIFIER start screen",
      shortcut: "1",
      keywords: "splash start image photo drop",
      run: () => goHome(),
    },
    {
      id: "action-open-pic",
      label: "Open Image File...",
      group: "ACTION",
      hint: "Convert PNG, JPG, GIF, or WebP to ASCII",
      shortcut: "O",
      keywords: "upload choose photo pic",
      run: () => openFilePicker(),
    },
    {
      id: "mode-mirror",
      label: "Webcam Scrying Mirror",
      group: "MODE",
      hint: "Fill entire CRT panel with live ASCII camera feed",
      shortcut: "2",
      keywords: "camera video webcam live mirror scry synth",
      run: () => switchMode("mirror"),
    },
    {
      id: "mode-text",
      label: "Text & ANSI Banner Forge",
      group: "MODE",
      hint: "42 FIGlet & TheDraw fonts + 11 ANSI palettes",
      shortcut: "3",
      keywords: "figlet banner font thedraw tdf ansi",
      run: () => switchMode("text"),
    },
    {
      id: "mode-gallery",
      label: "ASCII Museum Archive",
      group: "MODE",
      hint: "Browse curated BBS classics in split-pane CRT",
      shortcut: "4",
      keywords: "gallery dragons archive bbs classic art",
      run: () => switchMode("gallery"),
    },
    // {
    //   id: "mode-arcade",
    //   label: "Retro ASCII Arcade",
    //   group: "MODE",
    //   hint: "Play Snake, Conway's Game of Life, or Tetris",
    //   shortcut: "5",
    //   keywords: "game snake tetris life conway play",
    //   run: () => switchMode("arcade"),
    // },
    ...DEMO_SAMPLES.map((s) => ({
      id: `sample-${s.id}`,
      label: `Demo Sample: ${s.label}`,
      group: "ACTION" as const,
      hint: s.hint,
      keywords: `sample demo image ${s.label} ${s.hint}`,
      run: () => loadSample(s.id),
    })),
    {
      id: "display-fullscreen",
      label: isFullscreen ? "Exit Fullscreen CRT" : "Enter Fullscreen CRT",
      group: "DISPLAY",
      hint: "Expand terminal panel across entire display",
      shortcut: "F",
      keywords: "theatre expand screen maximize",
      run: () => toggleFullscreen(),
    },
    {
      id: "display-crt-fx",
      label: `Cycle CRT Shader (now: ${crtFx.toUpperCase()})`,
      group: "DISPLAY",
      hint: "Subtle scanlines, Heavy CRT glow, or Raw crisp pixels",
      shortcut: "G",
      keywords: "scanlines glitch shader glass raw",
      run: () => cycleCrtFx(),
    },
    {
      id: "display-tte-fx",
      label: `Cycle TTE Reveal (now: ${tteEffect.toUpperCase()})`,
      group: "DISPLAY",
      hint: "Animate art on load (Decrypt, Rain, Beams, Pour, Expand, Wave)",
      shortcut: "E",
      keywords: "tte animation reveal decrypt rain beams pour expand wave",
      run: () => cycleTteEffect(),
    },
    {
      id: "display-mute",
      label: muted ? "Unmute Synth Audio" : "Mute Synth Audio",
      group: "DISPLAY",
      hint: "Toggle tactile Web Audio + keyclick sound engine",
      shortcut: "M",
      keywords: "sound audio volume quiet",
      run: () => toggleMute(),
    },
    ...CRT_THEMES.map((t) => ({
      id: `theme-${t.id}`,
      label: `Chassis: ${t.name}`,
      group: "CHASSIS" as const,
      hint: t.vibe,
      keywords: `theme color skin bezel ${t.name} ${t.vibe}`,
      run: () => {
        setThemeId(t.id);
        showToast(`Chassis: ${t.name}`, "info");
      },
    })),
    {
      id: "lore-api",
      label: "Open Public API Docs (/api)",
      group: "LORE",
      hint: "Free curl, 24-bit ANSI, JSON & GitHub README SVG endpoints",
      keywords: "api curl svg endpoint json readme fonts docs",
      run: () => {
        globalThis.location.href = "/api";
      },
    },
    {
      id: "lore-help",
      label: "Keyboard Shortcuts Map",
      group: "LORE",
      hint: "View full terminal keybindings",
      shortcut: "?",
      keywords: "help keys hotkeys controls",
      run: () => setHelpOpen(true),
    },
    {
      id: "lore-history",
      label: "ASCII Lore & History Zine",
      group: "LORE",
      hint: "1890s typewriters to 1980s BBS & CP437 underground",
      keywords: "history archive story zine",
      run: () => openModalSafely(openHistoryModal),
    },
    {
      id: "lore-about",
      label: "About ASCIIFIER",
      group: "LORE",
      hint: "Made by Pablo in Melbourne",
      keywords: "pablo softstack info credits",
      run: () => openModalSafely(openAboutModal),
    },
    {
      id: "lore-kofi",
      label: "Support Free ASCII Magic",
      group: "LORE",
      hint: "Keep the machine free & ad-free on Ko-fi",
      keywords: "donate kofi coffee tip support",
      run: () => openModalSafely(openKofiModal),
    },
  ], [
    goHome,
    openFilePicker,
    switchMode,
    loadSample,
    isFullscreen,
    toggleFullscreen,
    crtFx,
    cycleCrtFx,
    muted,
    toggleMute,
    openModalSafely,
  ]);

  const activeTabMeta = MODE_TABS.find((t) => t.id === mode) ?? MODE_TABS[0];
  const isSplash = mode === "image" && !hasImageAsset;

  return (
    <div
      class={`crt-room-stage w-full flex items-center justify-center overflow-hidden ${
        isFullscreen ? "crt-room-fullscreen" : ""
      }`}
    >
      {/* Hidden global file input so "drop/open pic" works from any mode */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        class="hidden"
        onChange={handleFileInput}
      />

      {/* Signature Diagonal Sunset->Pink->Violet Gradient Bezel */}
      <div
        ref={bezelRef}
        data-dropzone="true"
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        class={`crt-bezel relative flex flex-col w-full ${
          isFullscreen ? "crt-bezel-fullscreen" : ""
        }`}
      >
        {/* Obsidian CRT Screen Interior */}
        <div
          data-crt-fx={crtFx}
          class={`crt-screen flex-1 min-h-0 flex flex-col relative overflow-hidden ${
            isFlickering ? "crt-flicker" : ""
          }`}
        >
          {/* Global Drag-Over Magnetic Drop Curtain */}
          {isDragging && (
            <div
              class="absolute inset-3 z-[130] rounded-[2px] border border-dashed flex flex-col items-center justify-center gap-3 pointer-events-none"
              style="background: rgba(10, 11, 15, 0.92); border-color: var(--crt-accent, #FF6B9D); box-shadow: inset 0 0 40px var(--crt-accent-soft);"
            >
              <pre
                class="font-mono text-xs sm:text-sm font-black text-center leading-tight"
                style="color: var(--crt-accent); text-shadow: 0 0 12px var(--crt-top-bar-glow);"
              >
{`╭───────────────────────────────╮
│  ░▒▓█  RELEASE TO RENDER  █▓▒░ │
╰───────────────────────────────╯`}
              </pre>
              <p
                class="font-mono text-xs font-bold tracking-wider uppercase"
                style="color: var(--crt-secondary);"
              >
                converting image straight onto CRT glass
              </p>
            </div>
          )}

          {/* ROW 1: Compact Integrated Terminal Chrome Bar */}
          <header
            class="shrink-0 relative z-20 px-3 sm:px-5 pt-2 sm:pt-2.5 pb-0.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 font-mono"
            aria-label="ASCIIFIER terminal controls"
          >
            {/* Left: Hardware Dots + Virtual Path */}
            <div class="flex items-center gap-2 min-w-0">
              <div class="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={goHome}
                  onMouseEnter={() => sounds.hover()}
                  title="Return to ASCIIFIER home splash (1)"
                  aria-label="Return to home splash"
                  class="p-2.5 -m-2 rounded-full group focus-visible:ring-2"
                >
                  <span
                    class="block w-2.5 h-2.5 rounded-full transition-transform group-hover:scale-125"
                    style="background: #FF6B9D; box-shadow: 0 0 6px rgba(255, 107, 157, 0.65);"
                  />
                </button>
                <button
                  type="button"
                  onClick={cycleTheme}
                  onMouseEnter={() => sounds.hover()}
                  title={`Cycle chassis theme: ${theme.name} (T)`}
                  aria-label="Cycle chassis theme"
                  class="p-2.5 -m-2 rounded-full group focus-visible:ring-2"
                >
                  <span
                    class="block w-2.5 h-2.5 rounded-full transition-transform group-hover:scale-125"
                    style="background: #FFB482; box-shadow: 0 0 6px rgba(255, 180, 130, 0.65);"
                  />
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  onMouseEnter={() => sounds.hover()}
                  title="Toggle Fullscreen CRT Display (F)"
                  aria-label="Toggle fullscreen CRT"
                  class="p-2.5 -m-2 rounded-full group focus-visible:ring-2"
                >
                  <span
                    class="block w-2.5 h-2.5 rounded-full transition-transform group-hover:scale-125"
                    style="background: #5EEAD4; box-shadow: 0 0 6px rgba(94, 234, 212, 0.65);"
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={goHome}
                class="text-[11px] sm:text-xs font-bold truncate opacity-75 hover:opacity-100 transition-opacity"
                style="color: var(--crt-ink-muted);"
                title="Click to return to splash"
              >
                <span class="sm:hidden">{activeTabMeta.shortPath}</span>
                <span class="hidden sm:inline">{activeTabMeta.path}</span>
              </button>

              <span
                class="hidden xl:inline-block text-[10px] font-bold truncate max-w-[180px] opacity-55"
                style="color: var(--crt-secondary);"
              >
                · {telemetry}
              </span>
            </div>

            {/* Center: Pure Terminal Mode Tabs */}
            <nav
              class="flex items-center gap-0.5 sm:gap-1 overflow-x-auto max-w-full"
              aria-label="Workspace modes"
            >
              {MODE_TABS.map((tab) => {
                const isActive = mode === tab.id;
                return (
                  <button
                    type="button"
                    key={tab.id}
                    onClick={() => switchMode(tab.id)}
                    onMouseEnter={() => sounds.hover()}
                    aria-current={isActive ? "page" : undefined}
                    class="tui-cmd px-2 py-0.5 min-h-[26px] rounded-[2px] text-[11px] font-black tracking-wider uppercase whitespace-nowrap transition-colors"
                    style={isActive
                      ? "background: var(--crt-accent, #FF6B9D); color: #0A0B0F;"
                      : "background: transparent; color: var(--crt-ink-muted);"}
                  >
                    <span class="opacity-55 mr-0.5 hidden sm:inline">
                      {tab.key}:
                    </span>
                    <span class="sm:hidden">{tab.shortLabel}</span>
                    <span class="hidden sm:inline">{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right: Flat Terminal Status Toggles */}
            <div class="hidden md:flex items-center gap-2 shrink-0 text-[11px]">
              <button
                type="button"
                onClick={toggleMute}
                onMouseEnter={() => sounds.hover()}
                aria-label={muted
                  ? "Unmute sound effects"
                  : "Mute sound effects"}
                aria-pressed={!muted}
                title="Toggle synth audio (M)"
                class="tui-cmd px-1 py-0.5 rounded-[2px] font-bold lowercase"
                style={`color: ${
                  muted ? "var(--crt-ink-muted)" : "var(--crt-secondary)"
                };`}
              >
                {muted ? "♪off" : "♪on"}
              </button>

              <button
                type="button"
                onClick={cycleCrtFx}
                onMouseEnter={() => sounds.hover()}
                title="Cycle CRT scanline shader (G)"
                class="tui-cmd px-1 py-0.5 rounded-[2px] font-bold lowercase opacity-80 hover:opacity-100"
                style="color: var(--crt-ink-muted);"
              >
                crt:{crtFx === "subtle" ? "sub" : crtFx}
              </button>

              <button
                type="button"
                onClick={cycleTteEffect}
                onMouseEnter={() => sounds.hover()}
                title="Cycle TTE reveal animation (E)"
                class="tui-cmd px-1 py-0.5 rounded-[2px] font-bold lowercase opacity-85 hover:opacity-100"
                style={`color: ${
                  tteEffect === "off"
                    ? "var(--crt-ink-muted)"
                    : "var(--crt-cyan)"
                };`}
              >
                tte:{TTE_EFFECTS.find((t) => t.id === tteEffect)?.shortName ??
                  tteEffect}
              </button>

              <button
                type="button"
                onClick={cycleTheme}
                onMouseEnter={() => sounds.hover()}
                title={`Chassis theme: ${theme.name} — click or press T to switch`}
                class="tui-cmd px-1 py-0.5 rounded-[2px] font-bold lowercase inline-flex items-center gap-1"
                style="color: var(--crt-ink);"
              >
                <span
                  class="tracking-[-0.1em] leading-none"
                  aria-hidden="true"
                >
                  <span style={`color: ${theme.topBarColor};`}>▓</span>
                  <span style={`color: ${theme.bottomBarColor};`}>█</span>
                </span>
                <span>{theme.shortName.toLowerCase()}</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                onMouseEnter={() => sounds.hover()}
                title="Fullscreen CRT Display (F)"
                aria-label="Toggle fullscreen CRT display"
                class="tui-cmd px-1 py-0.5 rounded-[2px] font-bold lowercase"
                style={`color: ${
                  isFullscreen ? "var(--crt-accent)" : "var(--crt-cyan)"
                };`}
              >
                {isFullscreen ? "exit" : "full"}
              </button>

              <button
                type="button"
                onClick={() => {
                  sounds.click();
                  setHelpOpen((v) => !v);
                }}
                onMouseEnter={() => sounds.hover()}
                title="Keyboard shortcuts (?)"
                aria-label="Open keyboard shortcuts"
                class="tui-cmd px-1 py-0.5 rounded-[2px] font-bold opacity-75 hover:opacity-100"
                style="color: var(--crt-ink-muted);"
              >
                [?]
              </button>
            </div>
          </header>

          {/* ROW 2: Signature Pink Halftone Dither Bar */}
          <div class="shrink-0 relative z-20 px-3 sm:px-6">
            <DitherBar variant="top" compact={!isSplash} />
          </div>

          {/* ROW 3: Active Terminal Display Viewport */}
          <main
            id="main-content"
            class="flex-1 min-h-0 flex flex-col relative z-10 overflow-hidden"
          >
            {mode === "image" && !hasImageAsset && (
              <TerminalHero
                theme={theme}
                tteEffect={tteEffect}
                isDragging={isDragging}
                blocked={overlayBlocked}
                onPickFile={openFilePicker}
                onSelectMode={switchMode}
                onLoadSample={loadSample}
                onOpenPalette={() => setPaletteOpen(true)}
              />
            )}

            {mode === "image" && hasImageAsset && (
              <ImageStageView
                file={imageFile}
                sampleId={sampleId}
                isFullscreen={isFullscreen}
                tteEffect={tteEffect}
                blocked={overlayBlocked}
                onPickFile={openFilePicker}
                onLoadSample={loadSample}
                onOpenMirror={() => switchMode("mirror")}
                onClear={goHome}
                onTelemetry={setTelemetry}
              />
            )}

            {mode === "mirror" && (
              <ScryingMirrorView
                isFullscreen={isFullscreen}
                blocked={overlayBlocked}
                onToggleFullscreen={toggleFullscreen}
                onExit={goHome}
                onTelemetry={setTelemetry}
              />
            )}

            {mode === "text" && (
              <TextForgeView
                tteEffect={tteEffect}
                blocked={overlayBlocked}
                onTelemetry={setTelemetry}
              />
            )}

            {mode === "gallery" && (
              <MuseumGalleryView
                tteEffect={tteEffect}
                blocked={overlayBlocked}
                onTelemetry={setTelemetry}
              />
            )}

            {/* {mode === "arcade" && <ArciiArcade blocked={overlayBlocked} />} */}
          </main>

          {/* ROW 4: Signature Warm-Peach Halftone Dither Bar */}
          <div class="shrink-0 relative z-20 px-3 sm:px-6">
            <DitherBar variant="bottom" compact={!isSplash} />
          </div>

          {/* ROW 5: Pinned Terminal Status & Attribution Strip */}
          <footer class="shrink-0 relative z-20 px-3 sm:px-5 pt-0.5 pb-1.5 sm:pb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px]">
            <div
              class="flex flex-wrap items-center gap-x-2 gap-y-0.5 opacity-75"
              style="color: var(--crt-ink-muted);"
            >
              <button
                type="button"
                onClick={() => {
                  sounds.click();
                  setPaletteOpen(true);
                }}
                class="hover:underline hover:opacity-100 font-bold"
                style="color: var(--crt-secondary);"
              >
                [⌘K] cmd
              </button>
              <span class="hidden sm:inline opacity-40">·</span>
              <span class="hidden sm:inline">[1-4] modes</span>
              <span class="hidden md:inline opacity-40">·</span>
              <span class="hidden md:inline">[F] full</span>
              <span class="md:hidden inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  class="hover:underline"
                >
                  {muted ? "♪off" : "♪on"}
                </button>
                <button
                  type="button"
                  onClick={cycleTteEffect}
                  class="hover:underline"
                >
                  tte:{TTE_EFFECTS.find((t) => t.id === tteEffect)?.shortName ??
                    tteEffect}
                </button>
                <button
                  type="button"
                  onClick={cycleTheme}
                  class="hover:underline"
                >
                  {theme.shortName.toLowerCase()}
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  class="hover:underline"
                >
                  {isFullscreen ? "exit" : "full"}
                </button>
              </span>
            </div>

            <div class="flex items-center gap-2 sm:gap-3 ml-auto">
              <a
                href="/api"
                onMouseEnter={() => sounds.hover()}
                class="opacity-75 hover:opacity-100 hover:underline font-bold transition-opacity"
                style="color: var(--crt-cyan);"
              >
                api
              </a>
              <button
                type="button"
                onClick={() => {
                  sounds.click();
                  openModalSafely(openHistoryModal);
                }}
                onMouseEnter={() => sounds.hover()}
                class="opacity-70 hover:opacity-100 hover:underline font-bold transition-opacity"
                style="color: var(--crt-ink-muted);"
              >
                lore
              </button>
              <button
                type="button"
                onClick={() => {
                  sounds.click();
                  openModalSafely(openKofiModal);
                }}
                onMouseEnter={() => sounds.hover()}
                class="opacity-80 hover:opacity-100 hover:underline font-bold transition-opacity"
                style="color: var(--crt-secondary);"
              >
                ♥ support
              </button>
              <button
                type="button"
                onClick={() => {
                  sounds.click();
                  openModalSafely(openAboutModal);
                }}
                onMouseEnter={() => sounds.hover()}
                class="inline-flex items-center gap-1 opacity-85 hover:opacity-100 hover:underline font-bold transition-opacity"
                style="color: var(--crt-accent);"
              >
                <span class="sr-only sm:not-sr-only">Made by Pablo</span>
                <span aria-hidden="true">🎸</span>
              </button>
            </div>
          </footer>

          {/* In-Terminal Floating Overlays (Command Palette & Keymap) */}
          <TuiCommandPalette
            open={paletteOpen}
            commands={commands}
            onClose={() => setPaletteOpen(false)}
          />
          <TuiHelpOverlay
            open={helpOpen}
            onClose={() => setHelpOpen(false)}
          />
        </div>
      </div>
    </div>
  );
}
