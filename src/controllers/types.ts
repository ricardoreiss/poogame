import type { character } from './character'

export const attackResult = {
  HIT: 1,
  DODGED: 2,
  DEAD_TARGET: 3,
} as const;

export const TargetType = {
  POSITIONS: "POSITIONS",
  FIRST: "FIRST",
  LAST: "LAST",
} as const;

export type TargetScope = "enemy" | "ally" | "any" | "none";

export interface ActionTargeting {
  scope: TargetScope;
  minTargets: number;
  maxTargets: number;
  usePositions: number[];
  targetPositions: number[];
  targetType: string;
}

export interface action {
  name: string;
  description: string;
  user: character;
  target: character;
  targeting: ActionTargeting;
  coins: number;
  chance: number;
  activate: number;
  Execute(): void;
  Special(): void;
  afterUse(): void;
}
