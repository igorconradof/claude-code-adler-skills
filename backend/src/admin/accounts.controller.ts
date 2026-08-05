import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { AuthGuard } from "@nestjs/passport";
import { FileInterceptor } from "@nestjs/platform-express";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { AccountsService } from "./accounts.service";
import { AccountsQueryDto } from "./dto/account.dto";

@Controller("admin/accounts")
@UseGuards(AuthGuard("jwt"), RolesGuard)
@Roles("ADMIN")
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get()
  async getAccounts(@Query() query: AccountsQueryDto, @Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.accountsService.getAccounts(user.organizationId, query);
  }

  @Get("template")
  getTemplate(@Res() res: Response) {
    const csv = this.accountsService.getTemplateCsv();
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=modelo_plano_contas.csv"
    );
    res.send(csv);
  }

  @Get(":id")
  async getAccount(@Param("id") id: string, @Req() req: Request) {
    const user = req.user as { organizationId: string };
    return this.accountsService.getAccount(id, user.organizationId);
  }

  @Post("import")
  @UseInterceptors(
    FileInterceptor("file", {
      fileFilter: (_req, file, cb) => {
        const allowedMimes = ["text/csv", "application/vnd.ms-excel", "text/plain"];
        const ext = file.originalname.toLowerCase().endsWith(".csv");
        if (allowedMimes.includes(file.mimetype) || ext) {
          cb(null, true);
        } else {
          cb(new Error("Apenas arquivos CSV sao aceitos"), false);
        }
      },
      limits: { fileSize: 5 * 1024 * 1024 },
    })
  )
  async importCsv(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request
  ) {
    if (!file) {
      throw new Error("Arquivo CSV nao enviado");
    }
    const user = req.user as { organizationId: string };
    return this.accountsService.importAccounts(user.organizationId, file.buffer);
  }
}
