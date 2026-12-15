# Architecture iPhone

La PWA React et TypeScript est compilée par Vite dans apps/iphone/dist. Cloudflare Workers Static Assets livre des fichiers publics. Aucun stockage personnel côté hébergeur. Le catalogue est construit à partir des ressources explicitement importées par catalog.ts.

- main.tsx, item.ts et core.ts gèrent les fiches et les échanges Markdown et JSON dans agentic-local. Les modifications comparent la valeur attendue à la valeur stockée dans la transaction.
- Assistant.tsx, orchestration.ts et missionStore.ts gèrent les missions, leur révision et les décisions. Les cartes lisent cet état et les fiches.
- Personal.tsx et Planner.tsx utilisent agentic-private. Les documents sont sérialisés en données binaires avant ouverture de la transaction puis reconstitués en File à la lecture. Les anciens File restent lisibles. Un index des services évite de charger les pièces jointes à l’accueil.
- Backup.tsx traite l’archive privée sur place. Integrations.tsx gère les transferts choisis. Les profils MCP et préférences sont dans localStorage.
- worker.js précache les ressources de la version, sans données personnelles. Le code de lecture PDF et les écrans secondaires sont chargés à la demande mais téléchargés lors de la préparation hors ligne.
