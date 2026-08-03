---
name: guia-de-leitura-por-assunto
description: >
  Cria um plano de leitura progressivo e estruturado sobre qualquer assunto,
  aplicando a matriz 4 níveis × 6 gêneros de Mortimer Adler. Use esta skill
  SEMPRE que o usuário mencionar: guia de leitura, plano de leitura, roteiro de
  estudos, bibliografia progressiva, por onde começar a ler sobre X, percurso de
  leitura, curadoria adleriana, ou quando precisar de um caminho estruturado para
  dominar um campo de conhecimento começando do zero. Combina a inspeção, análise
  e síntese para construir uma jornada de leitura coerente.
---

# Guia de Leitura por Assunto

Skill baseada em *Como Ler Livros* de Mortimer J. Adler & Charles Van Doren,
especialmente o Apêndice A ("Lista de Leitura Recomendada") e a matriz de
4 níveis × 6 gêneros apresentada por José Monir Nasser no prefácio da
edição brasileira.

---

## Objetivo

Construir, para qualquer assunto, um **plano de leitura progressivo** que:
1. Respeita os 4 níveis de leitura (elementar → inspecional → analítica → sintópica)
2. Considera os diferentes gêneros de livros (práticos, história, ciência,
   filosofia, matemática, literatura)
3. Começa com obras acessíveis e avança para obras complexas
4. Termina com a capacidade de pensar o assunto de forma independente

---

## Matriz de Leitura de Adler

```
A matriz de José Monir Nasser (prefácio da edição brasileira)
organiza a leitura em 4 NÍVEIS × 6 GÊNEROS:

┌──────────────┬──────────┬──────────┬──────────┬──────────┬──────────┬──────────┐
│ NÍVEL        │ PRÁTICOS │ HISTÓRIA │ CIÊNCIA  │FILOSOFIA │MATE/MÁT. │LITERATURA│
├──────────────┼──────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ 1. ELEMENTAR │          │          │          │          │          │          │
│ (alfabetizar │          │          │          │          │          │          │
│  no assunto) │          │          │          │          │          │          │
├──────────────┼──────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ 2. INSPECIONAL│          │          │          │          │          │          │
│ (sondar o    │          │          │          │          │          │          │
│  território) │          │          │          │          │          │          │
├──────────────┼──────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ 3. ANALÍTICA  │          │          │          │          │          │          │
│ (dominar os  │          │          │          │          │          │          │
│  clássicos)  │          │          │          │          │          │          │
├──────────────┼──────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ 4. SINTÓPICA  │          │          │          │          │          │          │
│ (pensar o    │          │          │          │          │          │          │
│  assunto)    │          │          │          │          │          │          │
└──────────────┴──────────┴──────────┴──────────┴──────────┴──────────┴──────────┘

Você NÃO precisa preencher todas as 24 células.
Preencha APENAS as que fazem sentido para o assunto.
```

---

## Processo

### Passo 1 — Definir o Assunto e o Objetivo

```
ASSUNTO: _________________________________________________

OBJETIVO DA LEITURA (marque o que se aplica):
[ ] Compreensão geral do campo (cultura geral)
[ ] Domínio profissional (preciso aplicar no trabalho)
[ ] Pesquisa acadêmica (preciso contribuir para o campo)
[ ] Curiosidade intelectual (quero pensar sobre o assunto)
[ ] Preparação para leitura sintópica (vou investigar um problema)

TEMPO DISPONÍVEL:
[ ] Intensivo (10+ horas/semana)
[ ] Regular (3-5 horas/semana)
[ ] Leve (1-2 horas/semana)
[ ] Esporádico (quando possível)

NÍVEL ATUAL NO ASSUNTO:
[ ] Iniciante absoluto (nunca li nada)
[ ] Alguma exposição (li artigos, ouvi podcasts)
[ ] Intermediário (li 1-2 livros introdutórios)
[ ] Avançado (já li bastante, quero me aprofundar)
```

### Passo 2 — Construir a Bibliografia Bruta

