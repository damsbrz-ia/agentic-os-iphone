# Phase 1 · Agentic OS iPhone

Le code original est intact. Voir AUDIT.md et PROJECT_SPEC.md. Tableau de bord en français, date de Paris, notes et tâches locales modifiables, suppression confirmée, export Markdown, cache hors connexion et installation autonome préparés. Pas de compte, de serveur MCP, de synchronisation, de 3D ni d’agents actifs.

## Vérification

Depuis apps/iphone avec Node 24, lancer npm ci puis npm run build, npx playwright install chromium et npm test. Pour utiliser un navigateur existant, définir CHROMIUM avec le chemin du binaire. Compilation et deux scénarios Playwright validés sous Chromium Linux, aux largeurs 393 et 320 pixels. Le scénario principal coupe le réseau, recharge la page et vérifie la persistance. Safari et l’installation physique restent à vérifier.

## Mise en ligne après autorisation

Dans Cloudflare Pages, utiliser la branche de la PR pour une prévisualisation ou main après fusion. Définir apps/iphone comme racine, npm run build comme commande, dist comme sortie et NODE_VERSION à 24. Publier exclusivement dist sur une origine HTTPS dédiée. Le code est public. Configurer un contrôle d’accès avant publication si l’interface doit être privée.

Sur iPhone, ouvrir l’URL HTTPS dans Safari, choisir Partager puis Sur l’écran d’accueil et Ajouter. Lancer depuis l’icône, attendre « Hors ligne disponible », créer une note et cocher une tâche. Fermer puis rouvrir en mode avion et vérifier les deux onglets. Utiliser l’application installée pour les données réelles, car Safari et l’application peuvent avoir des stockages distincts.
