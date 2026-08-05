import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  // 1. Delete all MOTOCAR data (old org + any companies under admin org)
  const motocarOrg = await prisma.organization.findFirst({
    where: { name: "ORG - MOTOCAR" },
  });

  if (motocarOrg) {
    const motocarCompanies = await prisma.company.findMany({
      where: { organizationId: motocarOrg.id },
      select: { id: true },
    });
    for (const c of motocarCompanies) {
      await prisma.branch.deleteMany({ where: { companyId: c.id } });
      await prisma.costCenter.deleteMany({ where: { branch: { companyId: c.id } } });
    }
    await prisma.company.deleteMany({ where: { organizationId: motocarOrg.id } });
    await prisma.organization.delete({ where: { id: motocarOrg.id } });
    console.log("Deleted existing MOTOCAR org + children");
  }

  // 2. Get admin org
  const adminOrg = await prisma.organization.findFirst({
    where: { name: "Empresa Demo SA" },
  });
  if (!adminOrg) {
    console.error("Admin org not found!");
    await prisma.$disconnect();
    return;
  }

  // 3. Delete any previously created MOTOCAR companies under admin org (re-run safety)
  const oldMotocarNames = [
    "GMH - HOLDING - HONDA 2R",
    "MOT - MOTOCAR - HONDA 2R",
    "GHG - GP MOTO - HONDA 2R",
    "VIP - VIP MOTO - HONDA 2R",
    "MOAP - PR MOTO APOIO",
    "GPR - MOTOCAR PARANA",
    "HMT - H MOTOS - HONDA 2R",
    "GHO - ONDA H MOTOS - HONDA 2R",
    "GTM - TOP MOTO - HONDA 2R",
    "GMS - MOTO SUL - HONDA 2R",
    "GMR - MOTO RIO - HONDA 2R",
    "NS - SHOPP MOTOS - HONDA 2R",
    "GBS - BARRA SHOW - HONDA 2R",
    "GHP - H PIRATININGA",
  ];
  for (const name of oldMotocarNames) {
    const existing = await prisma.company.findFirst({
      where: { organizationId: adminOrg.id, name },
    });
    if (existing) {
      await prisma.branch.deleteMany({ where: { companyId: existing.id } });
      await prisma.costCenter.deleteMany({ where: { branch: { companyId: existing.id } } });
      await prisma.company.delete({ where: { id: existing.id } });
    }
  }
  console.log("Cleaned up any previous MOTOCAR companies under admin org");

  // 4. Create corrected structure
  interface CompanyDef {
    name: string;
    branches: string[];
  }

  const groups: CompanyDef[] = [
    { name: "GMH - HOLDING - HONDA 2R", branches: ["CHL - MOTOCAR - HOLDING"] },
    {
      name: "MOT - MOTOCAR - HONDA 2R",
      branches: [
        "VIC - MOTOCAR - VICENTE DE CARVALHO",
        "NI1 - MOTOCAR - MESQUITA",
        "CAG - MOTOCAR - CAMPO GRANDE",
        "QUM - MOTOCAR - QUEIMADOS",
        "BEF - MOTOCAR - BELFORD ROXO",
      ],
    },
    {
      name: "GHG - GP MOTO - HONDA 2R",
      branches: ["TJ - GP MOTO - TIJUCA", "DC - GP MOTO - DUQUE DE CAXIAS"],
    },
    {
      name: "VIP - VIP MOTO - HONDA 2R",
      branches: [
        "RIB - VIP MOTO - RIO BONITO",
        "MAC - VIP MOTO - MACAÉ",
        "CAS - VIP MOTO - CASIMIRO DE ABREU",
        "RIO - VIP MOTO - RIO DAS OSTRAS",
      ],
    },
    {
      name: "GPR - MOTOCAR PARANA",
      branches: [
        "PR-MAL - MOTOCAR PR - MARECHAL",
        "PR-ALM - MOTOCAR PARANA - ALMIRANTE",
        "PR-PIN - MOTOCAR PARANA - PINHEIRINHO",
        "PR-LDA - MOTOCAR PARANA - LONDRINA",
        "PR-HIG - MOTOCAR PARANA - HIGIENOPOLIS",
        "PR-MGA - MOTOCAR PARANA - MARINGA",
        "PR-CSC - MOTOCAR PARANA - CASCAVEL",
        "PR-AST - MOTOCAR PARANA - ASTORGA",
        "PR-PVA - MOTOCAR PARANA - PARANAVAI",
        "PR-IBI - MOTOCAR PARANA - IBIPORA",
        "PR-MGV - MOTOCAR PARANA - MARINGA VELHO",
        "PR-SER - MOTOCAR PARANA - SERTANOPOLIS",
        "PR-SIT - MOTOCAR PARANA - SITIO CERCADO",
        "PR-GUA - MOTOCAR PARANA - GUAIRAÇA",
        "PR-TER - MOTOCAR PARANA - TERRA RICA",
        "PR-NVL - MOTOCAR PARANA - NOVA LONDRINA",
        "PR-LOA - MOTOCAR PARANA - LOANDA",
        "PR-PTQ - MOTOCAR PARANA - PEDRO TAQUES",
        "PR-PRM - MOTOCAR PARANA - PRIMEIRO DE MAIO",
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
      name: "HMT - H MOTOS - HONDA 2R",
      branches: [
        "ALA - H MOTOS - ALAMEDA",
        "TRI - H MOTOS - TRIBOBÓ",
        "ITA - H MOTOS - ITABORAÍ",
        "ALC - H MOTOS - ALCÂNTARA",
        "PIB - H MOTOS - PIABETÁ",
        "ITC - H MOTOS - ITABORAÍ CENTRO (MANILHA)",
      ],
    },
    {
      name: "GHO - ONDA H MOTOS - HONDA 2R",
      branches: ["SAO - ONDA H MOTOS - SÃO CRISTÓVÃO"],
    },
    {
      name: "GTM - TOP MOTO - HONDA 2R",
      branches: ["MAD - MOTOCAR - MADUREIRA"],
    },
    {
      name: "GMS - MOTO SUL - HONDA 2R",
      branches: [
        "BT - MOTO SUL - BOTAFOGO",
        "NI3 - MOTO SUL - NOVA IGUAÇU",
        "BT2 - MOTO SUL - MENA BARRETO",
      ],
    },
    {
      name: "GMR - MOTO RIO - HONDA 2R",
      branches: [
        "NI2 - MOTOCAR - NOVA IGUAÇU",
        "NIL - MOTOCAR - NILOPOLIS",
        "STC - MOTOCAR - STA CRUZ",
        "MRC - MOTOCAR - INOÃ",
      ],
    },
    {
      name: "NS - SHOPP MOTOS - HONDA 2R",
      branches: [
        "SHO - SHOPP MOTOS - CACHAMBI",
        "SCG - SHOPP MOTOS - CAMPO GRANDE",
        "BR2 - SHOPP MOTOS - BARRA 2",
        "PVN - SHOPP MOTOS - PAVUNA",
        "REC - SHOPP MOTOS - RECREIO",
      ],
    },
    {
      name: "GBS - BARRA SHOW - HONDA 2R",
      branches: ["BAR - BARRA SHOW - BARRA"],
    },
    {
      name: "GHP - H PIRATININGA",
      branches: ["HPN - H PIRATININGA - NITEROI"],
    },
    {
      name: "MOAP - PR MOTO APOIO",
      branches: ["PR-MTZ - PR MOTO APOIO - CURITIBA"],
    },
  ];

  let tc = 0;
  let tb = 0;
  for (const g of groups) {
    const company = await prisma.company.create({
      data: { organizationId: adminOrg.id, name: g.name },
    });
    tc++;
    for (const bn of g.branches) {
      await prisma.branch.create({ data: { companyId: company.id, name: bn } });
      tb++;
    }
  }

  console.log(`Created ${tc} companies + ${tb} branches under "${adminOrg.name}"`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  prisma.$disconnect();
  process.exit(1);
});