```
MÉTODO DE PESQUISA:

1. OBRAS DE REFERÊNCIA
   → Consulte guias bibliográficos, programas de cursos universitários,
     listas de leitura de especialistas reconhecidos.
   → Identifique os "clássicos" do campo (livros que todos citam).

2. BIBLIOGRAFIAS DE LIVROS QUE VOCÊ JÁ CONHECE
   → Veja as referências que os bons livros introdutórios citam.

3. ÍNDICE REMISSIVO DE OBRAS DE REFERÊNCIA
   → Enciclopédias especializadas, handbooks, guias de estudo.

4. DIVERSIDADE DE GÊNEROS
   → Procure livros de TIPOS diferentes:
     • Manuais práticos (se aplicável)
     • Histórias do campo (como evoluiu)
     • Divulgação científica/leiga
     • Tratados acadêmicos
     • Textos filosóficos (fundamentos)
     • Biografias de figuras-chave

BIBLIOGRAFIA BRUTA (liste tudo que parece relevante, sem filtrar ainda):

| # | Autor | Título | Ano | Gênero | Dificuldade Estimada |
|---|-------|--------|-----|--------|----------------------|
| 1 |       |        |     |        | [Intro / Interm / Avanç] |
| 2 |       |        |     |        |                        |
| ...                                                         |
| N |       |        |     |        |                        |
```

### Passo 3 — Inspecionar e Filtrar

```
Para cada livro da bibliografia bruta, aplique leitura inspecional
(use a skill `leitura-inspecional` para cada um).

Após inspecionar, classifique:

┌─────────────────────────────────────────────────────────────┐
│ CATEGORIA A — ESSENCIAL (leitura obrigatória)              │
│ → Clássico incontornável do campo                          │
│ → Trata diretamente do tema central                        │
│ → Qualidade intelectual reconhecida                        │
│                                                             │
│ CATEGORIA B — IMPORTANTE (leitura recomendada)              │
│ → Contribuição significativa, mas não central               │
│ → Cobre aspectos específicos relevantes                     │
│ → Bom para aprofundamento posterior                        │
│                                                             │
│ CATEGORIA C — COMPLEMENTAR (consultar, não ler inteiro)     │
│ → Capítulos específicos são úteis                           │
│ → Referência para consulta pontual                         │
│                                                             │
│ CATEGORIA D — DESCARTAR                                     │
│ → Não agrega ao objetivo                                   │
│ → Qualidade duvidosa                                       │
│ → Redundante com outro livro melhor                        │
└─────────────────────────────────────────────────────────────┘

Após filtrar, quantos livros sobraram em cada categoria?
→ Categoria A: ___ livros
→ Categoria B: ___ livros
→ Categoria C: ___ livros
```

### Passo 4 — Montar o Percurso de Leitura

```
ORDENE os livros em um PERCURSO PROGRESSIVO:

REGRA DE ORDENAÇÃO:
→ Comece pelos livros mais ACESSÍVEIS que fornecem visão geral
→ Avance para os livros mais PROFUNDOS e ESPECÍFICOS
→ Leia os FUNDADORES antes dos COMENTADORES
  (Ex: Adam Smith antes de um comentador de Adam Smith)
→ Leia os APOIADORES antes dos CRÍTICOS
  (Ex: Entenda a teoria antes de ler refutações)
→ Leia livros CURTOS e FOCADOS antes de tratados MONUMENTAIS
  (Ex: "O Príncipe" de Maquiavel antes dos "Discursos")

PERCURSO DE LEITURA:

FASE 1 — FUNDAÇÃO (Nível 1 — alfabetização no assunto)
Objetivo: Entender o vocabulário básico e o mapa conceitual
Tempo estimado: ___ semanas

| Ordem | Livro | Páginas | Tempo Est. | Tipo de Leitura |
|-------|-------|---------|------------|-----------------|
| 1.1   |       |         |            | Inspecional + Superficial |
| 1.2   |       |         |            | Superficial |
| 1.3   |       |         |            | Superficial |

FASE 2 — APROFUNDAMENTO (Nível 3 — leitura analítica)
Objetivo: Dominar os conceitos e argumentos centrais
Tempo estimado: ___ semanas

| Ordem | Livro | Páginas | Tempo Est. | Tipo de Leitura |
|-------|-------|---------|------------|-----------------|
| 2.1   |       |         |            | Analítica completa |
| 2.2   |       |         |            | Analítica completa |
| 2.3   |       |         |            | Analítica completa |

FASE 3 — DOMÍNIO (Nível 4 — leitura sintópica)
Objetivo: Formar pensamento independente sobre o assunto
Tempo estimado: ___ semanas

| Ordem | Livro(s) | Páginas | Tempo Est. | Tipo de Leitura |
|-------|----------|---------|------------|-----------------|
| 3.1   | (sintópica) | —    |            | Sintópica sobre [problema] |

FASE 4 — HORIZONTES (expansão opcional)
Objetivo: Conectar o assunto a campos vizinhos
Sugestões: _______________________________________________

TEMPO TOTAL ESTIMADO DO PERCURSO: ___ semanas / ___ meses
```

### Passo 5 — Criar Fichas Individuais de Leitura

