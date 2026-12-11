export class ApiError extends Error {
  readonly status: number;
  readonly requestId: string | null;
  readonly expired: boolean;

  constructor(status: number, message: string, requestId: string | null, expired = false) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.requestId = requestId;
    this.expired = expired;
  }
}
