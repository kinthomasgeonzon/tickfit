// Generic HTTP error carrying a machine code + status. The global error handler
// serializes any error with { status, code } to the spec §6 shape.
export class ApiError extends Error {
  constructor(
    public readonly code: string,
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
