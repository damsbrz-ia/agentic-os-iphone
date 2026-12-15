# Sécurité et limites

L’app est conçue pour un utilisateur d’un appareil verrouillé. Le site et ses ressources sont publics. Ne place jamais de fichier personnel, jeton, clé ou sauvegarde dans Git, le répertoire public ou une issue. Les exemples des tests sont fictifs. L’historique public antérieur n’est pas purgé.

Le stockage actif n’est pas chiffré par l’app. Une personne ou un script ayant accès à l’origine et à la session déverrouillée peut lire les données. Utilise le code de l’iPhone, évite la navigation privée et conserve des sauvegardes indépendantes. Pas de verrou biométrique applicatif. La suppression des données Safari ou un manque d’espace peut entraîner une perte.

Le fichier .aos utilise AES-GCM 256, un sel aléatoire de 16 octets, un nonce de 12 octets et PBKDF2 SHA-256 avec 600 000 itérations. La limite du contenu est de 64 Mio. Il est traité en mémoire. Un mauvais mot de passe ou une archive altérée bloque la restauration. Le mot de passe ne figure pas dans la sauvegarde. JSON, ZIP, ICS, Markdown, tickets et journaux exportés restent en clair.

Les profils MCP sont facultatifs. La politique de sécurité autorise les connexions HTTPS, sans liste fixe de domaines. Vérifie le serveur et son chemin, sans secret. La découverte n’envoie pas de cookies et refuse les redirections. N’envoie pas de secret par URL Obsidian ou Raccourcis. Les fichiers et guides importés sont des données non fiables. Les résultats Codex exigent une vérification humaine. Un ticket lie une réponse à une mission, sans authentifier son auteur.

Procédure de sauvegarde et limites dans [INSTALL_IPHONE.md](INSTALL_IPHONE.md). En cas de doute, n’envoie plus de fichiers, suspends le profil, invalide les tickets et conserve les originaux. Les tests de régression et npm audit ne constituent pas une garantie de sécurité.
