import FollowInstagramBot from "./src/core/follow.js";

// Example
async function main(): Promise<void> {

  const followBot = new FollowInstagramBot(
    {
      credentials: {
        user: process.env.INSTAGRAM_USER as string,
        password: process.env.INSTAGRAM_PASSWORD as string
      },
      scheduler: {
        maxRunsPerExecution: 6 * 7,
        minutesBetweenRuns: 60 * 4
      },
      storage: {
        cookiePath: "./shared/data/cookies.json",
        lastLoginPath: './shared/data/lastLogged.txt'
      },
      minUserFollowerAmount: 1,
      maxFollowsPerRun: 10,
    });

  await followBot.execute();
};


main();
