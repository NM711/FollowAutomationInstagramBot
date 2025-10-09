import fs from "node:fs";

/*
  Parses line seperated usernames from a text file.
*/

export function parseUsernames(path: string): string[] {
  try {
    const data = fs.readFileSync(path, { encoding: "utf-8" });
    return data.split("\n").filter(x => x.trim() !== "");
  } catch (error) {
    console.error(`(Error) Failed to parse username text file!`);
    throw error;
  };
};

/*
  Stalls until the promise is resolved, in this case until after the setTimeout callback is ran.
  Mainly used as a helper to slow down the page navigations.
*/
export function timeout(ms: number) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(null), ms);
  });
};

