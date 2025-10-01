import type { BotConfig } from "./bot.types.js";

export interface UnfollowConfig extends BotConfig {
  // Max amount of accounts that can be unfollowed per execution.
  maxUnfollowAmonut: number;
};
