import userAgentRandomizer from "./uagent.js";
import { chromium } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";
import type { BotConfig } from "./types/bot.types.js";
import { timeout } from "../util.js";

class BaseInstagramBot<T extends BotConfig> {
  protected config: T

  constructor(config: T) {
    this.config = config;
  };


  protected random(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /*
    Navigates or reloads page if already on it.

    @param page - Page to reload or to goto
    @param targetUrl - URL we want to apply on the page
    @param label - String that identifies some characteristic about the page e.g "suggested", "followers", "following", etc
  */

  protected async navigateOrReload(page: Page, targetUrl: string, label: string) {
    if (page.url() !== targetUrl) {
      await page.goto(targetUrl);
      console.log(`(Info) Navigating to "${label}" page at "${targetUrl}"`);
    } else {
      console.log(`(Info) "${label}" page at "${targetUrl}" reloaded.`);
      await page.reload();
    }
  };

  /* 
    Logs into instagram with provided credentials.
  */

  protected async login(page: Page): Promise<void> {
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

  protected async setup() {
    const browser: Browser = await chromium.launch({
      headless: true,
      args: [
        '--disable-blink-features=AutomationControlled', // Hide automation
        '--disable-dev-shm-usage',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-web-security',
        '--disable-features=IsolateOrigins,site-per-process',
        '--lang=en-US,en',
      ]
    });
    const ctx = await browser.newContext({
      userAgent: userAgentRandomizer.randomize(),
      viewport: { width: 1280, height: 720 },
      locale: 'en-US',
      timezoneId: 'America/Los_Angeles', // Match your actual timezone
      deviceScaleFactor: 1,
      hasTouch: false,
      isMobile: false,

      // More realistic browser properties
      colorScheme: 'light',

      extraHTTPHeaders: {
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        'Cache-Control': 'max-age=0',
      }
    });

    const page: Page = await ctx.newPage();

    const altPage: Page = await ctx.newPage();
    await page.goto("https://www.instagram.com", {
      waitUntil: "networkidle"
    });
    await this.login(page);

    return {
      browser,
      ctx,
      page,
      altPage
    };
  };

  protected async scheduler(label: string, cb: () => Promise<void>) {
    console.log(`Initializing scheduler for "${label}" bot...`)
    let totalRuns = 0;

    const waitTime = this.config.scheduler.minutesBetweenRuns * 60 * 1000;

    while (totalRuns < this.config.scheduler.maxRunsPerExecution) {
      try {
        await cb();
        console.log(`(Info) Execution cycle complete for "${label}" bot...`);
        totalRuns += 1;
        if (totalRuns < this.config.scheduler.maxRunsPerExecution) {
          console.log(`(Info) Max run amount met, waiting "${this.config.scheduler.minutesBetweenRuns} min/s"!`);
          await timeout(waitTime);
        };


      } catch (error) {
        console.error(`(Error) Something occurred when running "${label}" bot!`)

        if (error instanceof Error) {
          console.error(`(Error) ${error.message}`);
          break;
        };
      };

    };

    console.log(`(Info) Completed a total of "${totalRuns}" out of "${this.config.scheduler.maxRunsPerExecution}" cycles!`);
  };
};


export default BaseInstagramBot;
