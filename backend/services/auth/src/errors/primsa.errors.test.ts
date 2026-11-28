import { describe, it, expect } from "vitest";
import { prismaErrorMapper } from "./prisma.errors.js";
import { AppError } from "./app.errors.js";

function createPrismaError(code: string) {
    return {
        name: "PrismaClientKnownRequestError",
        code,
    };
}

describe("prismaErrorMapper", () => {
    it("should map P2002 to a conflict error", () => {
        const result = prismaErrorMapper(createPrismaError("P2002"));

        expect(result).toBeInstanceOf(AppError);
        expect(result?.statusCode).toBe(409);
        expect(result?.code).toBe("RESOURCE_CONFLICT");
    });

    it("should map P2025 to a not found error", () => {
        const result = prismaErrorMapper(createPrismaError("P2025"));

        expect(result?.statusCode).toBe(404);
        expect(result?.code).toBe("RESOURCE_NOT_FOUND");
    });

    it("should map P2003 to a relationship conflict", () => {
        const result = prismaErrorMapper(createPrismaError("P2003"));

        expect(result?.statusCode).toBe(409);
        expect(result?.code).toBe("RELATED_RESOURCE_CONFLICT");
    });

    it("should return null for unknown Prisma errors", () => {
        const result = prismaErrorMapper(createPrismaError("P9999"));

        expect(result).toBeNull();
    });

    it("should return null for non-Prisma errors", () => {
        const result = prismaErrorMapper(
            new Error("Something went wrong"),
        );

        expect(result).toBeNull();
    });

    it("should return null for invalid error objects", () => {
        expect(prismaErrorMapper(null)).toBeNull();
        expect(prismaErrorMapper(undefined)).toBeNull();
        expect(prismaErrorMapper("P2002")).toBeNull();
        expect(prismaErrorMapper({ code: "P2002" })).toBeNull();
    });
});