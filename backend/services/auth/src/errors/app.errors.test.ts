import { describe, it, expect } from "vitest";
import { AppError } from "./app.errors.js";

describe("AppError", () => {
it("should create a structured application error", () => {
const error = new AppError(
"An account with this email already exists.",
409,
"EMAIL_ALREADY_EXISTS",
);

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(AppError);
    expect(error.name).toBe("AppError");
    expect(error.statusCode).toBe(409);
    expect(error.code).toBe("EMAIL_ALREADY_EXISTS");
    expect(error.message).toBe(
        "An account with this email already exists.",
    );
    expect(error.isOperational).toBe(true);
});
it("should support non-operational errors", () => {
    const error = new AppError(
        "Unexpected failure.",
        500,
        "INTERNAL_SERVER_ERROR",
        false,
    );
    expect(error.isOperational).toBe(false);
});
it("should preserve a stack trace", () => {
    const error = new AppError(
        "Invalid input.",
        400,
        "INVALID_INPUT",
    );
    expect(error.stack).toBeDefined();
    expect(error.stack).toContain("AppError");
});
it.each([200, 301, 399, 600, 999, 400.5])(
    "should reject invalid status code %s",
    (statusCode) => {
        expect(
            () => new AppError(
                "Invalid error.",
                statusCode,
                "INVALID_ERROR",
            ),
        ).toThrow(RangeError);
    },
);
it("should reject an empty error code", () => {
    expect(
        () => new AppError("Invalid request.", 400, ""),
    ).toThrow(TypeError);
});
it("should reject an empty error message", () => {
    expect(
        () => new AppError("   ", 400, "INVALID_REQUEST"),
    ).toThrow(TypeError);
});

});
