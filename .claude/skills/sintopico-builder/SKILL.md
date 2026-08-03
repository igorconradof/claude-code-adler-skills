---
name: sintopico-builder
description: >
  Constrói uma investigação sintópica completa a partir de zero: ajuda o usuário
  a definir o problema, selecionar a bibliografia, executar os 5 passos da leitura
  sintópica de Adler e produzir o relatório final. Use esta skill SEMPRE que o
  usuário mencionar: investigação sintópica, construir uma pesquisa bibliográfica,
  fazer um sintópico sobre X, projeto sintópico, ou quando quiser orquestrar
  múltiplas leituras para resolver um problema complexo. É a versão "projeto" da
  leitura sintópica — expandindo `leitura-sintopica` com gerenciamento completo
  de workflow: planejamento, execução faseada, rascunhos progressivos e
  verificação de objetividade dialética.
---

# Sintópico Builder

Skill baseada em *Como Ler Livros* de Mortimer J. Adler & Charles Van Doren,
Capítulo 20: "O Quarto Nível da Leitura: A Leitura Sintópica".

Esta skill É a skill `leitura-sintopica` expandida com workflow de projeto
completo: planejamento, execução faseada, rascunhos progressivos e
verificação de objetividade.

---

## Objetivo

Conduzir um projeto sintópico do INÍCIO AO FIM — da definição do problema
à entrega do relatório final — com gerenciamento de cada fase e verificação
de qualidade em cada etapa.

Use `leitura-sintopica` para aplicar OS 5 PASSOS em uma investigação já
em andamento. Use ESTA skill (`sintopico-builder`) para CONSTRUIR uma
investigação sintópica DO ZERO, como um projeto gerenciado.

---

## Visão Geral do Projeto

```
┌──────────────────────────────────────────────────────┐
│                                                      │
│  FASE 0 — DEFINIÇÃO                                  │
│  Definir o problema, o escopo e os critérios         │
│                                                      │
│  FASE 1 — GARIMPAGEM                                 │
│  Construir e inspecionar a bibliografia candidata    │
│                                                      │
│  FASE 2 — EXTRAÇÃO                                  │
│  Encontrar passagens relevantes (Passo 1 de Adler)   │
│                                                      │
│  FASE 3 — TRADUÇÃO                                   │
│  Estabelecer terminologia neutra (Passo 2 de Adler)  │
│                                                      │
│  FASE 4 — INTERROGAÇÃO                               │
│  Formular questões e matriz de respostas (Passo 3)   │
│                                                      │
│  FASE 5 — CARTOGRAFIA                                │
│  Mapear divergências e consensos (Passo 4)           │
│                                                      │
│  FASE 6 — SÍNTESE                                    │
│  Analisar a discussão e concluir (Passo 5)           │
│                                                      │
│  FASE 7 — VERIFICAÇÃO                                │
│  Checagem de objetividade e qualidade                │
│                                                      │
└──────────────────────────────────────────────────────┘
```

---

## Fase 0 — Definição do Projeto

```
PROBLEMA CENTRAL DA INVESTIGAÇÃO:

Formule o problema em uma PERGUNTA clara e respondível.
Não: "quero ler sobre inteligência artificial"
Sim:  "a IA representa um risco existencial para a humanidade,
      ou esse medo é exagerado?"

PERGUNTA: _________________________________________________
         _________________________________________________

DESCOMPOSIÇÃO EM SUBPERGUNTAS:

Perguntas de DEFINIÇÃO (o que é?):
1. _________________________________________________
2. _________________________________________________

Perguntas de FATO/RELAÇÃO (o que acontece? o que causa o quê?):
3. _________________________________________________
4. _________________________________________________

Perguntas de VALOR/IMPLICAÇÃO (é bom ou ruim? o que fazer?):
5. _________________________________________________
6. _________________________________________________

CRITÉRIOS DE SELEÇÃO DE LIVROS:
→ Livros precisam abordar PELO MENOS uma subpergunta
→ Livros precisam representar DIVERSIDADE de posições
→ Preferência por autores que CITAM uns aos outros
→ [Outros critérios específicos: _______________]

CRITÉRIOS DE EXCLUSÃO:
→ Livros puramente de divulgação (sem argumento original)
→ Livros que apenas repetem outro autor da lista
→ [Outros: _______________]

NÚMERO-ALVO DE LIVROS:
→ Mínimo: ___ | Ideal: ___ | Máximo: ___

CRONOGRAMA:
→ Fase 1 (Garimpagem): ___ dias/semanas
→ Fase 2 (Extração): ___ dias/semanas
→ Fase 3 (Tradução): ___ dias/semanas
→ Fase 4 (Interrogação): ___ dias/semanas
→ Fase 5 (Cartografia): ___ dias/semanas
→ Fase 6 (Síntese): ___ dias/semanas
→ Fase 7 (Verificação): ___ dias/semanas
```

