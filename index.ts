import FollowInstagramBot from "./src/core/follow.js";
// import { parseUsernames } from "./src/util.js";
async function main(): Promise<void> {
  // const usernames = parseUsernames("./data/usernames.txt");

  const bot = new FollowInstagramBot(
    {
      credentials: {
        user: process.env.INSTAGRAM_USER as string,
        password: process.env.INSTAGRAM_PASSWORD as string
      },
      scheduler: {
        maxRunsPerExecution: 2,
        minutesBetweenRuns: 1
      },
      minUserFollowerAmount: 3,
      maxFollowsPerRun: 2,
      // precompiledUsernames: usernames
    });

  await bot.execute();
};


main();
