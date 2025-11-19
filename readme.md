# FollowAutomationInstagramBot


Automation bot meant to follow suggested instagram accounts based on certain parameters.

## Running/Configuring

#### Setup
1) Create a .env file like the example and fill in the desired username and password
2) Configure index.ts file in the top level folder

### Base Configuration Types
These are base configuration fields and types that will exist in both the follow and unfollow bot.

```ts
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
// Storage location (where you want the cookies and everything else to be stored)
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
 
```

### Follow Bot

#### Configuration Types
Configuration fields and types that exist only specifically for the follow bot.
```ts
interface HotWords {
  // The minimum amount of hotwords  needed to follow someone.
  minMatches: number;
  // The set of hot words e.g new Set(["cool", "rich", "lavish"]);
  words: Set<string>
};

export interface FollowConfig extends BotConfig {
  // Minimum amount of followers an account must have in order for it to be followed
  minUserFollowerAmount: number;
  // Sets the max amount of followers that can be followed in a single cycle. 
  maxFollowsPerRun: number;
  // Optional, if you wish to add hotwords
  hotwords?: HotWords;
  // Optional, precompilde usernames array. If set only the usernames in the array will be followed.
  precompiledUsernames?: string[];
};

```
#### Example in action

```ts
import FollowInstagramBot from "./src/core/follow.js";

async function main(): Promise<void> {

  /*
    When "execute()" is called the bot will run 2 cycles of the core process, per completion the bot will wait 1 minute
    before executing the cycle again.
    The bot will follow only suggested users, with no hotwords configured, it will also only follow users with at least 3 followers.
    Per main core process, the bot will only issue 2 follows before termination/restart.
  */
  
  const bot = new FollowInstagramBot(
    {
      credentials: {
        // Instagram username only! 
        user: "<your-username>",
        // Instagram password
        password: "<your-password>"
      },
      scheduler: {
        // Set how many times the core process is meant to run when calling the "execute()" method
        maxRunsPerExecution: 2,
        // Sets how many minutes of wait time there is between core process cycles when the "execute()" method is called
        minutesBetweenRuns: 1
      },
      storage: {
        cookiePath: "./shared/data/cookies.json",
        lastLoginPath: './shared/data/lastLogged.txt'
      },
      // Minimuim amount of followers a person needs to have in order to be followed by the bot
      minUserFollowerAmount: 3,
      // Max amount of follows that can be issued per core process cycle
      maxFollowsPerRun: 2,
    });

  await bot.execute();
};

main();
 
```

### Unfollow Bot

#### Configuration Types
Configuration fields and types that exist only specifically for the unfollow bot.

```ts
export enum UnfollowMode {
  EXCLUDE,
  INCLUDE
};

export interface UnfollowConfig extends BotConfig {
  // Max amount of accounts that can be unfollowed per execution.
  maxUnfollowAmonut: number;
  // Selects whether the list should be set to exclude users in it, or include users.
  // If on exclude mode, the bot will remove anyone that is not on the list.
  mode: UnfollowMode;
  // List of users, whether they are excluded or included depend on the unfollow mode.
  list?: Set<string>;
};

```

#### Example in action

```ts
import FollowInstagramBot from "./src/core/follow.js";

async function main(): Promise<void> {
  const bot = new UnfollowInstagramBot(
    {
      credentials: {
        // Instagram username only! 
        user: "<your-username>",
        // Instagram password
        password: "<your-password>"
      },
      scheduler: {
        // Set how many times the core process is meant to run when calling the "execute()" method
        maxRunsPerExecution: 2,
        // Sets how many minutes of wait time there is between core process cycles when the "execute()" method is called
        minutesBetweenRuns: 1
      },
     storage: {
        cookiePath: "./shared/data/cookies.json",
        lastLoginPath: './shared/data/lastLogged.txt'
      },

      // Sets the maximum amount of unfollows per process
      maxUnfollowAmonut: 2,
      // Sets the mode to determine what the list should do, in this case there is no list but we should still
      // Set to exclude.
      mode: UnfollowMode.EXCLUDE,
    });

  await bot.execute();
};

main();
 
```
## Docker Setup

```sh
  # Clone repository
  git clone https://github.com/NM711/FollowAutomationInstagramBot.git
  # Change directories into the cloned repository
  cd FollowAutomationInstagramBot
  # Create docker volume (This is where cookies and what not will be stored)
  docker volume create followbot_data
  # Build the docker image
  docker build -t followbot:1.0 .
  # Run the docker build
  docker run -v followbot_data:/usr/src/app/data followbot:1.0
```
