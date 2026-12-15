# Phase 1 · Agentic OS iPhone

Le code original est intact. Voir AUDIT.md et PROJECT_SPEC.md. Tableau de bord en français, date de Paris, notes et tâches locales modifiables, suppression confirmée, export Markdown, cache hors connexion et installation autonome préparés. Pas de compte, de serveur MCP, de synchronisation, de 3D ni d’agents actifs.

## Vérification

Depuis apps/iphone avec Node 24, lancer npm ci puis npm run build, npx playwright install chromium et npm test. Pour utiliser un navigateur existant, définir CHROMIUM avec le chemin du binaire. Compilation et deux scénarios Playwright validés sous Chromium Linux, aux largeurs 393 et 320 pixels. Le scénario principal coupe le réseau, recharge la page et vérifie la persistance. Safari et l’installation physique restent à vérifier.

## Mise en ligne après autorisation

Utiliser les paramètres Workers indiqués dans la section du 15 décembre ci-dessous. Conserver la même origine HTTPS pour retrouver les données du navigateur.

Sur iPhone, ouvrir l’URL HTTPS dans Safari, choisir Partager puis Sur l’écran d’accueil et Ajouter. Lancer depuis l’icône, attendre « Hors ligne disponible », créer une note et cocher une tâche. Fermer puis rouvrir en mode avion et vérifier les deux onglets. Utiliser l’application installée pour les données réelles, car Safari et l’application peuvent avoir des stockages distincts.

# Phase 2 · Espace local · 15 décembre 2026

Base main d23a853, après fusion de la première PR. Les deux tests de phase 1 passent avant modification. La base agentic-local et la collection items conservent leur version. Les données existantes sont lues sans conversion destructive, sur la même origine et dans le même profil.

## Utilisation

Dans **Espace**, choisir une rubrique puis **＋ Créer**, ou utiliser le sélecteur de fichiers de cette rubrique. **Tout** recherche dans les différentes rubriques, sans tenir compte des accents ou des majuscules. Ouvrir un élément pour le modifier, l’exporter ou consulter ses versions textuelles précédentes (dix maximum).

| Source | Rubrique et comportement |
| --- | --- |
| Knowledge | Notes Markdown, étiquettes et recherche |
| Tasks | Tâches classées par priorité P0 à P3 puis échéance, états n/s/b/d, catégorie, contexte et objectif |
| GOALS.md | Objectifs personnels avec lien par identifiant depuis les tâches. Le modèle original figure dans Instructions. |
| BACKLOG.md | Idées transformables en tâches après enregistrement. Le texte complet est conservé dans le contexte. |
| Workflows | 11 procédures originales et création de guides personnels |
| .agents/skills | 47 compétences canoniques, édition du SKILL.md et indicateur local de disponibilité |
| Evals | Guide, cas de mémoire, routage et comportement. Création de comptes rendus et lecture de cas JSON. |
| AGENTS.md et CODEX.md | Instructions et références originales, consultables hors ligne |

La liste explicite de catalog.ts limite les sources embarquées aux documents publics sélectionnés. Les corrections locales remplacent leur affichage sur cet appareil. Réinitialiser une ressource supprime sa copie locale. Aucun fichier personnel n’est envoyé au dépôt. Les instructions, compétences et procédures sont des documents, sans exécution automatique.

## Transfert et limites

- **Sauvegarde JSON** exporte tous les éléments locaux, modifications et historiques. Le catalogue inchangé reste fourni par l’application. Conserver cette copie non chiffrée dans un emplacement privé.
- Restaurer le fichier JSON depuis une rubrique. La fusion ajoute les identifiants absents après confirmation et conserve les versions déjà présentes. Pour retrouver exactement un instantané, utiliser un profil vierge.
- L’import Markdown crée une fiche par fichier dans la rubrique choisie. Pour les tâches, le frontmatter YAML fournit le titre et les métadonnées. Les fichiers GOALS et BACKLOG multiligne restent des documents entiers. Les exports unitaires servent à l’échange de contenu. Utiliser le JSON pour conserver tous les liens et réglages.
- Pour une sauvegarde après mise à jour, fermer puis rouvrir l’application en ligne afin que la nouvelle version du service worker prenne le relais. Tester ensuite hors connexion depuis l’icône.

## Vérification

