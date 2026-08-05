import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface CompanyWithBranches {
  companyName: string;
  branches: string[];
}

const groups: CompanyWithBranches[] = [
  {
    companyName: "GMH - HOLDING - HONDA 2R",
    branches: ["CHL - MOTOCAR - HOLDING"],
  },
  {
    companyName: "MOT - MOTOCAR - HONDA 2R",
    branches: [
      "VIC - MOTOCAR - VICENTE DE CARVALHO",
      "NI1 - MOTOCAR - MESQUITA",
      "CAG - MOTOCAR - CAMPO GRANDE",
      "QUM - MOTOCAR - QUEIMADOS",
      "BEF - MOTOCAR - BELFORD ROXO",
    ],
  },
  {
    companyName: "GHG - GP MOTO - HONDA 2R",
    branches: [
      "TJ - GP MOTO - TIJUCA",
      "DC - GP MOTO - DUQUE DE CAXIAS",
    ],
  },
  {
    companyName: "VIP - VIP MOTO - HONDA 2R",
    branches: [
      "RIB - VIP MOTO - RIO BONITO",
      "MAC - VIP MOTOCAR PARANA - PRIMEIRO DE MAIO",
      "PR-ARA - MOTOCAR PARANA - ARAUCARIA",
      "PR-UBI - MOTOCAR PARANA - UBIRATA",
      "PR-ASS - MOTOCAR PARANA - ASSAI",
      "PR-COL - MOTOCAR PARANA - COLORADO",
      "PR-FRG - MOTOCAR PARANA - FAZENDA RIO GRANDE",
      "PR-CPR - MOTOCAR PARANA - CORNELIO PROCOPIO",
      "PR-FLO - MOTOCAR PARANA - FLORESTA CASCAVEL",
      "PR-PIS - MOTOCAR PARANA - PINHAIS",
      "PR-VIO - MOTOCAR PARANA - VIOLIM",
      "PR-IBA - MOTOCAR PARANA - IBAITI",
      "PRMTZ2 - MOTOCAR PARANA - CHURCHILL",
      "PR-SJP - MOTOCAR PARANA - S. J. DOS PINHAIS",
    ],
  },
  {
    companyName: "MOAP - PR MOTO APOIO",
    branches: ["PR-MTZ - PR MOTO APOIO - CURITIBA"],
  },
];

async function main(): Promise<void> {
  console.log("=== Inserindo estrutura MOTOCAR ===\n");

  // 1. Criar Organization (ou reusar existente)
  let org = await prisma.organization.findFirst({
    where: { name: "ORG - MOTOCAR" },
  });
  if (!org) {
    org = await prisma.organization.create({
      data: {
        name: "ORG - MOTOCAR",
        document: "ORG-MOTOCAR",
      },
    });
  }
  console.log(`Organization: ${org.name} (${org.id})`);

  // 2. Criar Companies + Branches
  let totalCompanies = 0;
  let totalBranches = 0;

  for (const group of groups) {
    const company = await prisma.company.create({
      data: {
        organizationId: org.id,
        name: group.companyName,
      },
    });
    totalCompanies++;
    console.log(`  Company: ${company.name} (${company.id})`);

    for (const branchName of group.branches) {
      const branch = await prisma.branch.create({
        data: {
          companyId: company.id,
          name: branchName,
        },
      });
      totalBranches++;
      console.log(`    Branch: ${branch.name} (${branch.id})`);
    }
  }

  console.log(`\n=== Concluido ===`);
  console.log(`Organizacoes: 1 (${org.name})`);
  console.log(`Empresas:     ${totalCompanies}`);
  console.log(`Filiais:      ${totalBranches}`);
}

main()
  .catch((e) => {
    console.error("Erro:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
