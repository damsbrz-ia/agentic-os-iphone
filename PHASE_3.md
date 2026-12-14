# Assistant sur iPhone

Dans **Assistant**, choisis un workflow ou dicte une commande avec le clavier iOS. **Préparer** remplit le formulaire sans lire les données du workflow. **Planifier** crée une mission. Vérifie sa portée, sélectionne **Autoriser** puis **Exécuter la file**. Une commande inconnue est refusée.

| Commande | Données utilisées | Résultat |
| --- | --- | --- |
| briefing | Tâches, objectifs associés | Trois tâches ouvertes au maximum par priorité puis échéance, avec signalement des tâches bloquées |
| échéances | Tâches ouvertes datées | Nombre en retard à Paris et vingt premières échéances |
| notes planning | Notes et étiquettes | Recherche de « planning », vingt extraits maximum |
| doublons | Idées | Groupes identiques après normalisation des accents, de la casse et des espaces |
| catalogue | Compétences | Présence des champs name et description |
| codex Prépare un plan de test | Consigne et guide choisi | Fichier à transférer manuellement |

Les cinq premières commandes sont locales, gratuites, en lecture seule sur les données de phase 2. Une recherche de texte n’interprète pas les intentions. Le contrôle du catalogue ne juge pas la qualité des instructions. Les dates dépendent de l’horloge de l’appareil.

## Orchestration et autorisations

Damien contrôle les habilitations sous **Équipe et permissions**. Le CEO Agent applique le routage fixe du workflow, les priorités du briefing et les prérequis. Les dix managers sont des groupes de profils et des points de contrôle. Les vingt spécialistes sont des profils séquentiels. Cinq exécutent les règles locales. Tous peuvent être désignés dans une consigne Codex. Aucun ne peut appeler seul un service distant. Les noms Calendrier et Planning désignent ici des traitements des tâches locales, sans accès à Apple Calendrier.

Une mission ne peut dépendre que de missions existantes, ce qui exclut les cycles. Seul un prédécesseur terminé débloque la demande d’autorisation suivante. Un prédécesseur annulé maintient le blocage. Annule et recrée la mission dépendante pour changer ses prérequis. La suspension d’un profil révoque les autorisations non consommées. Chaque autorisation vaut une tentative. Trois tentatives au maximum. Les échecs nécessitent une nouvelle autorisation.

La file traite les missions locales éligibles dans l’ordre de création, dix au maximum par lancement. Elle vérifie le temps entre deux missions et après calcul (deux secondes, sans interruption forcée du JavaScript). Limites par mission de 5 000 fiches, trois millions de caractères de texte source et 50 000 caractères de sortie. Le contrôle local recalcule et compare la sortie sur le même instantané. Il vérifie la reproductibilité, sans garantir l’exactitude des données saisies. Les étapes synchrones sont horodatées dans le journal et enregistrées ensemble en fin de transaction. Aucun traitement en arrière-plan.

## Aller-retour Codex

1. Choisis **Mission Codex manuelle**, rédige la consigne et vérifie le spécialiste et la compétence. Relis le guide avant l’export. Désactive les guides indésirables dans Espace → Compétences.
2. Planifie et autorise. Appuie sur **Exporter pour Codex**. Seuls la consigne, le profil, le guide sélectionné, le protocole et les identifiants sont joints. Les notes, résultats antérieurs et autorisations restent sur l’appareil, sauf contenu recopié manuellement dans la consigne ou le guide.
3. Joins le fichier à une session Codex de ton choix. Demande à Codex de remplir le champ modele et de retourner cet objet seul en JSON. La session externe peut avoir ses propres limites ou coûts. Aucun transfert ni paiement automatique.
4. Dans la mission, importe le fichier reçu. Il doit reprendre exactement les valeurs format, id et ticket du modèle. Les champs result et evidence doivent contenir du texte non vide. Limites de 500 000 octets au total et 50 000 caractères par champ de réponse.
5. Contrôle les preuves avant **Valider les preuves** ou **Refuser**. Le ticket est à usage unique et ne prouve pas l’identité de l’auteur. Les données importées restent du texte. En cas de perte du fichier, invalide le ticket puis autorise un nouvel export dans la limite des tentatives.

## Confidentialité et développement

Les missions sont dans IndexedDB agentic-missions, séparée de agentic-local. Les rapports peuvent conserver des extraits de notes après suppression de la source. **Exporter le journal** inclut les résultats et les demandes, sans ticket actif. Cette archive est destinée à la lecture. La sauvegarde JSON de phase 2 ne restaure pas les missions. **Effacer les missions** supprime la file locale après confirmation. Préserver la même origine et le même profil. Éviter les modifications simultanées dans plusieurs onglets. Un conflit de révision exige un rechargement.

Dans apps/iphone, Assistant.tsx présente les commandes, orchestration.ts applique les règles, missionStore.ts assure les transactions. Les guides proviennent de catalog.ts et des modifications locales. Le briefing adapte Workflows/daily-standup.md et AGENTS.md. L’export Codex reprend le SKILL.md sélectionné. Les règles ne chargent jamais de code depuis les guides.

adapters.ts expose un moteur déconnecté et une fabrique de transport compatible avec les sorties textuelles du SDK Responses. Le transport n’est ni fourni ni activé. Avant tout branchement, prévoir une passerelle serveur authentifiée, des secrets côté serveur, un consentement explicite et un plafond de dépense contrôlé côté serveur. Les guides restent des entrées non fiables. Aucune consommation de jetons n’est inventée.

Depuis apps/iphone, exécuter npm ci, npm run build, npm run check:worker et TEST_WORKER=1 npm test -- --workers=1 avec Chromium Playwright installé. Depuis la racine, lancer python scripts/validate_skills.py et python scripts/validate_skill_eval_cases.py.
