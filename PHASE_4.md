# Phase 4 · Lire ses données sur iPhone

## Accueil et Assistant

Le noyau ouvre Assistant. Sa couleur et son mouvement suivent le chargement, l’opération locale et la file de missions. Les anneaux au repos indiquent la veille. Aucune animation n’indique une connexion IA. Les opérations brèves peuvent finir avant la prochaine image. Le détail persistant est dans les journaux.

Le bouton **Tester le micro**, lorsqu’il est disponible, mesure localement le volume après autorisation. Il ne transcrit ni n’enregistre le son. La mesure cesse après quinze secondes, à la fermeture de l’écran Assistant ou au passage en arrière-plan. La réduction des animations conserve le texte d’état et immobilise le noyau.

Sous **Personnaliser**, masque ou affiche les widgets. Planning montre la première échéance ouverte. Notifications compte les missions qui nécessitent un examen. Les workflows affichés sont les règles locales existantes. Aucun calendrier, service de notification ou moteur IA externe n’est activé.

## Mission Control

Depuis l’accueil, ouvre Mission Control. Les 32 profils représentent le propriétaire, le CEO, les dix managers et les vingt spécialistes. La liste sous la carte rend aussi les points superposés sélectionnables. Utilise le champ de recherche pour cibler un profil ou filtrer les missions. Le graphe conserve la hiérarchie. Les missions enregistrées ajoutent des points et des liens d’affectation ou de dépendance. Chaque fiche donne accès aux journaux concernés et aux guides disponibles.

Sélectionne une mission puis **Rejouer l’affectation**. Le trait suit la route consignée par l’orchestrateur, sans nouvelle exécution. Les résultats restent à vérifier selon les règles de la phase 3. Les commandes et autorisations restent dans Assistant.

## Deuxième cerveau

La galaxie regroupe les fiches locales et le catalogue livré avec le dépôt. Sélectionne **Mes fiches** pour masquer le catalogue. Le filtre Chronologie utilise les dates de création locales, de la plus récente à la plus ancienne. Les modèles sans date fiable en sont exclus. Les dispositions Galaxie, Catégories, Neurones et Arbre modifient les positions, jamais les liens.

Pour créer un lien, crée une note dont la première ligne est « Projet Orléans », puis écris [[Projet Orléans]] dans une autre. Le titre doit être unique parmi les fiches visibles. Les autres liens sont les objectifs explicitement attachés aux tâches, les chemins de documents cités et les étiquettes séparées par une virgule ou un point-virgule. Les fiches qui partagent une étiquette sont reliées à la première fiche du groupe. Les filtres et la pagination limitent les relations à la sélection affichée.

## Gestes, performance et récupération

Glisse pour tourner la vue 3D. Le bouton Rotation bascule vers le déplacement. Pince à deux doigts ou utilise les boutons de zoom. Recentrer restaure la caméra. Le mode 2D déplace la carte directement et mémorise le choix sur cet appareil.

Le rendu WebGL repose sur deux appels de dessin par mise à jour, sans boucle permanente pour les cartes. La projection est partagée avec la sélection et la vue SVG. Le canevas est plafonné à 800 pixels de côté. Chaque page contient jusqu’à 120 fiches ou missions, en plus de la hiérarchie. Les 800 premiers liens sont tracés. Les autres restent accessibles dans Relations. Le noyau utilise un canevas 2D séparé, ralentit en veille et s’arrête hors écran. Les deux bases IndexedDB restent inchangées.

Une erreur de création, de compilation graphique ou une perte du contexte WebGL déclenche le secours SVG. **Réessayer la 3D** relance le rendu. Si la carte rencontre une autre erreur React, la navigation et les écrans de données restent accessibles.

## Vérification

Depuis apps/iphone, exécuter npm ci, npm run build, npm run check:worker puis TEST_WORKER=1 npm test -- --workers=1. Dans un conteneur sans GPU, pour les tests uniquement, définir CHROMIUM avec le chemin du navigateur et SOFTWARE_GL=1 pour utiliser SwiftShader. Les tests de projection ne mesurent pas la fréquence d’affichage physique.

Sur iPhone, vérifier le zoom à deux doigts, le passage en arrière-plan, les autorisations du micro, le mode avion après chargement et le comportement thermique sur une session prolongée. Chaque URL de prévisualisation a son propre stockage. Une prévisualisation vide ne supprime pas les données de l’ancienne adresse.
