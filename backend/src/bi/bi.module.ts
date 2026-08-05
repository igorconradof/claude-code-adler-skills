import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { BiService } from "./bi.service";
import { BiController } from "./bi.controller";

@Module({
  imports: [AuthModule],
  providers: [BiService],
  controllers: [BiController],
  exports: [BiService],
})
export class BiModule {}
