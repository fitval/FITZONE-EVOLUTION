# MEMORY — FITZONE EVOLUTION

> Ce fichier est la mémoire vivante du projet. Claude doit le lire au début de chaque session et le mettre à jour après chaque changement significatif.

## État actuel du projet
**Dernière mise à jour** : 2026-10-11 (fibres, 5e valeur nutritionnelle, en production)

### Commercial (en production depuis le 2027-01-01)
- [x] **Google Agenda** (2027-01-02) : chaque réservation crée l'événement, le lien Meet et l'invitation au lead. Non relié ou en panne : signalé à la réservation, dans Agenda et dans Réglages avec la raison. Bouton de rattrapage dans la fenêtre du rendez-vous (`inviterGoogle`). Les notes internes ne partent jamais dans l'événement.
- [x] **Vitrine, thèmes, duplication** (2027-01-02) : nouvelle page d'accueil (Aix-en-Provence / qui suis-je, méthode, rendez-vous, résultats, rendez-vous, questions) posée une seule fois en brouillon, l'ancien brouillon étant gardé dans « Accueil (ancienne version) ». Quatre thèmes prêts dans l'éditeur. « Dupliquer une page » dans l'éditeur et le menu ••• des tunnels (`coDupliquer`, action `dupliquerPage`) : même tunnel, autre tunnel ou nouveau.
- [x] **Page premium** (2027-01-02) : nouveau type de tunnel `premium` (vidéo, chiffres, témoignages, comparatif, carrousel avant/après, FAQ, formulaire compact) dans « Nouveau tunnel ». Les blocs et le modèle vivent dans le projet privé. Le tunnel « Bilan personnalisé » est ajouté une seule fois, en brouillon, à l'ouverture de Tunnels.
- [x] **Éditeur : glisser-déposer** (2027-01-02) : onglet « Éléments » (palette à glisser sur la page) et déplacement de tous les blocs depuis la page ou le panneau. Dépose au-dessus, en dessous, dans une colonne ou à côté d'un bloc. Code dans le projet privé.
- [x] **Leads Facebook et Instagram** (2027-01-02) : Commercial > Réglages, `coMeta`. Un formulaire instantané rempli crée le lead dans la pipeline (envoi instantané par Meta, plus une relève toutes les 15 min). Les clés sont chiffrées par le moteur et ne reviennent jamais au navigateur. Actions : `connecterMeta`, `choisirPageMeta`, `releverMeta`, `deconnecterMeta`.
- [x] **Pipeline en listes** (2027-01-02) : onglets Priorités, Nouveaux, Relances, RDV pris, Présents, Absents, Annulés, Clients, Perdus, Tous, Base de données. Rangement calculé par `coClasse` / `coGroupes` dans `commercial.js` (aucune étape ajoutée en base). La vue en colonnes reste accessible par un bouton. Action moteur `retirerAppel` pour annuler un appel noté par erreur.
- [x] **Pixel Meta** (2027-01-01) : identifiant dans Commercial → Réglages (ou dans l'éditeur), action `majPixel`. Vide = ni pixel ni bandeau. Le pixel ne se charge qu'après accord du visiteur. Éditeur : blocs déplaçables à la souris, textes centrés par défaut.
- [x] **Tunnels refaits** (2027-01-01) : liste (statut, tri, recherche, publier, menu •••) dans `commercial.js` (`coTunLignes`, `coTunnel`, `coEditer`). L'éditeur vit dans le projet privé et s'ouvre **à la place** du dashboard (lien à usage unique), dans le thème clair ou sombre du dashboard ; « Tunnels » ramène à la liste. Pages en onglets, sections en accordéon, aperçu en direct. À chaque changement de `commercial.js` / `.css` : incrémenter `?v=` dans `dashboard.html`.
- [x] **Menu « Commercial »** (2027-01-01, super admin seul) : Appels, Pipeline, Agenda, Chiffres, Site et tunnels, Réglages, fiche lead. Écrans dans `fitzone_deploy/commercial.js` + `commercial.css` (préfixe `co`), raccords dans `dashboard.html` (menu, `showPage`, `NAV_IDS`, `checkAuth` → `coInstaller()`, `doCreateClient` → `coClientCree()`). Données et règles dans un projet privé séparé (`fitzone-tunnels`), appelé par `coApi()` avec la session du coach ; rien en `localStorage`. Moteur hébergé sur Vercel (`fitzone-evolution.cloud`), base dans le schéma `commercial` (migration `20270101190000`). `CO_API_PROD` vide = menu masqué en ligne. HTML : toujours `coE()` (échappe aussi les guillemets), jamais `esc()` dans un attribut. Agenda : onglet « Pages de réservation » (types d'appel publics ou privés, questions, horaires propres, lien personnel par lead). « Convertir en client » réutilise la fenêtre `mNewClient`. Changer `?v=` des deux fichiers à chaque publication.

### Ce qui fonctionne (en production)
- [x] **Produits Subway** (2026-10-18) : 25 aliments « Subway - … » (migration `20261018120000_aliments_subway.sql`). kcal = affiche officielle Subway France ; Subway ne publie pas les macros → P/G/L/fibres estimés depuis les ingrédients (Ciqual) et ramenés aux kcal officielles (±3 g par macro). Valeurs POUR UNE PORTION avec `portion_g = 100` et `portion_label` (« SUB 15 cm », « donut »…) : le client choisit « 1 SUB 15 cm ». Identifiants fixes 1773000000000-024 (hors plage de Date.now()). Convention à garder pour d'autres enseignes sans valeurs pour 100 g.
- [x] **Fibres** (2026-10-11), 5e valeur à côté de kcal/P/G/L. Base : migration `20261011120000_fibres.sql` (`aliments.fibres` et `food_logs.fibres` en g/100 g, `repas.fibres` total, `plans_full.fibres` moyenne/jour, `plans.fibres_g` objectif) et `20261011130000_fibres_ciqual.sql` (264 aliments sur 300 remplis depuis Ciqual 2025, correspondances relues par le coach) et `20261011140000_fibres_openfoodfacts.sql` (19 de plus depuis Open Food Facts / USDA, valeurs par portion converties à la base des macros) : 283/300. 17 restent vides : 5 introuvables et 12 aliments aux macros fausses (à 0 partout, valeurs pour un plat entier, kcal absurdes) à corriger dans la base. ⚠️ Un plan, une recette ou un échange garde une COPIE de l'aliment : remplir `aliments` ne les met pas à jour. Les copies existantes ont été rafraîchies par `20261011150000_fibres_dans_les_plans.sql` (1 124/1 124 aliments des plans, 213 échanges, recettes coach et clients ; sauvegarde avant modification dans le schéma `sauvegarde`, tables `*_20261011`, non exposé par l'API). Les suivis passés (`food_logs`) n'ont pas été rafraîchis. Clé `fibres` dans tous les jsonb (alims, items, plan_swaps.alim). **null = inconnu, jamais 0** : compte pour 0 dans les sommes, « — » sur la ligne ; un total sans aucune valeur connue reste null. Libellés « Fibres » / « Fib. » / pastille « Fi », vert `#2e9d6a`. Objectif : 14 g / 1000 kcal par défaut dans le calcul macros, modifiable (`nFibSync`/`nFibManual`/`nFibAuto`) ; côté cliente c'est un minimum à atteindre (jamais en rouge). Helpers dashboard : `fibKnown`, `fibN`, `fibQ`, `fibTxt`, `fibIn`, `fibParse`, `fibSum`. Import CSV/Sheet : colonne détectée par `/(fibr|fiber)/`. Fonctions : `analyze-recipe` (fibres par ingrédient + total), `estimate-meal` (`fibres_min/max`, `reste.fibres`), API `fiber_g`. `generate-meal-plan` inchangée : les fibres viennent de la base via `optimizeAIPlan`. Les fibres n'entrent ni dans les kcal, ni dans la répartition P/G/L, ni dans les équivalences. Bugs corrigés au passage : `pfSwapEquiv` enregistrait les kcal de la quantité dans `a.kcal` (censé être pour 100 g) ; `renderRepasList` affichait les macros des ingrédients pour 100 g. App cliente (`client.html`) : fibres dans le plan, le suivi (barre Fibres = minimum à atteindre), l'ajout manuel, le scan (`fiber_100g` → colonne `fibres`), les recettes, les échanges ; testée et publiée le 11/10 (version.json 2026101101).
- [x] **API en lecture seule par client** (2026-10-07, commit 787adb0) : fonction Edge `api` (`supabase/functions/api/`, 14 tests `deno test supabase/functions/api/`), migration `20261007120000_api_keys.sql` (appliquée au SQL Editor le 07/10), bouton « 🔑 API » dans le hero de la fiche client (`openApiKeys` / `createApiKey` / `revokeApiKey`), `docs/api.md`. Testée en production le 07/10 : 5 routes 200, sans clé / fausse clé / clé révoquée 401, POST/DELETE 405, 429 au-delà de 60/min. Choix : `day` du programme = null + `day_index` (séances numérotées, pas de jour de semaine), `status` = toujours `done`, RIR au lieu de RPE, pas de charge cible dans les programmes, `meals` = menu du Jour 1 (tous les menus dans `days`).
- [x] Page de login/register coach (Supabase Auth)
- [x] Dashboard coach avec navigation sidebar
- [x] Gestion clients complète (CRUD, filtres, tags, statuts)
- [x] Questionnaire client via token (lien unique par client)
- [x] Calculateur nutrition (Harris-Benedict, TDEE, macros)
- [x] Plans nutrition macros (sauvegarde Supabase)
- [x] Plan builder complet (jours, repas, aliments, drag-drop) — overlay plein écran, utilisable depuis n'importe quelle page
- [x] Création inline d'aliments et repas dans le plan builder
- [x] Programme builder (jours, sections warmup/workout/cooldown)
- [x] Séries individuelles par exercice (reps, rest, RIR, tempo par série)
- [x] Support supersets
- [x] Séances d'entraînement
- [x] Bibliothèque exercices (avec vidéo YouTube)
- [x] Base de données aliments (avec source macro : protéines/glucides/lipides)
- [x] Équivalences alimentaires dans le plan builder (swap automatique avec quantités ajustées)
- [x] Exercices de remplacement (alternatives configurables par exercice, swap en séance)
- [x] Capture vidéo en séance (filmer ou importer, stockage IndexedDB)
- [x] Templates repas/recettes
- [x] Modules de formation (chapitres + vidéos)
- [x] Gestion équipe coaching
- [x] Roadmap 52 semaines par client (colonne unique texte libre pour apports)
- [x] Thème clair avec accents gold + logo SVG FE
- [x] Overview avec stats
- [x] Mention "poids cru" sur tous les formulaires aliments
- [x] Drag & drop réordonnement aliments dans repas + repas dans plan
- [x] Détail plan alimentaire dépliable (jours → repas → aliments avec macros)
- [x] Import base de données aliments (CSV/TSV/JSON avec détection auto colonnes)
- [x] Détail complet repas/recettes (ingrédients, instructions, macros)
- [x] Learning refactoré : grille modules → liste chapitres → page vidéo YouTube + description + PDF
- [x] Section Progression client (graphiques SVG, métriques quotidiennes, stats)
- [x] Section Training client (blocs cycles colorés violet/rouge/jaune/vert)
- [x] Section Bilan client (historique, photos, contenu, réponses)
- [x] Section Galerie client (grille photos issues des bilans)
- [x] Notification avec badge pour bilans non lus
- [x] Page Bilans hebdo (listing tous bilans de tous clients)
- [x] App mobile client (`client.html`) avec 4 onglets : Accueil, Entraînement, Nutrition, Apprentissage
- [x] Bouton "App" dans le dashboard pour copier le lien client
- [x] **Génération plan alimentaire IA** (Edge Function `generate-meal-plan`, Claude Sonnet, streaming)
- [x] **Import recettes par screenshot** (Edge Function `analyze-recipe`, Claude Vision)
- [x] **Éditeur inline plan alimentaire** dans la fiche client (modifier quantités, ajouter/supprimer aliments, sauvegarder vers Supabase)
- [x] **Swap exercices dans preview** app client (bouton ⇄ avant de lancer la séance)
- [x] **Équivalences alimentaires app client** (bouton ⇄ par aliment, calcul iso-calorique, filtre par même source macro)
- [x] **Bilan hebdo sur page Accueil** (bulle grisée/dorée selon jour de bilan, cliquable pour remplir)
- [x] **Icônes app client** : Accueil = maison, Nutrition = bol fumant, onglet Bilan retiré de la nav
- [x] **UI nutrition améliorée** (barre macros colorée P/G/L, icônes repas, pastilles source macro, instructions affichées)
- [x] **Affichage par client dans l'app** (2026-09-15) : colonnes `clients.show_progress` / `clients.show_chat` (bool, défaut true, migration `20260915120000_clients_app_toggles.sql`). Boutons « 👁️/🙈 📈 % parcours » et « 💬 Tchat » dans le hero de la fiche client (`appFlagBtn` / `setClientAppFlag`). Côté `client.html` : `show_progress===false` → pas de carte « Mon parcours » (`renderRoadmapVisual`) ; `chatAllowed()` faux → pas de carte tchat, pas d'icône `#chatBell`, `loadChat` non lancé, `switchTab('Chat')` redirige vers Home. Colonne absente = affiché (rétrocompatible). ⚠️ Masquage d'interface uniquement : la RLS de `messages` n'est pas modifiée.
- [x] **Notifications webhooks par formulaire de recrutement** : éditeur de webhook liste tous les `recruitment_forms` du coach comme cases à cocher individuelles (clé `recruitment_response:<form_id>`), filtrage côté Edge Function `notify-webhook`
- [x] **Total affiché en haut du plan alimentaire** (2026-09-28) : colonne `plans_full.client_header` (jsonb, null par défaut, migration `20260928120000_plans_full_client_header.sql`). `null` = comportement historique (objectif du calcul macros `_coachObj()`, sinon moyenne du plan) ; `{mode:"plan"}` = moyenne réelle ; `{mode:"first"}` = totaux du premier menu (Jour 1, calculés en direct, sans les portions de la cliente) ; `{mode:"manual",kcal,prot,carb,fat}` = valeurs saisies (barre macros cachée si seules les kcal sont saisies) ; `{mode:"hidden"}` = pas de cadre. Réglage dans le builder de plan complet (`#pfHeadMode`, `pfSetHead`/`pfGetHead`/`pfHeadFromPlan`), lu dans `renderPlanDetail` de `client.html`. Le suivi alimentaire garde l'objectif du calcul macros.
- [x] **Scan code-barres app client (Nutrition)** : lib `html5-qrcode` + lookup OpenFoodFacts (~3M produits), preview macros+micros (sucre/fibres/sat_fat/sel), insert `food_logs` avec colonne JSONB `extra` (migration `food_logs_extra.sql`). Visible coach via les requêtes food_logs existantes (pas de duplication daily_logs)

### Ce qui reste à faire (prochaines priorités)
- [ ] **Amélioration UX** : responsive, animations, feedback visuel
- [ ] **Multi-coach** : isolation des données par coach (RLS Supabase)
- [ ] **Domaine personnalisé** : configurer un nom de domaine propre
- [ ] **PWA** : transformer le dashboard en Progressive Web App

## Architecture technique

### Supabase Edge Functions
- **`generate-meal-plan`** : génère un plan alimentaire via Claude Haiku 4.5 (`claude-haiku-4-5-20251001`), streaming, max_tokens=20000, food_database capée à 200 items, déployée avec `--no-verify-jwt` (sinon erreur 401). Modèle bumpé depuis Sonnet 4 — Haiku passe ~30-60s, sous la limite 150s (sinon erreur 546). **Structure stricte des repas** : recette du coach EN PRIORITÉ, sinon repas simple = 4 briques (protéine + glucide + fibre + lipide) + 1-2 condiments (sauce tomate, crème fraîche, citron…) tous from coach DB ; les épices/herbes sont MENTIONNÉES dans les instructions, pas dans alims (macros négligeables) ; MAX 5 alims par repas. **Matériel cuisine** (`config.equipment`) et **préférences** (`config.preferences`) injectés dans le prompt. **Cibles macros par créneau** calculées server-side (`kcal/mealsPerDay`) + RESCALE FORCÉ post-génération (`a.qte *= perSlotKcal / mealKcal`, borné [0.5×, 2×]) → kcal par créneau identique chaque jour. **Instructions** obligatoires, sans quantités (ni grammes, ni ml même pour les liquides de cuisson) — vérifié 21/21.
- **`generate-training-plan`** : génère un programme d'entraînement via Claude Sonnet (streaming), `--no-verify-jwt`. Méthode coach encodée : `priority_muscles` pilote ordre/volume(6-16 séries/sem)/fréquence/split, repos 90s petits muscles → 180-240s gros polyart borné par durée séance. **Fourchettes de reps** strictement limitées à `"5-8" / "9-12" / "10-15" / "13-16" / "MAX"` (tiret, jamais slash) + durées warmup/cooldown ; 2 fourchettes possibles sur un même exo, la PLUS COURTE en premier (heavy d'abord). **Match flexible des exos** (server + dashboard) : (1) normalisation lowercase + suppression accents + ponctuation → espace ; (2) si pas de match exact normalisé, **match par tokens** avec stopwords filtrés (a/la/le/avec/de/du/des/à…) — les tokens de la BIBLIO doivent tous être présents dans le nom IA, sinon drop ; (3) **renommage automatique** vers le nom exact de la biblio pour que tous les enrichissements (vidéo, équipement, notes, replacements) propagent. Le strict equality d'avant droppait tout. La biblio coach est désormais autoritative sur les enrichments (`m.video||ex.video`, pas l'inverse). **Normalisation reps** vers les 5 fourchettes autorisées par midpoint. Form : modal `mGenTrainPlan`, champ `gtpPriority`. Rendu dashboard : `s.reps==='MAX'` matché en regex `/^max$/i` (insensible à la casse).
- **`analyze-recipe`** : analyse screenshot de recette via Claude Vision, déployée avec `--no-verify-jwt`
- **`api`** (déployée le 07/10/2026, `--no-verify-jwt`) : API en lecture seule appelée de serveur à serveur avec une clé `fzk_…` par client (table `api_keys`, empreinte SHA-256, révocation par `revoked_at`, débit 60/min compté par la fonction SQL `api_key_use`, exécutable par la seule clé secrète). Adresse : `/functions/v1/api/v1/{me,program,sessions,diet,bodyweight}`. Contrat JSON dans `docs/api.md` : ne pas renommer les champs, une application externe les lit.
- **Secret** : `ANTHROPIC_API_KEY` configuré sur Supabase
- **Emails (Resend)** : expéditeur `noreply@fitzone-evolution.cloud` (domaine OVH, vérifié dans Resend le 11/12/2026, région Irlande) dans les 6 fonctions qui envoient : `create-client-account`, `create-coach-account`, `send-email`, `send-client-email`, `process-scheduled-emails`, `inscription-light`. L'ancien domaine `fitzone-évolution.fr` n'est plus utilisé.
- **`inscription-light`** (11/12/2026, `--no-verify-jwt`) : inscription libre FITZONE Light depuis `client-login.html?inscription` (lien visible pour tous quand `INSCRIPTION_OUVERTE = true`). Secrets : `TURNSTILE_SECRET_KEY`, `LIGHT_COACH_ID`. Testée de bout en bout le 11/12/2026 (email reçu, connexion).
- **Clé publishable** : `sb_publishable_...` (pas un JWT standard → raison historique du `--no-verify-jwt`, voir ci-dessous)
- **Project ref** : `wsrykmutyhjxdnhnyexl`
- **Réglage `verify_jwt` réel en production** (relevé le 2026-09-16 avec `npx supabase functions list`) — **pas toutes en `--no-verify-jwt`** :
  - `verify_jwt=true` : `send-client-email`, `process-scheduled-emails`, `bright-handler` (voir plus bas)
  - `verify_jwt=false` : les 11 autres
  - Test du 16/09 sur `send-client-email` (corps vide) : la passerelle accepte la clé publishable malgré `verify_jwt=true` → ce contrôle ne bloque rien aujourd'hui, mais il ne faut pas le retirer par inadvertance.
  - Pas de `supabase/config.toml` : le réglage vient uniquement de l'option passée au déploiement.
