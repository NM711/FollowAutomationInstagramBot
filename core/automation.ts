import { chromium } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";
import UserAgentRandomizer from "./uagent.js";

interface Credentials {
  user: string;
  password: string;
};

interface HotWords {
  // The minimum amount of hotwords  needed to follow someone.
  minMatches: number;
  words: Set<string>
};

interface BotConfig {
  credentials: Credentials;
  minFollowerAmount: number;
  hotwords?: HotWords;
};

/*
  Instagram automation, meant to perform the sole function of following suggest accounts.
*/

class SuggestedFollowerAutomation {
  private config: BotConfig;
  constructor(config: BotConfig) {
    this.config = config;
  };

  /* 
    Logs into instagram with provided credentials.
  */

  private async login(page: Page): Promise<void> {
    try {
      const userInput = page.locator(`input[name="username"]`);
      const passwordInput = page.locator(`input[name="password"]`);
      await userInput.fill(this.config.credentials.user);
      await passwordInput.fill(this.config.credentials.password);

      // Something very important to note here is that the button will always be disabled unless the validation of each input above is met.
      // So unless proper credentials are provided this will not run, it will throw.
      const submitCredentialsBtn = page.locator(`button[type="submit"]`);
      await submitCredentialsBtn.click();
      console.log("(Info) Login input fields filled, and sign in submission button clicked!");

      // Wait for response from https://www.instagram.com/api/v1/web/accounts/login/ajax/
      // After that, check if authenthicated field = true

      const response = await page.waitForResponse("https://www.instagram.com/api/v1/web/accounts/login/ajax/", { timeout: 15000 });

      const body = await response.json();


      if (!("authenticated" in body)) {
        throw new Error(`When attempting to log in, unexpected response from endpoint followed! Expected "authenticated" field, but none was returned!`);
      };

      const isAuthenticated: boolean = body.authenticated;


      if (!isAuthenticated) {
        throw new Error("Incorrect credentials!");
      };

      console.log("(Success) Signed into account!");
    } catch (error) {
      console.error(`(Error) Failed to sign into instagram account! Terminating as no other action can follow...`);
      if (error instanceof Error) {
        console.error(`(Error) ${error.message}`);
      };

      // If login fails, there is literally nothing we can do, so we trigger a system exit.
      process.exit(1);
    };
  };


  /*
    Stalls until the promise is resolved, in this case until after the setTimeout callback is ran.u
    Mainly used as a helper to slow down the page navigations.
  */
  private timeout(ms: number) {
    return new Promise((resolve) => {
      setTimeout(() => resolve(null), ms);
    });
  }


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
      await this.timeout(3000);
      // Now collect all the anchors under main
      const anchors = await mainPage.locator("main a:nth-child(2)").all();
      if (anchors.length <= 0) {
        console.error(`(Info) All suggested followers have been processed, try again later!`);
        await mainPage.close();
        await altPage.close();
        return;
      };

      for (const anchor of anchors) {
        // Add a timeout so its less blatant that im a bot.
        await this.timeout(800);

        const href = await anchor.getAttribute("href");


        if (!href) {
          console.error(`(Warning) Extracted anchor from suggest followers list DOES NOT have an "href" attribute! Skipping...`);
          continue;
        };


        const altPageUrl = `https://instagram.com${href}`;


        console.log(`(Info) Visiting suggested account at "${altPageUrl}" in alt page!`);

        await altPage.goto(altPageUrl);

        // Parse bio and compare to hot words.
        const followersStr = await altPage.locator("ul.x78zum5.x1q0g3np.xieb3on > li:nth-child(2) span > span").first().getAttribute("title");


        if (!followersStr) {
          console.error(`(Warning) Could not retrieve follower count for suggested account! Skipping...`);
          continue;
        }

        const accountUsername: string = await altPage.locator("h2").first().innerText();
        let accountDescription: string = "";
        const accountFollowers: number = parseInt(followersStr.replaceAll(",", ""));

        if (accountFollowers < this.config.minFollowerAmount) {
          console.error(`(Warning) Suggested account "${accountUsername}", does not meet minimum follower requirement of "${this.config.minFollowerAmount}", has "${accountFollowers}"! Skipping...`);
          continue;
        };

        console.log(`(Info) Parsing description of suggested account "${accountUsername}", with follower count of "${accountFollowers}"!`);

        if (await altPage.locator('div[role="button"] > span').count() > 0) {
          accountDescription = await altPage.locator('div[role="button"] > span').first().innerText();;
          console.log("(Info) Description was found for suggested account!");
        }


        // Process hotwords, if hotwords object is not added to config it just returns true.

        const isMatch = this.searchHotWords(accountDescription);


        if (!isMatch) {
          console.error(`(Warning) Suggested account did not meet minimum amount of hot words in its description! Skipping...`);
          continue;
        };


        // Click follow
        const followBtnLocator = altPage.locator("button").first();

        if (await followBtnLocator.innerText() !== "Follow") {
          console.error("(Warning) Could not find follow button! Skipping...");
          continue;
        };

        console.log("(Info) Issuing click to follow suggested account...");
        await followBtnLocator.click();

        console.log("(Success) Suggested account has been followed!");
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

  // Consider adding a CLI interface in order to run the bot dynamically when needed.


  public async execute(): Promise<void> {
    try {
      const randomizer = new UserAgentRandomizer();

      const browser: Browser = await chromium.launch({ headless: true });
      const ctx = await browser.newContext({ userAgent: randomizer.randomize() })
      const page: Page = await ctx.newPage();
      await page.goto("https://www.instagram.com");
      await this.login(page);
      await this.followSuggested(page, await ctx.newPage());
      await ctx.close();
      await browser.close();
      console.log("(Info) Execution complete, terminating program...");
    } catch (error) {
      console.error("(Error) Something occurred when running automation!")
      if (error instanceof Error) {
        console.error(`(Error) ${error.message}`);
      };
    }
  };
};

export default SuggestedFollowerAutomation;
