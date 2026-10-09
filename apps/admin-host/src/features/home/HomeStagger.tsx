import type { ComponentProps, ReactNode } from "react";
import { TabsList, TabsTrigger, motion, useReducedMotion } from "@repo/ui";
import {
  HOME_CARD_GRID_ENTRANCE,
  HOME_STAGGER_CONTAINER,
  HOME_STAGGER_ITEM,
  HOME_STAGGER_ITEM_INDEXED,
  HOME_STAGGER_ORCHESTRATOR,
} from "@/features/home/home-motion";

export const HomeStaggerTabsList = motion(TabsList);
export const HomeStaggerTabsTrigger = motion(TabsTrigger);

type HomeStaggerGroupProps = ComponentProps<typeof motion.div> & {
  indexed?: boolean;
  children: ReactNode;
};

export function HomeStaggerGroup({
  className,
  indexed = false,
  children,
  ...props
}: HomeStaggerGroupProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      variants={indexed ? HOME_STAGGER_ORCHESTRATOR : HOME_STAGGER_CONTAINER}
      initial={reducedMotion ? false : "hidden"}
      animate="visible"
      {...props}
    >
      {children}
    </motion.div>
  );
}

type HomeStaggerItemProps = ComponentProps<typeof motion.div> & {
  custom?: number;
  indexed?: boolean;
};

export function HomeStaggerItem({
  className,
  custom = 0,
  indexed = false,
  children,
  ...props
}: HomeStaggerItemProps) {
  return (
    <motion.div
      className={className}
      custom={custom}
      variants={indexed ? HOME_STAGGER_ITEM_INDEXED : HOME_STAGGER_ITEM}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function HomeFeatureCardTabsList({
  className,
  children,
  ...props
}: ComponentProps<typeof HomeStaggerTabsList>) {
  const reducedMotion = useReducedMotion();

  return (
    <HomeStaggerTabsList
      variants={HOME_STAGGER_ORCHESTRATOR}
      initial={
        reducedMotion ? HOME_CARD_GRID_ENTRANCE.animate : HOME_CARD_GRID_ENTRANCE.initial
      }
      animate={HOME_CARD_GRID_ENTRANCE.animate}
      className={className}
      {...props}
    >
      {children}
    </HomeStaggerTabsList>
  );
}

export function HomeFeatureCardTabsTrigger({
  index,
  className,
  children,
  ...props
}: ComponentProps<typeof HomeStaggerTabsTrigger> & { index: number }) {
  return (
    <HomeStaggerTabsTrigger
      custom={index}
      variants={HOME_STAGGER_ITEM_INDEXED}
      className={className}
      {...props}
    >
      {children}
    </HomeStaggerTabsTrigger>
  );
}
