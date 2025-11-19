export interface Credentials {
  // MUST BE A USERNAME
  user: string;
  password: string;
};

export interface ExecutionConfig {
  // The max amount of total executions that should run before rerun.
  maxRunsPerExecution: number;
  // Time that needs to be waited before re executing.
  minutesBetweenRuns: number;
};

export interface Storage {
  cookiePath: string;
  lastLoginPath: string;
};

// Base config every automation bot should have.

export interface BotConfig {
  credentials: Credentials;
  scheduler: ExecutionConfig;
  storage: Storage;
};
