---
name: dfc-generator
description: >
  Generates Cash Flow Statements (Demonstração dos Fluxos de Caixa / DFC) using
  the Indirect Method in accordance with CPC 03 (Brazilian GAAP, converging with
  IAS 7), from balance sheets and income statements provided by the user (PDF,
  spreadsheet, or dictated data). Use this skill WHENEVER the user mentions:
  DFC, cash flow statement, CFS, indirect method, CPC 03, IAS 7, cash flow
  generation, cash reconciliation, or when they need to transform balance sheets
  and income statements into annual or monthly cash flow statements.
---

# DFC Generator — Cash Flow Statement (CPC 03 / IAS 7 Indirect Method)

Controller skill for generating Cash Flow Statements using the Indirect Method
from balance sheets and income statements (DRE).

---

## Objective

Produce a complete, professional, and auditable Cash Flow Statement, starting
from balance sheets (two consecutive periods) and the income statement for the
period, using the Indirect Method (CPC 03 / IAS 7). The output is a formatted
Excel file with sections, subtotals, reconciliation, and explanatory notes.

---

## Prerequisites: Required Data

For each CFS period, the following data is required:

### From the Balance Sheet (beginning and end of period)
```
Current Assets:
  - Cash and Cash Equivalents
  - Accounts Receivable (Trade)
  - Other Operating Receivables
  - Inventories

Non-Current Assets:
  - Gross Fixed Assets (Property, Plant & Equipment)
  - Accumulated Depreciation
  - Net Intangible Assets
  - Consortia (if any)
  - Long-Term Financial Investments

Current Liabilities:
  - Trade Payables (Suppliers)
  - Tax Obligations (IR, CSLL, PIS, COFINS, IRRF)
  - Payroll and Social Security Obligations
  - Other Short-Term Obligations
  - Short-Term Loans and Financing
  - Dividends Payable
  - Related Parties / Intercompany CP

Non-Current Liabilities:
  - Long-Term Loans and Financing
  - Other Long-Term Obligations (e.g., installment agreements)

Equity:
  - Share Capital (Capital Stock)
  - Accumulated Losses (or Retained Earnings)
```

### From the Income Statement (DRE)
```
  - Net Income (or Net Loss) for the period
  - Depreciation and Amortization (expense for the period)
  - Interest Expense on Loans (if separately disclosed)
  - IOF (Tax on Financial Transactions) on Credit Operations (if separate)
  - Bank Interest and Fees (checking account — operational)
  - IR/CSLL (Income Tax / Social Contribution) for the period (for notes)
```

---

## Methodology: Complete Roadmap

### PHASE 1 — Data Extraction

1. **Read the PDFs/spreadsheets provided by the user** using pdfplumber or openpyxl
2. **Map each account** from the balance sheet into the `BS[year]` dict and
   from the income statement into `IS[year]`
3. **Validate consistency**: Total Assets = Total Liabilities + Equity (if available)
4. **Also extract** accumulated depreciation, gross fixed assets, and
   accumulated losses for reconciliation in the explanatory notes

### PHASE 2 — CFS Calculations (Indirect Method)

#### 2.1 Working Capital Variations

```
SIGN RULE: Positive = cash inflow; Negative = cash outflow

Current Assets (increase consumes cash → invert sign):
  var_receivables   = BS_beginning.receivables   − BS_ending.receivables
  var_other_credits = BS_beginning.other_credits − BS_ending.other_credits
  var_inventories   = BS_beginning.inventories   − BS_ending.inventories

Current Liabilities (increase generates cash → keep sign):
  var_suppliers     = BS_ending.suppliers            − BS_beginning.suppliers
  var_tax_obl       = BS_ending.tax_obligations      − BS_beginning.tax_obligations
  var_payroll_obl   = BS_ending.payroll_obligations  − BS_beginning.payroll_obligations
  var_other_st_obl  = BS_ending.other_short_term_obl − BS_beginning.other_short_term_obl
  var_dividends     = BS_ending.dividends_payable    − BS_beginning.dividends_payable
  var_related_party = BS_ending.related_parties      − BS_beginning.related_parties
```

#### 2.2 Reclassifications (Operating → Financing)

```
CONVENTION (consistent with CPC 03 / IAS 7):
  Interest Expense on Loans     → RECLASSIFY to FINANCING
  IOF on Credit Operations      → RECLASSIFY to FINANCING
  Bank Interest and Fees        → KEEP in OPERATING

  reclass_financing = interest_on_loans + iof

In operating cash flow: add back (+), since they reduced net income
In financing cash flow: appear as outflows (−)
```

#### 2.3 Operating Cash Flow

```
operating_cf = net_income
             + depreciation
             + sum_of_working_capital_variations
             + reclass_financing
```

#### 2.4 Investing Cash Flow

```
capex            = BS_ending.gross_fixed_assets − BS_beginning.gross_fixed_assets
var_consortia    = BS_ending.consortia           − BS_beginning.consortia
var_lt_invest    = BS_ending.long_term_investments − BS_beginning.long_term_investments
var_intangibles  = BS_ending.net_intangibles      − BS_beginning.net_intangibles

investing_cf = −(capex + var_consortia + var_lt_invest + var_intangibles)
```

**CAPEX validation**: verify that `capex >= 0` (gross fixed assets should not
decrease except for write-offs). Check against period depreciation:
`accum_deprec_ending − accum_deprec_beginning ≈ depreciation_IS`.

#### 2.5 Financing Cash Flow (Plug Approach)

When available data (year-end balance sheets) do not allow segregation of
gross inflows and outflows for each loan account, use the
**reconciliation method**:

