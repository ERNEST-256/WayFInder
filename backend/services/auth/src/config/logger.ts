import pino from 'pino';
import { env } from './env';

export const logger = pino({
    level : env.NODE_ENV === 'production' ? 'info' : 'debug',

    base: {
        service : "wayfinder-auth"
    },

    timestamp: pino.stdTimeFunctions.isoTime,

    redact : {
        paths: ["password",

            "passwordHash",

            "token",

            "accessToken",

            "refreshToken",

            "authorization",

            "cookie",

            "set-cookie",],
            censor: "[REDACTED]"
    }
,

})