---

## Fase 1 — Garimpagem (Seleção da Bibliografia)

```
PASSO 1.1 — LISTA LONGA (20-40 candidatos)

Fontes de descoberta:
[ ] Bibliografias de livros introdutórios sobre o tema
[ ] Programas de curso universitários
[ ] Recomendações de especialistas
[ ] Índice remissivo de enciclopédias especializadas
[ ] Referências cruzadas (quem cita quem)
[ ] Busca em bibliotecas/bases de dados
[ ] Sugestões de LLMs/IA (com verificação posterior)

| # | Autor | Título | Ano | Por que é candidato? |
|---|-------|--------|-----|---------------------|
| 1 |       |        |     |                     |

PASSO 1.2 — INSPEÇÃO (reduzir para 10-15)

Inspecione CADA candidato (use `leitura-inspecional`).
Para cada um, responda:

→ O livro aborda DIRETAMENTE o problema central ou subperguntas?
  [ ] Sim, centralmente  [ ] Tangencialmente  [ ] Não
→ O autor apresenta ARGUMENTO ORIGINAL ou apenas compila?
  [ ] Original  [ ] Compilação  [ ] Indeterminado
→ O livro é substancial o suficiente?
  [ ] Sim  [ ] Não (panfletário, superficial)
→ O autor dialoga com outros autores da lista?
  [ ] Sim — cita: _______________  [ ] Não

PASSO 1.3 — SELEÇÃO FINAL (6-10 livros)

Critério de diversidade: a lista final deve incluir:
→ [ ] Autores que CONCORDAM entre si (pelo menos 2)
→ [ ] Autores que DISCORDAM entre si (pelo menos 2)
→ [ ] Autores de diferentes ESCOLAS/TRADIÇÕES
→ [ ] Autores de diferentes ÉPOCAS (se relevante)
→ [ ] Pelo menos UM autor que você suspeita estar ERRADO
     (para testar seu próprio viés)

BIBLIOGRAFIA FINAL:

| # | Autor, Título | Posição (tese prevista) | Escola/Tradição |
|---|--------------|------------------------|-----------------|
| 1 |              |                        |                 |
| 2 |              |                        |                 |
| ... |            |                        |                 |
```

---

## Fase 2 — Extração (Passo 1 de Adler)

```
Para CADA livro da bibliografia final:

1. Inspecione NOVAMENTE, agora com foco em TRECHOS
   (não em avaliar o livro como um todo).

2. Para cada livro, preencha:

   LIVRO: [Título] — Autor: [Autor]

   | Capítulo/Seção | Páginas | Subpergunta que aborda | Citações-chave |
   |---------------|---------|-----------------------|----------------|
   |               |         |                       |                |

3. Extraia as CITAÇÕES LITERAIS mais importantes.
   → Prefira citações onde o autor FORMULA sua posição
     de forma clara e inequívoca.
   → Anote o contexto de cada citação (o autor está afirmando,
     refutando, concedendo, qualificando?).

4. Identifique o que NÃO está no livro:
   → Quais subperguntas este autor NÃO aborda?
   → O autor está SILENTE sobre algum aspecto crucial?

CONSOLIDAÇÃO DA EXTRAÇÃO:
Após extrair as passagens de TODOS os livros, crie um
ÍNDICE CRUZADO:

| Subpergunta | Livro 1 | Livro 2 | Livro 3 | ... | Livro N |
|-------------|---------|---------|---------|-----|---------|
| SQ1         | pp. X-Y | pp. A-B | —       |     | pp. M-N |
| SQ2         | —       | pp. C-D | pp. E-F |     | pp. O-P |
| ...         |         |         |         |     |         |

" — " = autor não aborda esta subpergunta
```

