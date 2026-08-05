import { createHash, randomBytes } from "node:crypto";
import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { LoginDto } from "./dto/login.dto";
import type { RegisterDto } from "./dto/register.dto";
import type { ForgotPasswordDto } from "./dto/forgot-password.dto";
import type { ResetPasswordDto } from "./dto/reset-password.dto";

/** Token de reset expira em 1 hora. */
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto): Promise<{ accessToken: string; user: { id: string; email: string; name: string; role: string } }> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException("Credenciais invalidas");
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException("Credenciais invalidas");
    }

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      tokenVersion: user.tokenVersion,
    };

    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  async register(
    dto: RegisterDto,
    organizationId: string,
  ): Promise<{ id: string; email: string; name: string; role: string }> {
    const passwordHash = await bcrypt.hash(dto.password, 12);

    try {
      const user = await this.prisma.user.create({
        data: {
          email: dto.email,
          passwordHash,
          name: dto.name,
          role: dto.role ?? "VIEWER",
          organizationId,
        },
      });

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
        && error.code === "P2002"
      ) {
        throw new ConflictException("Email ja cadastrado");
      }
      throw error;
    }
  }

  /**
   * Gera um token de reset de senha e armazena o hash no banco.
   * Sempre retorna sucesso para prevenir user enumeration.
   * Em desenvolvimento, loga o token no console.
   */
  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    // Sempre retorna a mesma mensagem — previne user enumeration
    if (!user || !user.passwordHash) {
      return { message: "Se o email estiver cadastrado, um link de redefinicao sera enviado" };
    }

    // Invalida tokens anteriores nao usados
    await this.prisma.passwordResetToken.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true },
    });

    // Gera token criptograficamente seguro
    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");

    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      },
    });

    // Em dev, loga o token para facilitar testes
    if (process.env["NODE_ENV"] !== "production") {
      this.logger.log(`[DEV] Password reset token for ${dto.email}: ${rawToken}`);
      this.logger.log(`[DEV] Reset link: http://localhost:3000/reset-password?token=${rawToken}`);
    }

    return { message: "Se o email estiver cadastrado, um link de redefinicao sera enviado" };
  }

  /**
   * Redefine a senha usando um token de reset valido.
   */
  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const tokenHash = createHash("sha256").update(dto.token).digest("hex");
    const passwordHash = await bcrypt.hash(dto.newPassword, 12);

    try {
      await this.prisma.$transaction(async (tx) => {
        // Atomically claim the token — only one concurrent request wins
        const claimResult = await tx.passwordResetToken.updateMany({
          where: { tokenHash, used: false, expiresAt: { gt: new Date() } },
          data: { used: true },
        });

        if (claimResult.count === 0) {
          throw new BadRequestException(
            "Token invalido, expirado ou ja utilizado",
          );
        }

        // Safely fetch the claimed token to get userId after the atomic update
        const claimed = await tx.passwordResetToken.findFirst({
          where: { tokenHash },
        });

        await tx.user.update({
          where: { id: claimed!.userId },
          data: { passwordHash, tokenVersion: { increment: 1 } },
        });
      });
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw error;
    }

    return { message: "Senha redefinida com sucesso" };
  }

  async validateUser(userId: string): Promise<{ id: string; email: string; role: string; organizationId: string } | null> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    };
  }

  async me(userId: string): Promise<{ id: string; email: string; name: string; role: string; organizationId: string }> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException("Usuario nao encontrado");
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organizationId,
    };
  }

  /**
   * Google OAuth login: encontra ou cria usuario vinculado ao googleId.
   * Usuarios Google nao tem passwordHash — usam OAuth exclusivamente.
   * Se o email ja existe com senha local, vincula o googleId a conta existente.
   */
  async googleLogin(profile: { email: string; name: string; googleId: string; avatarUrl?: string }): Promise<{ accessToken: string; user: { id: string; email: string; name: string; role: string } }> {
    // Tenta encontrar por googleId primeiro
    let user = await this.prisma.user.findUnique({
      where: { googleId: profile.googleId },
    });

    if (user) {
      // Atualiza avatar se mudou
      if (profile.avatarUrl && user.avatarUrl !== profile.avatarUrl) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: { avatarUrl: profile.avatarUrl },
        });
      }
    } else {
      // Tenta encontrar por email — vincula googleId a conta existente
      const existingByEmail = await this.prisma.user.findUnique({
        where: { email: profile.email },
      });

      if (existingByEmail) {
        user = await this.prisma.user.update({
          where: { id: existingByEmail.id },
          data: { googleId: profile.googleId, avatarUrl: profile.avatarUrl },
        });
      } else {
        // Cria novo usuario — sem organization (precisa ser vinculado por admin)
        // Usuarios Google precisam ter uma organization; criamos com org default ou rejeitamos
        throw new UnauthorizedException(
          "Conta Google nao vinculada a uma organizacao. Contate o administrador.",
        );
      }
    }

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      tokenVersion: user.tokenVersion,
    };

    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }
}
