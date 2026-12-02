import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock("../config/prisma.js", () => ({
  prisma: mockPrisma,
}));

import { userRepository } from "./user.repository.js";

describe("userRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should find a user by ID", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: "user-1" });

    const result = await userRepository.findById("user-1");

    expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: "user-1" },
    });
    expect(result).toEqual({ id: "user-1" });
  });

  it("should find a user by email", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ email: "test@example.com" });

    const result = await userRepository.findByEmail("test@example.com");

    expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: "test@example.com" },
    });
    expect(result).toEqual({ email: "test@example.com" });
  });

  it("should create a user with a password hash", async () => {
    const data = {
      name: "Test User",
      email: "test@example.com",
      passwordHash: "hashed-password",
    };

    mockPrisma.user.create.mockResolvedValue({
      id: "user-1",
      ...data,
    });

    await userRepository.create(data);

    expect(mockPrisma.user.create).toHaveBeenCalledWith({
      data,
    });
  });

  it("should create a user without a password hash", async () => {
    const data = {
      name: "Google User",
      email: "google@example.com",
    };

    mockPrisma.user.create.mockResolvedValue({
      id: "user-2",
      ...data,
      passwordHash: null,
    });

    await userRepository.create(data);

    expect(mockPrisma.user.create).toHaveBeenCalledWith({
      data: {
        ...data,
        passwordHash: null,
      },
    });
  });

  it("should update a user's password hash", async () => {
    mockPrisma.user.update.mockResolvedValue({
      id: "user-1",
      passwordHash: "new-hash",
    });

    await userRepository.updatePasswordHash(
      "user-1",
      "new-hash",
    );

    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { passwordHash: "new-hash" },
    });
  });

  it("should mark a user's email as verified", async () => {
    mockPrisma.user.update.mockResolvedValue({
      id: "user-1",
      emailVerified: true,
    });

    await userRepository.markEmailVerified("user-1");

    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { emailVerified: true },
    });
  });
});