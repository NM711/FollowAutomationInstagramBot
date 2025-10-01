export class UnsatisfieParamsError extends Error {
  constructor(message: string) {
    super(message)
  }
};

export class MaxFollowsReached extends Error {
  constructor(total: number, max: number) {
    super(`Issued "${total}" out of a maximum of "${max}" follows!`);
  }
};
