import BaseInstagramBot from "./bibot.js";
import { timeout } from "../util.js";
import { UnfollowMode, type UnfollowConfig } from "./types/unfollow.types.js";
import type { Page } from "@playwright/test";

class UnfollowInstagramBot extends BaseInstagramBot<UnfollowConfig> {

  // Im gonna keep the same workflow that appears in follow. Only a little bit different. Then ill see if i can incorporate some of the logic
  // Into the base class, since the functionality is so similar.
  // private async unfollowExclude(page: Page) {
  //   await page.goto("");
  //   await timeout(3000);

  //   const followedAccountUsernames = page.locator("main a:nth-child(1) span").allInnerTexts();
  //   for (const accountDiv of await followedAccountDivs.all()) {
  //     const username = await accountDiv.
  //   };
  // };


  private async unfollowInclude() {

  };

  public async execute(): Promise<void> {
    await this.scheduler("unfollow", async () => {
      const { browser, ctx, page, altPage } = await this.setup();

      if (this.config.mode === UnfollowMode.INCLUDE) {

      } else {

      };


      await page.close();
      await altPage.close();
      await ctx.close();
      await browser.close();
    })
  };
};


export default UnfollowInstagramBot;
