# Intégrations sur iPhone

Dans Safari, ouvre la version de ton choix puis Accueil → Intégrations. Pour la garder, touche Partager → Sur l’écran d’accueil. Garde la même adresse et le même mode d’ouverture. Les données de la prévisualisation, du site principal et de l’app installée peuvent être séparées. Attends « Hors ligne disponible » avant de couper Internet.

## 1. Choisir le mode

- Local · le briefing lit les tâches de ce navigateur au premier plan. Aucune IA ni dépense. Dans Intégrations, touche Calculer mon briefing.
- Raccourcis · iOS pilote le déclenchement. La destination peut elle-même utiliser Internet. L’app ne connaît ni le résultat ni le prix d’une action externe.
- Distant · la consultation MCP contacte uniquement le serveur choisi après confirmation. Aucun outil exécuté, aucun serveur permanent, aucune exécution planifiée sur le Web.

## 2. Lance Assistant, Siri et bouton Action

1. Dans Intégrations, touche l’adresse terminée par #assistant et copie-la.
2. Ouvre Raccourcis, touche +, ajoute l’action URL et colle l’adresse entière. Ajoute Ouvrir les URL en lui passant cette URL.
3. Nomme le raccourci « Lance Assistant ». Touche ▶ et vérifie que l’écran Assistant s’ouvre. Dis ensuite « Siri, Lance Assistant » si Siri est activé.
4. Dans Réglages → Bouton Action, choisis Raccourci puis Lance Assistant. Maintiens le bouton pour essayer.
5. Pour une routine matinale, duplique le raccourci, remplace #assistant par #briefing et nomme-le « Mon briefing ». Dans Raccourcis → Automatisation → + → Heure de la journée, choisis une heure puis ce raccourci. Garde la confirmation et déverrouille l’iPhone pour afficher la page. Pour arrêter, désactive cette automatisation.

## 3. Transmettre du texte à Raccourcis

1. Dans Raccourcis, crée « Assistant texte ». Ajoute Afficher le résultat. Dans le champ de texte, sélectionne la variable Entrée du raccourci. Si nécessaire, maintiens le champ pour choisir une variable.
2. Dans Intégrations, écris un exemple sans donnée sensible. Vérifie le nom, touche Lancer le raccourci puis confirme. Vérifie le texte dans Raccourcis.
3. Pour une autre action, duplique ce raccourci, modifie ses actions, puis reporte son nom exact dans l’app. Relis toutes ses actions avant de confirmer. Le texte transite dans une URL et peut être visible dans l’historique. Aucun mot de passe ni clé.

## 4. OpenAI via Apple Intelligence, facultatif

1. Pour rester hors ligne, garde la procédure 3. Ne poursuis que si tu autorises le transfert du texte au service externe.
2. Vérifie dans Réglages → Apple Intelligence et Siri si l’extension ChatGPT est disponible et autorisée. Garde les confirmations. Si iOS propose une utilisation sans compte, aucune connexion de compte n’est nécessaire. Arrête si un abonnement ou une connexion non souhaitée est demandé.
3. Duplique « Assistant texte » sous un autre nom. Avant Afficher le résultat, ajoute Utiliser le modèle. Choisis Modèle Extension (ChatGPT) et insère Entrée du raccourci dans la demande.
4. Dans Afficher le résultat, remplace l’entrée par la sortie du modèle. Lance le nouveau raccourci depuis Intégrations avec un texte fictif. Vérifie le résultat dans iOS. Si l’action ou le modèle manque, cette voie est indisponible sur ta configuration.
5. Pour arrêter, retire l’action ou désactive l’extension dans Réglages. Aucune session ni réponse n’est automatiquement récupérée dans la page.

## 5. Codex et fichiers OpenAI Responses

