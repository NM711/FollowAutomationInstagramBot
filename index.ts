import FollowInstagramBot from "./src/core/follow.js";
import { UnfollowMode } from "./src/core/types/unfollow.types.js";
import UnfollowInstagramBot from "./src/core/unfollow.js";
// import { parseUsernames } from "./src/util.js";
async function main(): Promise<void> {
  // const usernames = parseUsernames("./data/usernames.txt");

  const followBot = new FollowInstagramBot(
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

  // await followBot.execute();


  // const unfollowBot = new UnfollowInstagramBot({
  //   credentials: {
  //     user: process.env.INSTAGRAM_USER as string,
  //     password: process.env.INSTAGRAM_PASSWORD as string
  //   },
  //   scheduler: {
  //     maxRunsPerExecution: 2,
  //     minutesBetweenRuns: 1
  //   },
  //   mode: UnfollowMode.EXCLUDE,
  //   maxUnfollowAmonut: 5
  // });


  // await unfollowBot.execute();
  await followBot.execute()
};


main();
