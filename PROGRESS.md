# Phase 1 · Agentic OS iPhone

Le code original est intact. Voir AUDIT.md et PROJECT_SPEC.md. Tableau de bord en français, date de Paris, notes et tâches locales modifiables, suppression confirmée, export Markdown, cache hors connexion et installation autonome préparés. Pas de compte, de serveur MCP, de synchronisation, de 3D ni d’agents actifs.

## Vérification

Depuis apps/iphone avec Node 24, lancer npm ci puis npm run build, npx playwright install chromium et npm test. Pour utiliser un navigateur existant, définir CHROMIUM avec le chemin du binaire. Compilation et deux scénarios Playwright validés sous Chromium Linux, aux largeurs 393 et 320 pixels. Le scénario principal coupe le réseau, recharge la page et vérifie la persistance. Safari et l’installation physique restent à vérifier.

## Mise en ligne après autorisation

Dans Cloudflare Pages, utiliser la branche de la PR pour une prévisualisation ou main après fusion. Définir apps/iphone comme racine, npm run build comme commande, dist comme sortie et NODE_VERSION à 24. Publier exclusivement dist sur une origine HTTPS dédiée. Le code est public. Configurer un contrôle d’accès avant publication si l’interface doit être privée.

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
