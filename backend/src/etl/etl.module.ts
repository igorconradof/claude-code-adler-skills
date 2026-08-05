import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { EtlWorkerService } from "./etl-worker.service";

@Module({
  imports: [
    BullModule.registerQueue({
      name: "etl-reconcile",
      connection: {
        host: process.env["REDIS_HOST"] ?? "localhost",
        port: Number(process.env["REDIS_PORT"]) || 6379,
      },
    }),
  ],
  providers: [EtlWorkerService],
  exports: [EtlWorkerService],
})
export class EtlModule {}
