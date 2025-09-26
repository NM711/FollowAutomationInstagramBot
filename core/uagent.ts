import fs from "node:fs";

interface UserAgents {
  data: {
    device: string;
    useragent: string;
  }[]
};

class UserAgentRandomizer {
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
    const agents = this.readFile("./data/agents.json");

    if (!agents) {
      console.error(`(Warning) Could not retrieve user agent source, falling back to hardcoded agent`);


      return fallback;
    };


    const randomIndex = Math.floor(Math.random() * agents.data.length);

    if (!agents.data[randomIndex]) {
      console.error("(Error) Failed to randomize user agent, falling back to hardcoded agent!");
      return fallback;
    };


    const agent = agents.data[randomIndex].useragent;

    console.log(`(Success) Selected agent "${agent}."`);

    return agent;
  };
};

export default UserAgentRandomizer;