- **⚠️ Nom du dossier ≠ adresse déployée** : `supabase/functions/notify-discord` est publiée sous l'adresse **`bright-handler`** (nom affiché `notify-discord`, créée le 2026-05-02, v2, secret `DISCORD_RECRUITMENT_WEBHOOK`). Un `functions deploy notify-discord` **créerait un doublon** au lieu de la mettre à jour. Aucun appelant (ni pages, ni triggers, ni cron, 0 webhook de base) : `recruitment.html` visait `/functions/v1/notify-discord`, adresse qui n'a jamais existé, remplacée le même jour par `notify-webhook`. Laissée en place le 16/09, décision (supprimer ou redéployer proprement) à prendre à froid.

### Points techniques importants
- **Comparer avec le programme actuel (builder coach)** : « + Nouveau programme » depuis une fiche client
  (`openProgBuilderForClient(null)`) affiche le programme déjà en place dans une 3e colonne du builder
  (`#progRefPanel`, classe `.prog-ref`, grille `.prog-builder.has-ref` = `1fr 360px 300px` ; sous 1500px la colonne
  passe sous le builder via placement explicite en media query). État : `progRefId` / `progRefDayIdx` / `progRefOpen`,
  rendu par `progRenderRef()`, contenu en LECTURE SEULE via `_renderClientProgDay`. Remis à null par `openProgBuilder`,
  `closeProgBuilder` et `_maybeReturnToClientFromProg` — sinon la 3e colonne survivrait sur la page Programmes.
  `_renderVolumeChart(prog, ref)` accepte un 2e programme : barre dorée = en création, barre grise = actuel, écart
  chiffré par groupe (`+3` / `-2` / `=`), union des groupes des deux programmes. Calcul du volume extrait dans
  `_progVolMap` / `_progSetsTotal`, programmes d'un client dans `clientProgsSorted(cid)`. Le graphe de volume a été
  RETIRÉ de l'accueil de l'onglet Entraînement (doublon : il est déjà dans l'aperçu du programme et dans le builder).
- **Notes de séance par exercice ET par séance (app cliente, vue Tableau)** : la ligne « 📝 Notes » du tableau
  (`renderWoTable`) a désormais une cellule par colonne, comme les perfs — chaque séance passée affiche sa propre
  note en gris (`.pf2-noteOld`, clic = note entière dans un toast), la colonne du jour porte le seul champ de saisie
  (`.pf2-note` / `.pf2-nt`). Avant : un unique champ collé à gauche (`position:sticky` + largeur recalée en JS par
  `fitNotes`/`_woNoteFit`, tous deux supprimés). Les notes étaient **déjà** stockées séance par séance dans
  `train_logs.exercises[].note` : rien à changer en base, elles n'étaient jamais réaffichées. `startWorkout` ne
  recopie plus la note précédente dans le champ du jour (`note:''` au lieu de `note:prevNote` ; `prevNote` reste dans
  l'objet) — en vue Fiches, elle est rappelée en gris au-dessus du champ (`_renderWoExoFooter`). Les colonnes
  antérieures au 22/09/2026 peuvent répéter le même texte : c'est l'ancien recopiage, pas un bug.
- **Superset en vue Tableur du programme** : la fonctionnalité existait déjà (`progMkSuperset` / `progAddToSuperset`)
  mais son bouton était introuvable — `.gs-x` gris sans fond ni bordure, 12px, dans une colonne de 46px partagée avec
  ＋ − 🗑. Depuis le 19/09/2026 : classe `.gs-ssbtn` (violet #d946ef, encadré, `flex:0 0 100%` donc sur sa propre
  ligne), libellés « ⚡ Superset » et « ⚡ + exercice », colonne élargie à 92px et intitulée « Actions ». Aucune
  logique modifiée — c'était un problème de découvrabilité, pas de code manquant. ⚠️ Le builder de SÉANCES, lui,
  n'a ni vue tableur ni supersets.
- **Enregistrements vers Supabase (`dbSave`)** : `dbSave` retourne `{ok, message}`. Tout appelant qui affiche un
  « enregistré ✓ » doit `await` le résultat et ne confirmer QUE si `ok` est vrai — sinon le message ment (c'était le
  cas de `saveProg`/`savePlanFull` avant le 19/09/2026 : un programme et un plan alimentaire ont été perdus). Les
  échecs sont mémorisés dans `localStorage.fz_pending` et réinjectés par `restorePending()` à la fin de
  `loadAllData()` : sans ça, `loadAllData` écrase `fz_progs`/`fz_plans` avec le contenu de la base et le travail non
  synchronisé disparaît sans un mot. En cas d'échec, `saveProg`/`savePlanFull` NE ferment PAS le builder et fixent
  `progEditId`/`pfEditId` pour éviter un doublon au nouvel essai. ⚠️ Les 23 autres appels à `dbSave` ne sont
  toujours pas attendus : appliquer la même règle si on y touche.
- Le plan builder (`planBuilderWrap`) est un overlay `position:fixed` z-index 9000, sorti de `page-nut-plans`, utilisable depuis n'importe où (fiche client, page plans)
- `pfFromClient` flag : quand on ouvre le builder depuis la fiche client, `closePlanBuilder()` revient à la fiche client au lieu de la page Plans
- `editClientPlan()` charge le plan directement depuis Supabase (évite les problèmes de matching ID bigint entre cache local et Supabase)
- `saveClientPlanEdit()` utilise `upsert` avec `coach_id` (compatible RLS), pas `update`
- Variable globale = `allClients` (PAS `clients`)
- `mealItems(meal)` dans client.html : retourne `meal.items || meal.alims || []` (compatibilité plans manuels vs IA)
- **Contrats depuis la fiche client** : bouton 📄 Contrat → `openClientContractsList`. La vue contrat propose « ✏️ Modifier (avenant) » et « 🔄 Remplacer par un autre contrat » → modal `mAddContract` / `openAddContractModal(clientId, 'avenant'|'replace')`. Les deux SUPPRIMENT les contrats non signés existants (+ paiements `pending`) puis recréent un `client_contracts` + `payments`. Les contrats DÉJÀ SIGNÉS ne sont jamais supprimés (avenant = nouveau contrat à côté). Statut repassé à `contract_pending` seulement si le client n'est pas encore actif. Limite connue : un client `active` ne peut pas signer via questionnaire.html (redirigé) — OK pour les clients en attente.
- Math des échéanciers de paiement centralisée dans `_computeSchedule()` (pure, sans DOM), utilisée par `_nfCollectPlanData` (nouveau client) ET `_acCollectPlanData` (avenant). Une seule source pour les 4 plans : one_shot / recurring / downpayment / installments.
- **Photos du questionnaire d'intégration** : questions de type `photo` (custom, q_integration_v2). Uploadées sur Google Drive (Apps Script `DRIVE_UPLOAD_URL`), URLs stockées dans `questionnaires.extra_questions[questionId]` (tableau d'URLs). Affichées sur la fiche client → onglet Questionnaire dans une section dédiée « 📷 Photos du questionnaire » EN HAUT (`_qPhotosSectionHtml` + `_qExtractPhotos`), chaque vignette cliquable (ouvre l'original dans Drive même si l'aperçu inline est bloqué, fallback placeholder 📷). Labels mappés via `_qCustomLabelMap` (chargé depuis settings.q_integration + q_integration_v2.custom dans `openDet`). La section « Questions personnalisées » n'affiche plus les photos (juste un renvoi vers la galerie).
- **Images Google Drive en `<img>`** : OBLIGATOIRE `referrerpolicy="no-referrer"` sinon Google renvoie 403 et l'image est cassée. URL directe via `lh3.googleusercontent.com/d/ID` (`_qDriveDirectUrl`/`driveImgUrl`), fallback `drive.google.com/thumbnail?id=ID&sz=w400` via `onerror`.
- **Chargement questionnaire dans `openDet`** : ne PAS utiliser `.order('submitted_at',{ascending:false}).limit(1)` — Postgres met les NULL en premier (NULLS FIRST en DESC), donc une ligne sans `submitted_at` masque la vraie réponse. On récupère TOUTES les soumissions et on trie en JS (date la plus récente, NULL = plus ancienne). L'erreur de requête est capturée dans `window._qLoadError` et l'état vide distingue « non reçu » vs « réponses introuvables » (statut reçu mais 0 ligne → doublon de fiche probable).
- **Récupération réponses doublon** : bouton « 🔗 Récupérer les réponses » sur l'état vide du questionnaire (`openRecoverQuestionnaire`) → liste TOUTES les réponses lisibles par le coach (`questionnaires` avec `.neq('client_id',fiche actuelle)` ; le RLS limite déjà aux clients du coach / tout si admin) — PAS seulement les fiches au nom identique, car le doublon peut avoir un nom/email différent. Les correspondances nom/email sont badgées « CORRESPOND » et triées en tête. `relinkQuestionnaire` rattache (UPDATE `questionnaires.client_id = fiche actuelle`). Réponses orphelines (ancienne fiche supprimée → cascade) NON récupérables via RLS → fallback : renvoyer le lien pour re-remplir.
- **Recherche bibliothèque exercices** : input `#exoSearchInput` → `exoSearch()` → `_exoSearch` ; `renderExoPage()` filtre `exos` (nom/muscle/equip) en normalisant (lowercase + suppression accents).
- **Portions cuisinées par repas (client.html)** : sélecteur −/+ sur chaque repas du plan alimentaire (`renderPlanDetail`). Multiplicateur par 0.5, borné [0.5 ; 10], persisté dans `localStorage.fz_mealPortions[planRefId][dayIdx][mealIdx]`. Affecte : quantités/kcal des aliments affichés, totaux du repas, macros journalières (`calcDayMacros` accepte planRefId+dayIdx), moyenne du plan, et liste de courses (`clBuildGrocery` multiplie aussi).
- **Builder plan alimentaire** (`pfRenderMeals`) : renommage de repas via double-clic OU bouton ✎ (déclenche `pfRenameMeal`), et zone textarea d'instructions par repas (`pfUpdInstr`) qui se persiste dans `r.instructions`. Les instructions générées par l'IA sont éditables ici, et un plan créé manuellement peut avoir ses propres instructions. ⚠️ Les instructions ne doivent PAS contenir de quantités (gérées par les aliments + scaling serveur).
- App client charge `coachAlims` (base aliments du coach) pour les équivalences alimentaires
- `getBilanCountdown()` retourne `{days, label, isBilanDay, bilanDoneThisWeek}` — utilisé pour la bulle bilan sur Home
- Onglet Bilan retiré de la tab-bar mais `tabBilan` section HTML reste (accessible via `switchTab('Bilan')` depuis Home)

## Décisions techniques prises

| Date | Décision | Raison |
|------|----------|--------|
| 2026-03-09 | Supabase pour auth + clients | Besoin de persistance cloud, multi-device |
| 2026-03-09 | Pas de framework JS | Le fondateur est coach, pas dev — garder simple |
| 2026-03-09 | Fichiers monolithiques HTML | Simplicité de déploiement (GitHub Pages, pas de build) |
| 2026-03-10 | Séries individuelles par exercice | Besoin coaching réel : chaque série peut avoir des paramètres différents |
| 2026-03-10 | Création inline aliments/repas | UX : ne pas quitter le plan builder pour créer un aliment |
| 2026-03-10 | Source macro par aliment | Permet le calcul d'équivalences automatiques |
| 2026-03-10 | Équivalences alimentaires | Client peut swapper un aliment par un équivalent de même source macro |
| 2026-03-10 | Exercices de remplacement | Coach configure des alternatives, client pourra swapper dans l'app |
| 2026-03-10 | Vidéo séance via IndexedDB | localStorage trop limité (5MB), IndexedDB pour stocker les blobs vidéo |
| 2026-03-10 | CLAUDE.md + MEMORY.md | Continuité entre sessions Claude |
| 2026-03-10 | Import aliments multi-format | Permettre import rapide de bases existantes (CSV/TSV/JSON) |
| 2026-03-10 | Learning 3 niveaux | UX modulaire : modules → chapitres → vidéo individuelle |
| 2026-03-10 | Bilans client en base64 | Photos stockées en base64 dans localStorage (bilans_<id>) |
| 2026-03-10 | Progression SVG charts | Graphiques légers sans dépendance externe |
| 2026-03-10 | Migration localStorage → Supabase | Persistance cloud, multi-device, prépare app mobile |
| 2026-03-10 | Double-write (Supabase + localStorage) | Fallback offline, pas de perte de données si Supabase down |
| 2026-03-10 | JSONB pour données complexes | Minimise le nombre de tables, garde la simplicité |
| 2026-03-11 | App client = page web séparée | Même pattern que questionnaire (token URL), pas de framework |
| 2026-03-11 | Bottom tab bar pour l'app client | Navigation mobile native-like (4 onglets) |
| 2026-03-11 | Resize photos avant base64 | Canvas max 1200px + JPEG 0.7 pour limiter la taille |
| 2026-03-12 | Edge Functions avec --no-verify-jwt | Clé publishable pas un JWT → vérification JWT impossible |
| 2026-03-12 | Plan builder en overlay fixed | Permet d'ouvrir le builder depuis n'importe où (fiche client, page plans) |
| 2026-03-12 | Éditeur inline plans dans fiche client | UX : modifier un plan sans quitter la fiche client |
| 2026-03-12 | Upsert pour sauvegarder plans modifiés | Compatible RLS (coach_id requis), update seul échouait |
| 2026-03-12 | Swap aliments filtré par source macro | Client ne peut remplacer que par un aliment de même source (glucides→glucides) |
| 2026-03-12 | Bilan retiré de la nav, déplacé sur Home | Simplifier la nav à 4 onglets, bilan accessible via bulle contextuelle |
| 2026-03-12 | Refonte UI nutrition app client | Plan detail plus visuel : barre macros, icônes repas, pastilles source |

## Historique des sessions

### Session 2026-12-11 (nuit) — Publications « Amis », comptes inactifs, profil des clients payants
- **Public d'une publication** : `posts.audience` (`tous` | `amis`). Amis = abonnements acceptés dans les deux sens (`sont_amis`). Règle `peut_voir_publication(auteur, audience)` utilisée par `posts_lecture`, `peut_voir_post`, `photo_publiee`. Choix « Qui peut voir » (`_audHtml`) à l'enregistrement d'une séance et au partage d'un repas. `_abonnes` (qui me suit) → bouton « Amis ». La fonction `push` ne prévient que les amis pour une publication `amis`. Migration `20261211220000_audience_publications.sql`.
- **Profil communauté** : la carte en haut du fil ouvre toujours le profil et le crée s'il n'existe pas (les clients payants n'en avaient pas : ils n'avaient jamais publié).
- **Comptes inactifs** : `clients.derniere_activite` (mise à jour par `rpc noter_activite` à l'ouverture de l'app, une fois par heure) et `rappel_inactivite_at`. Fonction `purge-inactifs` (admin seulement, `--no-verify-jwt`, appelant vérifié par `exigerCoach({adminSeulement})`) : `apercu` (nombres) ou `executer`. Light : rappel par email à 335 jours, suppression complète à 365 jours si rappel depuis 28 jours ou plus (photos `communaute`, tables liées sans cascade, fiche, compte de connexion). Jamais si la fiche a des paiements ou des contrats. Coaching : seulement compté. Carte « Comptes inactifs » en haut de Paramètres (admins). Pas encore planifiée : lancement à la main. Migration `20261211210000_inactivite.sql`.
- **Suppression d'une fiche client** (bouton du dashboard, super admin) : fonction `supprimer-client` → `_shared/suppression.ts` (`supprimerFiche`, aussi utilisée par `purge-inactifs`). Paiements et contrats conservés : liens `ON DELETE SET NULL`, nom gardé dans `client_nom` (migration `20261211230000_suppression_client.sql`). Efface photos `communaute`, tables liées sans cascade, fiche, compte de connexion (sauf compte coach). Page Paiements : section « Clients supprimés ».

### Session 2026-12-11 (fin) — Profil communauté public/privé, photos d'exercices, menus
- **Profil communauté** (`cmProfil(cid)`, écran `#cmPf`, z-index 165 sous `#cmDet`) : avatar, bio, compteurs, grille des publications, réglage « Profil privé » (`cmPrive`), demandes reçues (`cmAccepter` passe la demande à `accepte` et s'abonne en retour, `cmRefuser`). Ouverture : carte « Mon profil » en haut du fil, avatar/pseudo d'une publication ou d'un commentaire, menu « … ».
- `commu_abonnements.statut` (`attente` | `accepte`) ; `communaute_profils.prive`. La base filtre la visibilité : `peut_voir(auteur)` (soi, admin, coach de l'auteur, profil public, ou abonnement accepté), utilisée par `posts`, `post_likes`, `post_commentaires` et `photo_publiee`. Migration `20261211200000_profils_prives.sql`.
- `_suivis` (abonnements acceptés) et `_demandes` (demandes envoyées) ; `_btnSuivi`, `_etatSuivi`. Fonction `push` : événements `demande` et `accepte` ; les publications ne préviennent que les abonnés acceptés.
- **Photos d'exercices** : `img/exos/<id>-0.webp` / `-1.webp` (free-exercise-db, 436 exercices, 360 px). `EXO_SANS_PHOTO` liste les 6 sans photo. Priorité des vignettes : vidéo du coach, puis photo, puis illustration du muscle. Fiche : animation départ/arrivée (`_photoAnim`).
- **Muscle d'un exercice de programme** : `_exoInfo(nom)` / `_musDe(e)` le retrouvent par le nom (exercices du coach, bibliothèque) ; tous les muscles d'une séance sont en rouge plein (`_zonesSeance`).
- **Menus** d'exercice et du minuteur de repos : feuille `fzAsk` (style `rouge` ajouté). Les fiches `openModal` ont un fond blanc (`#modalContent>.bib-fiche`).
- Pages légales : éditeur FITZONE EVOLUTION LLC, contact equipe@, suppression 1 an après la dernière activité constatée.

### Session 2026-12-11 (suite) — Illustrations musculaires, modération, notifications, pages légales
- **Illustrations musculaires** : `fitzone_deploy/img/muscles/*.webp` (silhouettes `base-avant`/`base-dos` + un calque rouge par muscle, `m-<nom>`). `MUS_FICHIERS`, `_zoneMuscle`, `musPret` ; `drawBody` superpose les calques (ancien dessin vectoriel gardé : `_drawBodyVec`) ; `musImage(muscle,sec,vue)` et `musDeuxVues` ; `muscleImgSrc` les utilise en premier. Le service worker met `/img/` en cache. Les tests Playwright passent par `http://localhost` (un canvas qui dessine des images en `file://` ne s'exporte pas).
- **Vignette d'exercice publié** (`_exoVignette`) : miniature YouTube de la vidéo du coach, sinon illustration du muscle.
- **Suppression immédiate** : `cmMenu` (sa publication) efface le post, puis ses photos du stockage (`_effacerPhotos`) et celles de la séance (`rpc retirer_photos_seance`). « Supprimer mon profil communauté » (`cmToutSupprimer`) : publications + photos, commentaires, j'aime, abonnements, profil. Photo de profil remplacée → l'ancienne est effacée.
- **Signaler** (publications et commentaires des autres, `signalements`), **Suivre** (`commu_abonnements`, bouton dans la fiche et le menu « … »).
- **Dashboard › Communauté** (`renderModo`, `mdSupprPost`, `mdSupprCom`, `mdGarder`) : signalements groupés par contenu, publications récentes, suppression immédiate (photos comprises).
- **Notifications** : Mon profil › Notifications (`openNotifPrefs`, table `notif_prefs`, vrai par défaut). Fonction `push`, action `commu {evt: like|commentaire|post|abonne, id}` : vérifie que l'appelant a fait l'action il y a moins de 10 min, respecte `notif_prefs`, écrit aussi dans `notifications`. L'action `message` respecte `prefs.coach`. Lien de notification `client.html#commu`.
- **Pages légales** : `conditions.html`, `confidentialite.html` (champs entre crochets à compléter : éditeur, SIRET, contact, médiateur, durées). Liens dans la case d'inscription (avec consentement données de santé) et en bas de Mon profil.
- Migration `20261211190000_moderation_notifications.sql` ; lecture des photos `communaute` limitée à ses propres photos, aux photos publiées (`photo_publiee`) et à la modération.

### Session 2026-12-03 — Page Messagerie, dashboard sur téléphone, bouton WhatsApp
- **Page Messagerie** (`showPage('messagerie')`, menu + barre du bas) : tous les fils, façon WhatsApp. PC et ≥ 600 px : liste à gauche, fil à droite ; < 600 px : une colonne, ouvrir un fil cache la liste (retour = historique du navigateur, état `{p:'messagerie',m:id}`).
- Les fonctions du fil (`msgLoad`, `msgSend`, `msgMarkRead`…) travaillent sur `_msgCli` (client du fil affiché), plus sur `curClient`. Un seul fil dans la page à la fois (mêmes id `msgThread` / `msgInput`) : ouvrir l'un vide l'autre. `showPage` coupe la souscription du fil (un message n'est « lu » que s'il est à l'écran).
- Liste : `_mxLast` (dernier message par client, 2000 messages les plus récents) ; souscription `mx-coach` sur les nouveaux messages → liste et pastilles en direct (`mxBadges`). Les raccourcis « message » de l'accueil, de « À relancer » et des notifications ouvrent la Messagerie (le bouton de la fiche reste sur l'onglet Messages).
- **Téléphone (≤ 820 px)** : barre de navigation du bas `#bnav` (Accueil, Clients, Messages, Bilans, Menu) ; bouton du menu et cloche retirés du haut (pastille des bilans recopiée sur « Bilans »). `viewport-fit=cover` + `env(safe-area-inset-*)`, `maximum-scale=1` (pas de zoom auto de l'iPhone sur les champs). Manifest coach : `manifest-coach.json` (ouvre `dashboard.html`). Tests visuels faits à 360, 720 et 1440 px (iPhone pliable fermé / ouvert, PC).
- **App client** : bouton texte « Ajouter une photo ou une vidéo » au-dessus de la saisie du tchat → pop-up « Dépose ton contenu sur WhatsApp… » → `wa.me`. Le bouton n'apparaît que si le numéro est saisi dans Paramètres du dashboard (`settings.whatsapp`).

### Session 2026-03-09
- Création du système d'auth coach (login.html, protection dashboard)
- Migration clients vers Supabase
- Questionnaire client avec système de tokens

### Session 2026-03-10
- Ajout séries individuelles par exercice (programme builder + séances)
- Ajout création inline d'aliments et repas dans le plan builder
- Création du CLAUDE.md et MEMORY.md
- **Source macro** par aliment (protéines/glucides/lipides) dans modal + inline form
- **Équivalences alimentaires** : bouton ⇄ par aliment dans le plan builder, dropdown avec alternatives de même source et quantités auto-ajustées
- **Exercices de remplacement** : champ multi-select dans la fiche exercice, bouton swap dans programme builder et séances
- **Capture vidéo en séance** : bouton filmer (caméra) + importer (fichier), stockage IndexedDB, lecture inline
- **Poids cru** mentionné dans les formulaires aliments (modal, inline, titre input)
- **Drag & drop** : réordonnement aliments intra-repas + repas intra-plan
- **Détail plan dépliable** : clic sur un plan affiche tous jours/repas/aliments avec macros
- **Import aliments** : CSV/TSV/JSON, détection auto des colonnes (regex patterns)
- **Détail recettes** : ingrédients, instructions, totaux macros au clic
- **Learning refactoré** : 3 vues (modules grille → chapitres liste → vidéo page avec embed YouTube + description + lien PDF)
- **Roadmap** : colonne unique texte libre remplaçant les 3 colonnes haut/moy/bas (rétrocompatible)
- **Logo SVG FE** dans la sidebar
- **Notification** : badge rouge compteur bilans non lus, lié à la page bilans-all
- **Sections fiche client** : Progression (graphique SVG + métriques quotidiennes), Training (blocs cycles colorés), Bilan (historique + photos base64), Galerie (grille photos)
- **Page Bilans hebdo** : listing global tous bilans de tous clients, marquage lu/non-lu

### Session 2026-03-10 (migration Supabase)
- **Migration localStorage → Supabase complète** : toutes les données sont maintenant synchronisées avec Supabase
- Nouvelles tables Supabase : `exercises`, `programs`, `seances`, `aliments`, `repas`, `plans_full`, `modules`, `team`, `settings`, `roadmaps`, `daily_logs`, `train_logs`, `bilans`
- **Couche d'abstraction DB** : fonctions `dbLoad()`, `dbSave()`, `dbDelete()`, `dbLoadClientData()`
- **Migration automatique** : au premier chargement, les données localStorage sont uploadées vers Supabase (flag `fz_migrated_v1`)
- **Double-write** : chaque sauvegarde écrit dans Supabase ET localStorage (fallback)
- **Chargement hybride** : données globales chargées au démarrage depuis Supabase, données client chargées à la demande (lazy)
- **RLS activé** sur toutes les tables (politique "Allow all for authenticated" — à renforcer plus tard)

### Session 2026-03-11 (app mobile client)
- **Fix dbSave mapping** : correction camelCase → snake_case pour programmes, séances, plans (clientId→client_id, etc.)
- **App mobile client** (`client.html` ~750 lignes) : page web complète pour les clients
  - Auth par token URL (même pattern que questionnaire)
  - **Onglet Programme** : liste programmes, détail avec jours/exercices/sets, vidéo YouTube, supersets, alternatives
  - **Onglet Nutrition** : plans macros et complets, détail jours/repas/aliments avec calcul macros
  - **Onglet Bilan** : historique + formulaire (poids, énergie, sommeil, adhérence, photos avec resize canvas)
  - **Onglet Progression** : suivi quotidien (8 métriques), graphique SVG, historique, sliders
  - Design mobile-first, bottom tab bar, même thème gold/clair
- **Bouton "App"** dans le dashboard : visible dans la fiche client pour les clients actifs

### Session 2026-03-12 (Edge Functions IA + éditeur plans + swaps)
- **Déploiement Edge Functions Supabase** :
  - `generate-meal-plan` et `analyze-recipe` déployées avec `--no-verify-jwt`
  - Secret `ANTHROPIC_API_KEY` configuré
  - Fix erreur 401 (clé publishable pas un JWT → désactivation vérification JWT)
- **Fix liaison données plan IA → app client** : `meal.items` vs `meal.alims` — ajout `mealItems()` helper
- **Icône nutrition app client** : remplacée par bol fumant (SVG tasse + vapeur)
- **Éditeur inline plan alimentaire dans fiche client** :
  - Boutons ✏️ (modifier) et ✕ (supprimer) sur chaque plan
  - Éditeur directement dans `planDisp` (pas de navigation vers page Plans)
  - Onglets jours, modification quantités, ajout/suppression aliments depuis base coach
  - Sauvegarde via `upsert` avec `coach_id` (compatible RLS)
  - Recalcul automatique macros moyennes
- **Plan builder en overlay** : `planBuilderWrap` sorti de `page-nut-plans`, position:fixed z-index 9000
- **Bouton "Modifier" après génération IA** : sauvegarde + ouvre l'éditeur
- **Swap exercices en preview** (app client) : bouton ⇄ sur chaque exercice avant de lancer la séance
- **Équivalences alimentaires** (app client) :
  - Bouton ⇄ sur chaque aliment dans le plan nutrition
  - Popup plein écran avec recherche
  - Calcul automatique quantité iso-calorique (ex: 80g riz → 93g pâtes)
  - **Filtré strictement par même source macro** (glucides→glucides uniquement)
  - Chargement base aliments coach (`coachAlims`) dans l'app client
- **Installation `gh` CLI** et configuration auth GitHub pour push automatique

### Session 2026-03-12 (UX app client)
- **Retrait onglet Bilan** de la barre de navigation (4 onglets : Accueil, Entraînement, Nutrition, Apprentissage)
- **Bulle bilan hebdomadaire sur la page Accueil** :
  - Dorée + cliquable si c'est le jour du bilan (ouvre le formulaire bilan)
  - Grisée avec compte à rebours si ce n'est pas le jour
  - Atténuée avec ✓ si déjà envoyé cette semaine
  - Logique via `getBilanCountdown()` retournant `isBilanDay` et `bilanDoneThisWeek`
- **Icône Accueil** : remplacée par maison SVG (était un cercle)
- **Icône Nutrition** : remplacée par bol fumant SVG (était une clé/drumstick)
- **Refonte UI détail plan nutrition** (`renderPlanDetail()`) :
  - Calories en grand au centre avec barre macros colorée (bleu P, or G, orange L)
  - Pastilles colorées par macro pour le résumé du jour
  - Icônes émoji par repas (🌅 petit-déj, 🍽️ déjeuner, 🌙 dîner, 🍎 goûter)
  - Point coloré par source macro sur chaque aliment
  - Affichage des instructions de préparation quand disponibles
  - En-tête repas avec fond gradient gold subtil
- **`switchTab('Bilan')`** fonctionne toujours (appelé depuis la bulle Home), highlight sur btnHome

### Session 2026-03-12 (dashboard fixes + sync training)
- **Couleur courbe progression** : changée de bleu (#3b82f6) à or (#c49a2a)
- **Bug program builder** : overlay gris bloquait l'ajout du 2e exercice. Fix : `position:relative` sur le parent du thumbnail vidéo + condition `e.video&&ytId(e.video)` + `onerror` sur img
- **Exercices sans vidéo** : possibilité d'ajouter des exercices même si la vidéo YouTube n'est pas valide
- **Sync training client→dashboard** : refactoré les 3 onglets (Training, Progression, Bilans) pour toujours charger depuis Supabase
- **Bug critique séries vides** : `onchange` sur mobile ne se déclenche qu'au blur → si le client tape ses valeurs et appuie "Terminer" directement, les données n'étaient pas capturées (`sets: []`). Fix : passage à `oninput` + filtre élargi dans `finalizeWorkout()`
- **Tableau progression style tableur** : colonnes REPS/LOAD/RIR/R×L/NOTE par date de séance, vert/rouge pour les améliorations, ligne TOTAL avec nb séries + volume
- **Console log debug** : `[WORKOUT SAVE]` dans `finalizeWorkout()` pour tracer les données sauvegardées
- **Champ comment** sauvegardé dans `train_logs` (était ignoré avant)

### Session 2026-05-31 (fix bilan « pas reçu côté coach »)
- **Symptôme** : bilans hebdo de certains clients récents (Clément, Béatrice) jamais reçus côté coach (ni notif Discord, ni données), alors que d'autres clients passaient bien.
- **Diagnostic (écarté un par un, preuves en base)** : coach_id OK (identique à des clients qui marchent), RLS OK (`auth_bilans_client_insert` = même policy que `daily_logs`/`train_logs` où ils écrivent sans souci), identité auth OK (linkage clients.user_id ↔ auth.users correct, pas de doublon), aucune régression de code (aucun commit sur `submitBilan`). Tous les bilans récents en base sont bien soumis par les clients (`reponses` rempli).
- **Vraie cause** : `submitBilan()` uploadait les photos sur Google Drive **avant** l'insert, dans un `try` **sans `catch`** et **sans timeout**. Un upload Drive figé (Apps Script flaky) bloquait toute la soumission ; le `finally` ne tournait jamais → `_bilanSubmitting` restait à `true` → tous les clics « Envoyer » suivants ignorés en silence. Touche les sessions client coincées (par instance, d'où « seulement certains clients »).
- **Fix** (`client.html`, commit `7a094d0`) : insert/update du bilan **en premier** (le bilan + la notif Discord ne dépendent plus des photos) → upload Drive **en arrière-plan** puis update de la ligne (non bloquant) → **timeout 30s** (AbortController) sur le fetch Drive → `catch` qui affiche l'erreur → gamification isolée dans son propre try.
- **À faire** : demander à Clément/Béatrice de **recharger l'app** (vider le cache) puis re-soumettre un bilan ; vérifier la réception + la notif Discord « Bilan Hebdo ».
- **Webhook Discord** : config coach OK (settings.notifications contient bien `bilan_submitted` → webhook « Bilan Hebdo » activé). `notify-webhook` se déclenche côté client après insert réussi.

### Session 2026-06-07 (fix photos de bilan invisibles côté coach)
- **Symptôme** : depuis le fix du 31/05, les photos uploadées par les clients dans leurs bilans hebdo n'apparaissaient plus côté coach (le bilan, lui, arrivait bien).
- **Cause** : le fix du 31/05 ajoute les photos **après** l'insert via un `update({photos})` en arrière-plan. Or `bilans` n'avait **aucune policy RLS UPDATE** pour le client authentifié (seulement SELECT + INSERT). Avec RLS, un update non autorisé ne renvoie **pas d'erreur** : il touche 0 ligne en silence. Les photos partaient bien sur Drive (GALLERY), mais leurs URLs n'étaient jamais écrites en base.
- **Fix** (commits `1a56864` + `6c4ffc0`) :
  - Migration `20260607120000_bilans_client_update.sql` : policy `auth_bilans_client_update` (répare aussi l'édition d'un bilan par le client, cassée pareil).
  - `client.html` : l'update photos vérifie maintenant le résultat (`.select('id')` + log si erreur ou 0 ligne) — plus d'échec silencieux.
  - Migration `20260607130000_bilans_recover_photos.sql` : photos perdues (31/05→07/06) retrouvées sur Drive et ré-attachées aux bilans (Clément Corbiere, Jean-Philippe Mallat-Desmortiers ×2, Matys Hoffman, Anthony Laurent, Maxime Gazzera). Vérifié OK par le coach.
- **Règle à retenir** : tout flux client qui fait un UPDATE/DELETE doit avoir sa policy RLS correspondante — un update bloqué par RLS = 0 ligne, **aucune erreur**. Vérifier `data.length` après les updates critiques.
- **Risque résiduel** : si le client ferme l'app avant la fin de l'upload en arrière-plan, les photos non uploadées sont perdues (cas de la photo n°5 d'Anthony).

### Session 2026-07-21 — Thème sombre + couleur de marque (dashboard coach)
- **Réglages → 🎨 Apparence du dashboard** : choix du thème (Clair / Sombre) + couleur de marque (11 pastilles prédéfinies, color-picker natif, champ hex, bouton Réinit.), avec aperçu live.
- Ne concerne **que `dashboard.html`** — `client.html` et `questionnaire.html` sont inchangés.
- **Stockage** : colonnes `settings.theme` + `settings.brand_color` (migration `20260721120000_settings_appearance.sql`), miroir dans `localStorage.fz_appearance` pour appliquer le thème **avant le rendu** (aucun flash).
- **Moteur** : `window.FZ_THEME` (script en `<head>`) pose `data-theme` sur `<html>` et calcule les variantes de la couleur (`--gold-light/-dk/-deep/-deeper/-tint`, `--gold-rgb`, `--on-gold` selon la luminance).
- **Refonte des tokens CSS** : tous les dorés en dur (`#c49a2a`, `#CC9942`, `#b8882a`, `#8a6010`…) → variables ; `background:#fff/white` → `var(--white)` ; `color:var(--dark)` → `var(--text)` (sauf sur fond doré → `var(--on-gold)`) ; `color:var(--white)` → `var(--on-dark)`.
- **Pastilles pastel** : `background:#pastel` → `color-mix(... var(--tint))` et textes foncés → `color-mix(... var(--ink))` ; en sombre `--tint:16%` / `--ink:54%` les assombrit/éclaircit automatiquement.
- Les couleurs "données" (avatars clients, palette de l'équipe, codes macros) restent en dur volontairement.
- Vérifié au navigateur (Playwright) en clair/sombre + couleur alternative : Overview, Clients, Réglages OK.

### Session 2026-07-28 — Roadmap : phase « Peak Week », scroll, semaines vierges
- **Nouvelle phase « Peak Week »** (mauve fluo `rgba(168,60,255,.22)`) dans `roadPhaseColors` + liste `phases` de `renderRoadTab()`. Le menu déroulant, la couleur de ligne et la légende se génèrent depuis ces deux tableaux : ajouter une phase = 2 lignes à modifier.
- **Fix « retour en haut » au changement de phase** : le `<select>` PHASE appelait `sRoad()` **puis** `renderRoadTab()`, alors que `sRoad` re-rendait déjà pour la phase → 2 rebuilds enchaînés ; le 2e mémorisait le `scrollTop=0` de la table fraîchement reconstruite. Désormais le changement de phase ne reconstruit plus rien (`roadPhaseVisual()` met à jour la couleur de la ligne + la carte résumé `#roadSumPhase`), et la position de scroll est conservée entre rendus via `_roadScroll` + verrou `_roadScrollLock` (repositionnement avec `scroll-behavior:auto`).
- **Fix semaines vierges supprimées au refresh** : le nombre de semaines n'existait que dans `window['_roadWeeks_<id>']`, perdu au rechargement ; des semaines ajoutées mais laissées vides ne créant aucune donnée, elles disparaissaient. Total désormais persisté dans `road_<id>._total` (localStorage **et** jsonb `roadmaps.weeks`, pas de migration SQL — la clé `_total` est ignorée par `Number()` dans les calculs de max semaine), écrit dès l'ajout.
- **⚠️ Piège supabase-js v2 (`.catch`)** : une requête `db.from(...).upsert(...)` est *thenable* mais n'expose **ni `.catch` ni `.finally`** → `req.catch(...)` lève un **TypeError synchrone** qui interrompt la fonction appelante (symptôme : « le bouton ne fait plus rien », sans message). 14 appels du dashboard étaient concernés (roadPaste, sauvegarde profil, bilans lus, migration localStorage→Supabase…). Correctif : patch du prototype de base juste après `createClient` (`p.catch = fn => Promise.resolve(this).catch(fn)`), commit `9fefc06`. Préférer malgré tout `.then(({error})=>…)` pour les nouveaux appels.
- **Bouton « 🧹 Nettoyer les vides »** (`roadTrimEmpty()`) : retire les semaines vierges situées **après** la dernière semaine renseignée, minimum 52, avec confirmation. Les semaines vides intercalées sont conservées (numérotation chronologique non décalable).

### Session 2026-07-30 — Fiche client « façon Google Sheet » (onglets en bas + roadmap dense)
Objectif : retrouver la lisibilité / simplicité de l'ancien Google Sheet de coaching, sans casser l'interface existante.
- **Onglets de la fiche client déplacés en bas** (style onglets de feuilles Sheets) : barre fixe `.sh-tabs` (`#detSheetTabs`) **générée** depuis `#detTabs` par `buildSheetTabs()` — un clic en bas déclenche le clic de l'onglet d'origine, donc tous les `render*()` existants tournent sans modification. `syncSheetTabs()` (appelé dans `swDet`) synchronise l'état actif. La barre du haut est masquée via `body.sheet-nav #detTabs{display:none}`.
- Affichage piloté en CSS par `body:has(#detPage.show)` (pas de hook JS sur les ~8 endroits qui ferment la fiche) → nécessite `:has()`, OK Safari 15.4+ / Chrome 105+.
- **Roadmap densifiée** : lignes de 28 px, quadrillage `--border2`, colonnes **SEM + DATE figées** (`thead tr:first-child th:nth-child(1|2)` — attention : la 2e ligne d'en-tête ne contient plus que CARDIO/PAS, les autres `<th>` utilisent `rowspan="2"`, donc ne jamais cibler `.road-table th:nth-child(n)` sans scoper).
- **Cellule PHASE colorée** (comme dans le Sheet) via `roadPhaseStrong` (mêmes teintes, alpha ~2×) + `td.rc-ph{background:var(--ph)}` ; la ligne garde la teinte claire `roadPhaseColors`. Ajouter une phase = 3 tableaux à compléter (`roadPhaseColors`, `roadPhaseStrong`, `phases`).
- **APPORTS sur une seule ligne** (`textarea.rin.rap`, 22 px, centré) qui se déplie à 80 px au focus → plus de lignes hautes.
- **Blocs d'en-tête repliables** (`roadPanel()`, clé `fz_road_panels`) : Résumé affiché par défaut, Objectifs et Légende repliés → la grille commence tout de suite.
- Vérifié au navigateur (Playwright, harnais statique reprenant le `<style>` réel) : clair + sombre, colonnes figées au scroll horizontal.

### Session 2026-08-16 — Propositions de progression au lancement d'une séance (app client)
- Objectif coach : à chaque séance, pousser le client à progresser série par série, à partir de ce qu'il a fait la dernière fois.
- **Le calcul est en JS dans `client.html`, pas dans l'IA** — il doit marcher en salle sans réseau, instantanément, avec des chiffres exacts. `suggestForSet(set)` applique une **double progression** :
  - `parseRepRange()` lit la fourchette prescrite (« 9-12 », « 12 », « 9 à 12 » ; renvoie null sur AMRAP) ;
  - **haut de fourchette atteint → monter la charge** et viser le bas de la fourchette. Seuil = `max-1` si la fourchette est large (écart ≥ 3, donc 11 ET 12 déclenchent sur 9-12, comme demandé), sinon `max` ;
  - sinon → **garder la charge et viser +1 rep** (plafonné au max) ;
  - pas de perf précédente, ou pas de fourchette → **aucune proposition** (on n'invente rien).
  - **Incrément de charge fixe, jamais proportionnel à la charge** (règle du coach) : **+0,5 à 1,25 kg par côté**, soit **+1 à +2,5 kg au total** (`PROG_CHARGE_MIN`/`PROG_CHARGE_MAX`) — un seul épi de charge (T-bar row) = +1,25 kg, qui tombe dans la même fourchette. Au-delà l'exécution se dégrade et la surcharge ne paie plus. L'app affiche donc une **fourchette de charge** (« 80 kg → 81–82,5 kg »), pas un chiffre unique. ⚠️ Ne pas réintroduire de paliers du type +5 kg sur les charges lourdes.
  - Progression en reps : **+1 à 2 reps**, plafonné au haut de la fourchette (« vise 11–12 reps »).
  - `PROG_CHARGE_RULE` rappelée dans le bandeau de séance dès qu'au moins un exercice passe en montée de charge.
- Les perfs précédentes étaient **déjà disponibles** : `startWorkout()` remplissait `prevKg`/`prevReps` par série. Rien à ajouter côté données.
- Affichage : **uniquement pendant la séance lancée** — le coach a fait retirer le gros encart de l'aperçu (trop lourd avant de commencer). Bandeau en tête de séance (phrase IA + `PROG_DISCLAIMER`) + bloc **« À viser aujourd'hui »** sur chaque carte d'exercice (`_renderWoExoCard`). La phrase IA est demandée **une seule fois** au lancement (`startWorkout`), stockée dans `_progTipText` — surtout pas à chaque `renderActiveWorkout()`, qui tourne à chaque série validée.
- **Correctif le même jour — « ça ne marchait pas sur tous les exos »**, deux causes réelles :
  1. `startWorkout()` matchait la perf précédente par **égalité stricte** du nom (`pe.nom===ex.nom`) → toute différence de casse/accent/espace faisait perdre l'historique (et divergeait de l'aperçu, qui faisait déjà un `toLowerCase()`). Une seule fonction désormais : **`normExo()`** (minuscules, sans accents, ponctuation → espaces).
  2. La perf était cherchée **uniquement dans la dernière séance portant le même nom** → aucun objectif pour un exo ajouté au programme depuis, sauté ce jour-là, ou fait dans une autre séance. Remplacé par **`lastPerfFor(nom)`** qui remonte tout l'historique (`trainLogs`, déjà trié du plus récent au plus ancien), ignore les logs `type='activity'` et exige au moins une série renseignée.
  - `parseRepRange()` accepte aussi le **slash** et le `x` (« 9/12 », « 8x12 ») en plus de `-`, `–`, « à ».
  - Quand il n'y a réellement aucun historique, la carte affiche « Première fois sur cet exercice… » — sinon l'absence de proposition passe pour un bug.
- **L'IA ne rédige que la phrase d'intro** : Edge Function `progression-tip` (`claude-opus-5`), qui reçoit les objectifs déjà calculés et n'a pas le droit de citer un chiffre. Cache localStorage par séance + semaine (`progtip:<séance>:<lundi>`), et **repli silencieux** sur le disclaimer seul si l'API ne répond pas — la feature reste utilisable hors-ligne.

### Session 2026-08-14 — Onglet Training refondu : accueil à 2 blocs + suivi des performances façon tableur
- **Accueil de l'onglet** (`window._trainMain='home'`) : (1) un rectangle noir par programme — **le clic ouvre directement le builder** (`editClientProgram`), plus de dépliage ; (2) un rectangle noir **« Suivi des performances »** ; (3) le **graphique des séries par groupe musculaire** du programme courant. Les anciennes vues (Comparaison / Détail séance) restent accessibles depuis la vue perf (`_trainMain='legacy'`) — rien n'a été supprimé.
- **`_renderPerfMatrix()` / `_perfTable()`** — la vue demandée, calquée sur l'ancien Google Sheet :
  - à gauche la séance **prescrite** (# · exercice · série · reps · RIR · repos), colonnes **figées au scroll** (`position:sticky` avec largeurs verrouillées `W=[34,170,46]` / `L=[0,34,204]` — sans largeur fixe les `left:` ne tombent plus juste) ;
  - à droite **une colonne-groupe par séance réalisée** (reps · charge · RIR · note), la plus ancienne d'abord, en-tête date + RPE ;
  - **fond vert / jaune / rouge** par cellule reps et charge, comparé à **la même série de la séance précédente** (`_perfCellBg`) ;
  - notes d'exercice du client, commentaire de séance, **total kg soulevés + nb de séries** par séance ;
  - exos réalisés absents du programme affichés en fin de tableau avec le badge **HORS PROG.** ; séances sans correspondance regroupées sous « Séances hors de ce programme ».
  - Sélecteur de programme quand le client en a plusieurs → suivi par programme (`window._perfProgId`).
- Format lu dans `train_logs.exercises` : `[{nom, note?, unilateral?, sets:[{kg,reps,rir,load,kgL,kgR,repsL,repsR}]}]` — `_perfSetVals()` gère l'unilatéral (max des deux côtés).
- `openDet()` remet `_trainMain='home'` + vide `_perfProgId`/`_cliProgOpen`/`_cliProgDay` : sinon la fiche suivante s'ouvrait sur la vue du client précédent.
- Graphique volume : **barres horizontales triées** (et non verticales comme la maquette) — les noms de groupes musculaires français sont trop longs pour un axe vertical lisible. Une seule série → pas de légende, valeur écrite au bout de chaque barre.
- **Ajustements validés par le coach le même jour** : le graphique de volume est aussi rendu **dans le builder** (`_progRenderVolChart()` appelé par `progRenderDays()`, div `#progVolChart` → recalcul à chaque modif) **et en tête du suivi des performances** ; **encadré rouge (`PERF_FRAME`) autour de chaque séance réalisée** — en-tête, cellules et ligne total — en plus de l'encadré du bloc-séance du programme ; **alternance de fond par exercice** sur toutes les cellules sans couleur de progression (`_perfCellBg(cur,prev,fallback)`), les couleurs vert/jaune/rouge restant prioritaires.

### Session 2026-08-13 (bis) — Onglet Training : plusieurs programmes par client + historique
- L'onglet Training n'affichait que `clientProgs[clientProgs.length-1]` — **un seul programme**. Il liste maintenant **tous** les programmes du client, triés par `createdAt` décroissant (`_renderClientProgCard()`), le plus récent déplié, les anciens repliés = l'historique long terme.
- Chaque carte : badge **VISIBLE** (vert) / **🙈 MASQUÉ**, badge « LE PLUS RÉCENT », nb séances/séries, date de création, volume par muscle. Actions : 👁️ (visible_client), **✏️ Ouvrir** (builder monté inline dans la fiche via `openProgBuilderForClient`), **📋 dupliquer**, ✕ supprimer.
- `duplicateClientProgram()` : copie un programme sous un nouvel id, `visible_client:false` — pour construire le bloc suivant sans écraser l'ancien.
- Bouton **+ Nouveau programme** (`openProgBuilderForClient(null)` → builder vide, client déjà assigné).
- État par programme : `window._cliProgOpen[id]` / `_cliProgDay[id]` (avant : `_clientProgOpen` / `_clientProgDay` globaux, donc un seul programme possible).
- **client.html suit** : plusieurs programmes visibles = plusieurs cartes sur la page d'accueil Entraînement. Nouvelle variable `currentProgIdx` + helper **`curProg()`** — les 10 `programs[0]` en dur ont été remplacés ; `programs` est trié par `created_at` décroissant au chargement. Ne plus jamais écrire `programs[0]` : utiliser `curProg()`.

### Session 2026-08-13 — Onglet « 🤖 Récap » (usage hebdo du client) dans la fiche client
- Nouvel onglet **Récap** (1er après Questionnaire) : en un coup d'œil, comment le client a utilisé l'app cette semaine. `renderRecapTab()` + `recapCollect(offset)` dans `dashboard.html`.
- **Les chiffres sont calculés en JS, pas par l'IA** (fiables, gratuits, instantanés) : rapports quotidiens n/7, séances faites/prévues (programme assigné), activités libres, repas validés/prévus, jours de tracking alimentaire, bilan hebdo envoyé, eau, delta de poids — chaque métrique comparée à la **semaine précédente**. Un score de suivi global (moyenne des taux) + une frise jour par jour (📝 rapport / 💪 séance / 🍽️ tracking).
- **L'IA ne rédige que le commentaire** (Edge Function `weekly-recap`, `claude-opus-5`, déployée avec `--no-verify-jwt`). Le prompt lui interdit d'inventer un chiffre et lui fait produire : 1 phrase de synthèse + « Ce qui va » + « À surveiller » terminé par une action concrète. Testé de bout en bout (~0,02 $ par récap). `max_tokens: 6000` car sur Opus 5 le raisonnement est actif par défaut et partage ce budget.
- **Cache** : table `ai_recaps` (1 ligne par client + semaine). Le résumé se génère **automatiquement** à la première consultation d'une semaine, puis reste figé ; bouton ↻ pour le recalculer. Rien n'est généré si la semaine est totalement vide.
- ⚠️ **Nouveau : `meal_checks`.** La coche « repas mangé » du menu vivait **uniquement en localStorage** → le coach ne pouvait pas la voir. `toggleMealDone()` (client.html) la persiste maintenant en base (non bloquant, localStorage reste le cache optimiste). **L'historique d'avant le 2026-08-13 n'existe pas** : la carte « Repas validés » ne compte qu'à partir de là.
- Migration `20260813120000_weekly_recap.sql` (meal_checks + ai_recaps + RLS), appliquée.
- Piège évité : ne jamais sélectionner une colonne inexistante dans `recapCollect` — PostgREST renvoie une erreur et `data=null`, ce qui afficherait des zéros crédibles. Les erreurs des 6 requêtes sont donc levées explicitement.

### Session 2026-08-12 (quater) — Masquer un plan/programme + précision du poids
- **Masquage client** : colonne `visible_client boolean NOT NULL DEFAULT true` sur `programs` et `plans_full` (migration `20260812150000_visible_client.sql`, appliquée). Le coach garde tout dans son dashboard, le client ne voit que le visible.
  - Le masquage est **réel**, pas cosmétique : policy **RESTRICTIVE** `*_hidden_from_client` (SELECT, authenticated) qui s'ajoute en AND aux policies existantes → coach/admin voient tout, le client ne reçoit pas la ligne. Une RESTRICTIVE évite de recréer les policies permissives existantes (aucun risque de régression).
  - Dashboard : bouton 👁️/🙈 (`visibilityBtn` + `setClientVisibility`) dans les 2 listes globales (`renderProgList`, `renderPlansListPage`) ET dans la fiche client (`loadPlanDisp`, `renderTrainingTab`), avec badge « 🙈 MASQUÉ ».
  - `saveProg()` / `savePlanFull()` reconstruisent l'objet complet : ils doivent **repasser `visible_client`** depuis `existing`, sinon le flag disparaît de l'objet en mémoire après édition.
- **Précision du poids** : la base ne perdait rien (`daily_logs.data` = JSONB, `bilans.poids` = TEXT, `questionnaires.weight_kg` = NUMERIC). Deux vrais coupables :
  1. les champs `<input type="number">` avec `step="0.1"` (et `step` absent = 1 dans le questionnaire) → 79.95 en *stepMismatch* ; passés à **0.01** (suivi quotidien client + coach, roadmap, bilan coach, questionnaire poids/poids cible).
  2. les affichages en `toFixed(1)` / `Math.round(v*10)/10` → helper **`fmtMetric()`** (2 décimales max, sans zéro inutile) dans `client.html` ET `dashboard.html` : accueil client, widget détail (Actuel/Moyenne/Min/Max/Évolution), progression coach (moyennes hebdo, début/fin, badge d'écart, axes du graphique) et **poids moyen auto de la roadmap**.
  - Ne pas remplacer les `toFixed(1)` des **macros** (prot/gluc/lip) : seuls le poids et les mesures sont concernés.

### Session 2026-08-12 (ter) — Couleur de marque de l'app client sans effet
- Le coach change la couleur dans Réglages > Apparence, mais l'app client restait dorée. **Cause** : `client.html` lisait `settings.client_brand_color` en `select` direct, or la **RLS de `settings` bloque la lecture par un client authentifié** — exactement le problème déjà contourné pour `muscle_group_images` (cf. le commentaire à `client.html:1105` et `20260605180000_rpc_muscle_images.sql`). Le `select` renvoyait 0 ligne, sans erreur, donc silencieusement.
- **Fix** : migration `20260812120000_rpc_client_appearance.sql` → RPC `get_coach_appearance(p_coach_id)` SECURITY DEFINER qui renvoie `{client_brand_color, client_theme}`, GRANT à `anon, authenticated`. `client.html` l'appelle après la RPC muscle images (autorité finale sur la couleur + le thème).
- **Règle générale** : toute nouvelle colonne de `settings` que l'app client doit lire passe par une RPC SECURITY DEFINER, jamais par un `select` direct. Restent potentiellement concernés : `gamif_levels`, `activity_types`, `partner`.
- `saveClientAppearance()` (dashboard) affichait l'erreur d'upsert uniquement dans la console → toast ajouté, sinon le coach croit sa couleur enregistrée.

### Session 2026-08-12 — App client : navigation Entraînement en 2 niveaux (liste de séances → aperçu)
- Les **onglets fins de séances** (`.day-tabs` / `.day-tab`) ont d'abord été transformés en carrousel horizontal, puis — à la demande du coach, qui trouvait l'émoji 💪 moche — en **liste verticale** : `.sess-list` / `.sess-row` (pastille numérotée `.sess-num`, nom, « N exercices », chevron SVG). **Aucun émoji** dans cette liste.
- Ouvrir un programme n'affiche plus directement les exercices : on voit **la liste des séances**, et on clique pour ouvrir **l'aperçu** (exercices + bouton « Lancer la séance »). État piloté par `seanceOpen` (bool, ligne ~845) + `currentDayIdx`.
  - `openSeance(i)` ouvre une séance ; `trainBackAction()` remonte d'un cran à la fois : séance → liste → accueil Entraînement → accueil app (et toujours vers l'accueil pendant une séance active, pour ne pas perdre le workout).
  - En vue aperçu, le titre du header devient le **nom de la séance**, avec `.sess-head` (numéro + « Programme · N exercices ») en sous-titre.
  - La carte « LANCER LA PROCHAINE SÉANCE » de l'accueil ouvre directement l'aperçu de la séance 1 (`currentDayIdx=0;seanceOpen=true`).
  - Spacer de 78 px avant `#startWorkoutBtn` : le bouton flottant recouvrait la dernière carte d'exercice.
- ⚠️ `currentDayIdx` est **partagé** avec le plan alimentaire (`setPlanDay()`) — ne pas s'en servir comme état « aucune séance ouverte », d'où la variable `seanceOpen` séparée.
- `.day-tabs` **reste utilisée ailleurs** (historique séances/exercices, jours du plan alimentaire) — ne pas la supprimer.
- **Doublon de bouton Retour supprimé** : le header Entraînement (`#trainBack`) appelle désormais `trainBackAction()` → retour à la page d'accueil de l'onglet si on est dans une sous-vue, sinon vers l'Accueil (et toujours vers l'Accueil pendant une séance active, pour ne pas perdre le workout en cours). Le `backBtn` injecté dans `renderTrainPreview()` est donc vidé.
- `version.json` bumpé (obligatoire dès qu'on touche `client.html`).

### Session 2026-08-02 (bis) — App client : onglet Roadmap + montage avant/après épuré
- **Navbar client** : les onglets *Bonus* et *Calendrier* sont **échangés** ; le 4e onglet garde l'icône calendrier mais s'appelle désormais **« Roadmap »** (nom interne inchangé : `switchTab('Calendar')`, `#btnCalendar`, `#tabCalendar` — ne pas renommer, plusieurs écrans y reviennent).
- L'onglet affiche **la roadmap du coach en lecture seule** (`renderClientRoadmap()`) **au-dessus** du calendrier : table `roadmaps.weeks` avec colonne SEM figée, pastilles de phase colorées (`RM_PHASE_BG` / `RM_PHASE_STRONG`, mêmes teintes que le dashboard), semaine en cours surlignée + auto-scroll. Tout est du texte, aucun champ éditable.
  - Colonnes jamais renseignées par le coach = **masquées** (écran mobile), lignes affichées jusqu'à `max(dernière semaine remplie, semaine en cours)`.
  - Lecture autorisée par la policy existante `auth_roadmaps_client_select` (migration 20260521170000) → **aucune migration nécessaire**, on ajoute juste `weeks` au `select` déjà présent.
  - **MAJ le jour même — plus aucun scroll horizontal** : la table est en `table-layout:fixed` avec des largeurs en **%** (`<colgroup>`), donc les 8 colonnes chiffrées (Sem/Date/Phase/Nutri/Poids/Kcal/Cardio/Pas) tiennent dans la largeur de l'écran (vérifié 360 px et 390 px, `scrollWidth === clientWidth`). Le scroll est **vertical uniquement** (`overflow-x:hidden`).
  - Les champs de **texte libre** du coach (dépense, training, événements, notes) ne peuvent pas tenir en colonne : ils s'affichent en **ligne dépliée sous la semaine** (`tr.rm-sub`, chips `.rm-tag`), et seulement quand ils sont renseignés.
  - **Version finale (lisibilité)** : 8 colonnes forçaient des polices à 7 px → ramené à **5 colonnes** (Sem · Date · Phase · Poids · Kcal) en 13-14 px, une seule ligne par cellule, lignes hautes (~44 px). **Nutrition, Cardio, Pas** rejoignent la ligne secondaire en pastilles `.rm-tag` (11,5 px) avec dépense/training/événements/notes. Règle : sur mobile c'est le NOMBRE de colonnes qui plafonne la taille de police — pour gagner en lisibilité, retirer une colonne, pas réduire la police.
- **Montage avant/après** (dashboard) : à la demande du coach, plus aucun texte — ni prénom, ni écart en semaines, ni dates, ni « FITZONE ÉVOLUTION ». Juste les deux photos côte à côte séparées par un trait doré.
- `version.json` bumpé (obligatoire dès qu'on touche `client.html`).

### Session 2026-08-02 — Galerie : visionneuse plein écran + montage avant/après
- **Visionneuse** (`galOpen/galNav/galClose`) : clic sur une photo → overlay `.gal-lb` dans la page (plus d'ouverture d'onglet Chrome), flèches ‹ › + touches ←/→, Échap pour fermer, compteur « 3 / 12 », titre + date. Les vidéos continuent de s'ouvrir dans un onglet.
- **Comparateur** : bouton « ⇄ Comparer 2 photos » → mode sélection (badges 1/2 sur les vignettes) → « ✓ Valider » → modale de montage **avant/après** au format **Carré 1:1 / Portrait 4:5 / Story 9:16**, bouton « ⇄ Inverser », puis **téléchargement JPEG** prêt pour Instagram. La photo la plus ancienne est placée à gauche automatiquement.
- Montage dessiné sur `<canvas>` (1080 px de large) : en-tête prénom + écart en semaines, deux photos en `cover` séparées par un trait doré, bandeaux AVANT/APRÈS + dates, pied de marque. Couleur dorée reprise de `--gold` (thème du coach).
- **Point clé CORS** : l'export d'un canvas est impossible si une image le « teinte ». `lh3.googleusercontent.com` renvoie `access-control-allow-origin: *` → les photos Drive sont chargées avec `crossOrigin='anonymous'` sur `lh3.../d/<id>=w1600`, avec repli sur les autres formes d'URL. Si l'export échoue quand même, message explicite au lieu d'un échec silencieux.
- `.gs-btn` est désormais une classe autonome (n'était stylée que dans `.gs-bar`, donc invisible dans les modales).
- Vérifié au navigateur (photos factices en data-URL) : navigation clavier/souris, sélection 2 photos, bascule de format, et **téléchargement réel du fichier** `avant-apres-<prénom>-<format>.jpg`.

### Session 2026-07-31 — Builders nutrition & training dans la fiche client + vues tableur
- **Les deux builders s'ouvrent maintenant DANS l'onglet du client** (Nutrition / Training), plus de navigation ni de plein écran. Technique : le nœud unique (`#planBuilderWrap`, `#progBuilderWrap`) est **déplacé** dans un slot de l'onglet (`#pfSlot`, `#progSlot`) par `bldMount()` puis remis à sa place par `bldUnmount()` — les handlers inline continuent de marcher, aucun code dupliqué. Classe `.bld-inline` (position:static !important).
  - ⚠️ Règle : **toujours `bldUnmount()` avant un `innerHTML=` sur l'onglet**, sinon le nœud du builder est détruit et les boutons « Créer un plan/programme » ne font plus rien. `renderNutTab()` et `_renderTrainingContent()` sortent d'ailleurs immédiatement si le builder est monté (`bldIsInline`), et `openDet()`/`goBack()` appellent `bldCloseAll()`.
  - `editClientPlan()` n'ouvre plus le mini-éditeur `renderClientPlanEditor()` (retouches partielles) mais le vrai builder ; `editClientProgram()`/`openProgBuilderForClient()` ne changent plus de page.
  - `setClientTopActions()` restaure les boutons de la barre du haut (les builders écrasent `#tbActs` à l'ouverture).
- **Vue « tableur » (look Google Sheet) par défaut pour les deux builders**, bouton `▦ Tableur / ☰ Fiches` (préférences `fz_pf_view` / `fz_prog_view`) — l'ancienne vue fiches reste disponible et gère seule le running, le drag & drop et les blocs de course.
  - Nutrition `pfRenderSheet()` : REPAS / SOURCE / ALIMENTS / QTÉ / UN. / KCAL / PROT. / GLUC. / LIP. / TOTAUX / NOTES, cellules REPAS+TOTAUX+NOTES fusionnées (`rowspan`), sélecteur du **nombre de repas** et du **nombre de lignes par repas** (clé cosmétique `repas.slots`), recherche d'aliment directement dans la cellule (menu `.gs-menu`), recalcul live sans re-render.
  - Training `progRenderSheet()` : # / EXERCICE / VARIANT / SET / REPS / RIR / REST / MUSCLES / NOTES / VID, une ligne par série, supersets en `1A/1B` sur fond magenta, REST unique par exercice (écrit sur toutes les séries), ligne « NOTES CLIENTS » = `instr`, sélecteur du **nombre de séances**, nom de séance éditable dans la barre dorée.
  - **Aucun changement du modèle de données** → `client.html` est inchangé (pas de bump de `version.json`).
- Styles communs `.gs-*` (barre titre noire, en-têtes dorés, cellules pêche, champs invisibles au repos).
- Vérifié au navigateur avec un **faux client Supabase** (copie instrumentée de `dashboard.html`) : création plan + ajout d'aliment + quantité live + enregistrement, création programme + ajout d'exercice depuis la bibliothèque + enregistrement + réouverture par « Modifier », bascule Tableur/Fiches, et non-régression des pages globales Plans / Programmes.

#### Retours du coach (même jour)
- Grille nutrition : **colonne SOURCE supprimée** (inutile) ; la cellule TOTAUX affiche désormais les **kcal en gros + 3 pastilles P/G/L** (`.gs-tot-cell`, `.gs-chip`) au lieu d'une liste ; largeurs rééquilibrées (ALIMENTS 60 % / NOTES 40 %, flèches des `input[type=number]` masquées dans les grilles).
- Roadmap : **zebra supprimé** (`tbody tr:nth-child(even)`) — seules les couleurs de phase restent.
- Onglet **Progression** : même bouton **« ⤓ Dernière remplie »** (`progScrollToLastFilled()`) qui saute à la dernière semaine renseignée de la vue hebdomadaire (chaque bloc semaine porte `class="dl-week" data-filled="0|1"`). Cherche le conteneur scrollable le plus proche → marche aussi dans la popup Progression.
- Roadmap : bouton **« ⤓ Dernière remplie »** (`roadScrollToLastFilled()`) qui saute à la dernière semaine renseignée (calcul du décalage via `getBoundingClientRect`, ligne placée au tiers haut + flash doré). Évite de scroller 40 semaines.
- Page **Plans alimentaires** : boutons de création ajoutés **dans la page** (`+ Nouveau plan complet` / `+ Nouveau plan macros`) car ceux de la barre du haut passaient inaperçus ; rappel que le client s'attribue dans le champ « Client(s) » du builder.

### Session 2026-08-17 — RIR expliqué + valeurs négatives (client.html)
- **Bouton `i` à côté de « RIR »** dans l'en-tête des séries (séance en cours, exos simples ET supersets, uni- et bilatéral) → `rirInfo()` ouvre une bulle qui explique les *Répétitions En Réserve* : définition, **test des 10 000 €** (« combien de reps de plus tu aurais faites si chacune valait 10 000 € ? »), échelle RIR 3-4 → RIR -1.
- **RIR négatifs autorisés** (ex. `-1` = une rep tentée après l'échec qui n'est pas passée). Les champs RIR passent de `type=number` à `type=text inputmode=numeric` + nettoyage `cleanRir()` (chiffres, `-` en tête uniquement, 3 caractères max) car les pavés numériques mobiles n'ont pas de touche « - ».
- **Bouton `±`** dans le champ RIR (`toggleRirSign()`) pour basculer le signe au doigt ; `onmousedown` neutralisé pour ne pas perdre le focus du champ.
- Fabrique unique `rirCell(ei,si,field,val,ph,gold)` utilisée par les 3 champs RIR (normal, gauche, droite). Le RIR reste stocké **en chaîne** dans `train_logs` → aucun impact sur les données existantes ni sur la logique de progression (qui n'utilise que reps/kg).
- CSS ajoutés : `.i-btn`, `.set-input.rir-in`, `.rir-sign`. `version.json` bumpé.

### Session 2026-08-18 — Pause/reprise de séance + RIR précédents (client.html)
- **Mettre la séance en pause** : bouton `⏸` dans l'en-tête de la séance active + bouton « ⏸ Mettre en pause » sous « Terminer la séance ». `pauseWorkout()` fige le chrono, coupe le timer de repos et écrit tout dans `localStorage.fz_wo_paused` (clé `WO_PAUSE_KEY`).
- **Écran de pause** (`renderPausedWorkout()`) : temps écoulé, séries validées, puis « ▶ Reprendre la séance » / « Terminer et enregistrer » / « Abandonner la séance ».
- **Reprise** (`resumeWorkout()`) : reprend depuis la mémoire si l'app n'a pas été fermée (les vidéos filmées, objets `File` non sérialisables, sont alors conservées), sinon recharge depuis `localStorage` via `applyPausedWorkout()`. Le chrono repart de `workoutStart = Date.now() - workoutElapsed*1000`.
- **Points d'entrée de reprise** : bandeau doré « Séance en pause » sur l'accueil Entraînement, bouton de l'aperçu qui devient « ▶ Reprendre la séance » (`pausedForCurrentDay()`), et `startWorkout()` qui reprend au lieu d'écraser (confirmation si c'est une autre séance).
- **Plus de perte de perfs** : la flèche retour (`endWorkout`) met en pause au lieu de tout jeter ; sauvegarde auto à chaque série validée et quand l'app passe en arrière-plan (`visibilitychange`) ; si l'insert `train_logs` échoue, la séance **repasse en pause** au lieu d'être perdue. Purge auto au bout de 48 h.
- **Nouveaux états** : `workoutPaused`, `workoutElapsed`, `_woSessionName` (nom de séance conservé même si le programme n'est plus résolvable), helpers `woElapsedSec()` / `woSetsDone()` / `pausedWorkout()`.
- **RIR précédents affichés partout** : `prevRir` / `prevRirL` / `prevRirR` stockés au lancement de la séance → le champ RIR affiche en placeholder le RIR de la dernière fois (comme kg et reps) ; le RIR demandé par le coach passe dans une chip **« RIR visé »**. Historique : RIR ajouté au détail unilatéral (G/D) et à la liste « Par exercice » (`_histSetVals()` renvoie désormais `rir`). Helper `rirTxt()` pour que `0` et `-1` ne soient pas confondus avec « vide ».
- `version.json` bumpé.

### Session 2026-08-18 (2) — Deux interfaces pour le rapport quotidien + questions par client
- **Le client choisit son interface** à l'ouverture de l'onglet Suivi : `📝 Questionnaire` (jour par jour, l'existant) ou `📊 Tableau de la semaine`. Choix mémorisé dans `localStorage.fz_suiviView` (`suiviView`, `setSuiviView()`).
- **Tableau hebdo client** (`_renderSuiviTable()`) calqué sur la feuille de suivi du coach : une ligne par jour (Lun→Dim), une colonne par question groupée par section, **scroll horizontal** avec la colonne des jours **figée** (`.wk-fix` sticky), ligne **MOYENNES** noire recalculée en direct pendant la saisie (`_wkUpdateAvg()`).
  - Saisie directe dans les cases (`wkSet()` → `_wkEdits[date][idQuestion]`), cases modifiées surlignées, bouton « Enregistrer (N jours) » qui n'apparaît actif qu'en cas de modification. Jours futurs désactivés.
  - `saveSuiviWeek()` fusionne par date dans `daily_logs` (update si la ligne existe, insert sinon) ; points gamification appliqués uniquement à la journée du jour, `daily_report` seulement si le rapport est complet.
  - **Vider une case n'efface jamais** la valeur déjà enregistrée (même règle que le questionnaire, décision du coach) : la case vidée est ignorée, un toast l'explique et la valeur réapparaît au re-render. Un jour dont toutes les saisies sont vides ne déclenche aucun appel base.
  - Navigation semaine ← / → limitée à **12 semaines en arrière** (`WK_MAX_BACK`) car `dailyLogs` ne charge que 90 jours : au-delà on risquerait d'insérer un doublon au lieu de mettre à jour.
  - **Refonte v2 (même jour)** : le `<table>` + `position:sticky` laissait passer les cellules sous la colonne des jours au scroll horizontal (en-tête et lignes décalés — bug constaté sur iPhone). Remplacé par **deux blocs flex côte à côte** : `.wk-left` (colonne des jours, hors de la zone qui défile) + `.wk-right` (overflow-x). Plus aucun `sticky`. L'alignement ne tient qu'à des **hauteurs de ligne fixes** (`--wk-head/--wk-row/--wk-avg`) et des **largeurs de colonne en px identiques** ligne à ligne (`_wkColW()` : 76 px, 150 px pour le texte) — donc il ne peut plus se décalquer. `scroll-snap-type:x proximity` pour ne pas s'arrêter sur une demi-colonne.
  - En-tête : **une seule ligne par colonne** (section en petit + libellé sur 2 lignes max + unité) au lieu d'une ligne de sections en `colspan` — c'est ce `colspan` qui empêchait de suivre l'ordre du questionnaire.
  - **Colonnes dans l'ordre exact du questionnaire** (`activeDailyQuestions()` sans regroupement). Côté coach, `_renderWeeklyDailyGrid()` regroupe désormais les questions **consécutives** de même section (`runs`) au lieu de toute la section : même ordre que le client, en gardant la barre de sections.
  - Piège CSS : un `<input type=number>` impose sa largeur intrinsèque (~161 px) à sa colonne dans un `<table>` ; `width:100%` + `min-width` ne suffit pas, il faut une largeur explicite (raison de plus d'être passé au flex).
- **Questions activables client par client** : nouvelle colonne `clients.daily_questions` (jsonb, migration `20260818120000_clients_daily_questions.sql`, appliquée). `NULL` = toutes actives (donc rien ne change pour l'existant et les questions ajoutées plus tard sont actives d'office) ; sinon tableau des ids actifs.
  - Coach : bouton **« ⚙️ Questions du rapport (n/N) »** dans l'onglet Progression de la fiche client → modal à cases à cocher par section (`openDailyQModal()` / `saveDailyQuestions()`). Tout coché → on enregistre `null`.
  - Le filtre s'applique partout : questionnaire client, tableau client, grille hebdo du coach, saisie manuelle du coach et sélecteur de métrique du graphique (`activeDailyQuestions()` côté client, `_dlActiveQuestions()` côté dashboard).
- `version.json` bumpé.

### Session 2026-08-20 — Deload, tableau de progression client, RIR décimal
- **Mode deload / phase éphémère sur un programme** (nouvelle colonne `programs.deload` jsonb, migration `20260820120000_programs_deload.sql`, appliquée).
  - Config = `{active, start:'YYYY-MM-DD', weeks, sets:-1, note, exos:{<nom normalisé>:-2}}`. `sets` = séries retirées par défaut, `exos` = override exercice par exercice (0 = on ne retire rien).
  - **La fenêtre est datée** : passée `start + weeks*7`, le programme reprend sa forme normale tout seul, sans que le coach ait à repasser dessus. C'est tout l'intérêt du « éphémère » : rien à défaire.
  - Coach (`dashboard.html`) : encart **🌙 Deload / phase éphémère** dans le builder de programme (sous la Description) — `progRenderDeload()`, état `progDeload`, sauvegardé par `saveProg()`. Liste des exos du programme avec `4 → 3 séries` et boutons −/+/↺. La liste se rafraîchit à chaque `progRenderDay()`.
  - Pastille `dlBadgeHtml()` (DELOAD S1/2 · jusqu'au …) sur les cartes programme de la fiche client et de la liste Programmes ; masquée dès que la phase est passée.
  - Client (`client.html`) : `dlWindow/dlDelta/dlSetCount/dlOf` + `_dlCur` recalculé à chaque rendu. Les séries sont retirées **par la fin**, jamais en dessous de 1. Bandeau « Semaine de décharge (1/2) » sur la liste des séances, l'aperçu et la séance en cours ; chip 🌙 + `Sets: 3 ~~4~~` sur l'exo ; `planProgression()` ne propose que les séries conservées.
  - Le deload est porté par le **programme**, donc partagé par tous les clients qui l'ont : pour n'alléger qu'un client, dupliquer le programme.
- **Vue tableau de la séance** (deuxième interface de saisie, à côté des fiches — bascule `☰ Fiches / ▦ Tableau` en haut de la séance lancée, choix mémorisé dans `localStorage.fz_woView`).
  - `renderWoTable()` : une ligne par série (deux pour un exo unilatéral, G puis D), colonnes « Prévu » (reps/RIR), puis **toutes les séances passées du même nom** (reps/kg/RIR, la plus ancienne à gauche), puis **tout à droite la colonne du jour, vierge et éditable** (kg / reps / RIR / ✓). Le tableau s'ouvre déjà défilé sur cette colonne.
  - Les cellules passées sont comparées à la même série de la séance d'avant : vert = progresse, jaune = maintient, rouge = baisse. Ligne « Volume » en pied, total du jour mis à jour à la frappe (`woCell()` écrit dans `workoutData` **sans re-render**, sinon le champ perdrait le focus).
  - `validateSet()` re-render : la position de défilement est conservée dans `_woTbl` et réappliquée. Bouton `+ série` sur la dernière ligne de chaque exo. Exos au poids du corps : cellule kg = « PdC ». Changer d'exercice / filmer / noter reste dans la vue Fiches (rappelé sous le tableau).
  - Mise en page : patron `.rm2` de la roadmap → classes `.pf2` (+ variante `.pf2.wo`), colonne exercices figée en flex, en-tête synchronisé en JS. **Pas de `<table>`/`sticky`**.
- **RIR à virgule** (demi-RIR) : côté client `cleanRir()` accepte `1,5` / `2.5` (2 chiffres + 1 décimale, signe − conservé), `rirStore()` normalise avec un **point** avant enregistrement, `rirTxt()` réaffiche avec une **virgule**. Champ passé en `inputmode="decimal"`, `maxlength=5`. Côté coach, `_perfSetVals()` parse désormais les virgules (`parseFloat('1,5')` valait 1).
- `version.json` bumpé (2026082001).

### Session 2026-08-23 — Supersets dans la vue tableur du builder de programme
- La vue **▦ Tableur** du builder de programme (`progRenderSheet`, dashboard.html) savait *afficher* les supersets mais pas en *créer un complet* : le ⚡ convertissait l'exo en superset et il n'y avait ensuite aucun moyen d'y ajouter le 2e exercice (le bouton « + Ajouter exercice au superset » n'existait que dans la vue ☰ Fiches).
- Ajouté dans la colonne actions du tableur : bouton **⚡＋** (`progAddToSuperset(sec,idx)`) qui cible le superset — le prochain exercice cliqué dans la bibliothèque de droite y est ajouté. Le bouton s'affiche en violet plein tant que le superset est ciblé (`ssTgt`).
- `progMkSuperset()` cible désormais directement le superset créé (`progExoTarget={sec,idx,superset:true}`) + focus sur la recherche biblio : ⚡ puis clic sur un exo = superset fonctionnel en 2 clics. Il initialise aussi `setsRest` à partir du repos existant.
- Colonne **Variant** : ✕ par ligne (`progDelSupExo`) pour retirer un exo du superset ; s'il n'en reste qu'un, il redevient un exercice simple. Le 🗑 du groupe supprime tout le superset (titre adapté).
- `addExoToDay()` : l'exo ajouté à un superset **s'aligne sur le nb de séries du groupe** (plus de lignes dépareillées dans le tableur) et hérite du repos commun (`setsRest`).
- Modèle de données inchangé (`{superset:true, exercises:[…], setsRest:[…]}`) → rien à changer côté client.

### Session 2026-08-23 (2) — Roadmap : le bouton « + Ajouter semaines » ne répondait plus
- **Cause** : `addRoadWeeks()` reposait sur un `prompt()` natif. Dès que le navigateur coche « Empêcher cette page de créer des boîtes de dialogue supplémentaires » (Chrome le propose après plusieurs dialogues d'affilée, et ça reste actif pour toute la session/l'onglet), `prompt()` renvoie **null sans rien afficher** → `if(!n)return;` → le bouton ne faisait plus rien, sans erreur console. Reproduit en local (harnais Playwright + stub Supabase) : ancien code = 52 semaines avant/après clic, nouveau code = OK.
- **Fix** : le nombre de semaines se saisit dans un **champ numérique** à côté du bouton (défaut 10, Entrée valide). `prompt()` n'est plus qu'un secours si le champ n'existe pas. Tout `addRoadWeeks()` est dans un `try/catch` → toute erreur (localStorage plein, rendu) devient un toast au lieu d'un bouton muet ; l'override de session `_roadWeeks_<id>` est posé **avant** `lsSave` pour que l'affichage tienne même si le stockage local est saturé.
- `roadTrimEmpty()` (🧹 Nettoyer les vides) utilisait `confirm()` → même symptôme. Remplacé par une **confirmation en 2 clics** (1er clic = toast « reclique pour confirmer », armement 8 s).
- `_roadPersistWeeks()` : un échec de l'upsert Supabase est maintenant signalé par un toast (avant : `console.warn` silencieux).
- ⚠️ Le fichier contient encore ~40 `confirm()` / ~13 `prompt()` ailleurs : mêmes symptômes possibles si les dialogues sont bloqués.

### Sessions 2026-09-16/17 — Sécurité : fonctions Edge, accès anonymes, modification de fiche client
- **Fonctions Edge verrouillées** (module `supabase/functions/_shared/securite.ts`, clé secrète `default`) : `exigerCoach` (dont `adminSeulement` pour `create-coach-account`), `exigerCompte` pour `estimate-meal` / `progression-tip`, `send-email` restreinte hors session coach (recovery seulement, liste blanche des pages de connexion avec et sans `.html`, réponse neutre). `submit-questionnaire` et `notify-webhook` : migration de clé seulement. Les pages envoient le jeton de session (`enTetesFonction()`). `process-scheduled-emails` et `bright-handler` (= dossier `notify-discord`) non touchées.
- **Inscriptions publiques Supabase coupées** (`disable_signup = true`) : l'onglet « Inscription » de `login.html` ne fonctionne plus. Les comptes se créent par les fonctions admin.
- **Règles anonymes fermées le 17/09** : `anon_sign_unsigned_contracts` (modification anonyme des contrats), `anon_read_unsigned_contracts`, `anon_clients_onboarding`, `anon_read_settings` (réglages dont URL de webhooks → URL à régénérer). Plus aucune lecture anonyme de `clients`, `client_contracts`, `settings`. Accès anonymes restants voulus : `recruitment_forms` (lecture), `recruitment_responses` (insertion), et 4 fonctions `client_*` qui exigent un jeton client.
- **Traçage** : `supabase/migrations/20260917120000_rls_etat_reel_corrections_manuelles.sql` (enregistrée comme appliquée, rien exécuté) fixe l'état réel : 67 `drop policy if exists` (dont `anon_all_water_logs` / `anon_all_salt_logs`, que la chaîne de migrations réinstallait) et 6 règles créées à la main reproduites. Les 11 anciens scripts de `supabase/` qui réinstallent des accès anonymes ou des « Allow all » portent un en-tête **NE JAMAIS REJOUER**.
- **Nouveau : ✏️ Modifier la fiche client** (dashboard) + fonction Edge `update-client-email` : l'email est corrigé sur le compte de connexion existant (plus de second compte orphelin quand on corrige une faute de frappe puis renvoie l'invitation).
- **Reste à traiter (séance « verrouillage »)** : durcissement des règles d'accès et de la gestion des comptes, détaillé dans une note privée hors dépôt (`~/FITZONE/securite-points-ouverts.md`). Ne jamais recopier ces détails dans le dépôt, public.
- **Clés étrangères vers `coaches`** : pas toutes en RESTRICT (mélange NO ACTION / CASCADE / SET NULL). Ne jamais « débloquer » la suppression d'une fiche coach : la cascade effacerait `point_transactions`, `client_points`, `coach_rewards`, `messages`…

## Bugs connus
- Aucun bug critique identifié pour le moment

## Notes pour Claude
- Le fondateur est un **coach sportif**, pas un développeur. Explique les choix techniques simplement.
- Il travaille **seul** sur le projet. Pas de code review, pas de CI/CD.
- Le projet est en **français**. Toute l'interface et les messages sont en français.
- **Priorité** : features fonctionnelles > perfection du code. Le but est d'avoir un outil utilisable rapidement.
- Quand tu fais des modifications, **teste mentalement** que rien n'est cassé (pas de tests automatisés).
- **Toujours demander** avant de refactorer du code existant qui fonctionne.
- Variable globale clients = `allClients` (pas `clients`)
- Plans IA utilisent `alims`, pas `items` — utiliser `mealItems()` dans client.html
- Edge Functions : avant tout redéploiement, relever `npx supabase functions list` et redéployer chaque fonction **avec son réglage `verify_jwt` actuel** et **sous son adresse réelle** (le dossier `notify-discord` est déployé sous `bright-handler`). Détail dans « Supabase Edge Functions ».
- Inputs mobiles : toujours `oninput` (pas `onchange`) pour capturer les valeurs en temps réel
- Ne pas appeler `renderActiveWorkout()` depuis les handlers d'input (re-render complet = perte de focus)

### Session 2026-09-20 — Suivis d'habitudes (journal quotidien libre) dans l'app cliente
Demande d'une cliente : suivre ses journées sous plusieurs angles (salle/repos, règles, note du
jour), avec des jauges d'objectifs — l'équivalent de l'app **Pixa**. Livré en 3 paliers, palier 1 ici.
- **Base** : migration `20260920180000_habit_trackers.sql` → `habit_trackers` (nom, emoji, `options`
  jsonb `[{key,label,color}]`, `goals` jsonb pour le palier 3, `position`, `private`, `archived`,
  `created_by`) et `habit_entries` (une ligne = `tracker_id` + `date` + `option_key`). **Plusieurs
  couleurs le même jour sont permises** (index unique sur les trois colonnes) → case bicolore en
  dégradé 135°, comme le « training log » de Pixa.
- **RLS** fondée sur `get_my_client_id()` / `get_my_coach_id()` : la cliente lit et écrit ses suivis
  et ses journées ; le coach crée des suivis pour ses clientes mais **ne lit les journées qu'en
  SELECT**, et **jamais celles d'un suivi `private=true`** (règles de santé, humeur). Le cadenas est
  donc verrouillé en base, pas seulement masqué à l'écran.
- **Activation par cliente** : `clients.show_tracker` (bool). ⚠️ Contrairement à `show_progress` /
  `show_chat`, le défaut est **FALSE** → côté dashboard on passe `c.show_tracker===true` à
  `appFlagBtn` (et non `!==false`). Bouton « 🗓️ Suivis » dans le hero de la fiche client.
- **App cliente** : **6e onglet « Suivis »** (`#btnTracker` / `#tabTracker`), `display:none` par
  défaut, affiché seulement si `trackerAllowed()`. La `.tab-bar` reçoit alors la classe `six`
  (libellés 9 px, icônes 21 px) — les autres clientes gardent leurs 5 onglets **et le calendrier des
  séances intact** (on avait envisagé de le remplacer : abandonné, c'est le seul endroit où une
  cliente peut corriger une activité libre).
- Écran d'un suivi : grille **12 mois × 31 jours** (`hbGridHtml`, CSS grid `17px repeat(12,1fr)`),
  légende à droite, sélecteur d'année, tap sur une case → fiche du jour multi-choix (`hbOpenDay` /
  `hbToggle`), éditeur de suivi (`hbRenderEditor`, palette de 16 couleurs, cadenas privé), 3 modèles
  prêts à l'emploi (`HB_TEMPLATES`) quand la liste est vide.
- ⚠️ **Piège des modales** : `#modalContent` n'a **aucun fond** (l'overlay `.modal-overlay` est noir
  à 85 %). Tout contenu passé à `openModal()` doit porter sa propre carte
  `background:var(--white);color:var(--text);border-radius:16px;max-height:86vh;overflow:auto`,
  sinon texte sombre sur fond noir. `openCalendarDay()` a ce défaut de longue date.
- Testé au navigateur (Playwright) sur une **copie instrumentée avec un faux Supabase** : création
  depuis un modèle, grille (372 cases), saisie, case bicolore, éditeur, suivi privé, suppression —
  aucune erreur console. `version.json` bumpé.
- **Palier 2 — visualisations** (même jour) : barre de vues `Année · Mois · Donut · Courbe`
  (`hbView`), tout en **SVG inline** comme `renderChart()` — aucune bibliothèque, aucun CDN.
  - `hbDonutHtml` : anneau en `stroke-dasharray` sur un cercle, **2 px de fond entre deux parts**,
    total au centre, légende chiffrée (jours + %).
  - `hbLineHtml` : une ligne par couleur sur 12 mois. ⚠️ Pour l'année en cours la série **s'arrête
    au mois courant** (sinon la courbe plonge à zéro sur des mois pas encore vécus) et les mois à
    venir sont estompés en abscisse ; échelle arrondie à un pas entier (`step=ceil(mx/3)`).
  - `hbDowHtml` : barres **empilées** par jour de semaine (7 barres plutôt que 7×N barres fines),
    2 px de fond entre segments, total au-dessus.
  - `hbMonthHtml` : calendrier du mois, numéro du jour posé sur la couleur ; `hbInk()` choisit
    l'encre noire ou blanche selon la luminance de la couleur choisie par la cliente (sinon un
    numéro sombre sur `#1f2937` serait illisible).
  - `hbStatsBar` : jours remplis, moyenne par semaine, moyenne par mois — divisées par le temps
    **réellement écoulé** dans l'année (`hbElapsed`), jamais par 52 semaines en septembre.
  - Règles de dataviz suivies : légende toujours présente dès 2 séries (l'identité ne repose jamais
    sur la couleur seule), textes en couleurs de texte du thème et non en couleur de série, pas de
    double axe, marques fines. Les couleurs viennent de la cliente : aucune palette imposée.
- **Palier 3 — objectifs** (même jour) : stockés dans `habit_trackers.goals` (jsonb), un objet
  `{key,label,emoji,option,target,period,by}`. `option:'*'` = toutes les couleurs ;
  `period` = `year` (total sur l'année) / `month` / `week` ; `by` = `client` ou `coach`.
  - App cliente : jauges sous chaque suivi et récapitulatif de tous les objectifs sur l'écran
    « Mes suivis », barre à la couleur de l'option, verte + ✓ quand l'objectif est atteint.
    Un objectif `by:'coach'` porte « fixé par ton coach » et **n'a pas de bouton Supprimer** —
    seul le coach le retire. Les objectifs `week` / `month` ne s'affichent que sur l'année en
    cours (`hbGoalLive`) : sur une année passée, « cette semaine » n'a pas de sens.
  - Dashboard : nouvel onglet **🎯 Suivis** dans la fiche client (`renderSuivisTab`, préfixe `hbc*`
    pour éviter toute collision dans un fichier de 15 000 lignes). Le coach y voit la grille
    annuelle de chaque suivi, les compteurs par couleur, les objectifs (les siens modifiables,
    ceux de la cliente en lecture), crée un suivi pour elle (`created_by:'coach'`) et fixe des
    objectifs. Un suivi privé n'affiche **ni grille ni avancement** — ce n'est pas un choix
    d'affichage, la RLS ne renvoie tout simplement pas ses journées au coach.
  - Le bandeau orange en tête d'onglet propose d'activer la fonctionnalité si elle est encore
    masquée : le coach peut préparer suivis et objectifs avant de l'ouvrir à la cliente.
  - ⚠️ L'emoji de l'onglet et du hero est **🎯** : 🗓️ est déjà pris par l'onglet Roadmap.
  - Testé au navigateur (Playwright, faux Supabase, deux pages de test reconstruites depuis les
    fichiers réels par `build_test.py`) : app cliente et dashboard, aucune erreur console.

### Session 2026-09-22 — Comparer le volume de deux programmes (builder de programme)
Le bloc « Séries par groupe musculaire » en bas du builder ne montrait qu'un programme.
Il compare maintenant **deux programmes côte à côte**, chacun avec son sélecteur.
- **Deux cartes** (`.vol-cmp`, grille 1fr/1fr, une seule colonne sous 1100px) rendues par
  `_renderVolumeCompare()` → `_volCmpCard(side,…)`. Gauche = programme le plus récent du
  client par défaut, droite = ⚡ **en cours de construction** (`progDays`, non enregistré).
  État dans `progVolA` / `progVolB` (`null` = valeur par défaut, `''` = aucun), remis à `null`
  à chaque `openProgBuilder()`.
- **Liste des sélecteurs** : `_volCmpChoices()` = programmes du **premier client assigné**
  (`progClients[0]`), du plus récent au plus ancien, **sans celui qu'on édite** (`progEditId`) —
  il ferait doublon avec « en cours de construction ». Client sans autre programme ou sans
  client assigné : on retombe sur `_renderVolumeChart()`, l'affichage d'avant.
- **Échelle des barres commune aux deux cartes** (`max` calculé sur les deux volumes). C'est ce
  qui rend les longueurs comparables d'une carte à l'autre. ⚠️ Corollaire : la colonne d'écart
  fait **44px des deux côtés**, vide à gauche. Sans cette réserve, les barres de droite seraient
  plus courtes à volume égal et la comparaison mentirait.
- **Écart flagrant sur la carte de droite** : la barre est en deux segments — la part commune
  dans la couleur du programme, puis les séries **en plus en vert** (`#16a34a`) ou les séries
  **en moins en rouge pâle** (`rgba(220,38,38,.34)`) à la suite, jusqu'à la longueur qu'avait
  l'autre programme. Plus une pastille `▲ +3` / `▼ −3` / `=` sur fond teinté. Légende sous le titre.
- **Mise à jour en direct** : `progRenderDay()` est devenu un wrapper
  (`_progRenderDayBody()` puis `_progRenderVolChart()`). Le graphe ne se redessinait qu'à
  `progRenderDays()`, la barre d'onglets — donc il ne bougeait qu'en changeant de séance.
  Tous les gestes d'édition (`progSheetSets`, `progChangeNbSets`, `progChangeSupersetNbSets`,
  `progUpdExoMuscle`, `progDelExo`, `progSetView`, `progSetDayType`) passent par `progRenderDay`,
  donc les jauges suivent la frappe sans enregistrement.
- Testé hors navigateur (harnais node sur les fonctions extraites) : 41 assertions — sélecteurs,
  tri, échelle commune, segments vert/rouge, pastilles, cas limites, et l'enchaînement
  ＋ / − / changement de muscle / suppression, avec le programme enregistré laissé intact.

### Session 2026-09-23 — Hermès peut modifier l'application depuis Telegram
Valentin demande une modification par message, Hermès la réalise, **mais rien n'atteint la
production sans sa validation explicite**.
- **Clone dédié** sur le Mac mini : `~/Partage/FITZONE-EVOLUTION`, jeton GitHub
  *fine-grained* limité à ce seul dépôt (Contents + Pull requests, expiration 90 jours).
  Le jeton n'est **pas** écrit dans `.git/config` : un `credential.helper` local le lit
  dans `~/.hermes/.env` au moment du push, sans dépendre des variables d'environnement.
- 🔴 **Le garde-fou est technique, pas une consigne de fiche** : un hook `pre-push` sur ce
  clone **refuse tout envoi direct sur `main`**. Le seul chemin vers la production est une
  Pull Request fusionnée après un « oui » de Valentin. Vérifié : envoi sur `main` refusé
  (code 1), envoi sur une branche accepté.
- **Skill `app-fitzone`** (`~/.hermes/skills/fitzone/app-fitzone/`) : repartir de `main`,
  branche `hermes/<sujet>`, modification au plus juste, `verif.py`, envoi, `pr.py ouvrir`,
  `apercu.py`, compte rendu, puis `pr.py fusionner` ou `pr.py annuler` selon sa réponse.
- **Aperçu avant production** : GitHub Pages ne sert que `main`, donc Valentin validerait
  à l'aveugle. `apercu.py` sert la branche depuis le Mac mini sur le port 8787 (adresse
  Tailscale) — il voit la vraie page avant de décider.
- ⚠️ **Aucune vérification syntaxique du JavaScript** : ni node ni npm sur le Mac mini.
  `verif.py` ne contrôle que l'équilibre des balises `<script>`/`<style>`, la troncature
  et une chute anormale de taille. **L'aperçu au navigateur reste le seul vrai test.**
- ⚠️ Le modèle qui écrit ce code est **DeepSeek** depuis le 23/09/2026, plus Claude.

### Session 2026-10-20 — Produits scannés partagés entre clientes
Dans le tracking de l'app cliente, la recherche d'aliment porte une case « Voir aussi les
produits scannés par les autres » : décochée, seuls la base du coach et les aliments hors base
ressortent ; cochée, les produits scannés apparaissent, avec une pastille « scanné ».
- **Aucune nouvelle table** : chaque scan est inséré dans `aliments` avec
  `cat='Produit scanné'`, `verified=false`, `added_by_client` (mêmes colonnes que l'ajout
  hors base de juin). La policy client `auth_aliments_client` (coach_id du client) rend la
  ligne lisible par toutes les clientes du même coach, et la policy d'insertion de juin
  l'autorise. Le dashboard écarte cette catégorie de « Mes aliments de base » (`pfAlimBase`),
  donc la base du coach reste propre ; `renderAlims` ne l'affiche pas non plus.
- **Dédoublonnage** par nom normalisé (NFD, sans accents ni ponctuation) contre `coachAlims` :
  la table `aliments` n'a pas de colonne code-barres. Conséquence : deux scans du même produit
  portant un nom légèrement différent peuvent créer deux lignes.
- Les scans **antérieurs** à cette version ne sont pas dans la liste partagée : ils ne vivent
  que dans `food_logs`, qu'une cliente ne peut pas lire pour les autres. Un rattrapage
  demanderait un `INSERT … SELECT DISTINCT` depuis `food_logs` (SQL à passer à la main).
- Les produits scannés sont **exclus des équivalences de plan** (`showFoodSwap`,
  `filterFoodSwap`) : ils ne remplacent jamais un aliment de base.
- `version.json` passe à `2026102001` pour forcer la mise à jour des PWA installées.

### Session 2026-10-25 — App cliente responsive (Pro Max, pliable, paysage)
- **Le vrai défaut venait d'une règle sur-constrainte** : à partir de 430 px de large,
  `.tab-bar` combinait `left:50%`, `right:0` et `max-width`, donc la barre d'onglets ne
  faisait que **la moitié** de l'écran (220 px sur un Pro Max) et ne s'alignait plus sur le
  contenu. Remplacée par `left:0; right:0; margin:0 auto; max-width:var(--app-w)` — même
  correction pour `.chat-composer` (même erreur, même symptôme).
- **Largeur de colonne en variable** `--app-w` : 100 % jusqu'à 430 px, `min(100vw,470px)`
  ensuite (un Pro Max fait 440 pt, il est donc rempli), puis 600 px à partir de 520 et
  680 px à partir de 760 (pliable déplié, tablette, paysage).
- **Encoche / Dynamic Island** : `--safe-t: env(safe-area-inset-top)` ajouté au
  `.scroll-area` (l'app est en `viewport-fit=cover`, le contenu passait sous la barre
  d'état en PWA plein écran). `env(safe-area-inset-left/right)` sur le contenu et la barre
  pour le paysage.
- Vérifié au navigateur avec un viewport émulé (393, 440, 900, 956×440) : contenu et barre
  ont les mêmes bords à chaque taille, aucun débordement horizontal.
- `version.json` passe à `2026102501`.

### Session 2026-10-29 — App cliente sur ordinateur
- Palier `@media (min-width:1024px)` : `--app-w` passe à `min(100vw - 80px, 1160px)`, puis
  `min(100vw - 120px, 1360px)` à partir de 1400 px. Sur un PC l'app ne reste plus une
  colonne de 680 px au milieu de l'écran.
- `#homeCards` devient une grille à deux colonnes ; les blocs-bandeaux gardent toute la
  largeur (`.grid-2`, `.home-level-strip`, `.card-gold`, `.rapport-card`, `#chatHomeCard`)
  et `#homeCards > *` perd sa marge basse, sinon le `gap` la double.
- Graphiques : ils sont en `viewBox` + `width:100%`, donc ils grossissent avec la carte.
  `#homeCards svg { max-height:260px }` évite des libellés énormes sur une carte de 600 px.
- Aucune règle ne s'applique sous 1024 px : le téléphone est inchangé (vérifié à 393 px,
  `#homeCards` reste en `display:block`, largeur 393).
- `version.json` passe à `2026102901`.

### Session 2026-11-24 — Tableaux plein écran + story de séance (app cliente)
- **Visuels en tableau plein écran** : nouvelle classe `body.tbl-wide` (comme `wo-wide`) posée par
  `_tblWide(bool)` — marges de page retirées, barre d'onglets masquée (on sort par la flèche ←),
  `max-width:100vw`. Activée quand `ftAffichage==='tableau'` dans `renderFoodTracker` et
  `renderPlanDetail`, levée dans `renderNutriList` et sur `switchTab` hors de `Nutri`.
  `_ftTableauHTML` lit la classe pour agrandir ses cellules (12,5 px au lieu de 10,5), d'où le
  `<div class="ft-tbl">` posé autour des deux tables repas. Notes d'entraînement : `.pf2-nr` plus haut
  et `.pf2-noteOld` sur 4 lignes en `wo-wide`.
- **Récap de la dernière séance** en haut de `renderHistoryView` (mode « Mes séances ») :
  volume, séries, exercices, 4 meilleures charges, et le delta en kg face à la même séance précédente
  (`_sessLifts` + `_prevSameSession`).
- **Partage en story** (`openStoryPreview` → `shareStoryImage`) : carte canvas 1080×1920 dessinée dans
  `_drawStory` (fond sombre, @fitval.coaching en pied), partagée via `navigator.share` avec un `File`
  PNG — sinon téléchargée. **Le tag n'est pas pré-remplissable depuis le web** : l'@ est écrit sur
  l'image et la cliente ajoute le sticker mention dans Instagram. Ne pas promettre mieux.
- Testé au navigateur avec un harness (`fetch` de `client.html` + `eval` du bloc, deux séances mock) :
  carte et bandeau rendus, `node --check` OK sur les scripts inline.
- `version.json` passe à `2026112401`.

### Session 2026-12-02 — Fiabilité, notifications, onglet « Mon coach », roadmap en chemin
**Règles à suivre désormais**
- Dashboard : jamais de `confirm`/`prompt`/`alert` natifs → `fzConfirm`, `fzPrompt`, `fzAlert` (async).
  `dbDelete` et `dbSave` renvoient `{ok,message}` : n'afficher « ✓ » que si `ok`. Une écriture qui touche
  0 ligne (RLS) est un échec : `.select('id')` puis vérifier la longueur.
- Dashboard : navigation dans l'historique du navigateur (`navPush`, `navReplace`, `allerPage`) — le bouton
  « précédent » revient à l'écran d'avant, ferme un builder ouvert, et demande avant de perdre une saisie.
- Dashboard : roadmap enregistrée automatiquement (1,2 s), copie de secours `road_dirty_<id>`.
- Builders plan / programme : modifications non enregistrées détectées par comparaison à une « photo »
  (`pfSnap`, `progSnap`) ; points d'arrêt : `showPage`, `goBack`, `openDet`, fermeture, précédent, onglet.
- Carte « À relancer » : masquage par cliente dans `coach_data` (clé `relance_masques`).
- Commissions : aussi dans `coach_data` (clé `commissions`).
- App cliente : librairies dans `fitzone_deploy/vendor/` (versions figées dans le nom) ; `sw.js` met les pages
  en cache (réseau d'abord) pour s'ouvrir sans réseau. Changer `APP_CACHE` (sw.js) et `version.json` à chaque
  publication de l'app cliente.
- App cliente : brouillons dans le téléphone (`fz_draft_<type>_<cliente>_<date>`, 7 jours, sans photos) ;
  questionnaire : `fz_qdraft_<token>` (14 jours). Messages non partis : `fz_chat_unsent_<id>`.
- IA : modèles dans `supabase/functions/_shared/ia.ts` (`claude-haiku-5-5`, `claude-sonnet-5-5`, jamais de
  suffixe de date), réglage d'effort par `avecEffort`, erreurs traduites par `erreurIA`.
- Fiches coach : créées uniquement par `create-coach-account` (plus de création depuis la page de connexion).

**Notifications (web push)**
- Fonction `push` (`--no-verify-jwt`, appelant vérifié par `exigerCompte`) : actions `abonner`, `desabonner`,
  `tester`, `message`. Chiffrement et signature écrits dans `_shared/webpush.ts` (Web Crypto, sans bibliothèque).
- Table `push_abonnements` (un appareil par ligne), fermée aux clients et coachs : seule la fonction y accède.
- Clés : `VAPID_PUBLIC_KEY` (aussi dans `client.html` et `dashboard.html`, publique) et `VAPID_PRIVATE_KEY`
  (secret Supabase uniquement, pas de copie : décision du 02/12/2026). Si elle est perdue : régénérer la paire,
  mettre la nouvelle clé publique dans les deux pages ; chaque cliente doit alors réactiver les notifications.
- iPhone : notifications seulement si l'app est installée sur l'écran d'accueil (iOS 16.4+).
- Le dashboard enregistre le même `sw.js` que l'app cliente (un seul service worker par dossier).

**App cliente**
- Barre : Accueil · Entraînement · Nutrition · Mon coach · Roadmap. Bonus et Mes suivis : boutons en bas de l'accueil.
- « Mon coach » rouge + pastille quand le coach écrit ; pastille sur l'icône de l'app (`setAppBadge`).
- La cliente ne voit jamais si le coach a lu ses messages. Le coach peut « Marquer comme non lu ».
- Photos / vidéos : icône appareil photo → message d'explication → WhatsApp (`settings.whatsapp`, Paramètres du coach).
- Roadmap en chemin (passé / en cours / à venir, changements de phase), `renderClientRoadmap`.

### Session 2026-12-02 (suite) — Refonte UX du dashboard coach (lots 0 à 4)
**Règles à suivre désormais (dashboard.html)**
- Icônes : jamais d'emoji dans l'interface. `ico('nom', taille?)` renvoie un SVG (style Lucide, trait 1,8,
  `currentColor`) ; dans du HTML ou une chaîne : `<i data-ico=nom></i>` (converti tout seul au rendu par un
  MutationObserver). Liste dans `ICO_P` ; `RL_ICO` reste un alias.
- Boutons : `.btn-primary` (doré ; `.btn-gold` et `.btn-dark` en sont des alias), `.btn-ghost` (secondaire),
  `.btn-danger`, `.btn-subtle` ; tailles `.btn-xs/.btn-sm/.btn-lg` ; bouton-icône `.btn-icon` (+ `sm`, `danger`).
  Plus de couleurs ni de dégradés en ligne sur les boutons (l'IA = bouton standard + `ico('sparkles')`).
- Statuts : `.pill` (+ `ok/warn/crit/info/gold/mute`) ; `stBadge()` et `lvPill()` (niveau en texte).
- États vides : `emptyState(icône, titre, texte, actionHtml)` ou `.empty > .ei` contenant une icône.
- Menus déroulants : `.dd` + `.dd-menu`, `ddToggle(btn,event)` / `ddClose()`. Commutateurs : `.sw` + `.sw-track`.
- `toast(msg, type?)` : type `ok|err|info` déduit du texte si absent ; les pictogrammes du message sont retirés
  à l'affichage (les ~200 appels gardent leurs ✓/⚠️ dans le code : à nettoyer plus tard).
- Montants : `eur(v, décimales)` (format fr-FR) ; dates : `dateFr(v)` (jamais « Invalid Date ») ;
  pluriels : `plur(n,'jour')` ; erreurs réseau lisibles : `errFr(e)`.
- Onglet de fiche par son nom : `_detTabEl('nutrition')` (jamais par position).
- Bandeau de fiche : Message + Modifier + menu « Plus » (le reste, Supprimer en rouge en bas) ;
  barre du haut vide sur une fiche. Bloc « Accès rapide » supprimé.
- Libellés : menu en français (Accueil, Clients, Formation…) ; vocabulaire « client » au masculin dans le dashboard (choix du coach, 02/12), tables `titles`/`actMap` de `showPage` alignées.
- Onglets du bas de la fiche (`.sh-tabs`) : 52 px de haut, texte 14 px, les 12 tiennent à 1440 px.
- Graphique « Séries par groupe musculaire » : la barre a `flex:none;width:100%` (avec `flex:1` dans une colonne, sa hauteur tombait à 0).

### Refonte « pro » sans emojis — suite (02/12/2026, en ligne)
- Dashboard lots 5 à 7 : listes de la bibliothèque en tableaux `.lt-*` (initiales `ltIni`, noms des clients retrouvés par `ltNoms`), un seul bouton de création par page (dans la barre du haut), builders sans emojis ni doublons Retour/Enregistrer, paiements et marketing en couleurs neutres, paramètres sur deux colonnes, toasts sans emojis dans le source (type `'err'` passé explicitement), `.main{min-width:0}` (évite le débordement de la page Marketing), `icoHydrate` ajoute `ico-l` pour l'espace icône/texte.
- App client : même langage (icônes SVG au trait fin, 3 styles de boutons, cartes à bordure fine, aucune emoji affichée). Les emojis qui sont des données (activités, rayons de courses, niveaux/badges, suivis) restent en base et s'affichent sur une pastille neutre ou en icône. Accueil : la carte « Prochain bilan » et le grand graphique des pas ont été retirés (info reprise sur la ligne Bilan et en petite courbe).
- Ne pas réintroduire d'emojis dans l'interface (dashboard comme app client) : utiliser `ico('nom')` / `<i data-ico=nom></i>`.

### Session 2026-12-11 — La séance se retrouve là où il en était (app cliente)
- **Bug** : en revenant d'une autre app en pleine séance (tableau ou fiche), la cliente
  retombait en haut de la séance — donc sur l'en-tête du tableau, qu'on lit comme
  l'historique des colonnes. Deux causes : `resumeWorkout()` faisait
  `scrollArea.scrollTop=0`, et tout ré-affichage (`loadProgressionIntro`, case cochée,
  reprise après que le système a tué l'onglet) reconstruisait le DOM sans remettre la position.
- **Correctif** : `_woScrollNow()` / `_woScrollRestore()` (page + `#pfBody` + `#pfScroll`),
  appliqués en fin de `renderActiveWorkout()` — la position est prise avant d'écraser le DOM.
  `_woScrollReset` force le haut uniquement au démarrage d'une séance.
- `saveWorkoutPause()` enregistre `view` et `scrolls` ; `resumeWorkout()` remet la vue et la position.
- `_runAutoResumeWorkout()` au boot : si l'instantané dit `paused:false` (app quittée en pleine
  séance) et date de moins de 12 h, on rouvre directement la séance. Une pause volontaire
  (`paused:true`) garde son bouton « Reprendre ».
- Écouteur `scroll` en capture qui mémorise la position dans `fz_wo_scroll` (effacé par
  `clearWorkoutPause`) : couvre le cas où l'onglet est tué sans `visibilitychange`.
- Testé : aller-retour de position exact sur `#scrollArea` / `#pfBody` / `#pfScroll` (137/59/241).

### 12/12/2026
- **Comptes inactifs planifiés** : tâche pg_cron `purge-inactifs` le 1er et le 15 du mois à 4 h UTC (migration `20261212090000_purge_planifiee.sql`). Elle appelle la fonction avec l'en-tête `x-cron-secret` ; le secret est tiré au hasard dans le coffre `vault` (nom `purge_inactifs_cron`) et vérifié par la RPC `purge_cron_ok` (service_role seulement). Sans en-tête : admin connecté comme avant.
- **Thème choisi par le client** : `localStorage fz_theme_choisi` (questionnaire de l'app : question `theme` ; questionnaire d'intégration : champ `appTheme` ; profil : bouton `#btnTheme`). Prioritaire sur `settings.client_theme` du coach (`FZ_BRAND.choisi()`).
- **Questionnaire d'intégration** (`questionnaire.html`) : mêmes questions, même allure que le questionnaire de l'app — un champ par page (les lignes à 2-3 champs sont découpées), listes déroulantes changées en cartes (`selectsEnCartes`), titres d'étape et de section masqués, prénom/nom/email (déjà remplis) sautés.
- Pages légales : FITZONE EVOLUTION LLC, Wyoming, EIN et adresse ajoutés.
- **Communauté sur l'accueil** : plus d'onglet Communauté dans le menu. Le fil complet (`#commuContent` : carte « Mon profil », publications, « Voir plus ») est rendu par `renderCommu()` à la fin de `renderHome()`, sous l'encart Bonus, pour payants et gratuits. `switchTab('Commu')` (notifications, liens) ouvre l'accueil et descend jusqu'à `#homeCm`.
- **Onglet « Suivi » (offre gratuite)** : `#tabMesures` / `btnMesures` (visible seulement si `lightUI()`), `renderMesures()`, `MESURES` + `MENS`. Pas de rapport quotidien pour les gratuits (carte d'accueil masquée, `switchTab('Suivi')` → `Mesures`). Chaque mesure se note à part pour un jour choisi, dans `daily_logs.data` du jour via `saveDailyLog` (fusion). Clés : `Poids`, `Sommeil (h)`, `Pas` (comme le rapport), `Récupération (/10)`, `Stress (/10)`, `Motivation (/10)`, `Commentaire`, mensurations en cm (`Tour de cou (cm)`, `Tour d'épaules (cm)`, `Tour de poitrine (cm)`, `Biceps (cm)`, `Avant-bras (cm)`, `Tour de taille (cm)`, `Tour de nombril (cm)`, `Tour de hanches (cm)`, `Cuisse (cm)`, `Mollet (cm)`).
- **Dashboard › Clients › Membres gratuits** (`page-gratuits`, `renderGratuits`, `ficheGratuit`) : liste `allLight` (recherche, inscription, dernière activité) et fiche de suivi en fenêtre — objectif et cible du questionnaire d'accès (`profil_light`), dernière valeur de chaque mesure, tableau des mensurations, tableau jour par jour avec commentaire (`daily_logs`). Les gratuits restent hors de la liste des clients en coaching.

### 13/12/2026
- **Menu « ••• » d'un exercice en séance** (`fzAsk({menu:true})`, icônes) — séance libre (`lwExMenu`) : Vidéo et historique (`exoHisto`), Ajouter/Retirer du superset (`lwSuperset`, champ `ss`, minuteur de repos seulement après le dernier exercice du superset, `superset` gardé dans train_logs), Remplacer (`_lwRepl` + écran de choix en mode remplacement → `_remplacer`), Note épinglée (`pinEdit`, `localStorage fz_pins` par exercice), Unité kg/lb (`fz_units` par exercice), Monter/Descendre, Supprimer. Séance du programme (`woExMenu`, bouton `.wo-dots` sur la carte) : mêmes options sauf superset ; Remplacer propose d'abord les alternatives du coach. Unité lb : affichage et saisie convertis (`_uIn`/`_uOut`), **les charges restent stockées en kg** ; la vue Tableau reste en kg.
- **Séance libre pour les clients payants** : bouton « Créer ma propre séance » sous leurs programmes (`seanceLibrePayant`), avec l'avertissement « suis ton programme… contexte adéquat », puis même moteur que l'offre gratuite (`lwStart`).
- Récap d'une séance avant de la commencer (`.exo-preview`) : plus d'image ni de nom de muscle.

### Session 2026-12-11 (suite) — Partager une séance : fin de séance et archives
- **Ce qui manquait** : la story n'était proposée que depuis le bandeau « dernière séance »
  de l'historique. À la fin d'une séance, `_finalizeWorkout()` renvoyait directement sur
  l'accueil (`switchTab('Home')`) — aucune option de partage, et les anciennes séances
  n'étaient pas partageables.
- **Fin de séance** : `_woShareInvite()` appelée juste après l'enregistrement réussi →
  fenêtre « Séance enregistrée / Tu veux la partager en story ? » (bouton `openStoryPreview`).
  Elle n'écrase jamais une fenêtre déjà ouverte et laisse « Plus tard ».
- **Historique** : un bouton partage (icône `share`) sur chaque carte de séance
  (`event.stopPropagation()` pour ne pas ouvrir le détail) + un bouton pleine largeur
  en tête de `openWorkoutDetail`.
- Vérifié au navigateur : 2 séances → 2 boutons, `onclick` correct sur chaque id.

### Session 2026-12-11 (mode coach) — Le coach ouvre un élève depuis SON téléphone
- **Besoin** : Valentin coache en salle ; depuis son compte coach et son téléphone il doit
  ouvrir le programme d'un élève et saisir ses perfs, sans jamais prendre le téléphone de
  l'élève ni se connecter à son compte.
- **Fait dans `client.html`** : à la connexion, si le compte n'a pas de fiche cliente mais
  une fiche dans `coaches` (même `user_id`), `_startCoachMode()` s'active. La liste des élèves
  vient de `clients` filtrée sur `coach_id` (ton `first_name` + `last_name`), et
  `coachOpenClient()` remplit `clientData` avec la fiche de l'élève : tous les écrans de
  l'app client s'affichent et tout ce qui est enregistré l'est au nom de l'élève.
- Le dernier élève ouvert est retenu dans `fz_coach_client` ; un bandeau noir en haut
  (`#coachBanner`, classe `body.coach-mode` qui pousse le `--safe-t` de 40 px) affiche
  « Mode coach — Prénom » et un bouton « Changer d'élève ».
- Les écritures du coach passent par les mêmes requêtes que le dashboard (`coach_id` +
  `client_id`) : RLS déjà en place. À verifier en reel : lectures `plans_full`, `programs`,
  `daily_logs` avec une session coach (le dashboard les fait déjà par `client_id`).

### Session 2026-12-11 (communauté) — Partager une ancienne séance + détail de séance refait
- **Publier une séance passée dans la communauté** : `partagerSeanceCommunaute(logId)` +
  `_logVersDonnees(l)` — construit `donnees` (dur, vol, series, prs, muscles, exos, offre)
  depuis un `train_logs` et insère un `posts` type `seance`, `audience:'tous'`,
  `train_log_id`. Refuse le doublon (posts déjà lié à ce `train_log_id`).
- **Détail d'une séance (`openWorkoutDetail`) refait** : en-tête titre + date, trois
  cartes (kg soulevés / séries / exercices), deux boutons côte à côte (Story, Communauté),
  une carte par exercice avec les séries alignées en chiffres tabulaires (kg × reps,
  RIR à droite), note d'exercice et commentaire en bas. Avant c'était un pavé de texte.
- Testé au navigateur : rendu vérifié sur une séance mock (unilatéral, note, RIR).

### Session 2026-12-11 — Bouton « Saisir une séance » dans la fiche client (dashboard, mobile inclus)
- Valentin ne trouvait pas où entrer les perfs d'un client depuis la fiche : le formulaire
  existait (`addTrainLog()`), mais seulement dans la vue « Suivi des performances »
  (`_trainMain==='perf'`). Un bouton **« Saisir une séance »** (btn-dark) est maintenant
  dans la ligne d'actions de l'onglet Entraînement de la fiche client, à côté de
  « Programme IA » et « Calendrier » — même DOM sur mobile et sur PC.
- Le formulaire reste manuel (nom, date, exercices, séries reps/load/RIR) ; pas de
  préremplissage depuis la séance du programme.

### Session 2026-12-11 — Saisie de séance refaite dans la fiche client (dashboard)
- **Ce qui n'allait pas** : l'ancien modal « Ajouter une séance client » (`addTrainLog`) s'affichait
  cassé sur mobile (template littéral visible, grille hachée). Il est supprimé.
- **Nouveau** : `openSeanceSaisie()` → `_ssRender()` / `_ssPickDay()` / `_ssSave()` dans
  dashboard.html. Écran plein pot (overlay `#ssOverlay`, z-index 4000) : on choisit un jour du
  programme du client, puis une carte par exercice avec les séries (Reps / Kg / RIR), `+ série`,
  suppression d'une série, date modifiable, bouton gold « Enregistrer la séance ».
- Les valeurs sont **pré-remplies depuis le dernier `train_logs` du même nom** (`session_name`)
  et les consignes du programme (reps/RIR prévus) servent de placeholder.
- `_ssSave()` insère un `train_logs` type `strength` avec `exercises:[{nom,sets:[{kg,reps,rir,load}]}]`
  — exactement le format que lit l'app client, donc la séance apparaît dans son historique.
- Gère les supersets (sous-exercices à plat) ; les 3 boutons d'appel pointent sur `openSeanceSaisie()`.
### 15/12/2026
- **Partage d'une séance enregistrée** (`client.html`) : `partagerSeance(logId)` ouvre l'écran de fin (`lwEndOpen`) avec les 5 modèles de story, à partir d'un `train_logs` (`_finDepuisLog`, records via `_prsDuLog`, durée « — » quand elle est inconnue). Accès : carte « Dernière séance » (remplace l'ancien `openStoryPreview`), détail d'une séance de l'historique, et automatiquement après l'enregistrement d'une séance du programme.
- **Publication dans la communauté** d'une séance enregistrée : `publierSeance` / `psPublier` (écran `#psShare` : titre, photos, commentaire, public), insère un post `type:'seance'` avec `train_log_id`. Bouton masqué si la séance est déjà publiée.
- **Fusion avec les PR #35 et #37** : leurs boutons Story (historique, détail, fin de séance) et Communauté ouvrent désormais `partagerSeance` / `publierSeanceLog` (5 modèles, publication avec photos et public). `openStoryPreview`, `_woShareInvite` et `partagerSeanceCommunaute` ne sont plus appelées.
- **Fil de la communauté** : boutons « Publier une séance » (choix parmi les 8 dernières) et « Publier un repas » (renvoie vers Nutrition).
- **Dashboard, courbe de progression** : `_progChartSvg` — axe des dates réel, repères datés, graduations rondes, moyenne sur 7 jours en trait épais dès 10 valeurs sur 14 jours ou plus, min/max, dernière valeur mise en avant, bulle au survol (`showChartTip` prend la bulle du graphique survolé).
- **Doublon dans le fil (corrigé)** : deux `renderCommu()` rapprochés (retour sur l'accueil après une publication) lançaient deux `chargerPosts()` qui ajoutaient les mêmes posts ; supprimer l'un retirait « les deux » (même id). Désormais un seul chargement partagé (`window._commuCharg`), `chargerPosts` ignore les id déjà présents, et les boutons Publier (`rpPublier`, `psPublier`, `lwSaveGo`) se bloquent dès le premier appui.

### 18/12/2026 — Notifications coach : bilans
- Fonction `push` (v10, `--no-verify-jwt`) : nouvelle action `bilan {bilan_id}` — seulement le bilan de l'appelante, créé il y a moins de 10 min ; notifie le compte du coach (`url dashboard.html#bilan=<client_id>`, tag `fz-bilan-<id>`).
- `client.html` : appel après l'insertion d'un nouveau bilan (pas après une modification), en `keepalive`.
- `dashboard.html` : `_pushOuvrirDepuisUrl` gère `#bilan=` → `openDet` + onglet Bilans ; bouton « Activer sur cet appareil » (Paramètres) — le dashboard installé sur l'écran d'accueil de l'iPhone (manifest-coach.json) reçoit aussi les notifications.
- Messages des clientes → coach : déjà en place (action `message`).

### 18/12/2026 — Relances automatiques dans le tchat + récap des échanges
- **Fonction `relances-auto`** (v2 : en mode `executer` la réponse ne contient que des nombres, pg_net la garde en base ; `--no-verify-jwt`) : appelée toutes les heures (minute 7) par pg_cron avec `x-cron-secret` (vérifié par `relances_cron_ok`, secret du coffre `relances_auto_cron`), mode `executer`. Depuis le dashboard (session coach) : `apercu` (rien n'est envoyé) ou `modeles_defaut`. Messages insérés avec `sender:'auto'` (la cliente voit son coach, le dashboard affiche « auto »), `rule_id` `relance_36h` / `rappel_bilan`, + notification push à la cliente (pref `coach`).
  - Relance : aucune écriture de la cliente depuis 36 h (sinon depuis la création de la fiche) ; une seule par silence ; rien si un message coach/auto a moins de 12 h.
  - Rappel de bilan : jour `bilan_day` (0 = dimanche), à partir de 12 h, aucun bilan depuis 4 jours ; l'IA (`MODELE_RAPIDE`) lit les messages de la semaine et répond OUI/NON « a-t-elle prévenu » → `bilan_excuse` dans le journal, pas d'envoi. IA indisponible → réessai l'heure suivante.
  - Envois 9 h – 20 h Paris ; clientes `status='active'`, `offre='coaching'`, avec compte, tchat ouvert.
- Tables : `relances_reglages` (interrupteurs par cliente, absence = activé ; coach seulement), `relances_journal` (écrit par la fonction, lu par le coach). Modèles : `coach_data` clé `relances_modeles` ({relance:[], bilan:[]}) — jamais dans `settings`, lisible par les clientes. Défauts : `MODELES_DEFAUT` dans la fonction (15 + 15).
- Migrations : `20261218120000_relances_auto.sql` (tables, secret) ; `20261218121000_relances_auto_planification.sql` (cron, à passer après validation de l'aperçu). Arrêt : `select cron.unschedule('relances-auto');`
- Dashboard : Paramètres › « Relances automatiques » (`relModeles`, `relApercu`) ; fiche client : interrupteurs `relFlagsHtml` / `relSet` + dernier envoi ; Récap : bloc « Échanges et profil » (`loadRecapEch` / `generateRecapEch`, `weekly-recap` mode `echanges`, cache `ai_recaps.echanges` / `profil`).
- `_shared/notifs.ts` : `notifierComptes`, `accepteNotif` (envoi push réutilisable par les fonctions planifiées).

### 19/12/2026 — Dossiers de séances et séances enregistrées (gratuit et payant)
- Les « programmes perso » (table `programmes_perso`, RLS déjà ouverte à toute cliente) s'appellent désormais **dossiers de séances** dans l'app, pour les deux offres. Section « Mes séances » de l'onglet Entraînement (`_mesSeancesHtml`) : bouton « Créer un dossier de séances » (`creerDossier` ; en payant, même avertissement que la séance libre, texte `AVERT_PAYANT`) + liste des dossiers.
- `sauverSeance(logId)` : enregistre une séance terminée dans un dossier existant ou nouveau (nom demandé, nom de séance rendu unique : « Push 2 »). Boutons « Enregistrer dans mes séances » : écran de fin / partage (`lwEndOpen`, si `d.logId`) et détail d'une séance de l'historique.
- `fzAsk` accepte `champ:{placeholder,valeur,max}` : le bouton `v:1` renvoie le texte saisi.
- Avant : une cliente payante pouvait copier une séance de la communauté dans `programmes_perso` sans jamais la voir.

### 22/12/2026 — Équivalences caloriques cohérentes (app cliente, plans alimentaires)
- 5 familles fermées d'aliments **bruts**, reconnus au nom (`SWAP_MOTS`, `swapFamille`) — le classement `source`/`cat` de la table `aliments` n'est pas fiable (Côte de bœuf en lipides, Butternut en protéines…) : féculents, fruits, protéines (viandes, poissons, œufs, whey, végétal), lipides (huiles, oléagineux et leurs beurres, avocat, olives, graines, beurre, tous les fromages), légumes et crudités.
- Jamais proposés (`SWAP_EXCLU`) : plats et produits transformés (Subway, pizza, biscuits…), sauces, sucres, laits, charcuteries, fruits secs, laitages protéinés (fromage blanc, skyr, yaourt, cottage), produits scannés, aliments « Ajouté par client · non vérifié ». Garde-fous macros : lipide ≥ 8 g, protéine ≥ 5 g, féculent ≥ 10 g /100 g.
- La recherche de la fenêtre « Remplacer » reste dans la famille. Quantités arrondies à 5 g. Doublons de noms (« (v2) ») ignorés.

### 23/12/2026 — Base d'aliments nettoyée + réponses aux commentaires (communauté)
- Aliments : familles (`source`) corrigées et 5 doublons supprimés (migrations `20261223120000` et `20261223121000`, collées). Restent à corriger les fiches saisies à la portion (Oeuf, Jambon (60g), raclette, Leerdamer, Wasa…).
- Communauté : `post_commentaires.reponse_a` (un seul niveau, cascade à la suppression), règle d'ajout + `reponse_valide()` (migration `20261223130000`, collée et vérifiée). App : lien « Répondre », réponses en retrait sous l'origine, « @pseudo » pour répondre à une réponse. `push` v11 : « X a répondu à ton commentaire » à l'auteur du commentaire d'origine.

### 26/12/2026 — Liens d'invitation cliente consommés par les antivirus de messagerie
- Cause : le mail pointait vers `/auth/v1/verify` (jeton à usage unique) ; les antivirus qui « ouvrent » les liens le consommaient avant la cliente (constaté : lien utilisé 8 s après l'envoi).
- Règle : le mail pointe vers `client-login.html?mode=reset&th=<hashed_token>` ; la page n'appelle `verifyOtp({token_hash,type:'recovery'})` qu'au clic « Définir mon mot de passe ». Anciens liens toujours acceptés.
- Fonctions redéployées (`--no-verify-jwt`, réglage inchangé) : `create-client-account` v22, `send-email` v18 (seulement si `redirect_to` vise client-login), `inscription-light` v5. Le lien coach (`login.html`) n'a pas changé.

### 26/12/2026 — Questionnaire d'intégration : blocs de contexte, exclusions et ustensiles
- 10 questions « de contexte » (`Q_CONTEXTE` : profession, motivations, programmes/régimes passés, habitudes, rapport à la nourriture…) : bloc de texte agrandi + phrase en italique. « Profession & rythme de vie » est devenue un bloc de texte.
- Page des exclusions : titre « Les aliments que tu ne veux pas manger » + explication (le titre de section était masqué en mode une question par page).
- Ustensiles : on coche ceux qu'on **a** (Four, Airfryer, Thermomix, Cuiseur vapeur, Blender, Gaufrier, Moule à muffins) → `extra_questions['Ustensiles disponibles']`, plus dans `allergies`. Le générateur de plan du dashboard lit cette liste ; les anciens questionnaires gardent l'ancienne lecture (ustensiles dans `allergies` = non disponibles).

### 26/12/2026 — Messages programmés (dashboard)
- Bouton horloge dans le fil (fiche → Messages, et Messagerie) : texte + date + heure → table `messages_programmes` (RLS : coach de la cliente ou admin). Bulles en pointillés « Programmés » avec modifier / annuler.
- Envoi : tâche pg_cron n° 6 `messages-programmes` chaque minute, qui n'appelle `relances-auto` (mode `programmes`, en-tête `x-cron-secret`) que s'il y a un message dû. Réservation `attente → envoi` puis `envoye` ; `local_id` = id programmé (unique par cliente) : jamais deux envois. Fiche non active → `annule`. Notification « Ton coach t'a écrit ».
- Migrations `20261226140000` et `20261226141000` collées ; `relances-auto` v3.

### 30/12/2026 — Apple Santé par raccourci iPhone
- L'app web n'a pas accès à HealthKit : un raccourci iPhone « FITZONE Santé » envoie pas / poids / sommeil à la fonction `sante-import` (v1, `--no-verify-jwt`, en-tête `Authorization: Bearer fzs_<12 hex>_<43 b64url>`, 20 envois/min).
- Clé créée depuis l'app (Profil → Apple Santé, consentement affiché), montrée une fois ; table `sante_cles` = empreinte SHA-256 seulement, une clé par cliente (migration `20261230120000`, collée).
- Écriture dans `daily_logs` (même fusion que l'app) : `Pas` = la plus grande valeur du jour, `Poids` et `Sommeil (h)` seulement si vides. Date = aujourd'hui (Paris) ou hier ; fiche `active` uniquement.
- `RACCOURCI_SANTE` (client.html) : lien iCloud du raccourci « FITZONE Santé » (renseigné le 30/12, testé OK avec Matys).
- Sans copier-coller : le bouton « Connecter » lance `shortcuts://run-shortcut?name=FITZONE Santé&input=text&text=<clé>` ; le raccourci enregistre la clé dans `Raccourcis/fitzone-cle.txt` quand l'entrée commence par `fzs_`, puis la relit à chaque lancement. Le nom du raccourci (`RACCOURCI_NOM`) doit rester exactement « FITZONE Santé ».
- Effet de bord connu : un jour rempli par le raccourci compte comme un jour de suivi dans « À relancer » (dashboard).

### 30/12/2026 — Tri des messages par l'IA (Messagerie du dashboard)
- Fonction `tri-messages` (v1, `--no-verify-jwt`, `exigerCoach`, clientes du coach seulement, admin : toutes) : pour chaque fil dont le dernier message vient de la cliente et n'est pas encore classé, Haiku lit les 16 derniers messages → priorité 1 urgent / 2 à traiter / 3 pas pressé, raison courte, 1 à 2 réponses proposées.
- Table `messages_triage` (une ligne par cliente, `message_id` = dernier message classé ; écrite par la fonction, lue/supprimée par le coach de la cliente ou un admin ; migration `20261230140000`, collée).
- Dashboard : `mxTriCharger`, `mxTriLancer` (paquets de 8, relancé 5 s après un message client en temps réel), `mxPrioPastille`, tri de `mxPaintList` (fils en attente d'abord, par priorité) ; `msgSuggPaint` (zone `#msgSugg` au-dessus de la saisie, 1re proposition pré-écrite une seule fois et jamais par-dessus une saisie), `msgSuggChoisir`, `msgSuggMasquer`. Rien n'est envoyé sans clic du coach.
- 30/12 : ligne de conversation teintée selon la priorité (`.mx-row.p1/.p2/.p3`, liseré à gauche). Mode sombre éclairci en gris foncé dans client.html et dashboard.html (`--bg` #242321 / #252422 au lieu du quasi-noir).
- 30/12 : tuto en images de l'automatisation quotidienne (`santeTuto`, `SANTE_TUTO`, captures `img/sante/auto-1..7.jpg` faites sur l'iPhone du coach, cadre doré sur le bouton à toucher). Sur cette version d'iOS, une automatisation se crée comme un raccourci : + → fermer l'IA → Automatisation → Heure de la journée → Exécuter le raccourci.
