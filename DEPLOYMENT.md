# Livraison de la PWA

La racine Workers est apps/iphone. Utiliser Node 24, npm ci, npm run build, puis npm run check:worker pour la simulation. La configuration wrangler.toml déclare les ressources dans dist et le repli SPA. Le build de prévisualisation est indépendant de la version principale. Ne pas configurer Cloudflare Pages, de clé API ou de base distante.

1. Vérifier le commit de la PR et son contrôle Workers Builds. Comparer index.html, sw.js et les ressources hachées avec le build local. Vérifier HTTPS et les en-têtes.
2. Effectuer la [recette iPhone](INSTALL_IPHONE.md) avec des fichiers fictifs. Conserver les sauvegardes des données existantes. Une adresse de prévisualisation a son propre stockage.
3. Après validation du propriétaire uniquement, fusionner puis vérifier la publication de la branche principale sur son origine habituelle. Ne pas utiliser une URL de branche comme adresse permanente.
4. Si l’app détecte un Service Worker en attente, elle avertit l’utilisateur. Enregistrer les modifications et fermer les fenêtres avant réouverture. Le nouveau cache ne supprime pas les bases IndexedDB.
5. En cas de régression, conserver les données du site. Suspendre les modifications, exporter les données si possible et préparer une correction sur la même origine. Une version antérieure qui attend des objets File ne saura pas forcément lire les nouveaux documents binaires. Ne pas rétablir un ancien lecteur sur ces données sans vérifier la compatibilité dans une copie. Préférer un correctif conservant le lecteur actuel.

Les tests du dépôt ne déclenchent pas de publication. Les permissions de fusion, les quotas Cloudflare et le déploiement principal restent sous le contrôle du propriétaire.
