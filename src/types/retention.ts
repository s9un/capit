export interface RetentionState {
  streakDays: number;
  playedToday: boolean;
  dailyPlays: number;
  dailySkillHits: number;
  dailyShares: number;
  dailyClaimedPlays: boolean;
  dailyClaimedSkill: boolean;
  dailyClaimedShare: boolean;
  dailyGoldenAvailable: boolean;
  weeklyCatches: number;
  weeklyRewardClaimed: boolean;
}

export const EMPTY_RETENTION_STATE: RetentionState = {
  streakDays: 0,
  playedToday: false,
  dailyPlays: 0,
  dailySkillHits: 0,
  dailyShares: 0,
  dailyClaimedPlays: false,
  dailyClaimedSkill: false,
  dailyClaimedShare: false,
  dailyGoldenAvailable: true,
  weeklyCatches: 0,
  weeklyRewardClaimed: false,
};