---

## Fase 3 — Tradução (Passo 2 de Adler)

```
CONSTRUÇÃO DA TERMINOLOGIA NEUTRA:

1. Liste os CONCEITOS ESSENCIAIS que aparecem em TODOS ou
   quase todos os livros.

2. Para cada conceito, mapeie como CADA autor o nomeia:

   | Conceito (termo neutro) | Autor 1 | Autor 2 | ... | Autor N |
   |------------------------|---------|---------|-----|---------|
   |                        |         |         |     |         |

3. Defina CADA termo neutro com precisão:
   → Definição operacional (como o termo será usado na análise)
   → NOTA: este termo NÃO pertence a nenhum autor

4. TRADUÇÃO: Para cada autor e cada conceito, escreva:
   "Quando o Autor X diz '[palavra do autor]', em nossos termos
    isso significa [termo neutro] com a seguinte qualificação:
    [como o autor especifica o conceito]."

VERIFICAÇÃO DA TRADUÇÃO:
→ A tradução faz JUSTIÇA ao que o autor realmente disse?
  (Teste: um defensor do Autor X aceitaria esta tradução?)
→ A tradução permite COMPARAÇÃO entre autores?
  (Teste: você consegue colocar dois autores lado a lado
   usando apenas os termos neutros e ver onde convergem/divergem?)
```

---

## Fase 4 — Interrogação (Passo 3 de Adler)

```
FORMULAÇÃO DAS QUESTÕES:

Transforme as subperguntas da Fase 0 em QUESTÕES que:

→ Sejam CLARAS e SEM AMBIGUIDADE
→ Possam ser RESPONDIDAS por cada autor (com a resposta
  podendo ser: "não aborda" / "não está claro")
→ Cubram o ESPECTRO completo do problema

ORDENE AS QUESTÕES:
Q1 (definição): ______________________________________
Q2 (definição): ______________________________________
Q3 (fato/relação): ___________________________________
Q4 (fato/relação): ___________________________________
Q5 (valor/implicação): ________________________________
Q6 (valor/implicação): ________________________________

MATRIZ DE RESPOSTAS:

| Questão | Autor 1 | Autor 2 | Autor 3 | ... | Padrão |
|---------|---------|---------|---------|-----|--------|
| Q1      |         |         |         |     |        |
| Q2      |         |         |         |     |        |
| ...     |         |         |         |     |        |

LEGENDA PARA RESPOSTAS:
→ [Resposta substantiva] — o que o autor diz
→ "Silente" — o autor não aborda
→ "Ambíguo" — o autor aborda mas não fica claro
→ "Implícito: [inferência]" — com citação que justifique
```

---

## Fase 5 — Cartografia (Passo 4 de Adler)

```
MAPA DE DIVERGÊNCIAS:

Para CADA questão onde há divergência, documente:

DIVERGÊNCIA 1: [Nome curto]

Questão: Q___

CAMPOS (posições identificadas):

CAMPO A:
→ Autores: [lista]
→ Posição: ___________________________________
→ Citação representativa: "___________________"
→ Força desta posição: _______________________
→ Fraqueza desta posição: ____________________

CAMPO B:
→ Autores: [lista]
→ Posição: ___________________________________
→ Citação representativa: "___________________"
→ Força desta posição: _______________________
→ Fraqueza desta posição: ____________________

[CAMPO C, se houver...]

RAIZ DA DIVERGÊNCIA:
[ ] Premissas diferentes
[ ] Definições diferentes dos termos
[ ] Evidências diferentes consideradas
[ ] Métodos diferentes
[ ] Valores/objetivos diferentes

ANÁLISE: ______________________________________

MAPA DE CONSENSOS (pontos onde todos ou quase todos concordam):
→ _________________________________________________
→ _________________________________________________
```

