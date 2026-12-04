import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockPrisma, mockTx } = vi.hoisted(() => {
  const tx = {
    authToken: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
  };

  return {
    mockTx: tx,
    mockPrisma: {
      authToken: {
        create: vi.fn(),
        findFirst: vi.fn(),
        deleteMany: vi.fn(),
      },
      $transaction: vi.fn(),
    },
  };
});

vi.mock("../config/prisma.js", () => ({
  prisma: mockPrisma,
}));

import { tokenRepository } from "./token.repository.js";

describe("tokenRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create an authentication token", async () => {
    const data = {
      userId: "user-1",
      tokenHash: "hashed-token",
      type: "EMAIL_VERIFICATION" as const,
      expiresAt: new Date("2026-12-06T00:00:00Z"),
    };

    mockPrisma.authToken.create.mockResolvedValue({
      id: "token-1",
      ...data,
    });

    await tokenRepository.create(data);

    expect(mockPrisma.authToken.create).toHaveBeenCalledWith({
      data,
    });
  });

  it("should find a valid unused token", async () => {
    const now = new Date();

    mockPrisma.authToken.findFirst.mockResolvedValue({
      id: "token-1",
      tokenHash: "hashed-token",
    });

    const result = await tokenRepository.findValidToken(
      "hashed-token",
      "EMAIL_VERIFICATION",
      now,
    );

    expect(mockPrisma.authToken.findFirst).toHaveBeenCalledWith({
      where: {
        tokenHash: "hashed-token",
        type: "EMAIL_VERIFICATION",
        usedAt: null,
        expiresAt: { gt: now },
      },
    });

    expect(result).not.toBeNull();
  });

  it("should atomically consume a valid token", async () => {
    const now = new Date();

    const token = {
      id: "token-1",
      tokenHash: "hashed-token",
      type: "EMAIL_VERIFICATION",
      usedAt: null,
    };

    mockTx.authToken.findFirst.mockResolvedValue(token);
    mockTx.authToken.updateMany.mockResolvedValue({ count: 1 });

    mockPrisma.$transaction.mockImplementation(
      async (callback) => callback(mockTx),
    );

    const result = await tokenRepository.consumeValidToken(
      "hashed-token",
      "EMAIL_VERIFICATION",
      now,
    );

    expect(mockTx.authToken.updateMany).toHaveBeenCalledWith({
      where: {
        id: "token-1",
        usedAt: null,
        expiresAt: { gt: now },
      },
      data: { usedAt: now },
    });

    expect(result).toEqual(token);
  });

  it("should return null when the token does not exist", async () => {
    mockTx.authToken.findFirst.mockResolvedValue(null);

    mockPrisma.$transaction.mockImplementation(
      async (callback) => callback(mockTx),
    );

    const result = await tokenRepository.consumeValidToken(
      "invalid-hash",
      "EMAIL_VERIFICATION",
    );

    expect(result).toBeNull();
    expect(mockTx.authToken.updateMany).not.toHaveBeenCalled();
  });

  it("should return null when another request consumes the token first", async () => {
    mockTx.authToken.findFirst.mockResolvedValue({
      id: "token-1",
    });

    mockTx.authToken.updateMany.mockResolvedValue({ count: 0 });

    mockPrisma.$transaction.mockImplementation(
      async (callback) => callback(mockTx),
    );

    const result = await tokenRepository.consumeValidToken(
      "hashed-token",
      "EMAIL_VERIFICATION",
    );

    expect(result).toBeNull();
  });

  it("should delete expired tokens", async () => {
    const now = new Date();

    mockPrisma.authToken.deleteMany.mockResolvedValue({
      count: 3,
    });

    const result = await tokenRepository.deleteExpiredTokens(now);

    expect(mockPrisma.authToken.deleteMany).toHaveBeenCalledWith({
      where: {
        expiresAt: { lte: now },
      },
    });

    expect(result.count).toBe(3);
  });
});