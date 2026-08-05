import { Test, type TestingModule } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { mockDeep, type DeepMockProxy } from "jest-mock-extended";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { RolesGuard } from "./roles.guard";
import type { ExecutionContext } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

// ---- Mock AuthGuard that always passes and attaches a standard user ----
// The @nestjs/passport AuthGuard('jwt') validates the token and calls
// `request.logIn`. We stub the whole guard with canActivate=true, and
// inject `req.user` via a tiny middleware so the controller sees it.
function mockJwtGuard(user: Record<string, unknown> = {}) {
  return {
    canActivate: (ctx: ExecutionContext) => {
      const req = ctx.switchToHttp().getRequest();
      req.user = {
        sub: "user-1",
        email: "test@example.com",
        role: "VIEWER",
        organizationId: "org-1",
        ...user,
      };
      return true;
    },
  };
}

describe("AuthController", () => {
  let app: INestApplication;
  let authServiceMock: DeepMockProxy<AuthService>;

  beforeAll(async () => {
    authServiceMock = mockDeep<AuthService>();

    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authServiceMock },
      ],
    })
      .overrideGuard(AuthGuard("jwt"))
      .useValue(mockJwtGuard())
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // ---- POST /auth/login ----

  describe("POST /auth/login", () => {
    it("returns 200 with accessToken and user on valid credentials", async () => {
      authServiceMock.login.mockResolvedValue({
        accessToken: "jwt-token-abc",
        user: { id: "user-1", email: "test@example.com", name: "Test", role: "VIEWER" },
      });

      const res = await request(app.getHttpServer())
        .post("/auth/login")
        .send({ email: "test@example.com", password: "correct" })
        .expect(200);

      expect(res.body).toEqual({
        accessToken: "jwt-token-abc",
        user: { id: "user-1", email: "test@example.com", name: "Test", role: "VIEWER" },
      });
    });

    it("returns 401 on invalid credentials (service throws)", async () => {
      authServiceMock.login.mockRejectedValue(
        new (await import("@nestjs/common")).UnauthorizedException("Credenciais invalidas")
      );

      const res = await request(app.getHttpServer())
        .post("/auth/login")
        .send({ email: "bad@example.com", password: "wrong" })
        .expect(401);

      expect(res.body.message).toBe("Credenciais invalidas");
    });
  });

  // ---- POST /auth/register (ADMIN only, JWT required) ----

  describe("POST /auth/register", () => {
    it("returns 201 with created user when admin calls", async () => {
      authServiceMock.register.mockResolvedValue({
        id: "new-user",
        email: "new@example.com",
        name: "New User",
        role: "VIEWER",
      });

      const res = await request(app.getHttpServer())
        .post("/auth/register")
        .send({ email: "new@example.com", password: "secret123", name: "New User" })
        .expect(201);

      expect(res.body).toEqual({
        id: "new-user",
        email: "new@example.com",
        name: "New User",
        role: "VIEWER",
      });
    });

    it("returns 409 when email is already registered", async () => {
      authServiceMock.register.mockRejectedValue(
        new (await import("@nestjs/common")).ConflictException("Email ja cadastrado")
      );

      const res = await request(app.getHttpServer())
        .post("/auth/register")
        .send({ email: "duplicate@example.com", password: "secret123", name: "Dup" })
        .expect(409);

      expect(res.body.message).toBe("Email ja cadastrado");
    });
  });

  // ---- GET /auth/me (JWT required) ----

  describe("GET /auth/me", () => {
    it("returns 200 with user profile", async () => {
      authServiceMock.me.mockResolvedValue({
        id: "user-1",
        email: "test@example.com",
        name: "Test User",
        role: "VIEWER",
        organizationId: "org-1",
      });

      const res = await request(app.getHttpServer())
        .get("/auth/me")
        .expect(200);

      expect(res.body).toEqual({
        id: "user-1",
        email: "test@example.com",
        name: "Test User",
        role: "VIEWER",
        organizationId: "org-1",
      });
    });

    it("returns 401 when user is not found", async () => {
      authServiceMock.me.mockRejectedValue(
        new (await import("@nestjs/common")).UnauthorizedException("Usuario nao encontrado")
      );

      const res = await request(app.getHttpServer())
        .get("/auth/me")
        .expect(401);

      expect(res.body.message).toBe("Usuario nao encontrado");
    });
  });
});
