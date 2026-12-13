import { describe, expect, it } from "vitest";
import { getErrorMessage, normalizeApiError } from "./errors";

describe("normalizeApiError", () => {
  it("returns detail message for {detail: ...} errors", () => {
    const error = { response: { data: { detail: "Invalid credentials." } } };
    expect(normalizeApiError(error)).toEqual({
      message: "Invalid credentials.",
      fieldErrors: {},
    });
  });

  it("returns field errors for {field: [msg]} errors", () => {
    const error = {
      response: { data: { username: ["This field is required."], email: ["Enter a valid email."] } },
    };
    const result = normalizeApiError(error);
    expect(result.fieldErrors).toEqual({
      username: ["This field is required."],
      email: ["Enter a valid email."],
    });
    expect(result.message).toBe("This field is required.");
  });

  it("treats non_field_errors as a message", () => {
    const error = { response: { data: { non_field_errors: ["Something went wrong."] } } };
    expect(normalizeApiError(error).message).toBe("Something went wrong.");
  });

  it("falls back for missing or malformed bodies", () => {
    expect(normalizeApiError(new Error("boom")).message).toContain("Something went wrong");
    expect(normalizeApiError({ response: { data: "plain text" } }).message).toBe("plain text");
  });
});

describe("getErrorMessage", () => {
  it("returns just the message string", () => {
    expect(getErrorMessage({ response: { data: { detail: "Nope." } } })).toBe("Nope.");
  });
});