---

## Fase 6 — Síntese (Passo 5 de Adler)

```
Use o template do relatório da skill `leitura-sintopica`,
expandido com:

1. ESTADO DA QUESTÃO
   → Qual era o problema?
   → Como o problema evoluiu durante a investigação?
     (Sua compreensão do problema mudou? Como?)
   → Quantos autores/livros? Quantas passagens extraídas?

2. TERMINOLOGIA NEUTRA (resumo)
   → Quais foram os termos-chave da tradução?
   → Houve conceitos impossíveis de traduzir neutralmente?
     (Registre honestamente.)

3. CONSENSOS
   → O que se sabe com razoável certeza?
   → Esses consensos são sólidos ou frágeis?

4. DIVERGÊNCIAS (uma seção por divergência)
   → Quem defende o quê?
   → Por que divergem?
   → Qual posição parece mais sólida e por quê?
   → Há uma SÍNTESE possível que incorpore o melhor
     de cada posição?

5. LACUNAS
   → O que ninguém abordou?
   → Essas lacunas são acidentais (ninguém pensou)
     ou estruturais (ninguém CONSEGUE responder)?

6. SUA POSIÇÃO
   → Diante do mapa completo, qual é SUA conclusão?
   → Você mudou de posição durante a investigação?
   → Com que grau de certeza você sustenta sua posição?
     (Certeza / Alta confiança / Confiança moderada /
      Tentativa — sujeita a revisão)

7. AGENDA DE PESQUISA FUTURA
   → Que novas perguntas emergiram?
   → Que livros você gostaria de ter incluído mas não
     conseguiu (tempo, acesso, idioma)?
   → O que faria diferente em uma próxima investigação?
```

---

## Fase 7 — Verificação de Objetividade

```
CHECKLIST DE OBJETIVIDADE DIALÉTICA (Adler):

1. VIÉS DE SELEÇÃO:
   → A bibliografia inclui autores com os quais você DISCORDA?
     [ ] Sim  [ ] Não — ALERTA: sua seleção é tendenciosa
   → A bibliografia inclui autores de tradições/épocas diferentes?
     [ ] Sim  [ ] Não

2. VIÉS DE INTERPRETAÇÃO:
   → Você consegue explicar cada posição de forma que um DEFENSOR
     dessa posição aceitaria? (Teste do "interlocutor justo")
     [ ] Sim  [ ] Não para alguns autores: _______________
   → Você usou CITAÇÕES LITERAIS para sustentar cada interpretação?
     [ ] Sim  [ ] Não

3. VIÉS DE ÊNFASE:
   → Algum autor recebeu DESPROPORCIONALMENTE mais espaço no relatório?
     [ ] Sim: ___  [ ] Não
   → O autor que mais recebeu espaço é aquele com o qual você CONCORDA?
     [ ] Sim — ALERTA  [ ] Não

4. VIÉS DE JULGAMENTO:
   → Você descartou alguma posição sem dar RAZÕES?
     [ ] Sim  [ ] Não
   → Seu julgamento final reconhece os MÉRITOS das posições
     das quais discorda?
     [ ] Sim  [ ] Não — ALERTA

5. TESTE DO LEITOR EXTERNO:
   → Um leitor que NÃO CONHECE o assunto conseguiria, lendo
     seu relatório, entender:
     • Qual era o problema? [ ] Sim  [ ] Não
     • Quais são as posições em disputa? [ ] Sim  [ ] Não
     • Por que os autores discordam? [ ] Sim  [ ] Não
     • Qual é a SUA posição e por quê? [ ] Sim  [ ] Não

Se algum ALERTA foi disparado, volte à fase correspondente
e corrija antes de finalizar.
```

