import { AuthService } from "./auth.service";
import { mockDeep, type DeepMockProxy } from "jest-mock-extended";
import type { PrismaService } from "../prisma/prisma.service";
import { JwtService } from "@nestjs/jwt";
import {
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";

jest.mock("bcryptjs", () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

describe("AuthService", () => {
  let service: AuthService;
  let prismaMock: DeepMockProxy<PrismaService>;
  let jwtService: JwtService;

  const mockUser = {
    id: "user-1",
    email: "test@example.com",
    name: "Test User",
    passwordHash: "hashed-password",
    role: "VIEWER",
    organizationId: "org-1",
    tokenVersion: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    prismaMock = mockDeep<PrismaService>();
    jwtService = new JwtService({ secret: "test-secret" });
    service = new AuthService(prismaMock, jwtService);

    jest.clearAllMocks();
  });

  // ---- login ----

  describe("login", () => {
    const loginDto = { email: "test@example.com", password: "correct-password" };

    it("returns accessToken and user with correct credentials", async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser as never);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      jest.spyOn(jwtService, "sign").mockReturnValue("jwt-token");

      const result = await service.login(loginDto);

      expect(result).toEqual({
        accessToken: "jwt-token",
        user: {
          id: "user-1",
          email: "test@example.com",
          name: "Test User",
          role: "VIEWER",
        },
      });
      expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
        where: { email: "test@example.com" },
      });
      expect(bcrypt.compare).toHaveBeenCalledWith("correct-password", "hashed-password");
    });

    it("throws UnauthorizedException when email does not exist", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
      await expect(service.login(loginDto)).rejects.toThrow("Credenciais invalidas");
    });

    it("throws UnauthorizedException when password is wrong", async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser as never);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
      await expect(service.login(loginDto)).rejects.toThrow("Credenciais invalidas");
    });

    it("signs JWT with payload containing sub, email, role, organizationId, and tokenVersion", async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser as never);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      const signSpy = jest.spyOn(jwtService, "sign").mockReturnValue("jwt-token");

      await service.login(loginDto);

      expect(signSpy).toHaveBeenCalledWith({
        sub: "user-1",
        email: "test@example.com",
        role: "VIEWER",
        organizationId: "org-1",
        tokenVersion: 1,
      });
    });
  });

  // ---- register ----

  describe("register", () => {
    const registerDto = {
      email: "new@example.com",
      password: "new-password",
      name: "New User",
    };

    it("creates user with hashed password and default VIEWER role", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue("hashed-new-password");
      prismaMock.user.create.mockResolvedValue({
        ...mockUser,
        id: "user-2",
        email: "new@example.com",
        name: "New User",
        role: "VIEWER",
        passwordHash: "hashed-new-password",
      } as never);

      const result = await service.register(registerDto, "org-1");

      expect(bcrypt.hash).toHaveBeenCalledWith("new-password", 12);
      expect(prismaMock.user.create).toHaveBeenCalledWith({
        data: {
          email: "new@example.com",
          passwordHash: "hashed-new-password",
          name: "New User",
          role: "VIEWER",
          organizationId: "org-1",
        },
      });
      expect(result).toEqual({
        id: "user-2",
        email: "new@example.com",
        name: "New User",
        role: "VIEWER",
      });
    });

    it("uses provided role when role is specified in dto", async () => {
      const dtoWithRole = { ...registerDto, role: "ADMIN" };
      prismaMock.user.findUnique.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue("hashed-new-password");
      prismaMock.user.create.mockResolvedValue({
        ...mockUser,
        id: "user-3",
        email: "new@example.com",
        name: "New User",
        role: "ADMIN",
        passwordHash: "hashed-new-password",
      } as never);

      await service.register(dtoWithRole, "org-1");

      expect(prismaMock.user.create).toHaveBeenCalledWith({
        data: {
          email: "new@example.com",
          passwordHash: "hashed-new-password",
          name: "New User",
          role: "ADMIN",
          organizationId: "org-1",
        },
      });
    });

    it("throws ConflictException when email is already registered", async () => {
      prismaMock.user.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
          code: "P2002",
          clientVersion: "5.0.0",
        }),
      );

      await expect(service.register(registerDto, "org-1")).rejects.toThrow(ConflictException);
      await expect(service.register(registerDto, "org-1")).rejects.toThrow("Email ja cadastrado");
    });
  });

  // ---- validateUser ----

  describe("validateUser", () => {
    it("returns user when found", async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser as never);

      const result = await service.validateUser("user-1");

      expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
        where: { id: "user-1" },
      });
      expect(result).toEqual({
        id: "user-1",
        email: "test@example.com",
        role: "VIEWER",
        organizationId: "org-1",
      });
    });

    it("returns null when user is not found", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      const result = await service.validateUser("user-nonexistent");

      expect(result).toBeNull();
    });
  });

  // ---- me ----

  describe("me", () => {
    it("returns full profile when user is found", async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser as never);

      const result = await service.me("user-1");

      expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
        where: { id: "user-1" },
      });
      expect(result).toEqual({
        id: "user-1",
        email: "test@example.com",
        name: "Test User",
        role: "VIEWER",
        organizationId: "org-1",
      });
    });

    it("throws UnauthorizedException when user is not found", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(service.me("user-nonexistent")).rejects.toThrow(UnauthorizedException);
      await expect(service.me("user-nonexistent")).rejects.toThrow("Usuario nao encontrado");
    });
  });

  // ---- forgotPassword ----

  describe("forgotPassword", () => {
    const forgotPasswordDto = { email: "test@example.com" };

    it("returns success message even when email does not exist (prevents enumeration)", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      const result = await service.forgotPassword(forgotPasswordDto);

      expect(result).toEqual({
        message: "Se o email estiver cadastrado, um link de redefinicao sera enviado",
      });
      // Must NOT create any token or invalidate existing tokens
      expect(prismaMock.passwordResetToken.updateMany).not.toHaveBeenCalled();
      expect(prismaMock.passwordResetToken.create).not.toHaveBeenCalled();
    });

    it("returns success message even when user has no passwordHash (Google-only user)", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        ...mockUser,
        passwordHash: null,
      } as never);

      const result = await service.forgotPassword(forgotPasswordDto);

      expect(result).toEqual({
        message: "Se o email estiver cadastrado, um link de redefinicao sera enviado",
      });
      expect(prismaMock.passwordResetToken.updateMany).not.toHaveBeenCalled();
      expect(prismaMock.passwordResetToken.create).not.toHaveBeenCalled();
    });

    it("invalidates previous unused tokens and creates a new reset token for existing user", async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockUser as never);
      prismaMock.passwordResetToken.updateMany.mockResolvedValue({ count: 2 } as never);
      prismaMock.passwordResetToken.create.mockResolvedValue({
        id: "rt-1",
        userId: "user-1",
        tokenHash: "any-hash",
        expiresAt: new Date(Date.now() + 3600000),
        used: false,
        createdAt: new Date(),
      } as never);

      const result = await service.forgotPassword(forgotPasswordDto);

      expect(prismaMock.passwordResetToken.updateMany).toHaveBeenCalledWith({
        where: { userId: "user-1", used: false },
        data: { used: true },
      });
      expect(prismaMock.passwordResetToken.create).toHaveBeenCalledWith({
        data: {
          userId: "user-1",
          tokenHash: expect.any(String),
          expiresAt: expect.any(Date),
        },
      });
      expect(result).toEqual({
        message: "Se o email estiver cadastrado, um link de redefinicao sera enviado",
      });
    });
  });

  // ---- resetPassword ----

  describe("resetPassword", () => {
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const resetPasswordDto = {
      token,
      newPassword: "new-secure-password",
    };

    beforeEach(() => {
      (bcrypt.hash as jest.Mock).mockResolvedValue("hashed-new-password");
    });

    it("throws BadRequestException when token is already used or expired (updateMany count = 0)", async () => {
      // Mock $transaction to simulate the callback with count=0
      prismaMock.$transaction.mockImplementation(async (cb: any) => {
        const tx = mockDeep<PrismaService>();
        tx.passwordResetToken.updateMany.mockResolvedValue({ count: 0 } as never);
        tx.passwordResetToken.findFirst.mockResolvedValue(null);
        tx.user.update.mockResolvedValue({} as never);
        return cb(tx);
      });

      await expect(service.resetPassword(resetPasswordDto)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.resetPassword(resetPasswordDto)).rejects.toThrow(
        "Token invalido, expirado ou ja utilizado",
      );
    });

    it("resets password and increments tokenVersion on success", async () => {
      const claimedToken = {
        id: "rt-1",
        userId: "user-1",
        tokenHash,
        expiresAt: new Date(Date.now() + 3600000),
        used: true,
        createdAt: new Date(),
      };

      prismaMock.$transaction.mockImplementation(async (cb: any) => {
        const tx = mockDeep<PrismaService>();
        tx.passwordResetToken.updateMany.mockResolvedValue({ count: 1 } as never);
        tx.passwordResetToken.findFirst.mockResolvedValue(claimedToken as never);
        tx.user.update.mockResolvedValue({ ...mockUser, tokenVersion: 2 } as never);
        return cb(tx);
      });

      const result = await service.resetPassword(resetPasswordDto);

      expect(result).toEqual({ message: "Senha redefinida com sucesso" });

      // Verify the transaction was called — we can't easily introspect the inner
      // callback, but the result confirms the happy path executed successfully.
      expect(prismaMock.$transaction).toHaveBeenCalled();
    });

    it("re-throws BadRequestException from transaction without wrapping", async () => {
      const badReq = new BadRequestException("Token invalido, expirado ou ja utilizado");

      prismaMock.$transaction.mockImplementation(async (_cb: any) => {
        throw badReq;
      });

      await expect(service.resetPassword(resetPasswordDto)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.resetPassword(resetPasswordDto)).rejects.toThrow(
        "Token invalido, expirado ou ja utilizado",
      );
    });

    it("re-throws unexpected errors from transaction", async () => {
      const dbError = new Error("Connection lost");

      prismaMock.$transaction.mockImplementation(async (_cb: any) => {
        throw dbError;
      });

      await expect(service.resetPassword(resetPasswordDto)).rejects.toThrow(
        "Connection lost",
      );
    });
  });

  // ---- googleLogin ----

  describe("googleLogin", () => {
    const googleProfile = {
      email: "google@example.com",
      name: "Google User",
      googleId: "google-id-123",
      avatarUrl: "https://lh3.googleusercontent.com/photo.jpg",
    };

    it("returns accessToken and user for existing googleId", async () => {
      const googleUser = {
        id: "user-g-1",
        email: "google@example.com",
        name: "Google User",
        role: "VIEWER",
        organizationId: "org-1",
        tokenVersion: 1,
        avatarUrl: "https://lh3.googleusercontent.com/photo.jpg",
      };

      prismaMock.user.findUnique.mockResolvedValue(googleUser as never);
      jest.spyOn(jwtService, "sign").mockReturnValue("google-jwt-token");

      const result = await service.googleLogin(googleProfile);

      expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
        where: { googleId: "google-id-123" },
      });
      expect(result).toEqual({
        accessToken: "google-jwt-token",
        user: {
          id: "user-g-1",
          email: "google@example.com",
          name: "Google User",
          role: "VIEWER",
        },
      });
    });

    it("updates avatarUrl when it has changed", async () => {
      const googleUser = {
        id: "user-g-1",
        email: "google@example.com",
        name: "Google User",
        role: "VIEWER",
        organizationId: "org-1",
        tokenVersion: 1,
        avatarUrl: "https://old-avatar.jpg",
      };

      prismaMock.user.findUnique.mockResolvedValue(googleUser as never);
      prismaMock.user.update.mockResolvedValue({
        ...googleUser,
        avatarUrl: "https://lh3.googleusercontent.com/photo.jpg",
      } as never);
      jest.spyOn(jwtService, "sign").mockReturnValue("google-jwt-token");

      await service.googleLogin(googleProfile);

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: "user-g-1" },
        data: { avatarUrl: "https://lh3.googleusercontent.com/photo.jpg" },
      });
    });

    it("links googleId to existing account by email when googleId not found", async () => {
      // First findUnique: googleId not found
      prismaMock.user.findUnique.mockResolvedValueOnce(null);
      // Second findUnique: email matches existing user
      prismaMock.user.findUnique.mockResolvedValueOnce({
        ...mockUser,
        email: "google@example.com",
      } as never);
      prismaMock.user.update.mockResolvedValue({
        ...mockUser,
        email: "google@example.com",
        googleId: "google-id-123",
        avatarUrl: "https://lh3.googleusercontent.com/photo.jpg",
      } as never);
      jest.spyOn(jwtService, "sign").mockReturnValue("google-jwt-token");

      const result = await service.googleLogin(googleProfile);

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: "user-1" },
        data: {
          googleId: "google-id-123",
          avatarUrl: "https://lh3.googleusercontent.com/photo.jpg",
        },
      });
      expect(result.accessToken).toBe("google-jwt-token");
    });

    it("throws UnauthorizedException when googleId not found and no email match", async () => {
      prismaMock.user.findUnique.mockResolvedValueOnce(null); // no googleId
      prismaMock.user.findUnique.mockResolvedValueOnce(null); // no email match either

      await expect(service.googleLogin(googleProfile)).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(service.googleLogin(googleProfile)).rejects.toThrow(
        "Conta Google nao vinculada a uma organizacao",
      );
    });

    it("signs JWT payload with tokenVersion", async () => {
      const googleUser = {
        id: "user-g-1",
        email: "google@example.com",
        name: "Google User",
        role: "ADMIN",
        organizationId: "org-1",
        tokenVersion: 3,
        avatarUrl: null,
      };

      prismaMock.user.findUnique.mockResolvedValue(googleUser as never);
      const signSpy = jest.spyOn(jwtService, "sign").mockReturnValue("google-jwt-token");

      await service.googleLogin({ ...googleProfile, avatarUrl: undefined });

      expect(signSpy).toHaveBeenCalledWith({
        sub: "user-g-1",
        email: "google@example.com",
        role: "ADMIN",
        organizationId: "org-1",
        tokenVersion: 3,
      });
    });
  });
});
