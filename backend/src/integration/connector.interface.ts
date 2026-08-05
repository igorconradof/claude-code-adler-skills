import type { LedgerEntryItem } from "../reconciliation/dto/import-ledger.dto";

export interface ErpConfig {
  id: string;
  companyId: string;
  erpType: string;
  name: string;
  apiBaseUrl: string;
  apiKey: string;
  isActive: boolean;
  reportConfigId?: number | null;
  reportQueryId?: number | null;
  reportLayoutId?: number | null;
  reportFilters?: string | null;
  companyListJson?: string | null;
}

export interface TrialBalanceParams {
  periodStart: string; // "2026-01-01"
  periodEnd: string;   // "2026-01-31"
}

export interface TrialBalanceItem {
  accountCode: string;
  accountName: string;
  previousBalance: number;
  debit: number;
  credit: number;
  currentBalance: number;
}

export interface ConnectionTestResult {
  success: boolean;
  statusCode?: number;
  error?: string;
}

export interface CostProfitParams {
  periodStart: string;
  periodEnd: string;
  reportConfigId?: number;     // default: 99 (Custo/Lucro)
  reportQueryId?: number;      // default: 50
  reportLayoutId?: number;     // default: 99
  reportUserLayoutId?: number; // default: 3070
}

export interface CostProfitItem {
  saleDate: string;
  vehicleModel: string;
  vehicleBrand: string;
  vehicleYear: string;
  vehicleCylinder: string;
  vehicleType: string;
  vehicleChassis?: string;
  salespersonName: string;
  customerName?: string;
  saleValue: number;
  costValue: number;
  grossProfit: number;
  marginPercent: number;
  fiCommission: number;
  accessoriesValue: number;
  expenseValue: number;
  netProfit: number;
  /** Unique record identifier from the ERP system (e.g., Microwork ficha ID). */
  externalId?: string;
  /** Raw JSON response from the ERP (for diagnostics and auditing). */
  rawJson?: Record<string, unknown>;
}

export interface ErpConnector {
  readonly erpType: string;

  /**
   * Busca lancamentos contabeis do ERP para o periodo informado.
   */
  fetchLedgerEntries(
    config: ErpConfig,
    period: string
  ): Promise<LedgerEntryItem[]>;

  /**
   * Busca balancete (trial balance) do ERP para o periodo informado.
   */
  fetchTrialBalance(
    config: ErpConfig,
    params: TrialBalanceParams
  ): Promise<TrialBalanceItem[]>;

  /**
   * Testa a conectividade com o ERP.
   */
  testConnection(config: ErpConfig): Promise<ConnectionTestResult>;

  /**
   * Busca relatorio de custo/lucro (vendas de veiculos) do ERP.
   */
  fetchCostProfit(
    config: ErpConfig,
    params: CostProfitParams
  ): Promise<CostProfitItem[]>;
}
