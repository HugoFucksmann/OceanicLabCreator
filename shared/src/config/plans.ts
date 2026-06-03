// shared/src/config/plans.ts

export const planConcurrencyLimits = {
  free: 1,
  studio: 2,
  creator: 3,
};

export type Plan = keyof typeof planConcurrencyLimits;
