// import BaseInstagramBot from "./bibot.js";

// class UnfollowInstagramBot extends BaseInstagramBot {
//   public async execute(): Promise<void> {
//     try {
//       const { browser, ctx, page, altPage } = await this.setup();
//       // if (!this.config.precompiledUsernames) {
//       //   await this.followSuggested(page, altPage);
//       // } else {
//       //   await this.followPrecompiled(altPage, this.config.precompiledUsernames);
//       // };

//       await page.close();
//       await altPage.close();
//       await ctx.close();
//       await browser.close();
//       console.log("(Info) Follow automation execution complete, terminating program...");
//     } catch (error) {
//       console.error("(Error) Something occurred when running follow automation!")
//       if (error instanceof Error) {
//         console.error(`(Error) ${error.message}`);
//       };
//     }
//   };
// };


// export default UnfollowInstagramBot;
