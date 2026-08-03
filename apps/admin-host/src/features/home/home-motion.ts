import type { Transition, Variants } from "@repo/ui";

/** Matches legacy CSS cubic-bezier(0.16, 1, 0.3, 1). */
export const HOME_EASE_OUT_EXPO: Transition["ease"] = [0.16, 1, 0.3, 1];

/** Scroll duration when toggling grid ↔ content (aligned with section exit). */
export const HOME_SCROLL_MS = 400;

/** Full-section scroll away, then content enters (mode="wait"). */
export const HOME_SECTION_EXIT_S = 0.42;
export const HOME_SECTION_ENTER_S = 0.4;

/** Delay between each card in a stagger sequence. */
export const HOME_STAGGER_DELAY = 0.035;

export const HOME_STAGGER_CONTAINER: Variants = {
  hidden: {},
  visible: {
    transition: {
      when: "beforeChildren",
      staggerChildren: HOME_STAGGER_DELAY,
      delayChildren: 0.02,
    },
  },
};

/** Parent-only variant when children use indexed delays. */
export const HOME_STAGGER_ORCHESTRATOR: Variants = {
  hidden: {},
  visible: {},
};

export const HOME_STAGGER_ITEM: Variants = {
  hidden: {
    opacity: 0,
    y: 10,
    scale: 0.99,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.3,
      ease: HOME_EASE_OUT_EXPO,
      opacity: { duration: 0.22, ease: "easeOut" },
      scale: { duration: 0.25, ease: HOME_EASE_OUT_EXPO },
    },
  },
};

/** Use with `custom={index}` when staggerChildren cannot reach children (e.g. Radix tabs). */
export const HOME_STAGGER_ITEM_INDEXED: Variants = {
  hidden: {
    opacity: 0,
    y: 10,
    scale: 0.99,
  },
  visible: (index: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.3,
      ease: HOME_EASE_OUT_EXPO,
      delay: index * HOME_STAGGER_DELAY,
      opacity: { duration: 0.22, ease: "easeOut" },
      scale: { duration: 0.25, ease: HOME_EASE_OUT_EXPO },
    },
  }),
};

/** @deprecated Use HOME_STAGGER_CONTAINER */
export const HOME_CARD_GRID_CONTAINER = HOME_STAGGER_CONTAINER;

/** @deprecated Use HOME_STAGGER_ITEM_INDEXED */
export const HOME_CARD_GRID_ITEM = HOME_STAGGER_ITEM_INDEXED;

export const HOME_DETAIL_PANEL: Variants = {
  hidden: { opacity: 0, y: 8, scale: 0.995 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.22,
      ease: HOME_EASE_OUT_EXPO,
    },
  },
  exit: {
    opacity: 0,
    y: 6,
    scale: 0.995,
    transition: { duration: 0.12, ease: "easeInOut" },
  },
};

/**
 * Card grid ↔ content (full-section scroll).
 * Forward: entire grid scrolls up past its own height, then content enters view.
 * Reverse (Menu): content scrolls down fully, then grid descends from above.
 * Reduced-motion skips via `exit={undefined}` / `initial={false}` in HomeModuleTabs.
 */
export const HOME_GRID_SECTION: Variants = {
  // Reverse enter: whole grid scrolls down into view from above
  hidden: { opacity: 0, y: "-100%" },
  visible: {
    opacity: 1,
    y: "0%",
    transition: {
      duration: HOME_SECTION_ENTER_S,
      ease: HOME_EASE_OUT_EXPO,
      opacity: { duration: 0.28, ease: "easeOut" },
    },
  },
  exit: {
    opacity: 0,
    y: "-100%",
    transition: {
      duration: HOME_SECTION_EXIT_S,
      ease: HOME_EASE_OUT_EXPO,
      // Stay readable while scrolling away; fade near the end
      opacity: { duration: 0.18, delay: 0.24, ease: "easeIn" },
    },
  },
};

/** Module content: enters view only after the card grid has fully scrolled away. */
export const HOME_CONTENT_SECTION: Variants = {
  hidden: { opacity: 0, y: "35%" },
  visible: {
    opacity: 1,
    y: "0%",
    transition: {
      duration: HOME_SECTION_ENTER_S,
      ease: HOME_EASE_OUT_EXPO,
      opacity: { duration: 0.3, ease: "easeOut" },
    },
  },
  // Reverse: whole content scrolls down out of view before grid returns
  exit: {
    opacity: 0,
    y: "100%",
    transition: {
      duration: HOME_SECTION_EXIT_S,
      ease: HOME_EASE_OUT_EXPO,
      opacity: { duration: 0.18, delay: 0.24, ease: "easeIn" },
    },
  },
};

export const HOME_DETAIL_FOCUS: Variants = {
  idle: {
    opacity: 1,
    y: 0,
    backgroundColor: "transparent",
  },
  flash: {
    opacity: [0.72, 1, 1],
    y: [8, 0, 0],
    backgroundColor: [
      "color-mix(in srgb, var(--primary) 8%, transparent)",
      "color-mix(in srgb, var(--primary) 6%, transparent)",
      "transparent",
    ],
    transition: { duration: 0.3, ease: HOME_EASE_OUT_EXPO },
  },
};

export const HOME_CARD_VIEWPORT = { once: true, margin: "-50px" } as const;

/** Mount-only entrance — avoids whileInView reverting to hidden inside `<main>` scroll. */
export const HOME_CARD_GRID_ENTRANCE = {
  initial: "hidden" as const,
  animate: "visible" as const,
};
