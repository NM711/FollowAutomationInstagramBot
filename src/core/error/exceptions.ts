export class UnsatisfieParamsError extends Error {
  constructor(message: string) {
    super(message)
  }
};

export class AuthError extends Error {
  constructor(username: string) {
    super(`Account sign in failed for user "${username}"`)
  }
};

export class NoCookiesFound extends Error {

};

export class MaxActionsReached extends Error {
  constructor(action: "follows" | "unfollows", total: number, max: number) {
    super(`Issued "${total}" out of a maximum of "${max}" ${action}!`);
  }
};
