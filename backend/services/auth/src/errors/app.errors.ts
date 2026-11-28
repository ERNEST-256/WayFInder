const VALID_ERROR_STATUS_MIN = 400;
const VALID_ERROR_STATUS_MAX = 599;

export class AppError extends Error {
    public readonly statusCode : number;
    public readonly code : string;
    public readonly isOperational : boolean;

    constructor(statusCode: number , message: string, code: string, isOperational = true) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = isOperational;

        if (
            !Number.isInteger(statusCode) ||
            statusCode < VALID_ERROR_STATUS_MIN ||
            statusCode > VALID_ERROR_STATUS_MAX
        ) {
            throw new RangeError("Invalid application error status code");
        }
        if(!code.trim()){
            throw new TypeError("Application code cannot be empty");
        }

        if(!message.trim()){
            throw new TypeError("Message cannot be empty");
        }




    Object.setPrototypeOf(this, new.target.prototype);

    Error.captureStackTrace?.(this, AppError);


}}
