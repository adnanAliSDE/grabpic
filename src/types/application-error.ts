export type ApplicationErrorCode =
  | "unauthenticated"
  | "invalid_name"
  | "invalid_access_mode"
  | "invalid_join_code"
  | "email_not_allowed"
  | "not_event_member"
  | "not_event_host"
  | "invalid_sha256"
  | "invalid_embedding_dimension"
  | "unsupported_model_version"
  | "network"
  | "validation"
  | "unexpected";

export class ApplicationError extends Error {
  public readonly code: ApplicationErrorCode;

  constructor(
    code: ApplicationErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ApplicationError";
    this.code = code;
  }
}
