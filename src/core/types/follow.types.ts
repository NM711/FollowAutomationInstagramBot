import type { BotConfig } from "./bot.types.js";

interface HotWords {
  // The minimum amount of hotwords  needed to follow someone.
  minMatches: number;
  words: Set<string>
};

export interface FollowConfig extends BotConfig {
  // Minimum amount of followers an account must have in order for it to be followed
  minUserFollowerAmount: number;
  // Set the max amount of followers that can be followed at a time. 
  maxFollowsPerRun: number;
  hotwords?: HotWords;
  // Precompiled usernames, if this is added it wont follow suggested, it will follow the usernames in this array.
  precompiledUsernames?: string[];
};
