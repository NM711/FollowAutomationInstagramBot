/*

MAY NOT BE NEEEDED.
SWITCHING USER AGENTS IS MOST LIKELY NOT THE MOVE.
ILL LEAVE THE CODE HERE THOUH JUST IN CASE I NEED IT IN THE FUTURE.
*/

import fs from "node:fs";

interface UserAgents {
  data: {
    device: string;
    useragent: string;
  }[]
};

class UserAgentRandomizer {
  private agents: UserAgents | undefined;

  constructor() {
    this.agents = this.readFile("./data/agents.json");
  }

  private readFile(path: string): UserAgents | undefined {
    try {
      const data = fs.readFileSync(path, { encoding: "utf-8" });
      return JSON.parse(data) as UserAgents;
    } catch (error) {
      console.error(`(Error) Failed to parse user agent file!`);
      if (error instanceof Error) {
        console.error(`(Error) ${error.message}`);
      };
    };
  };

  public randomize(): string {
    const fallback = "Mozilla/5.0 (Linux; U; Linux x86_64; en-US) AppleWebKit/602.17 (KHTML, like Gecko) Chrome/47.0.3477.178 Safari/536";

    if (!this.agents) {
      console.error(`(Warning) Could not retrieve user agent source, falling back to hardcoded agent`);


      return fallback;
    };


    const randomIndex = Math.floor(Math.random() * this.agents.data.length);

    if (!this.agents.data[randomIndex]) {
      console.error("(Error) Failed to randomize user agent, falling back to hardcoded agent!");
      return fallback;
    };


    const agent = this.agents.data[randomIndex].useragent;

    console.log(`(Success) Selected agent "${agent}."`);

    return agent;
  };
};

const userAgentRandomizer = new UserAgentRandomizer();
export default userAgentRandomizer;
