# Applications personnelles sur iPhone

Depuis l’accueil, ouvre Applications. Attends « Hors ligne disponible » avant de couper le réseau. Chaque adresse de prévisualisation a son propre stockage.

## Planning et Calendrier

1. Saisis ton prénom tel qu’il apparaît sur la ligne, le mois de référence et les horaires de tes codes. Vérifie les valeurs proposées pour O, S et C.
2. Importe un PDF ou une image lisible. Le navigateur extrait le texte ou utilise la reconnaissance optique française sur l’appareil. Les tableaux complexes et les scans flous peuvent décaler les colonnes. Compare toujours avec l’original.
3. En cas d’ambiguïté, recadre sur un seul tableau ou corrige le texte puis relance l’analyse. Par exemple, utilise deux lignes comme celles-ci.

```text
01/02/2028 02/02/2028 03/02/2028
Alex O R 17:00-01:30
```

4. Vérifie les dates et les changements, coche la case et valide. Une date absente conserve son service précédent. Un repos explicite R le retire. Les versions restent consultables. Le total est calculé sans déduire les pauses.
5. Pour le mois souhaité, confirme l’export puis importe le fichier ICS dans Calendrier Apple. Un calendrier dédié facilite le remplacement des anciens événements. Vérifie les doublons et supprime manuellement les services annulés. Aucune synchronisation automatique.
6. Dans Calendrier, ajoute tes activités et règle tes préférences de sommeil. Les suggestions ne programment aucune alarme système.

## Autres applications

- Documents conserve les originaux importés ici et permet de rechercher et comparer leur texte, puis de créer une note ou une tâche.
- Projets permet de suivre le travail et de le rattacher aux fiches existantes dans Objectifs.
- Communication prépare une action vers une application externe après confirmation. Le navigateur ne vérifie pas la livraison.
- Recherche interroge les données locales. Obsidian échange des fichiers Markdown et pièces jointes via une archive ZIP.

## Confidentialité et vérifications

Le module Planning conserve les horaires validés dans IndexedDB. Le fichier source et les lignes des collègues ne sont pas ajoutés à l’historique. Évite de classer un planning collectif dans Documents si tu ne souhaites pas en conserver une copie. Les données locales ne sont pas chiffrées par l’application. La sauvegarde du socle ne couvre pas la base agentic-private. Effacer les données du site peut entraîner une perte définitive. Garde tes originaux et protège les exports.

Depuis apps/iphone avec Node 24, exécuter npm ci, npm run build, npm run check:worker puis TEST_WORKER=1 npm test avec Chromium installé pour Playwright. Les fichiers de test sont générés en mémoire. Sur appareil, vérifier la sélection de fichiers, la lisibilité du tableau, le fonctionnement hors ligne et l’import ICS avant toute utilisation régulière.
