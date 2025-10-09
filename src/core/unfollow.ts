import BaseInstagramBot from "./bibot.js";
import { timeout } from "../util/util.js";
import { UnfollowMode, type UnfollowConfig } from "./types/unfollow.types.js";
import { MaxActionsReached } from "./error/exceptions.js";
import type { Page } from "@playwright/test";

/*
  Will consider coupling into the follow class later on if the logic is similar. But in order to avoid messes with abstraction
  Ill just keep it as a seperate class for now
*/

class UnfollowInstagramBot extends BaseInstagramBot<UnfollowConfig> {
  private unfollowsIssued: number;

  constructor(config: UnfollowConfig) {
    super(config)
    this.unfollowsIssued = 0;
  }

  private async unfollowUser(altPage: Page, url: string) {
    if (this.unfollowsIssued >= this.config.maxUnfollowAmonut) {
      const tmpIssued = this.unfollowsIssued;
      this.unfollowsIssued = 0;
      throw new MaxActionsReached("unfollows", tmpIssued, this.config.maxUnfollowAmonut);
    };

    console.log(`(Info) Visiting account at "${url}" in alt page!`);
    await altPage.goto(url);
    await timeout(this.random(1200, 3000));
    const followingBtn = altPage.locator("main button").first();
    await followingBtn.click();
    await timeout(this.random(1000, 4000));

    const buttons = await altPage.locator('div[role="button"]').all();


    const unfollowBtn = buttons[buttons.length - 1];

    if (!unfollowBtn) {
      throw new Error("Could not find last element of div[role=button] array list!");
    };


    // Verify its actually unfollow tho
    const btnInnerTxt = await unfollowBtn.innerText();
    if (btnInnerTxt !== "Unfollow") {
      throw new Error(`Aquired button is NOT that of Unfollow! InnerText = "${btnInnerTxt}"`);
    }

    await unfollowBtn.click();
    console.log("(Info) Unfollow issued!");

    // Verify success by getting response from grapql endpoint

    // TODO DO THE SAME FOR WHEN YOU FOLLOW SOMEONE, AS ITS MORE RELIABLE.
    // TODO DO THE SAME FOR WHEN YOU FOLLOW SOMEONE, AS ITS MORE RELIABLE.
    // TODO DO THE SAME FOR WHEN YOU FOLLOW SOMEONE, AS ITS MORE RELIABLE.
    // !IMPORTANT! Multiple graphql calls on the page (which shouldnttt happen), could make this fail.

    const response = await altPage.waitForResponse(
      (resp) => {
        if (!resp.url().includes('/graphql/query')) return false;

        const postData = resp.request().postData();
        // Check if this is the destroy_friendship mutation
        return postData !== null && postData.includes('xdt_destroy_friendship');
      },
      { timeout: 15000 }
    );
    const body = await response.json();

    if (body.status !== "ok") {
      throw new Error("Failed to follow user, endpoint returned non ok status");
    };

    this.unfollowsIssued += 1;
  };

  private async attempts(max: number, cb: () => Promise<void>) {
    let attempts = 0;
    while (attempts < max) {
      try {
        await cb();
        return;
      } catch (e) {
        await cb();
      } finally {
        attempts += 1;
      }
    }

    console.error("(Error) Failed attempts in attempt helpers callback!");
  }

  /*
     Unfollows everyone except the users that appear in the config list.
   */

  private async unfollowExclude(mainPage: Page, altPage: Page) {
    try {
      await this.navigateOrReload(mainPage, `https://www.instagram.com/${this.config.credentials.user}`, "profile");
      mainPage.on('console', msg => {
        console.log(`PAGE CONSOLE [${msg.type()}]: ${msg.text()}`);
      });

      const followingBtn = mainPage.locator('a[href*="/following/"]').first();
      await followingBtn.waitFor({ state: 'visible', timeout: 15000 });

      await this.attempts(3, async () => {
        await followingBtn.click({ force: true, delay: this.random(300, 2500) });
        await mainPage.waitForURL(`https://www.instagram.com/${this.config.credentials.user}/following`)
      });

      const followingAnchorsList = await mainPage.locator('div[role="dialog"] a.notranslate').all();

      for (const anchor of followingAnchorsList) {
        try {
          await timeout(this.random(800, 4000));
          const href = await anchor.getAttribute("href");
          const username = await anchor.innerText();

          if (this.config.list && this.config.list.has(username)) {
            console.error(`(Warning) User "${username}" has been found in the exclude list! Skipping...`);
            continue;
          };

          if (!href) {
            console.error(`(Warning) Extracted anchor from followed accounts list DOES NOT have an "href" attribute! Skipping...`);
            continue;
          };
          console.log(`(Info) Travelling to user "${username}"`);
          await this.unfollowUser(altPage, `https://instagram.com${href}`);
        } catch (error) {
          if (error instanceof MaxActionsReached) {
            console.error(`(Warning) ${error.message}`);
            return;
          } else if (error instanceof Error) {
            console.error(`(Warning) ${error.message}! Skipping...`)
          };
        };
      };

      await this.unfollowExclude(mainPage, altPage);

    } catch (error) {
      console.error(`(Error) Something occurred within the unfollow exclude execution flow`);
      if (error instanceof Error) {
        console.error(`(Error) ${error.message}`);
      };
    };
  };

  /*
    Unfollows every user that appears on the config list
  */

  private async unfollowInclude(page: Page) {
    if (!this.config.list) {
      console.error("(Error) Could not run unfollow include execution flow because no list with included usernames was provided!");
      return;
    };

    try {
      for (const username of this.config.list) {
        try {
          console.log(`(Info) Travelling to user "${username}"`);
          await this.unfollowUser(page, `https://instagram.com/${username}`);
        } catch (error) {
          if (error instanceof MaxActionsReached) {
            console.error(`(Warning) ${error.message}`);
            return;
          } else if (error instanceof Error) {
            console.error(`(Warning) ${error.message}! Skipping...`)
          };
        };
      };
    } catch (error) {
      console.error(`(Error) Something occurred within the unfollow include execution flow`);
      if (error instanceof Error) {
        console.error(`(Error) ${error.message}`);
      };
    };
  };

  public async execute(): Promise<void> {
    await this.scheduler("unfollow", async () => {
      const { browser, ctx, page, altPage } = await this.setup();

      if (this.config.mode === UnfollowMode.INCLUDE) {
        await this.unfollowInclude(page);
      } else {
        await this.unfollowExclude(page, altPage);
      };

      await page.close();
      await altPage.close();
      await ctx.close();
      await browser.close();
    });
  };
};

export default UnfollowInstagramBot;
