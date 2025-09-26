import SuggestedFollowerAutomation from "./core/automation.js";

async function main(): Promise<void> {
  const bot = new SuggestedFollowerAutomation({
    credentials: {
      user: process.env.INSTAGRAM_USER as string,
      password: process.env.INSTAGRAM_PASSWORD as string
    },
    minFollowerAmount: 500,
  });

  await bot.execute();
};


main();
