# 📚 Adler Reading Skills — Claude Code

10 skills para o [Claude Code](https://claude.ai/code) baseadas no método de leitura
de **Mortimer J. Adler** (*Como Ler Livros*, edição brasileira).

As skills cobrem os 4 níveis de leitura (elementar, inspecional, analítica, sintópica),
as 4 perguntas fundamentais, e ferramentas avançadas como a pirâmide de livros e o
guia de leitura por assunto.

---

## Instalação

Copie a pasta da skill desejada para `.claude/skills/` no seu projeto ou diretório home:

```
# Skill individual
cp -r .claude/skills/leitura-analitica ~/.claude/skills/

# Ou clone o repositório inteiro e crie symlinks
git clone https://github.com/igorconradof/claude-code-adler-skills.git
```

Após copiar, reinicie o Claude Code. As skills aparecerão automaticamente.

---

## Skills Disponíveis

### Nível 1 — Inspecional

| Skill | Descrição | Quando usar |
|-------|-----------|-------------|
| [`leitura-inspecional`](.claude/skills/leitura-inspecional/SKILL.md) | Leitura inspecional (folheio sistemático + leitura superficial) | "me dá uma visão geral deste livro", "quero sondar este livro antes de decidir se vou ler inteiro" |

### Nível 2 — Analítica

| Skill | Descrição | Quando usar |
|-------|-----------|-------------|
| [`leitura-analitica`](.claude/skills/leitura-analitica/SKILL.md) | Leitura analítica completa com os 3 estágios e 15 regras de Adler | "quero fazer uma leitura analítica deste livro", "me ajuda a extrair o máximo deste livro" |
| [`radiografia-do-texto`](.claude/skills/radiografia-do-texto/SKILL.md) | Estágio 1 — Radiografar a estrutura do livro (Regras 1-4) | "qual é a estrutura deste livro?", "me mostra a espinha dorsal do argumento" |
| [`termos-chave`](.claude/skills/termos-chave/SKILL.md) | Regra 5 — Identificar termos-chave e construir glossário conceitual | "quais são os termos importantes deste autor?", "o que ele quer dizer com X?" |
| [`as-quatro-perguntas`](.claude/skills/as-quatro-perguntas/SKILL.md) | As 4 perguntas fundamentais que toda leitura ativa deve responder | "me ajuda a responder as 4 perguntas deste livro", "qual é a mensagem deste livro?" |
| [`critica-construtiva`](.claude/skills/critica-construtiva/SKILL.md) | Estágio 3 — Crítica com justiça intelectual (Regras 9-12) | "quero criticar este livro", "o autor está certo ou errado?" |

### Nível 3 — Sintópica

| Skill | Descrição | Quando usar |
|-------|-----------|-------------|
| [`leitura-sintopica`](.claude/skills/leitura-sintopica/SKILL.md) | Leitura sintópica (comparar vários livros sobre um mesmo tema) | "quero comparar o que vários autores dizem sobre X" |
| [`sintopico-builder`](.claude/skills/sintopico-builder/SKILL.md) | Projeto completo de leitura sintópica em 7 fases | "quero fazer um projeto de pesquisa bibliográfica completo sobre um tema" |

### Ferramentas Avançadas

| Skill | Descrição | Quando usar |
|-------|-----------|-------------|
| [`guia-de-leitura-por-assunto`](.claude/skills/guia-de-leitura-por-assunto/SKILL.md) | Plano de leitura progressivo (matriz 4 níveis × 6 gêneros) | "cria um plano de leitura sobre economia", "por onde começar a ler sobre filosofia?" |
| [`piramide-de-livros`](.claude/skills/piramide-de-livros/SKILL.md) | Pirâmide pessoal de livros (Cap. 21 — Vida intelectual) | "onde este livro se encaixa na minha pirâmide?", "quais livros devo reler?" |

---

## Estrutura do Repositório

```
.claude/
└── skills/
    ├── leitura-inspecional/       # Nível 1 — Inspecional
    │   └── SKILL.md
    ├── leitura-analitica/         # Nível 2 — Analítica (completa)
    │   └── SKILL.md
    ├── radiografia-do-texto/      # Estágio 1 da analítica
    │   └── SKILL.md
    ├── termos-chave/              # Regra 5 — Terminologia
    │   └── SKILL.md
    ├── as-quatro-perguntas/       # As 4 perguntas do leitor ativo
    │   └── SKILL.md
    ├── critica-construtiva/       # Estágio 3 — Crítica
    │   └── SKILL.md
    ├── leitura-sintopica/         # Nível 3 — Sintópica (introdutória)
    │   └── SKILL.md
    ├── sintopico-builder/         # Projeto sintópico completo
    │   └── SKILL.md
    ├── guia-de-leitura-por-assunto/  # Plano de leitura progressivo
    │   └── SKILL.md
    └── piramide-de-livros/        # Pirâmide pessoal (Cap. 21)
        └── SKILL.md
```

---

## Referência Cruzada entre Skills

As skills foram projetadas para trabalhar em conjunto. O diagrama abaixo mostra as
dependências recomendadas:

```
leitura-inspecional (Nível 1)
    │
    ▼
leitura-analitica (Nível 2 — completa)
    ├── radiografia-do-texto (Estágio 1)
    ├── termos-chave (Estágio 2 — Regra 5)
    ├── as-quatro-perguntas (Perguntas fundamentais)
    └── critica-construtiva (Estágio 3)
    │
    ▼
leitura-sintopica (Nível 3 — introdutória)
    │
    ▼
sintopico-builder (Projeto sintópico completo)

Ferramentas complementares:
    guia-de-leitura-por-assunto (planejamento de jornada)
    piramide-de-livros (classificação vitalícia)
```

---

## Base Teórica

Todas as skills são baseadas em **Mortimer J. Adler & Charles Van Doren,
*Como Ler Livros: O Guia Clássico para a Leitura Inteligente*** (edição brasileira
com prefácio de José Monir Nasser), especialmente:

- **Parte I** — As Dimensões da Leitura (Cap. 1-4): níveis de leitura
- **Parte II** — A Leitura Analítica (Cap. 5-12): as 15 regras em 3 estágios
- **Parte III** — Abordagens para Diferentes Gêneros (Cap. 13-19)
- **Parte IV** — Os Fins Últimos da Leitura (Cap. 20-21): leitura sintópica e
  crescimento da mente

---

## Licença

MIT — sinta-se livre para usar, modificar e compartilhar.

---

🤖 Gerado com [Claude Code](https://claude.com/claude-code)
