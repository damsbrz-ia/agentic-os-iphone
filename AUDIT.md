# Agentic OS · audit statique du 14 décembre 2026

[Source exacte](https://github.com/itseffi/agentic-os/tree/e54d0acfa6e8e61ac9085e7f69fbc10018050c93) · 184 fichiers suivis, même commit dans le dépôt cible. Les fichiers d’origine sont conservés. Licence MIT © 2025 itseffi, voir LICENSE. Aucun second fichier de licence trouvé dans l’arbre. L’inventaire ci-dessous couvre tous les chemins, la revue manuelle cible les composants exécutables et les instructions principales. Elle ne certifie pas chaque scénario ni les services tiers.

| Composant | Sur iPhone | Décision |
|---|---|---|
| AGENTS.md, CODEX.md, autres profils | Lecture directe, exécution via un agent distant | CODEX renvoie à AGENTS et privilégie .agents/skills. Aucun moteur autonome inclus. |
| GOALS, Tasks, Knowledge, Resources | Adaptation | Mémoire par relecture de fichiers, sans base vectorielle. BACKLOG est ignoré par Git. Export Markdown par élément avec métadonnées YAML pour les tâches, états n et d. IndexedDB reste distinct du dépôt. |
| 47 compétences et 11 procédures hors README | Lecture directe, orchestration à adapter | Les guides de revue, planification et décision demandent un agent pour agir. Le catalogue ci-dessous donne leurs chemins. |
| System/mcp/server.py | Hôte Python requis | mcp ≥1, PyYAML ≥6, anthropic ≥0.18 déclarés sans verrouillage. Lecture des tâches, création, dédoublonnage et modification locale. Effacement du backlog et purge possibles. Ne pas exposer ce serveur. |
| Intégrations | Services distants | Jira, Linear, Granola, Google Calendar et Slack exigent configuration et autorisations. Aucun accès activé. |
| setup.sh | Incompatible dans Safari | Script interactif qui écrit la configuration et crée des liens. Remplacé pour la phase 1 par une base locale vide. |
| scripts et Evals | Terminal requis | Validation des compétences, routage et impact mémoire. Aucun script amont exécuté. Les tests de la PWA sont indépendants. |
| Tutorials et documentation | Lecture directe | Conserver comme référence pour la suite. |

## Confidentialité et licences

L’application n’envoie ni tâches ni notes à GitHub. IndexedDB dépend de l’origine et du navigateur. Toute personne ayant accès à la session déverrouillée peut lire les données. Un effacement du stockage peut les supprimer. Exporter les éléments importants. Les fichiers Markdown exportés restent privés tant que leur propriétaire ne les partage pas.

React, React DOM et Scheduler sont distribués sous MIT avec mentions dans public/NOTICE.txt. Icônes originales. Le verrou npm recense aussi les licences de l’outillage dont Apache-2.0, ISC, BSD-3-Clause et MPL-2.0. Aucun outil Python livré dans le site.

## Inventaire du commit initial

Chaque entrée indique la taille en octets, le chemin et, si disponible, le premier titre Markdown.
- 803 `.agents/skills/README.md` Skills (Canonical)
- 1884 `.agents/skills/assumption-mapping/SKILL.md` Assumption Mapping
- 206 `.agents/skills/assumption-mapping/agents/openai.yaml`
- 1675 `.agents/skills/assumption-prioritization/SKILL.md` Assumption Prioritization
- 194 `.agents/skills/assumption-prioritization/agents/openai.yaml`
- 2058 `.agents/skills/atlassian-jira-sync/SKILL.md` Jira Issue Sync
- 180 `.agents/skills/atlassian-jira-sync/agents/openai.yaml`
- 1893 `.agents/skills/backend-design/SKILL.md` Backend Design
- 213 `.agents/skills/backend-design/agents/openai.yaml`
- 2214 `.agents/skills/brainstorming/SKILL.md` Brainstorming Ideas Into Designs
- 203 `.agents/skills/brainstorming/agents/openai.yaml`
- 1042 `.agents/skills/challenging-stakeholder-questions/SKILL.md` Challenging Stakeholder Questions
- 183 `.agents/skills/challenging-stakeholder-questions/agents/openai.yaml`
- 2218 `.agents/skills/competitor-analysis/SKILL.md` Competitor Analysis (Porter)
- 186 `.agents/skills/competitor-analysis/agents/openai.yaml`
- 2016 `.agents/skills/crux-diagnosis/SKILL.md` Strategic Crux Diagnosis
- 179 `.agents/skills/crux-diagnosis/agents/openai.yaml`
- 2252 `.agents/skills/davci/SKILL.md` DAVCI Decision Rights
- 178 `.agents/skills/davci/agents/openai.yaml`
- 1582 `.agents/skills/decision-journal/SKILL.md` Decision Journal
- 207 `.agents/skills/decision-journal/agents/openai.yaml`
- 1764 `.agents/skills/decision-reversibility/SKILL.md` Decision Reversibility Classification
- 200 `.agents/skills/decision-reversibility/agents/openai.yaml`
- 2080 `.agents/skills/difficult-conversations/SKILL.md` Difficult Conversation Prep
- 180 `.agents/skills/difficult-conversations/agents/openai.yaml`
- 1172 `.agents/skills/executive-update-review/SKILL.md` Executive Update Review
- 169 `.agents/skills/executive-update-review/agents/openai.yaml`
- 1585 `.agents/skills/experiment-design/SKILL.md` Experiment Design
- 185 `.agents/skills/experiment-design/agents/openai.yaml`
- 1880 `.agents/skills/frontend-design/SKILL.md` Frontend Design
- 220 `.agents/skills/frontend-design/agents/openai.yaml`
- 1867 `.agents/skills/google-calendar-schedule-check/SKILL.md` Calendar Schedule Check
- 203 `.agents/skills/google-calendar-schedule-check/agents/openai.yaml`
- 2138 `.agents/skills/granola-meeting-sync/SKILL.md` Meeting Sync
- 237 `.agents/skills/granola-meeting-sync/agents/openai.yaml`
- 1605 `.agents/skills/hidden-agendas/SKILL.md` Hidden Agenda Analysis
- 186 `.agents/skills/hidden-agendas/agents/openai.yaml`
- 1573 `.agents/skills/hypothesis-design/SKILL.md` Product Hypothesis Design
- 196 `.agents/skills/hypothesis-design/agents/openai.yaml`
- 1610 `.agents/skills/ideas-summary/SKILL.md` IDEAS Meeting Summary
- 194 `.agents/skills/ideas-summary/agents/openai.yaml`
- 1852 `.agents/skills/influence-strategies/SKILL.md` Influence Strategies (Cialdini)
- 198 `.agents/skills/influence-strategies/agents/openai.yaml`
- 1308 `.agents/skills/interview-cleanup/SKILL.md` Interview Transcript Cleanup
- 192 `.agents/skills/interview-cleanup/agents/openai.yaml`
- 1365 `.agents/skills/jtbd-clustering/SKILL.md` JTBD Forces Clustering
- 192 `.agents/skills/jtbd-clustering/agents/openai.yaml`
- 1644 `.agents/skills/jtbd-extraction/SKILL.md` JTBD Extraction from Interviews
- 177 `.agents/skills/jtbd-extraction/agents/openai.yaml`
- 1415 `.agents/skills/limit-based-strategy/SKILL.md` Limit-Based Strategy
- 207 `.agents/skills/limit-based-strategy/agents/openai.yaml`
- 1871 `.agents/skills/linear-issue-sync/SKILL.md` Linear Issue Sync
- 182 `.agents/skills/linear-issue-sync/agents/openai.yaml`
- 2441 `.agents/skills/llm-coding-guardrails/SKILL.md` LLM Coding Guardrails
- 174 `.agents/skills/llm-coding-guardrails/agents/openai.yaml`
- 1599 `.agents/skills/mece-analysis/SKILL.md` MECE Analysis
- 220 `.agents/skills/mece-analysis/agents/openai.yaml`
- 987 `.agents/skills/meeting-power-dynamics/SKILL.md` Meeting Power Dynamics
- 171 `.agents/skills/meeting-power-dynamics/agents/openai.yaml`
- 1168 `.agents/skills/message-framing-comms/SKILL.md` Message Framing And Comms
- 178 `.agents/skills/message-framing-comms/agents/openai.yaml`
- 2234 `.agents/skills/opportunity-solution-tree/SKILL.md` Opportunity Solution Tree (OST)
- 219 `.agents/skills/opportunity-solution-tree/agents/openai.yaml`
- 1169 `.agents/skills/ost-intake/SKILL.md` OST Intake
- 159 `.agents/skills/ost-intake/agents/openai.yaml`
- 1332 `.agents/skills/ost-target-selection/SKILL.md` OST Target Selection
- 181 `.agents/skills/ost-target-selection/agents/openai.yaml`
- 1893 `.agents/skills/power-map/SKILL.md` Stakeholder Power-Interest Map
- 189 `.agents/skills/power-map/agents/openai.yaml`
- 3013 `.agents/skills/prd-writing/SKILL.md` PRD Writing
- 175 `.agents/skills/prd-writing/agents/openai.yaml`
- 1477 `.agents/skills/problem-structuring/SKILL.md` Problem Structuring
- 182 `.agents/skills/problem-structuring/agents/openai.yaml`
- 1640 `.agents/skills/root-cause-analysis/SKILL.md` Root Cause Analysis
- 196 `.agents/skills/root-cause-analysis/agents/openai.yaml`
- 1954 `.agents/skills/signal-identification/SKILL.md` Signal Identification
- 187 `.agents/skills/signal-identification/agents/openai.yaml`
- 1859 `.agents/skills/slack-message-check/SKILL.md` Slack Message Check
- 196 `.agents/skills/slack-message-check/agents/openai.yaml`
- 1853 `.agents/skills/spec-writing/SKILL.md` Spec Writing
- 214 `.agents/skills/spec-writing/agents/openai.yaml`
- 1226 `.agents/skills/stakeholder-risk-review/SKILL.md` Stakeholder Risk Review
- 171 `.agents/skills/stakeholder-risk-review/agents/openai.yaml`
- 1336 `.agents/skills/structured-product-strategy/SKILL.md` Structured Product Strategy
- 217 `.agents/skills/structured-product-strategy/agents/openai.yaml`
- 3194 `.agents/skills/systematic-debugging/SKILL.md` Systematic Debugging
- 193 `.agents/skills/systematic-debugging/agents/openai.yaml`
- 2928 `.agents/skills/tdd/SKILL.md` Test-Driven Development (TDD)
- 184 `.agents/skills/tdd/agents/openai.yaml`
- 1008 `.agents/skills/value-chain-mapping/SKILL.md` Value Chain Mapping
- 189 `.agents/skills/value-chain-mapping/agents/openai.yaml`
- 2545 `.agents/skills/verification/SKILL.md` Verification Before Completion
- 187 `.agents/skills/verification/agents/openai.yaml`
- 2187 `.agents/skills/writing-plans/SKILL.md` Writing Plans
- 194 `.agents/skills/writing-plans/agents/openai.yaml`
- 607 `.gitignore`
- 11303 `AGENTS.md` Personal OS - AI Agent Instructions
- 11 `CLAUDE.md`
- 141 `CODEX.md` Codex Wrapper
- 0 `Evals/.gitkeep`
- 3087 `Evals/README.md` Session Evals
- 457 `Evals/memory/README.md` Memory Impact Evals
- 1634 `Evals/memory/cases.json`
- 2642 `Evals/memory/results/20260213T141841Z-memory-impact.json`
- 217 `Evals/memory/results/README.md` Memory Impact Eval Results
- 1241 `Evals/skills/README.md` Skill Evals
- 494 `Evals/skills/cases/tdd.json`
- 552 `Evals/skills/cases/verification.json`
- 548 `Evals/skills/cases/writing-plans.json`
- 557 `Evals/skills/fixtures/core-skills.md` Core Skill Eval Fixtures
- 369 `Evals/skills/fixtures/tdd.json`
- 302 `Evals/skills/fixtures/verification.json`
- 315 `Evals/skills/fixtures/writing-plans.json`
- 3444 `Evals/skills/results/20260212T171727Z-fixture.json`
- 3356 `Evals/skills/results/20260212T171746Z-fixture.json`
- 3348 `Evals/skills/results/20260212T171758Z-fixture.json`
- 3348 `Evals/skills/results/20260212T173258Z-fixture.json`
- 3348 `Evals/skills/results/20260213T141834Z-fixture.json`
- 2106 `Evals/skills/results/20260213T141834Z-routing.json`
- 220 `Evals/skills/results/README.md` Behavioral Eval Results
- 1120 `Evals/skills/routing_cases.json`
- 801 `GOALS.md` Goals
- 1200 `Knowledge/README.md` Knowledge
- 2104 `Knowledge/style-guide.md` Style Guide
- 0 `Knowledge/transcripts/.gitkeep`
- 1064 `LICENSE`
- 144 `OPENCLAW.md` OpenClaw Wrapper
- 138 `PI.md` Pi Wrapper
- 6910 `README.md`
- 1366 `Resources/README.md` Resources
- 79328 `Resources/assets/hero-banner-agentic-os.png`
- 2283 `System/README.md` System
- 1886 `System/integrations/README.md` Integrations
- 2184 `System/integrations/atlassian/README.md` Atlassian Integration
- 321 `System/integrations/atlassian/mcp-config.json`
- 1827 `System/integrations/atlassian/skills/jira-sync/SKILL.md` Jira Issue Sync
- 2202 `System/integrations/google-calendar/README.md` Google Calendar Integration
- 290 `System/integrations/google-calendar/mcp-config.json`
- 1633 `System/integrations/google-calendar/skills/schedule-check/SKILL.md` Calendar Schedule Check
- 4606 `System/integrations/granola/README.md` Granola Integration
- 3660 `System/integrations/granola/SETUP_SKILL.md` Setup Granola Integration Skill
- 288 `System/integrations/granola/mcp-config.json`
- 1903 `System/integrations/granola/skills/meeting-sync/SKILL.md` Meeting Sync
- 1865 `System/integrations/linear/README.md` Linear Integration
- 198 `System/integrations/linear/mcp-config.json`
- 1644 `System/integrations/linear/skills/issue-sync/SKILL.md` Linear Issue Sync
- 1950 `System/integrations/slack/README.md` Slack Integration
- 245 `System/integrations/slack/mcp-config.json`
- 1632 `System/integrations/slack/skills/message-check/SKILL.md` Slack Message Check
- 40305 `System/mcp/server.py`
- 40 `System/requirements.txt`
- 2062 `System/templates/config.yaml`
- 562 `System/templates/gitignore`
- 1168 `Tasks/README.md` Tasks
- 1267 `Tutorials/README.md` Tutorials
- 10728 `Tutorials/build-your-personal-os.md` Build Your Personal OS
- 3690 `Tutorials/markdown-and-structure.md` Structuring Context: Markdown & Directories
- 4359 `Tutorials/mcp-server-implementation.md` Understanding MCP: The "API for AI"
- 4278 `Tutorials/memory.md` Memory & Context
- 850 `Tutorials/openclaw-setup.md` OpenClaw Setup
- 1755 `Tutorials/pi-agent-setup.md` Pi Agent Setup
- 7672 `Tutorials/session-evals.md` Session Evals
- 2077 `Tutorials/subagents.md` Subagents (Optional Pattern)
- 5474 `Tutorials/tool-calling.md` Tool Calling & MCP
- 2850 `Tutorials/voice-training.md` Training Your Agent to Write in Your Voice
- 2297 `Workflows/README.md` Workflows
- 514 `Workflows/assumption-validation-pipeline.md` Assumption Validation Pipeline
- 2934 `Workflows/backlog-processing.md` Backlog Processing Workflow
- 654 `Workflows/core-strategy-development.md` Core Strategy Development
- 1457 `Workflows/daily-standup.md` Daily Standup Workflow
- 651 `Workflows/decision-quality-pipeline.md` Decision Quality Pipeline
- 625 `Workflows/meeting-prep-and-recap.md` Meeting Prep And Recap
- 498 `Workflows/opportunity-mapping-pipeline.md` Opportunity Mapping Pipeline
- 939 `Workflows/research-to-feature-pipeline.md` Research To Feature Pipeline
- 673 `Workflows/stakeholder-politics-copilot.md` Stakeholder Politics Copilot
- 3064 `Workflows/weekly-review.md` Weekly Review Workflow
- 2075 `Workflows/wrap-up-protocol.md` Phase Wrap-Up Protocol
- 3301 `scripts/run_memory_impact_evals.py`
- 3205 `scripts/run_routing_evals.py`
- 7048 `scripts/run_skill_evals.py`
- 1581 `scripts/validate_skill_eval_cases.py`
- 4317 `scripts/validate_skills.py`
- 7838 `setup.sh`
- 14 `skills` → .agents/skills (lien symbolique)

## Phase 7 · Audit de la PWA

L’inventaire historique ci-dessus concerne le dépôt initial. Pour la version iPhone actuelle, consulter le [rapport de recette](TEST_REPORT.md), le [registre des commandes](CONTROLS.md), la [matrice fonctionnelle](CAPABILITIES.md) et les [limites de sécurité](SECURITY.md). La PWA utilise désormais Workers Static Assets. Les évaluations locales ont été exécutées sur jeux de données fictifs.
