export class UnsatisfieParamsError extends Error {
  constructor(message: string) {
    super(message)
  }
};

export class MaxActionsReached extends Error {
  constructor(action: "follows" | "unfollows", total: number, max: number) {
    super(`Issued "${total}" out of a maximum of "${max}" ${action}!`);
  }
};
