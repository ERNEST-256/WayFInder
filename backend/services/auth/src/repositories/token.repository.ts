import { prisma } from "../config/prisma.js";
import type { AuthTokenType } from "../generated/prisma/client.js";

interface createTokenInput {
    userId : string;
    tokenHash : string;
    type : AuthTokenType;
    expiresAt : Date;
}
export const tokenRepository = {
    async create(data : createTokenInput) {
        return prisma.authToken.create({
            data: {
                userId : data.userId,
                tokenHash : data.tokenHash,
                type : data.type,
                expiresAt : data.expiresAt,
            }
        })
    },


    async findValidToken(tokenHash : string, type: AuthTokenType, now = new Date()) {
        return prisma.authToken.findFirst({
            where : {
                tokenHash : tokenHash,
                type : type,
                usedAt : null,
                expiresAt : {
                    gt : now,
                },
            }
        })
    },

    async consumeValidToken(tokenHash : string, type: AuthTokenType, now = new Date()){
       return prisma.$transaction(async (tx) => {
            const token = await tx.authToken.findFirst({
                where : {
                    tokenHash : tokenHash,
                    type : type,
                    usedAt : null,
                    expiresAt : {
                        gt : now,
                    },
                },
            });

            if(!token){
                return null;
            }

            const result = await tx.authToken.updateMany({
                where : {
                    id : token.id,
                    usedAt : null,
                    expiresAt : {
                        gt : now,
                    },
                },
                data : {
                    usedAt : now,
                }
            });

            if (result.count !== 1){
                return null;
            }

            return token;
        }

    )},

    async deleteExpiredTokens(now = new Date()){
        return prisma.authToken.deleteMany({
            where : {
                expiresAt : {
                    lte : now,
                }
            }
        })
    }

    
        
}