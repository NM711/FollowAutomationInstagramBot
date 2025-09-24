import { chromium } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";

interface Credentials {
  email: string;
  password: string;
};

interface BotConfig {
  credentials: Credentials;
  minFollowerAmount: number;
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

      const initialUrl = page.url();

      const emailInput = page.locator(`input[name="username"]`);
      const passwordInput = page.locator(`input[name="password"]`);
      await emailInput.fill(this.config.credentials.email);
      await passwordInput.fill(this.config.credentials.password);

      // Something very important to note here is that the button will always be disabled unless the validation of each input above is met.
      // So unless proper credentials are provided this will not run, it will throw.
      const submitCredentialsBtn = page.locator(`button[type="submit"]`);
      await submitCredentialsBtn.click();
      console.log("Login input fields filled, and sign in submission button clicked!");

      // Waits for net requests/responses to load fully before proceeding.
      await page.waitForLoadState('networkidle');

      console.log("Current url: " + page.url());



      // If url remains the same, we know that the login failed.
      if (page.url() === initialUrl) {
        throw new Error("Incorrect credentials!");
      };


    } catch (error) {
      console.error(`(Error) Failed to sign into instagram account! Terminating as no other action can follow...`);
      if (error instanceof Error) {
        console.error(`(Error) ${error.message}`);
      };

      // If login fails, there is literally nothing we can do, so we trigger a system exit.
      process.exit(1);
    };
  };

  public async execute(): Promise<void> {
    try {
      const browser: Browser = await chromium.launch({ headless: true });
      const page: Page = await browser.newPage();
      await page.goto("https://www.instagram.com");
      await this.login(page);
    } catch (error) {
      console.error("(Error) Something occurred when running automation!")
      if (error instanceof Error) {
        console.error(`(Error) ${error.message}`);
      };
    }
  };
};

export default SuggestedFollowerAutomation;
