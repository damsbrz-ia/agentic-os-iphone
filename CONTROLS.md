# Inventaire des commandes

Contrôle statique des modèles JSX. Une boucle peut créer plusieurs instances. Le lien vers un gestionnaire ou un formulaire ne prouve pas l’exécution sur iPhone.

| Emplacement | Commande ou expression | Liaison |
|---|---|---|
| Assistant.tsx L123 | input | onChange |
| Assistant.tsx L220 | "notes planning" | onChange |
| Assistant.tsx L230 | Préparer | onClick |
| Assistant.tsx L237 | Équipe et permissions | details |
| Assistant.tsx L246 | Manager {m} | details |
| Assistant.tsx L291 | "Workflow" | onChange |
| Assistant.tsx L309 | textarea | onChange |
| Assistant.tsx L321 |  {agents.map((a) =  (  option key={a} {a} /option  ))}  | onChange |
| Assistant.tsx L329 |  {guides.map((i) =  (  option key={i.id} value={i.id}  {title(i)}  / | onChange |
| Assistant.tsx L341 | Guide joint au fichier | details |
| Assistant.tsx L348 | Règle appliquée | details |
| Assistant.tsx L370 | Dépendances | details |
| Assistant.tsx L375 | {"Dépendances " + j.id} | onChange |
| Assistant.tsx L393 | Planifier | onSubmit |
| Assistant.tsx L397 | Exécuter la file  | onClick |
| Assistant.tsx L443 | Autoriser  | onClick |
| Assistant.tsx L450 | Retirer l’autorisation  | onClick |
| Assistant.tsx L457 | Exporter pour Codex  | onClick |
| Assistant.tsx L462 | Invalider le ticket  | onClick |
| Assistant.tsx L471 | input | onChange |
| Assistant.tsx L487 | Valider les preuves  | onClick |
| Assistant.tsx L500 | Refuser  | onClick |
| Assistant.tsx L511 | Annuler  | onClick |
| Assistant.tsx L525 | Journal · {j.tries} /3 tentatives | details |
| Assistant.tsx L540 | Exporter le journal  | onClick |
| Assistant.tsx L550 | Effacer les missions  | onClick |
| Atlas.tsx L227 | "Dézoomer" | onClick |
| Atlas.tsx L233 | "Zoomer" | onClick |
| Atlas.tsx L240 |  {pan ? "Déplacer" : "Rotation"}  | onClick |
| Atlas.tsx L244 | Recentrer | onClick |
| Atlas.tsx L258 |  {job.status} · {job.request.slice(0, 70)}  | details |
| Atlas.tsx L263 | {title(skill)} | details |
| Atlas.tsx L341 |  {brain ? "Mission Control" : "Galaxie"}  | onClick |
| Atlas.tsx L344 |  {failed ? "Réessayer la 3D" : flat ? "Mode 3D" : "Mode 2D"}  | onClick |
| Atlas.tsx L361 | "Rechercher sur la carte" | onChange |
| Atlas.tsx L376 | "Catégorie" | onChange |
| Atlas.tsx L392 | "Disposition" | onChange |
| Atlas.tsx L435 | Précédent  | onClick |
| Atlas.tsx L439 | Suivant  | onClick |
| Atlas.tsx L447 | "Sélection du point" | onChange |
| Atlas.tsx L475 | Ouvrir la fiche  | onClick |
| Atlas.tsx L487 | Rejouer l’affectation  | onClick |
| Atlas.tsx L511 | Consulter le guide · {f.guide} | details |
| Atlas.tsx L525 | Gérer dans Assistant | onClick |
| Atlas.tsx L534 |  {other.name} · {why}  | onClick |
| Backup.tsx L201 | Sauvegarde des applications personnelles | details |
| Backup.tsx L214 | input | onChange |
| Backup.tsx L223 | input | onChange |
| Backup.tsx L230 | Exporter les applications  | onClick |
| Backup.tsx L238 | input | onChange |
| Cockpit.tsx L265 | Personnaliser | details |
| Cockpit.tsx L269 | input | onChange |
| Cockpit.tsx L345 |   div   span NOYAU ASSISTANT /span   strong {error ? "Erreur" : acti | onClick |
| Cockpit.tsx L356 |   Icon n={5 + k} /   span {l} /span   small {k ? items.length + " él | onClick |
| Cockpit.tsx L367 |   small {widgets[k + 4]} /small   span {[2, 3, 5].includes(k) && !bo | onClick |
| Cockpit.tsx L457 |  {session.current ? "Couper le micro" : "Tester le micro"}  | onClick |
| Integrations.tsx L120 | input | onChange |
| Integrations.tsx L130 | "https://exemple.org/mcp" | onChange |
| Integrations.tsx L143 |  {editing ? "Enregistrer les modifications" : "Ajouter sans connexio | onSubmit |
| Integrations.tsx L149 | Annuler  | onClick |
| Integrations.tsx L189 | Tester le serveur | onClick |
| Integrations.tsx L190 | Modifier le profil  | onClick |
| Integrations.tsx L200 | Oublier  | onClick |
| Integrations.tsx L268 | Guide de configuration iPhone | details |
| Integrations.tsx L276 | {heading} | details |
| Integrations.tsx L286 | Calculer mon briefing | onClick |
| Integrations.tsx L287 | Assistant et missions Codex | onClick |
| Integrations.tsx L299 | "Adresse Assistant" | readOnly |
| Integrations.tsx L313 | textarea | onChange |
| Integrations.tsx L324 | input | onChange |
| Integrations.tsx L326 | Lancer le raccourci  | onClick |
| Integrations.tsx L337 | input | onChange |
| Integrations.tsx L339 | Créer dans Obsidian  | onClick |
| Integrations.tsx L342 | Échanger un coffre ZIP | onClick |
| Integrations.tsx L355 | input | onChange |
| Integrations.tsx L379 | Préparer une note  | onClick |
| Personal.tsx L52 | input | onChange |
| Personal.tsx L55 | input | onChange |
| Personal.tsx L64 | input | onChange |
| Personal.tsx L79 | "Rechercher un document" | onChange |
| Personal.tsx L88 |   option value="" Aucun /option  {data.docs.map((d) =  (  option key | onChange |
| Personal.tsx L101 |  {d.name} · {d.group}  | details |
| Personal.tsx L108 | Ajouter au cerveau  | onClick |
| Personal.tsx L114 | Créer une tâche  | onClick |
| Personal.tsx L124 | Exporter le texte  | onClick |
| Personal.tsx L128 | Original  | onClick |
| Personal.tsx L132 | Déplacer vers {group}  | onClick |
| Personal.tsx L141 | Supprimer  | onClick |
| Personal.tsx L177 | input | onChange |
| Personal.tsx L184 | textarea | onChange |
| Personal.tsx L191 |   option value="" Sans objectif /option  {goals.map((i) =  (  option | onChange |
| Personal.tsx L203 | Enregistrer le projet  | onClick |
| Personal.tsx L238 |  {i.text}  | onClick |
| Personal.tsx L242 | Nouvelle tâche  | onClick |
| Personal.tsx L254 | Modifier | onClick |
| Personal.tsx L255 | Supprimer  | onClick |
| Personal.tsx L329 |  {c.name}  | onClick |
| Personal.tsx L335 | input | onChange |
| Personal.tsx L342 | input | onChange |
| Personal.tsx L350 | input | onChange |
| Personal.tsx L356 | Enregistrer le contact  | onClick |
| Personal.tsx L369 | Nouveau  | onClick |
| Personal.tsx L373 | Supprimer  | onClick |
| Personal.tsx L384 | textarea | onChange |
| Personal.tsx L390 | Copier  | onClick |
| Personal.tsx L403 |  {c}  | onClick |
| Personal.tsx L521 | input | onChange |
| Personal.tsx L530 | Exporter le coffre et les notes | onClick |
| Personal.tsx L535 | Créer une note · {d.name}  | onClick |
| Personal.tsx L570 | "Recherche globale" | onChange |
| Personal.tsx L580 |  {r.label} · {r.name}  | details |
| Personal.tsx L584 | Ouvrir | onClick |
| Personal.tsx L627 |  {app}  | onClick |
| Personal.tsx L651 | Nouvel objectif | onClick |
| Personal.tsx L656 | {i.text} | onClick |
| Planner.tsx L56 | Exporter pour Calendrier Apple  | onClick |
| Planner.tsx L132 | input | onChange |
| Planner.tsx L143 | input | onChange |
| Planner.tsx L153 | Codes et horaires à vérifier | details |
| Planner.tsx L157 | "Codes horaires" | onChange |
| Planner.tsx L166 | Enregistrer les réglages  | onClick |
| Planner.tsx L181 | input | onChange |
| Planner.tsx L190 | input | onChange |
| Planner.tsx L203 | "Texte du planning" | onChange |
| Planner.tsx L213 | Analyser ma ligne | onClick |
| Planner.tsx L239 | input | onChange |
| Planner.tsx L246 | Valider mon planning  | onClick |
| Planner.tsx L274 | "Historique du planning" | onChange |
| Planner.tsx L304 | Effacer mon historique de planning  | onClick |
| Planner.tsx L359 | "Mois affiché" | onChange |
| Planner.tsx L374 |  {i + 1}  | onClick |
| Planner.tsx L393 | Sommeil et préparation | details |
| Planner.tsx L396 |  {[5, 6, 7, 8, 9, 10].map((v) =  (  option key={v} {v} /option  ))}  | onChange |
| Planner.tsx L407 |  {[0, 30, 60, 90, 120, 150, 180].map((v) =  (  option key={v} {v} /o | onChange |
| Planner.tsx L429 | Supprimer  | onClick |
| Planner.tsx L444 | input | onChange |
| Planner.tsx L448 | input | onChange |
| Planner.tsx L451 | "Début" | onChange |
| Planner.tsx L457 | "Fin" | onChange |
| Planner.tsx L464 | Valider l’activité  | onClick |
| main.tsx L310 | Applications  span Planning · Agenda · Documents ↗ /span   | onClick |
| main.tsx L313 | Intégrations  span MCP · Raccourcis · OpenAI ↗ /span   | onClick |
| main.tsx L326 | Disponibilité et confidentialité | details |
| main.tsx L338 | Sauvegarder mes données | onClick |
| main.tsx L345 |  {k ? name : "Tout"}  | onClick |
| main.tsx L361 | "Rechercher" | onChange |
| main.tsx L390 | ＋ Créer  | onClick |
| main.tsx L405 | Sauvegarde JSON  | onClick |
| main.tsx L414 | input | onChange |
| main.tsx L451 | ＋ Tâche | onClick |
| main.tsx L453 | ＋ Note | onClick |
| main.tsx L493 |   Icon n={k} /  {t}  | onClick |
| main.tsx L531 | "Contenu" | onChange |
| main.tsx L548 | input | onChange |
| main.tsx L554 | Transformer en tâche  | onClick |
| main.tsx L570 | input | onChange |
| main.tsx L582 |  {["P0", "P1", "P2", "P3"].map((p) =  (  option key={p} {p} /option  | onChange |
| main.tsx L595 | "personal" | onChange |
| main.tsx L605 | input | onChange |
| main.tsx L613 | "Objectif" | onChange |
| main.tsx L643 |   option value="n" À faire /option   option value="s" En cours /opti | onChange |
| main.tsx L661 | textarea | onChange |
| main.tsx L671 | Version précédente {n + 1} | details |
| main.tsx L677 | Enregistrer | onSubmit |
| main.tsx L678 | Annuler  | onClick |
| main.tsx L684 |  {edit.source?.endsWith(".json") ? "Exporter .json" : "Exporter .md" | onClick |
| main.tsx L689 |  {edit.source ? "Réinitialiser" : "Supprimer"}  | onClick |
| main.tsx L711 | "Terminée" | onChange |
| main.tsx L718 |   span {title(i)} /span  {kind(i) === 1 && (  small  {[ i.priority   | onClick |

169 modèles de commandes.