1. Dans Intégrations → Assistant et missions Codex, choisis Mission Codex manuelle. Rédige une consigne, relis le guide, planifie, autorise puis touche Exporter pour Codex.
2. Dans Fichiers, inspecte le JSON avant tout partage. Si tu disposes déjà d’une session autorisée et acceptes ses conditions, joins-le manuellement et demande de remplir le modèle fourni en conservant format, id et ticket, avec result et evidence.
3. Enregistre le JSON retourné dans Fichiers. Dans la mission, touche Importer le résultat JSON, puis contrôle les preuves avant validation. Invalide le ticket si nécessaire.
4. Séparément, si tu possèdes déjà une réponse brute de l’API Responses, enregistre-la en JSON dans Fichiers. Dans Intégrations → OpenAI Responses, touche Importer une réponse JSON. Sélectionne le fichier de moins de 2 Mo. Relis le modèle, le texte et les jetons déclarés avant de préparer une note.
5. Ce lecteur accepte les réponses terminées contenant du texte assistant. Il ignore les appels d’outils. Les fichiers Codex et les exports de conversations ne sont pas des réponses API. L’app ne sollicite aucune clé, ne lance aucun appel API facturable et ne vérifie pas le coût. Aucun relais API déployé.

## 6. Obsidian et Fichiers

1. Crée ou ouvre un coffre dans Obsidian. Pour une note courte, saisis son nom exact et le texte dans Intégrations, touche Créer dans Obsidian, confirme puis vérifie la nouvelle note dans Obsidian.
2. Pour un coffre complet, conserve une copie de secours. Dans Fichiers, ouvre le dossier du coffre accessible, sélectionne son contenu et choisis Compresser. Limite de 16 Mo pour le ZIP. Pour un grand coffre, travaille par dossier.
3. Touche Échanger un coffre ZIP → Importer un coffre. Sélectionne l’archive puis vérifie le nombre de conflits. Un fichier identique au même chemin est ignoré. Une version différente est renommée avec la mention conflit. Compare les copies dans Documents avant de les supprimer. Les liens ne sont pas réécrits.
4. Touche Exporter le coffre et les notes. Dans Fichiers → Téléchargements, touche le ZIP pour le décompresser. Inspecte les dossiers et copie les fichiers voulus dans un coffre accessible. Refuse tout remplacement imprévu.
5. Les Markdown importés conservent leurs octets, propriétés YAML, tags et [[liens]]. Les pièces jointes JPEG, PNG, WebP et PDF sont admises. Les notes locales sont ajoutées dans Agentic. Les extensions Obsidian ne sont pas installées. Aucune synchronisation permanente.

## 7. Serveurs MCP distants

1. Demande au fournisseur une adresse publique HTTPS gratuite, sans jeton, autorisant ton adresse de site via CORS. Ne saisis aucun secret dans le nom ou le chemin. Les profils et derniers catalogues sont conservés en clair dans ce navigateur.
2. Dans Intégrations → À distance, saisis le nom et l’adresse puis Ajouter sans connexion. Aucun test automatique.
3. Vérifie le domaine puis touche Tester le serveur. Confirme seulement si tu autorises cette requête. Le serveur voit l’adresse IP, l’origine Web, la version du client et les requêtes de découverte. Aucun cookie, fichier, texte personnel ou identifiant de compte n’est envoyé par l’app.
4. Contrôle le statut, la date, les capacités et les noms d’outils. Un dernier succès ne garantit pas une connexion actuelle. Pour retirer un profil, touche Oublier. Cela ne modifie aucun service externe.
5. Si le test échoue, vérifie Internet puis consulte le fournisseur. Le client exige Streamable HTTP 2025-06-18 avec réponses JSON, notification acceptée en HTTP 202 et en-tête Mcp-Session-Id exposé si nécessaire. Le fournisseur doit autoriser POST et les en-têtes Content-Type, MCP-Protocol-Version et Mcp-Session-Id. Limites de 12 secondes, cinq pages, 250 outils et 512 000 octets par réponse. OAuth, SSE seul, redirections et stdio indisponibles.
6. Le serveur Python d’origine fonctionne sur stdio. Les profils Atlassian, Google Calendar, Linear et Slack démarrent Node, Granola utilise uv. Safari ne lance pas ces processus. Aucun profil n’est activé. N’utilise une passerelle que si elle existe déjà, est autorisée et respecte les conditions ci-dessus.

## Références officielles

- https://support.apple.com/guide/shortcuts/run-a-shortcut-from-a-url-apd624386f42/ios
- https://support.apple.com/fr-fr/guide/iphone/iph78c41eaf8/ios
- https://help.openai.com/en/articles/10269382
- https://platform.openai.com/docs/api-reference/responses/create
- https://help.obsidian.md/uri
- https://modelcontextprotocol.io/specification/2025-06-18/basic/transports
