import { Module, OnModuleInit } from "@nestjs/common";
import { IntegrationService } from "./integration.service";
import { IntegrationController } from "./integration.controller";
import { MicroworkCloudConnector } from "./microwork-cloud.connector";
import { ReconciliationModule } from "../reconciliation/reconciliation.module";
import { EtlModule } from "../etl/etl.module";
import { IdempotencyModule } from "../common/idempotency/idempotency.module";

@Module({
  imports: [ReconciliationModule, EtlModule, IdempotencyModule],
  providers: [IntegrationService, MicroworkCloudConnector],
  controllers: [IntegrationController],
  exports: [IntegrationService],
})
export class IntegrationModule implements OnModuleInit {
  constructor(
    private readonly integrationService: IntegrationService,
    private readonly microworkCloudConnector: MicroworkCloudConnector
  ) {}

  onModuleInit() {
    this.integrationService.registerConnector(this.microworkCloudConnector);
  }
}
