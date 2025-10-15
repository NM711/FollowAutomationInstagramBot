import FollowInstagramBot from "./src/core/follow.js";
import { UnfollowMode } from "./src/core/types/unfollow.types.js";
import UnfollowInstagramBot from "./src/core/unfollow.js";
async function main(): Promise<void> {

  const followBot = new FollowInstagramBot(
    {
      credentials: {
        user: process.env.INSTAGRAM_USER as string,
        password: process.env.INSTAGRAM_PASSWORD as string
      },
      scheduler: {
        maxRunsPerExecution: 6*7,
        minutesBetweenRuns: 60*4
      },
      minUserFollowerAmount: 1,
      maxFollowsPerRun: 10,
    });

  await followBot.execute();



  // const unfollow = new UnfollowInstagramBot({
  //   credentials: {
  //     user: process.env.INSTAGRAM_USER as string,
  //     password: process.env.INSTAGRAM_PASSWORD as string
  //   },
  //   scheduler: {
  //     maxRunsPerExecution: 2,
  //     minutesBetweenRuns: 1
  //   },
  //   maxUnfollowAmonut: 2,
  //   mode: UnfollowMode.EXCLUDE,
  // });

  // await unfollow.execute();
};


main();