```
actual_change        = ending_cash − beginning_cash
financing_cf_plug    = actual_change − operating_cf − investing_cf
```

This value represents **net cash generated/consumed in financing activities**,
and is then decomposed as:

```
net_loan = financing_cf_plug + interest_reclass + iof_reclass

Where:
  net_loan             = net principal borrowings (drawdowns − repayments)
  financing_cf_plug    = net_loan − interest − iof (actual cash in/out)
  + interest_reclass   = added back (these are cash outflows in financing)
  + iof_reclass        = same
```

The difference between `net_loan` and the accounting change in loan balances is
explained by accrued interest (non-cash), current/non-current reclassifications,
and renegotiations.

#### 2.6 Final Reconciliation

```
calculated_change = operating_cf + investing_cf + financing_cf_plug
diff = actual_change − calculated_change

If |diff| < 5.00 → CFS RECONCILED ✓
Else             → check input data
```

### PHASE 3 — Excel Generation

Use `openpyxl` to produce a `.xlsx` file with:

#### Worksheet Structure
```
[Header: Company Name, Tax ID, Title, Period]

1. CASH FLOW FROM OPERATING ACTIVITIES
   Net Income / Net Loss for the Period
   (+) Depreciation and Amortization (non-cash expense)
   Changes in Operating Assets and Liabilities:
     Trade Accounts Receivable
     Other Operating Receivables
     Inventories
     Trade Payables (Suppliers)
     Tax Obligations
     Payroll and Social Security Obligations
     Other Short-Term Obligations
     Dividends and Profit Sharing Payable
     Related Parties / Intercompany
   (=) Subtotal — Working Capital Changes
   Reclassifications to Financing Activities:
     Interest Expense on Loans (reclass. to financing)
     IOF on Credit Operations (reclass. to financing)
   (=) NET CASH FROM OPERATING ACTIVITIES

2. CASH FLOW FROM INVESTING ACTIVITIES
   Acquisition/Contributions in Consortia
   Long-Term Financial Investments
   Acquisition of Fixed Assets (gross capex)
   (=) NET CASH FROM INVESTING ACTIVITIES

3. CASH FLOW FROM FINANCING ACTIVITIES
   Net Loan and Financing Movements:
     Net Principal Borrowings — Estimated by Reconciliation
   Interest and Loan Charges:
     Interest Paid on Loans and Financing
     IOF on Credit Operations
   Payments of Long-Term Agreements (installments, etc.)
   (=) NET CASH FROM FINANCING ACTIVITIES

4. CASH RECONCILIATION
   (=) Calculated Change in Cash
   Beginning Cash Balance
   Ending Cash Balance
   (=) Actual Change in Cash
   [CFS RECONCILED or discrepancy warning]

5. EXPLANATORY NOTES
   NOTE 1 — Methodology (CPC 03, plug approach, limitations)
   NOTE 2 — Depreciation and Amortization (accum. depr. reconciliation)
   NOTE 3 — Reclassifications to Financing
   NOTE 4 — Equity Reconciliation
   NOTE 5 — Loans and Financing (balances, borrowings, interest)
   NOTE 6 — Non-Cash Transactions
```

#### Formatting Standards
- Font: Calibri 11pt (normal), 14pt (title), 12pt (subtitle)
- Main sections: dark blue background (#1F4E79), white font
- Subtotals: light blue background (#BDD7EE)
- Grand total: medium blue background (#4472C4), white font
- Subsections: very light blue background (#D6E4F0)
- CFS reconciled: green highlight (#E2EFDA)
- Columns: A (description, 58 chars), B, C, D (values, 20 chars each)
- Layout: landscape, freeze panes at row 6

#### Output
- Single Excel file with all requested CFS periods
- Optional: individual files per period
- Console summary printout with each flow total and reconciliation status

### PHASE 4 — Quality Checks

- [ ] CFS reconciles: calculated change = actual change (difference < 5.00)
- [ ] Gross capex >= 0 and reconciled with accumulated depreciation
- [ ] Equity change reconciled with income statement result (Note 4)
- [ ] Reclassifications documented and justified (Note 3)
- [ ] Interest/IOF reclassifications are consistent across years
- [ ] Explanatory notes mention plug approach limitations
- [ ] Inter-year consistency: ending balance year N = beginning balance year N+1
- [ ] Excel file opens correctly and is properly formatted
- [ ] Encoding: Excel content preserves accents/special characters; console
  print() statements are ASCII-safe

---

## File Naming Convention

```
CFS_[Company]_[Period].xlsx

Examples:
  CFS_Duck_Posto_2023.xlsx
  CFS_Duck_Posto_Annual_2023_2024_2025.xlsx
  CFS_CompanyXYZ_Jan_May_2026.xlsx
```

---

## Technical Notes

### About the Plug Approach (Financing)
The plug approach is necessary when the balance sheets — financial position
statements at a specific date — do not allow segregation of gross movements
(inflows vs. outflows) for each account. The indirect CFS, by design, works
with net changes. Reconciliation via plug is acceptable provided it is
documented in an explanatory note.

### Windows Encoding
Python scripts generating Excel files with special characters using `openpyxl`
work correctly (Excel reads UTF-8). However, `print()` statements with Unicode
characters (such as box-drawing `─`, em dash `—`, checkmark `✓`) fail on
Windows consoles (cp1252). Use only ASCII in `print()` statements.

### Required Libraries
```
openpyxl   (Excel generation)
pdfplumber (PDF extraction, if applicable)
```

### Execution
```
uv run script.py
```