```
Para CADA livro do percurso, crie uma ficha com:

LIVRO: [Título]
AUTOR: [Nome] | ANO: [___]
POSIÇÃO NO PERCURSO: [Fase X, Ordem Y]

1. POR QUE ESTE LIVRO ESTÁ AQUI:
   _________________________________________________

2. PRÉ-REQUISITOS:
   O que você precisa saber ANTES de ler este livro?
   _________________________________________________

3. O QUE BUSCAR (objetivos de leitura):
   → [Conceito/ideia 1]
   → [Conceito/ideia 2]
   → [Pergunta que este livro deve responder]

4. COMO LER:
   [ ] Inspecional (visão geral)
   [ ] Superficial (primeira leitura completa)
   [ ] Analítica (completa, com todas as regras)
   [ ] Sintópica (como parte de investigação temática)

5. COM O QUE CONECTAR:
   Este livro se relaciona com outros do percurso:
   → Continua/Responde a: [Livro Anterior]
   → É continuado/respondido por: [Livro Posterior]
   → Contrapõe-se a: [Livro Discordante]
```

---

## Template do Guia de Leitura (Documento Final)

```
═══════════════════════════════════════════════════════
GUIA DE LEITURA
Assunto: [Assunto]
Preparado para: [Usuário] | Data: [Data]
Tempo total estimado: [X semanas/meses]
Nº de livros no percurso: ___
═══════════════════════════════════════════════════════

1. CONTEXTO
   → Nível atual do leitor: _________________________
   → Objetivo: ______________________________________
   → Tempo disponível: ______________________________

2. MAPA CONCEITUAL DO ASSUNTO
   [Breve descrição dos principais conceitos, debates
    e divisões do campo — um "mapa do território"]

3. PERCURSO DE LEITURA

   FASE 1: FUNDAÇÃO (Semanas ___ - ___)
   [Lista dos livros com justificativa para cada]

   FASE 2: APROFUNDAMENTO (Semanas ___ - ___)
   [Lista dos livros com justificativa para cada]

   FASE 3: DOMÍNIO (Semanas ___ - ___)
   [Lista dos livros/problemas para leitura sintópica]

   FASE 4: HORIZONTES (Opcional)
   [Conexões com campos vizinhos]

4. LIVROS QUE FICARAM DE FORA (e por quê)
   → [Livro X]: redundante com [Livro Y] — mais claro
   → [Livro Z]: avançado demais para este percurso; guardar para depois

5. CHECKPOINTS (pontos de verificação)
   → Ao final da Fase 1: você deve conseguir __________
   → Ao final da Fase 2: você deve conseguir __________
   → Ao final da Fase 3: você deve conseguir __________

6. LEITURAS COMPLEMENTARES (artigos, vídeos, cursos)
   → _________________________________________________

═══════════════════════════════════════════════════════
```

---

## Checklist de Conclusão

- [ ] Assunto e objetivo de leitura estão claramente definidos
- [ ] Bibliografia bruta foi pesquisada em múltiplas fontes
- [ ] Cada livro da bibliografia foi inspecionado e categorizado (A/B/C/D)
- [ ] Percurso foi ordenado do acessível ao complexo
- [ ] Fundadores vêm antes de comentadores
- [ ] Cada livro tem justificativa para sua posição no percurso
- [ ] Tempo total é realista para o tempo disponível declarado
- [ ] Checkpoints permitem verificar progresso
- [ ] Livros descartados têm justificativa registrada

---

## Boas Práticas

- **Menos é mais**: É melhor ler 5 livros profundamente do que 20 superficialmente. Um bom percurso de leitura é enxuto — priorize qualidade sobre quantidade.
- **Não pule a inspeção**: Inspecionar 30 livros para escolher 10 é o investimento mais rentável que você fará. Você não quer descobrir no capítulo 5 que o livro não era o que você esperava.
- **Ordem importa mais do que quantidade**: Ler os livros na ordem errada é pior do que ler menos livros. Um livro mal posicionado gera confusão; um livro bem posicionado gera compreensão.
- **Respeite o tempo real**: Leitores tendem a superestimar quanto tempo têm. Um percurso de leitura realista para quem tem 2h/semana é melhor que um percurso ambicioso que nunca será seguido.
- **Deixe espaço para DESCOBERTAS**: O percurso não é rígido. Durante a Fase 1, você pode descobrir um livro que não estava na lista. Inclua-o. Durante a Fase 2, você pode perceber que um livro planejado é desnecessário. Remova-o.
- **A Fase 3 é o objetivo real**: Leitores iniciantes acham que o objetivo é ler muitos livros. O objetivo real é chegar ao ponto em que você PENSA o assunto, não apenas REPETE o que leu. A leitura sintópica (Fase 3) é esse ponto.
