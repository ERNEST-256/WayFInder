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

async findByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
    });

  },

    async create(input: createUserInput) {
        return prisma.user.create({
            data: {
                name: input.name,
                email: input.email,
                passwordHash : input.passwordHash ?? null,
            },
        });
    },

    async updatePasswordHash(userId: string, passwordHash: string) {
        return prisma.user.update({
            where: { id : userId },
            data: { passwordHash },
        });
    },

    async markEmailVerified(userId: string) {
        return prisma.user.update({
            where: { id: userId },
            data: { emailVerified: true },
        });
    }
}