import {prisma} from "../config/prisma.js";

interface createUserInput {
    name: string;
    email: string;
    passwordHash?: string;
}


export const userRepository = {

    async findById(id: string) {
        return prisma.user.findUnique({
            where: { id },
        })
    },


    async createUser(input: createUserInput) {
        return prisma.user.create({
            data: {
                name: input.name,
                email: input.email,
                passwordHash: input.passwordHash,
            },
        });
    },

    async updatePasswordHash(userId: string, passwordHash: string) {
        return prisma.user.update({
            where: { id : userId },
            data: { passwordHash },
        });
    },

    async markEmailAsVerified(userId: string) {
        return prisma.user.update({
            where: { id: userId },
            data: { isEmailVerified: true },
        });
    }
}