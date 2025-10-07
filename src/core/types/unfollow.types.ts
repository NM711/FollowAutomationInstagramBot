import type { BotConfig } from "./bot.types.js";

export enum UnfollowMode {
  EXCLUDE,
  INCLUDE
};

export interface UnfollowConfig extends BotConfig {
  // Max amount of accounts that can be unfollowed per execution.
  maxUnfollowAmonut: number;
  // You select whether the list will be the exclude list or include list. If its exclude everyone will be unfollowed except those on the list.
  // If it is include, only those on the list will be unfollowed.
  mode: UnfollowMode;
  // List of users, whether they are excluded or included depend on the unfollow mode.
  list?: Set<string>;
};
