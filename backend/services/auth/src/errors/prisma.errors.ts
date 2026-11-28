import { AppError } from "../errors/app.errors";

interface PrismaError {
    name: string;
    code: string;
}

function isPrismaError(error: unknown): error is PrismaError {
    if (
        typeof error !== "object" ||
        error === null ||
        !("name" in error) ||
        !("code" in error)
    ) {
        return false;
    }

    return (
        error.name === "PrismaClientKnownRequestError" &&
        typeof error.code === "string"
    );

}
export function prismaErrorMapper(error: unknown): AppError | null {

    if(!isPrismaError(error)) {
        return null;
    }

    switch (error.code) {
        case "P2002":

            return new AppError(
                409,
                "A resource with these details already exists.",
                "RESOURCE_CONFLICT",
            );

        case "P2025":

            return new AppError(
                404,
                "The requested resource was not found.",
                "RESOURCE_NOT_FOUND",
            );

        case "P2003":

            return new AppError(
                409,
                "The operation conflicts with an existing relationship.",
                "RELATED_RESOURCE_CONFLICT",
            );

        default:
            return null;

}

}