Depuis apps/iphone, npm ci, npm run build et npm test avec Chromium. Huit scénarios couvrent le parcours initial, l’affichage compact, le catalogue, la conversion d’idée, le transfert Markdown/YAML et JSON, le refus atomique des lots invalides, les anciennes données, les liens d’objectifs et les opérations dans chaque rubrique. Les validateurs Python du dépôt confirment 47 compétences et 3 fichiers de cas comportementaux. La vérification physique sur iPhone et le déploiement HTTPS restent à faire.

## 15 décembre 2026 · Correctif Workers Static Assets

Le contrôle GitHub Workers Builds de 419d2f0 a échoué. Son résumé public ne contient pas les journaux de compilation. Localement, npm ci et npm run build réussissaient sur ce commit. Wrangler en mode dry-run signalait l’absence d’un point d’entrée ou d’un dossier d’assets avec la configuration Pages. Le fichier wrangler.toml déclare désormais [assets], le dossier ./dist et le repli SPA. Le service worker du navigateur reste indépendant du déploiement Cloudflare.

### Paramètres Workers Builds à vérifier dans le tableau de bord

| Champ | Valeur |
| --- | --- |
| Worker existant | agentic-os-iphone |
| Répertoire racine | apps/iphone |
| Node | 24.24.0 dans .node-version, même valeur pour NODE_VERSION si définie |
| Dépendances | npm ci avec les dépendances de développement, Wrangler 4.173.1 verrouillé |
| Compilation | npm run build |
| Version de prévisualisation hors production | npx wrangler preview |
| Déploiement de production après validation uniquement | npx wrangler deploy |

Garder le dépôt complet accessible au build pour les imports du catalogue. Ne pas sélectionner dist comme racine. Seuls ses fichiers sont servis. Aucun script serveur, stockage distant ou abonnement supplémentaire requis.

### Contrôles

Dans apps/iphone, exécuter npm ci puis npm run build et npm run check:worker. Après installation de Chromium pour Playwright, lancer npm test puis TEST_WORKER=1 npm test -- --workers=1. Les neuf scénarios passent sous Workers local avec Node 24.24.0 et Chromium. Le conteneur de test a nécessité de limiter la détection des interfaces réseau à la boucle locale via un préchargement Node temporaire, hors dépôt. Le nouveau test compare les ressources servies à dist, vérifie le repli HTML, les en-têtes CSP et le cache de sw.js. Aucun changement de schéma IndexedDB ni de logique applicative. Une URL de prévisualisation distincte dispose de sa propre base locale.

Le contrôle Workers Builds du nouveau commit doit être vert avant toute fusion ou phase 3. La validation locale seule ne confirme pas le déploiement distant.

### Diagnostic du contrôle Cloudflare sur 4866504

Le journal privé confirme la racine /apps/iphone, Node 24.24.0, la réussite de npm run build et l’échec de npx wrangler preview avec Wrangler 4.173.1. La commande exige un bloc [previews] même vide. Ce bloc est ajouté sans modifier les assets ni la production. La validation distante se lit dans le contrôle Workers Builds du dernier commit de la PR nº 2.

## Phase 3 · 15 décembre 2026

La prévisualisation Workers de la phase 2 a réussi sur a0e8a4f. La phase 3 part de main après fusion de la PR nº 2, commit 214d717. Voir [le guide de l’Assistant](PHASE_3.md).

- Routage par règles, CEO Agent, dix managers et vingt profils, suspension et autorisation par tentative, file locale avec dépendances, journaux et vérifications.
- Cinq workflows déterministes. Passerelle Codex manuelle avec un guide original ou personnalisé, contrôle de ticket et validation explicite des preuves. Adaptateur IA non connecté.
- État des missions isolé dans IndexedDB. Aucun changement de schéma pour les notes, tâches ou données existantes. Aucun service externe activé.
- Compilation TypeScript/Vite, contrôle Wrangler et 16 scénarios Playwright réussis avec Chromium et Workers local. Même limitation de détection réseau du conteneur que pour le correctif précédent. Les validateurs Python confirment 47 compétences et 3 fichiers de cas. Les tests de transfert portent sur le format et les contrôles d’import, sans appel à un modèle. Safari sur iPhone physique reste à tester.

## Phase 4 · 15 décembre 2026

