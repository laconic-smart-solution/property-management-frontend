import type { Transition, Variants } from "@repo/ui";

/** Matches legacy CSS cubic-bezier(0.16, 1, 0.3, 1). */
export const HOME_EASE_OUT_EXPO: Transition["ease"] = [0.16, 1, 0.3, 1];

/** Snappy scroll when toggling grid ↔ content on home. */
export const HOME_SCROLL_MS = 240;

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

export const HOME_GRID_SECTION: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.12, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.12, ease: "easeInOut" },
  },
};

export const HOME_CONTENT_SECTION: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: HOME_EASE_OUT_EXPO },
  },
  exit: {
    opacity: 0,
    y: 6,
    transition: { duration: 0.12, ease: "easeInOut" },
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
