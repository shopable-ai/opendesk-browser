---
title: Language Study · Language Learning Extension
status: design_only
updated: 2026-12-07
project_id: PROD-LANG-LEARN-001
brand: Language Study
---

# Language Study · 语言学习

> A browser-based language learning assistant. Turn everyday reading and writing into contextual vocabulary learning, meaning-first correction, and personal practice.

## Product identity

| Field | Decision |
|---|---|
| English name | **Language Study** |
| Chinese name | **语言学习** |
| Project directory | `projects/language-study/` |
| Project ID | `PROD-LANG-LEARN-001` |
| Product category | AI language learning assistant |
| Status | Product design and research; no implementation is claimed |

## Product objective

Help users learn the language they already encounter in the browser:

- save words and phrases with their actual context;
- understand word meanings, grammar, and usage;
- receive writing corrections that preserve the intended meaning;
- distinguish definite errors from acceptable variants and optional style suggestions;
- identify recurring personal error patterns;
- create targeted exercises and spaced review;
- measure independent use, delayed retention, and transfer to new contexts.

The product is not just a translator, dictionary, grammar checker, or flashcard list. Its central goal is to help users communicate accurately now and gradually improve their own language ability.

## Canonical design and knowledge owner

The product and language-learning knowledge specifications are maintained in the `ai-life-system` repository:

- Product blueprint: `20_products/language-learning/`
- Vocabulary and knowledge model: `02_learning/00_project/VOCABULARY-AND-KNOWLEDGE-MODEL.md`
- Language error taxonomy: `02_learning/00_project/LANGUAGE-ERROR-TAXONOMY.md`
- Error severity and priority: `02_learning/00_project/ERROR-SEVERITY-AND-PRIORITY-MODEL.md`
- Personalized corrective feedback: `02_learning/00_project/PERSONALIZED-CORRECTIVE-FEEDBACK.md`
- Adaptive learning engine: `02_learning/00_project/ADAPTIVE-LEARNING-ENGINE.md`
- Corpus and open-data research: `02_learning/10_research/ERROR-CORPUS-AND-OPEN-DATA-RESEARCH.md`

Do not duplicate those knowledge definitions in this source directory. The product folder owns implementation-specific decisions, code, previews, and acceptance evidence.

## Core product safeguards

1. Protect the user's intended meaning before optimizing fluency.
2. Do not treat style preferences or regional variants as definite errors.
3. Keep L1 writing and L2 learner error models distinct.
4. Do not infer a stable personal weakness from one correction.
5. Make corrections reviewable, reversible, and confidence-aware.
6. Keep personal vocabulary, original writing, error history, and learner profiles in a private user-controlled store, not Git.
7. Do not capture all page content by default; process only user-selected text and the minimum necessary context.
8. Do not claim learning progress from accepted AI corrections; use independent production, delayed retention, and new-context transfer.

## 语言智能学习系统

[产品参考与语言错误知识宇宙](docs/LANGUAGE-INTELLIGENT-LEARNING-SYSTEM.zh-CN.md)记录网页生词学习、母语与第二语言写作纠错、错误覆盖范围和个性化练习的浏览器场景，并提供共享规格入口。

## R1 implementation handoff

Start with the [first browser workflow and acceptance criteria](docs/R1-SCOPE-AND-ACCEPTANCE.zh-CN.md). It records the candidate learning scenario, documented SDK boundaries, and the checks to carry from the interactive prototype into Chrome.

## Phased delivery

- **R1 — Scope and feasibility:** select one initial language pair and one real browser workflow; confirm extension integration boundaries and available language resources.
- **R2 — Meaning-first MVP:** select text → diagnose → minimal correction → visible diff → accept, edit, or dismiss.
- **R3 — Personal learning:** private error records, recurring-pattern detection, targeted practice, and spaced review.
- **R4 — Expansion:** more languages, varieties, reading support, academic writing, and professional language after per-language validation.

Do not start with a large SaaS backend, graph database, or orchestration framework. First prove a small end-to-end workflow with measurable quality.

## Naming and search

The product name is **Language Study**. The source directory is `language-study` because it is easy to type and matches the product name.

The directory name is an engineering and repository-discovery choice; it does not directly determine Chrome Web Store ranking. Store discovery depends on the actual listing title, summary, description relevance, category, localization, quality, ratings, and usage signals. Use the phrase “language learning” naturally in the store description where it accurately describes real features. Do not keyword-stuff metadata.

See the naming and SEO decision in [ai-life-system naming and SEO](https://github.com/shopable-ai/ai-life-system/blob/main/20_products/language-learning/NAMING-AND-SEO.md).

## Current non-goals

- No complete SaaS or account system is approved.
- No specific AI provider, model framework, graph database, or backend is selected.
- No language pair is yet approved as the first MVP target.
- No implementation, installable extension, Chrome acceptance, or user-learning result is claimed.