Branche feat/iphone-visuals, créée depuis main après fusion de la phase 3, commit 320f673. [Guide des cartes et du tableau de bord](PHASE_4.md).

- Accueil crème et bordeaux, mode sombre automatique, personnalisation des widgets, noyau animé lié à la file et aux opérations réelles. Indicateur sonore facultatif, sans enregistrement.
- Mission Control représente profils, missions, dépendances, statuts et journaux. La relecture d’une affectation utilise le journal existant. Galaxie des fiches et du catalogue, cinq dispositions, recherche, filtres et ouverture de la fiche source.
- WebGL à la demande, mode SVG 2D et secours en cas d’erreur. Conservation des bases locales et du mécanisme de prévisualisation Workers.
- Compilation et contrôle de déploiement à blanc réussis. 23 tests sous Workers local et Chromium, dont les régressions des phases précédentes, plus un test unitaire de projection. Refus du micro, initialisation WebGL impossible, perte de contexte avec rétablissement, sélection, journal, filtres, mode sombre et mouvement réduit couverts. Formats tactiles simulés de 402 × 874 et 440 × 956 pixels CSS, densité 3. WebGL logiciel pour les tests. Même adaptation temporaire de détection réseau que pour la phase 2. Validation des 47 compétences et des 3 fichiers d’évaluation réussie.
- Reste à vérifier sur appareil physique sous Safari, notamment le son réel, la consommation énergétique et le comportement de la PWA installée.

## Phase 5 — Applications personnelles · 15 décembre 2026

Branche feat/iphone-personal issue de main (df131ab). [Guide d’utilisation et limites](PHASE_5.md).

- Planning PDF et image avec OCR local, sélection d’une ligne, comparaison, validation et historique. Calendrier mensuel, activités et export ICS en heure de Paris.
- Documents, projets liés aux objectifs, préparation des communications, recherche locale et échanges ZIP avec Obsidian.
- Stockage IndexedDB séparé pour les données privées. Les tests utilisent uniquement des exemples fictifs.
- Compilation et essai Wrangler sans publication. Couverture Playwright des huit applications, des refus de validation, du traitement hors ligne et des services de nuit. Import Apple et performances sur iPhone physique à vérifier.

## Phase 6 — Intégrations · 15 décembre 2026

Branche feat/iphone-integrations depuis main (ff65cc3). [Guide iPhone](PHASE_6.md) inclus dans l’écran Intégrations et disponible hors ligne après chargement.

- Briefing local au premier plan, liens pour Siri et Raccourcis, transfert explicite vers Obsidian, conservation des conflits ZIP. Aucun déclencheur en arrière-plan dans la PWA.
- Catalogue MCP distant en lecture seule. Profils sur l’appareil, test manuel sans cookies, sans secret et sans exécution d’outil. La politique réseau autorise les connexions HTTPS des profils configurables. Les processus stdio d’origine restent désactivés.
- OpenAI via le modèle Extension de Raccourcis si disponible, échange Codex manuel et lecture de fichiers Responses. Aucun relais payant ni connexion automatique.
- Vérification sous Chromium sur Workers local. Les échanges MCP sont interceptés par Playwright et les fichiers sont fictifs. Lancement iOS, fournisseur MCP réel et compte OpenAI non testés.

## Phase 7 · Version candidate du 15 décembre 2026

Branche release/iphone-stable depuis main a40e722 après la phase 6. Démarrer par [TEST_REPORT.md](TEST_REPORT.md) et [CAPABILITIES.md](CAPABILITIES.md). Les documents des phases précédentes décrivent l’état de leur époque.

- Corrections du stockage WebKit, des conflits de fiches, de la suspension des tickets, de la navigation et du cache. Mise à niveau de la bibliothèque PDF. Archive personnelle chiffrée séparée de la sauvegarde JSON.
- Nouveaux modules Backup.tsx et item.ts, inventaire reproductible audit-controls.mjs, tests release.spec.ts et navigation.spec.js. Les documents racine détaillent architecture, sécurité, installation, exploitation, profils et limites.
- Recette Linux Chromium et WebKit, compilation Node 24 et simulation Workers. Aucun service supplémentaire. La prochaine étape est la [recette matérielle](INSTALL_IPHONE.md) sur la prévisualisation avant autorisation de fusion. Vérifier ensuite l’origine de production. Ne jamais effacer les données pour réaliser une migration.
