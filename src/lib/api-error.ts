export class ApiError extends Error {
  code: string;
  status: number;
  details?: unknown;
  cause?: unknown;

  constructor(
    message: string,
    code = "API_ERROR",
    status = 500,
    details?: unknown,
    cause?: unknown
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
    if (cause !== undefined) {
      this.cause = cause;
    }
  }
}
