import fs from "node:fs";
import { chromium } from "@playwright/test";
import { timeout } from "../util/util.js";
import { AuthError } from "./error/exceptions.js";
import type { Browser, BrowserContext, Page } from "@playwright/test";
import type { BotConfig } from "./types/bot.types.js";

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
      await timeout(this.random(1000, 3000));

      console.log(`(Info) Navigating to "${label}" page at "${targetUrl}"`);
    } else {
      console.log(`(Info) "${label}" page at "${targetUrl}" reloaded.`);
      await page.reload();
    }
  };

  /* 
    Logs into instagram with provided credentials.
  */

  private async login(page: Page): Promise<void> {
    try {
      await this.navigateOrReload(page, "https://www.instagram.com", "auth");
      await timeout(this.random(3000, 6000));
      const userInput = page.locator(`input[name="username"]`);
      const passwordInput = page.locator(`input[name="password"]`);
      await userInput.waitFor({ state: "visible" });
      await passwordInput.waitFor({ state: "visible" });

      await userInput.fill(this.config.credentials.user);
      await passwordInput.fill(this.config.credentials.password);

      // Something very important to note here is that the button will always be disabled unless the validation of each input above is met.
      // So unless proper credentials are provided this will not run, it will throw.
      const submitCredentialsBtn = page.locator(`button[type="submit"]`);

      // Monitor response from https://www.instagram.com/api/v1/web/accounts/login/ajax/ .
      // After that, check if authenthicated field = true
      const [response] = await Promise.all([
        page.waitForResponse("https://www.instagram.com/api/v1/web/accounts/login/ajax/", { timeout: 25000 }),
        submitCredentialsBtn.click()
      ])

      console.log("(Info) Login input fields filled, and sign in submission button clicked!");

      var body = await response.json();

      function sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
      }

      if (body.message === 'checkpoint_required') {
        console.log(
          "Please change browser setting \"headless\" to \"false\" in bibot.ts and login again to pass checkpoint"
        )
        console.log("Please stop script and try again after loggin in")
        await sleep(1000 * 60 * 10);
        throw new Error("Verification time out")
      }
      else if (!("authenticated" in body)) {
        console.log(body)
        throw new Error(`When attempting to log in, unexpected response from endpoint followed! Expected "authenticated" field, but none was returned!`);
      };

      const isAuthenticated: boolean = body.authenticated;


      if (!isAuthenticated) {
        throw new Error("Incorrect credentials!");
      };

      console.log("(Success) Signed into account!");

    } catch (error) {
      if (error instanceof Error) {
        console.error(`(Error) ${error.message}`);
      };

      throw new AuthError(this.config.credentials.user);
    };
  };

  protected async setup() {
    // NOTE consider moving browser and ctx at the top level, so we can come up with some useful helpers.

    let browser: Browser | null = null;
    let ctx: BrowserContext | null = null;

    try {
      browser = await chromium.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
          '--disable-background-timer-throttling',
          '--disable-backgrounding-occluded-windows',
          '--disable-renderer-backgrounding',
          '--disable-features=TranslateUI',
          '--disable-ipc-flooding-protection',
          '--disable-web-security',
          '--disable-features=VizDisplayCompositor',
          '--user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        ]
      });

      ctx = await browser.newContext({
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        viewport: { width: 1280, height: 720 },
        locale: 'en-US',
        timezoneId: 'America/Los_Angeles', // Match your actual timezone
        // More realistic browser properties
        colorScheme: 'light',
        permissions: ['geolocation'],
        extraHTTPHeaders: {
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'DNT': '1',
          'Connection': 'keep-alive'
        }
      });
      // Add stealth scripts
      await ctx.addInitScript(`
        Object.defineProperty(navigator, 'webdriver', {
          get: () => undefined,
        });
        
        Object.defineProperty(navigator, 'plugins', {
          get: () => [1, 2, 3, 4, 5],
        });
        
        Object.defineProperty(navigator, 'languages', {
          get: () => ['en-US', 'en'],
        });
        
        const originalQuery = window.navigator.permissions.query;
        window.navigator.permissions.query = (parameters) => (
          parameters.name === 'notifications' ?
            Promise.resolve({ state: 'default' }) :
            originalQuery(parameters)
        );
        
        Object.defineProperty(window, 'chrome', {
          writable: true,
          enumerable: true,
          configurable: false,
          value: {
            runtime: {}
          }
        });
        
        const getParameter = WebGLRenderingContext.getParameter;
        WebGLRenderingContext.prototype.getParameter = function(parameter) {
          if (parameter === 37445) {
            return 'Intel Inc.';
          }
          if (parameter === 37446) {
            return 'Intel Iris OpenGL Engine';
          }
          return getParameter(parameter);
      };
    `);

      // Block unnecessary requests to improve performance and reduce detection
      await ctx.route('**/*', (route) => {
        const url = route.request().url();
        const resourceType = route.request().resourceType();

        if (resourceType === 'image' && (
          url.includes('ads') ||
          url.includes('analytics') ||
          url.includes('tracking') ||
          url.includes('doubleclick') ||
          url.includes('googletagmanager')
        )) {
          route.abort();
        } else {
          route.continue();
        }
      });

      console.log("(Info) Attempting to load cookies...");
      const isLoaded = await this.loadCookies(ctx);

      // Create main page for validation/login
      let page: Page = await ctx.newPage();

      if (!isLoaded) {
        console.log("(Info) Performing fresh login...");
        await this.login(page);
        await this.saveCookies(ctx);


        // Close the validation/login page
        await page.close();

        // Create fresh main page for actual work
        page = await ctx.newPage();
      } else {
        await this.validateCookiesInApp(page)
      }


      // Create additional page from the authenticated context
      const altPage: Page = await ctx.newPage();
      console.log("(Info) Browser successfully setup and initialized!");
      return {
        browser,
        ctx,
        page,
        altPage
      };
    } catch (error) {
      // If errors are being triggered here, they are most definitely critical and worthy of an exit.
      if (error instanceof Error) {
        console.error("(Error) Failed to initialize and setup browser!")
        console.error(`(Error) ${error.message}`);
      };


      console.error("Cleaning browser context and browser before exitting!");
      if (ctx) {
        await ctx.close();
      }
      if (browser) {
        await browser.close();
      };
      process.exit(1);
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

  private async saveCookies(ctx: BrowserContext): Promise<void> {
    try {
      // Create data directory if it doesn't exist
      if (!fs.existsSync('./data')) {
        fs.mkdirSync('./data', { recursive: true });
      }

      const cookies = await ctx.cookies();
      fs.writeFileSync('./data/cookies.json', JSON.stringify(cookies, null, 2));
      // Store this in the volume, bc if we switch credentials we need to be able to tell who the last user was.
      // Because their cookie might still exist in volume, so we need to know when to remove it.
      fs.writeFileSync("./data/lastLoggedUser.txt", this.config.credentials.user);
      console.log('(Info) Cookies saved to ./data/cookies.json');
      console.log('(Info) Username of account who these cookies pertain to saved to ./data/lastLoggedUser.txt!');
    } catch (error) {
      console.error("(Error) Failed to save cookies!");
    }
  }



  // Loads cookies into context, returns a loaded flag. But this is just one step of the validation process.

  private async loadCookies(ctx: BrowserContext): Promise<boolean> {
    try {
      // First validate past users.

      if (!fs.existsSync("./data/lastLoggedUser.txt")) {
        console.error("(Warning) No lastLoggedUser.txt file found. Cannot validate cookies!");
        return false;
      };

      const lastUser = fs.readFileSync("./data/lastLoggedUser.txt", "utf-8");
      if (lastUser !== this.config.credentials.user) {
        console.log(`(Warning) Cookie belongs to different user: ${lastUser} vs ${this.config.credentials.user}`);
        return false;
      };

      const cookiesData = fs.readFileSync('./data/cookies.json', 'utf-8');
      const cookies = JSON.parse(cookiesData);
      await ctx.addCookies(cookies);
      console.log('(Info) Cookies loaded from ./data/cookies.json');
      return true;
    } catch (error) {
      console.log('(Warning) No cookies file found or invalid cookies');

      return false;
    }
  }

  private async validateCookiesInApp(page: Page): Promise<boolean> {
    try {
      await page.goto("https://www.instagram.com");
      await timeout(this.random(1000, 2000));
      // Check if we're authenticated by looking for the home feed or checking for specific Instagram elements
      // explore link only appears when logged in
      await page.locator('a[href="/explore/"]').isVisible({ timeout: 5000 });
      console.log("(Info) Cookies are valid, user is authenticated!");
      return true;
    } catch (error) {
      console.log("(Warning) Failed to validate cookies!");

      if (error instanceof Error) {
        console.error(`(Error) ${error.message}`);
      };
      return false;
    }
  }
};


export default BaseInstagramBot;
