import BaseInstagramBot from "./bibot.js";
import { MaxFollowsReached, UnsatisfieParamsError } from "./error/exceptions.js";
import { timeout } from "../util.js";
import type { Page } from "@playwright/test";
import type { FollowConfig } from "./types/follow.types.js";


/*
  Meant to perform the sole function of following suggest accounts or a list of accounts on Instagram.
*/

class FollowInstagramBot extends BaseInstagramBot<FollowConfig> {
  private followsIssued: number;

  constructor(config: FollowConfig) {
    super(config)
    this.followsIssued = 0;
  };

  /*
    Takes a string, tokenizes it and compares against hotwords.
    If a minimum amopunt of matches is met it will return true.
    NOTE: If not hotword object is added to the config, this method will only return true.

    @param data - String to tokenize
    @return boolean
  */

  private searchHotWords(data: string): boolean {
    if (!this.config.hotwords) {
      console.log("(Warning) No hotwords config object found, not matching data string against anything!");
      return true;
    };

    // tmp set that holds the matching words.
    const tmpSet = new Set();

    const tokens = data.split(" ");

    for (const token of tokens) {

      if (this.config.hotwords.words.has(token)) {
        tmpSet.add(token);
      };
    };


    if (tmpSet.size >= this.config.hotwords.minMatches) {
      console.log(`(Info) Matched a total of "${tmpSet.size}" hotwords!`);
      return true;
    };

    return false;
  };

  /*
    Goes to user profile and follows if parameters are satisfied..
  */

  private async followUser(altPage: Page, url: string): Promise<void> {

    if (this.followsIssued >= this.config.maxFollowsPerRun) {
      const tmpIssued = this.followsIssued;
      this.followsIssued = 0;
      throw new MaxFollowsReached(tmpIssued, this.config.maxFollowsPerRun);
    };

    console.log(`(Info) Visiting suggested account at "${url}" in alt page!`);

    await altPage.goto(url);

    // Parse bio and compare to hot words.
    const followersStr = await altPage.locator("ul.x78zum5.x1q0g3np.xieb3on > li:nth-child(2) span > span").first().getAttribute("title");


    if (!followersStr) {
      throw new UnsatisfieParamsError(`Could not retrieve follower count for suggested account`);
    }

    const accountUsername: string = await altPage.locator("h2").first().innerText();
    let accountDescription: string = "";
    const accountFollowers: number = parseInt(followersStr.replaceAll(",", ""));

    if (accountFollowers < this.config.minUserFollowerAmount) {
      throw new UnsatisfieParamsError(`Suggested account "${accountUsername}", does not meet minimum follower requirement of "${this.config.minUserFollowerAmount}", has "${accountFollowers}"`);
    };

    console.log(`(Info) Parsing description of suggested account "${accountUsername}", with follower count of "${accountFollowers}"!`);

    if (await altPage.locator('div[role="button"] > span').count() > 0) {
      accountDescription = await altPage.locator('div[role="button"] > span').first().innerText();;
      console.log("(Info) Description was found for suggested account!");
    }


    // Process hotwords, if hotwords object is not added to config it just returns true.

    const isMatch = this.searchHotWords(accountDescription);


    if (!isMatch) {
      throw new UnsatisfieParamsError(`Suggested account did not meet minimum amount of hot words in its description`);
    };


    // Click follow
    const followBtnLocator = altPage.locator("button").first();
    const followBtnInnerTxt = await followBtnLocator.innerText();

    if (followBtnInnerTxt.toLowerCase() !== "follow" && followBtnInnerTxt.toLowerCase() !== "follow back") {
      throw new UnsatisfieParamsError("Could not find follow button")
    };

    console.log("(Info) Issuing click to follow suggested account...");
    await followBtnLocator.click();
    console.log("(Success) Suggested account has been followed!");
    this.followsIssued += 1;
  };

  /*
    Follows users from a precompiled list of usernames.
  
    @param altPage - This is an alternate page that will be used strictly for searching for users and parsing their bios.
    @param usernames - The list of usernames to specifically follow if constraints are satisfied.
  */