---

## Relatório Final do Projeto Sintópico

```
O relatório final completo está documentado em `leitura-sintopica`.
Use aquele template. O que ESTA skill adiciona é o REGISTRO DO PROJETO:

═══════════════════════════════════════════════════════
PROJETO SINTOPICO — REGISTRO DE WORKFLOW
Tema: ___________________________
Início: [Data] | Fim: [Data]
Duração total: [X semanas]
═══════════════════════════════════════════════════════

FASE 0 — DEFINIÇÃO: [Data] — [X horas]
FASE 1 — GARIMPAGEM: [Data] — [X horas]
  → Candidatos inspecionados: ___
  → Selecionados: ___
  → Rejeitados: ___ (motivos registrados)
FASE 2 — EXTRAÇÃO: [Data] — [X horas]
  → Total de passagens extraídas: ___
  → Total de páginas lidas: ___
FASE 3 — TRADUÇÃO: [Data] — [X horas]
  → Termos neutros estabelecidos: ___
FASE 4 — INTERROGAÇÃO: [Data] — [X horas]
  → Questões formuladas: ___
FASE 5 — CARTOGRAFIA: [Data] — [X horas]
  → Divergências mapeadas: ___
  → Consensos identificados: ___
FASE 6 — SÍNTESE: [Data] — [X horas]
FASE 7 — VERIFICAÇÃO: [Data] — [X horas]
  → Alertas de viés: ___ (todos resolvidos? [ ] Sim)

LIÇÕES APRENDIDAS:
→ O que faria diferente na próxima investigação:
→ Que habilidade de leitura mais se desenvolveu:
→ Que livro foi a maior surpresa (positiva ou negativa):

═══════════════════════════════════════════════════════
```

---

## Checklist de Conclusão

- [ ] Fase 0: Problema claro, subperguntas definidas, critérios estabelecidos
- [ ] Fase 1: Bibliografia garimpada, inspecionada e selecionada com diversidade
- [ ] Fase 2: Passagens extraídas de cada livro com citações literais
- [ ] Fase 3: Terminologia neutra estabelecida e testada
- [ ] Fase 4: Matriz de questões respondida por todos os autores
- [ ] Fase 5: Divergências mapeadas com raízes identificadas
- [ ] Fase 6: Síntese com conclusão fundamentada do investigador
- [ ] Fase 7: Verificação de objetividade concluída sem alertas pendentes
- [ ] Relatório final + Registro de workflow completos

---

## Boas Práticas

- **O problema é o REI**: Tudo — escolha de livros, extração de passagens, formulação de questões — serve ao PROBLEMA. Se uma fase está se desviando do problema, volte a ele.
- **A diversidade da bibliografia é sua PROTEÇÃO contra o viés**: Se você só lê autores com quem concorda, sua investigação não é sintópica — é uma caça a citações que confirmem o que você já pensa.
- **Extraia DEMAIS na Fase 2; depois CORTE**: É melhor ter passagens extras que você não usará do que descobrir na Fase 5 que faltou uma passagem crucial e ter que reler o livro.
- **O cronograma é uma HIPÓTESE, não um contrato**: Investigações sintópicas frequentemente revelam complexidades inesperadas. Ajuste o cronograma conforme avança — mas tenha UM cronograma. Sem prazos, projetos sintópicos tendem a nunca terminar.
- **A verificação de objetividade (Fase 7) é OBRIGATÓRIA, não opcional**: "A parcialidade pode manifestar-se de muitas maneiras sutis", alerta Adler. A Fase 7 é sua defesa contra si mesmo.
- **Use as skills menores durante o projeto**: `leitura-inspecional` na Fase 1. `termos-chave` na Fase 3. `as-quatro-perguntas` para cada livro. `critica-construtiva` para julgar cada autor. `radiografia-do-texto` para entender a estrutura de cada obra. O sintópico-builder ORQUESTRA todas as outras skills.
