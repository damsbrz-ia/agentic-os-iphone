# Rapport de recette · Agentic OS iPhone

15 décembre 2026 · Phase 7 · Base a40e722 · Branche release/iphone-stable

**Décision proposée** — Version candidate pour prévisualisation et recette sur iPhone. Pas de validation matérielle ou de publication principale par ce rapport. Aucun compte externe connecté pour les tests. Aucun appel de modèle facturable. Les données de test sont fictives.

[État des 23 applications](CAPABILITIES.md) · [Inventaire des commandes](CONTROLS.md) · [Recette sur iPhone](INSTALL_IPHONE.md) · [Limites de sécurité](SECURITY.md)

## 1. Réellement testé

Les 42 scénarios Playwright ont été exécutés sous Chromium et WebKit 27.2 sur Linux, en incluant les tests de fonctions qui tournent dans Node. Le nombre de scénarios n’est pas un pourcentage de couverture. Les 169 modèles JSX de boutons, champs, sélecteurs et panneaux ont été inventoriés statiquement. Les contrôles issus de boucles peuvent avoir plusieurs états et destinations. Les parcours ci-dessous couvrent un sous-ensemble des clics possibles. Le contrôle statique ne garantit pas chaque combinaison de données ou de permissions.

| Phase | Essais et résultats observés |
|---|---|
| 1 · Fondations | Démarrage, manifeste, persistance, premier format IndexedDB, création et suppression, rechargement sans réseau, affichage compact |
| 2 · Cœur | Huit rubriques, import YAML et Markdown, export, restauration JSON en profil vierge, doublons, refus atomique, liens aux objectifs, édition des ressources locales |
| 3 · Orchestration | Cinq règles déterministes, autorisation unique, dépendance, suspension, nouvelle autorisation, annulation et journal. Pour chaque spécialiste, blocage du transfert par le profil, son manager ou le CEO. Guide retiré et ticket réutilisé refusés. Contrôle du résultat Codex sur fichier fictif |
| 4 · Visualisations | Sept widgets, noyau, personnalisation, refus micro, sélection et filtres, projection, absence et perte WebGL, repli 2D et navigation tactile simulée à 402 et 440 pixels CSS |
| 5 · Applications | Import PDF hors ligne, reconnaissance sur image synthétique, prénom entier et homonymes, repos, changements, dates de nuit dans ICS, activité, document texte, comparaison, objectif, projet, recherche, annulation de communication, ZIP et conflit de nom |
| 6 · Intégrations | Encodage des liens, annulation, briefing hors réseau, réponse OpenAI JSON et catalogue MCP de test avec session et pagination. Pour le test MCP, Service Worker désactivé afin de permettre l’interception Playwright. Les autres parcours hors ligne utilisent le vrai cache |
| 7 · Livraison | Deux onglets modifiant la même fiche, refus de mot de passe erroné, restauration d’une pièce jointe dans un profil vierge et refus de remplacement. Compilation, simulation Wrangler, ressources de production et repli SPA |

Les contrôles locaux complémentaires ont validé 47 compétences et trois fichiers de cas. Les résultats sont de 6/6 pour les scénarios sur réponses prédéfinies, 5/5 pour le routage et 3/3 pour la mémoire. Aucun modèle distant n’a été évalué.

## 2. Défauts et corrections

| Risque ou observation | Correction et contre-épreuve |
|---|---|
| Alerte npm élevée sur pdfjs-dist 5.7.284 | Passage à 6.5.438, installation propre, audit npm sans alerte signalée et nouvelle lecture du PDF |
| Échec de stockage des fichiers sous WebKit | Sérialisation des octets avant la transaction, lecture rétrocompatible. Import documentaire et aller-retour du coffre réussis |
| Écrasement possible entre deux fenêtres | Comparaison avant écriture dans la même transaction. Le brouillon reste ouvert en cas de conflit |
| Sauvegarde JSON limitée aux fiches | Export séparé .aos avec mot de passe. Restauration réservée à une base personnelle vierge, sans réactivation de permissions |
| Ticket réutilisable après suspension puis réactivation | Invalidation pendant la suspension et contrôle des guides retirés au niveau du moteur |
| Navigation imprécise et état IA ambigu | Connexions ouvre les intégrations, Notifications ouvre les missions, IA déclarée non connectée. Accès direct aux sauvegardes |
| Imports coûteux et mises à jour | Index de déduplication, plafond de 300 fichiers et 64 Mo par lot de fiches, notification de version en attente et purge réduite aux caches versionnés |
| Comparaison de pixels instable selon le moteur | Attente de la veille, contrôle d’un canevas peint puis comptage des rafraîchissements en mode réduit. Élimination d’un redessin redondant |

Un essai WebKit a reconnu « 0O8 » au lieu de « 08 ». L’import a été bloqué. La correction manuelle a rétabli les horaires attendus. Le test exige ce blocage si cette ambiguïté revient. Ne jamais valider sans relire le document original.

## 3. Performances et limites

Le dossier dist représente environ 7,3 Mo avant compression, principalement pour le PDF et l’OCR local. Vite avertit de deux modules dépassant légèrement 500 ko. Le module principal représente environ 164 ko compressés avec gzip. Le dernier passage de 360 projections de 152 points a pris 16 et 21 ms dans les deux suites, sur le banc Linux. Ce calcul ne mesure ni les images par seconde sur iPhone ni la consommation de batterie. Des documents volumineux et l’export privé peuvent mobiliser beaucoup de mémoire. La taille maximale de l’archive n’est pas une garantie de capacité sur appareil.

## 4. Validation iPhone encore requise

Suivre [INSTALL_IPHONE.md](INSTALL_IPHONE.md) avant fusion. En cas d’échec, bloquer la livraison pour les points suivants. Installation autonome et mise à jour sans perte, reprise hors ligne, restitution des fichiers, téléchargement et restauration chiffrée, lecture fidèle des horaires et import Apple. Tester aussi le microphone autorisé, VoiceOver, la rotation, les grandes polices, le mode économie d’énergie et une longue session 3D. Safari iOS et WebKit Linux ne sont pas interchangeables.

## 5. Indisponible ou non validé

Impossible d’attester la livraison d’un message, l’exécution native d’un raccourci, la disponibilité d’Apple Intelligence ou les autorisations d’un serveur tiers sans essai réel. Pas d’accès WhatsApp en lecture, de synchronisation automatique d’agenda ou de coffre, de moteur IA autonome, de notifications push, de restauration intégrale des missions ni de verrou applicatif. Les journaux sont consultables et exportables. Les données actives restent lisibles par la session locale. Aucun audit externe ni certification de sécurité.

## Reproduction

Dans apps/iphone avec Node 24, installer les dépendances des navigateurs sur la machine de test puis exécuter les commandes suivantes. Le poste de test isolé a nécessité un binaire Chromium externe, le rendu logiciel WebGL et une adaptation temporaire de l’énumération des interfaces réseau pour Wrangler. Ces réglages ne sont pas livrés.

```sh
npm ci
npm audit
npm run build
npm run check:worker
npx playwright install chromium webkit
TEST_WORKER=1 npm test -- --workers=1 --timeout=30000
TEST_WORKER=1 npm test -- --browser=webkit --workers=1 --timeout=30000
node audit-controls.mjs
```

À la racine du dépôt, utiliser les jeux de tests locaux.

```sh
python scripts/validate_skills.py
python scripts/validate_skill_eval_cases.py
python scripts/run_skill_evals.py --provider fixture
python scripts/run_routing_evals.py
python scripts/run_memory_impact_evals.py
```