  private async followPrecompiled(altPage: Page, usernames: string[]) {
    for (const username of usernames) {
      try {
        await timeout(800);
        const userUrl = `https://instagram.com/${username}`
        await this.followUser(altPage, userUrl);
      } catch (error) {
        if (error instanceof MaxFollowsReached) {
          console.error(`(Warning) ${error.message}`);
          return;
        } else if (error instanceof Error) {
          console.error(`(Warning) ${error.message}! Skipping...`)
        };
      };
    };
  };

  /*
    Navigates to suggested followers route, and begins the execution of bio parsing/follow for suggested accounts.

    @param mainPage - This will be the page we use throughout execution, the main page.
    @param altPage - This is an alternate page that will be used strictly for searching for users and parsing their bios.
  */


  private async followSuggested(mainPage: Page, altPage: Page): Promise<void> {
    try {

      const suggestFollowersUrl = "https://www.instagram.com/explore/people/";

      if (mainPage.url() !== suggestFollowersUrl) {
        await mainPage.goto(suggestFollowersUrl);
        console.log(`(Info) Navigating to suggested followers page at "${suggestFollowersUrl}"`);
      } else {
        console.log(`(Info) Suggested followers page reloaded.`);
        await mainPage.reload();
      }

      // First we collect every link in the suggested followers section. This is all under a <main> tag (makes it easier for me)
      // Then we search each person up, and determine whether we follow them or not
      // After that we simply refresh the suggested followers page and keep doing the same until no other link tags are collect
      // Meaning until there is no more suggested followers.


      // ### 
      await timeout(3000);
      // Now collect all the anchors under main
      const anchors = await mainPage.locator("main a:nth-child(2)").all();
      if (anchors.length <= 0) {
        console.error(`(Info) All suggested followers have been processed, try again later!`);
        return;
      };

      for (const anchor of anchors) {
        try {
          // Add a timeout so its less blatant that im a bot.
          await timeout(800);

          const href = await anchor.getAttribute("href");


          if (!href) {
            console.error(`(Warning) Extracted anchor from suggest followers list DOES NOT have an "href" attribute! Skipping...`);
            continue;
          };

          const userUrl = `https://instagram.com${href}`;
          await this.followUser(altPage, userUrl);
        } catch (error) {
          if (error instanceof MaxFollowsReached) {
            console.error(`(Warning) ${error.message}`);
            return;
          } if (error instanceof Error) {
            console.error(`(Warning) ${error.message}! Skipping...`)
          };
        };
      };
      // ill just make a recursive call cos i feel its more readable
      await this.followSuggested(mainPage, altPage);
    } catch (error) {
      console.error("(Error) Something occurred during suggested follower execution flow!");
      if (error instanceof Error) {
        console.error(`(Error) ${error.message}`)
      }
    };
  };

  public async execute(): Promise<void> {
    let totalRuns = 0;

    const waitTime = this.config.scheduler.minutesBetweenRuns * 60 * 1000;

    while (totalRuns < this.config.scheduler.maxRunsPerExecution) {
      try {
        const { browser, ctx, page, altPage } = await this.setup();

        if (!this.config.precompiledUsernames) {
          await this.followSuggested(page, altPage);
        } else {
          await this.followPrecompiled(altPage, this.config.precompiledUsernames);
        };

        await page.close();
        await altPage.close();
        await ctx.close();
        await browser.close();
        console.log("(Info) Follow automation execution complete, terminating program...");
        totalRuns += 1;


        if (totalRuns < this.config.scheduler.maxRunsPerExecution) {
          console.log(`(Info) Max run amount met, waiting "${this.config.scheduler.minutesBetweenRuns}"!`);
          await timeout(waitTime);
        };


      } catch (error) {
        console.error("(Error) Something occurred when running follow automation!")

        if (error instanceof Error) {
          console.error(`(Error) ${error.message}`);
          break;
        };
      };
    };

    console.log(`(Info) Completed a total of "${totalRuns}" out of "${this.config.scheduler.maxRunsPerExecution}" cycles!`);
  };
};

export default FollowInstagramBot;
