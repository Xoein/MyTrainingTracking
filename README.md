# MyTrainingTracking

PWA personnelle de suivi de musculation (iPhone). Aucune dépendance, aucun serveur : tout est stocké sur le téléphone.

## Fonctionnalités
- Séance en cours : exercices, séries (poids × reps ou km × min), valeurs de la séance précédente, validation ✓
- Minuteur de repos automatique après chaque série (−15 / +15 / Passer, bip à la fin)
- Modèles de séance (créer, modifier, démarrer, ou enregistrer une séance terminée comme modèle)
- Historique avec durée, volume, meilleure série, graphique séances/semaine
- Fiche exercice : 1RM estimé (Epley), charge max, courbe de progression, historique
- Détection des nouveaux records en fin de séance
- 124 exercices (FR/EN) avec animation (2 images) et instructions + exercices personnalisés
- Modèles fournis : Push / Pull / Legs, Haut / Bas du corps, Corps complet
- Langue : français ou anglais (Réglages)
- Code PIN à 4 chiffres (à l'ouverture, après 1 min en arrière-plan, avant import / effacement / suppression de séance)
- Export / import JSON (sauvegarde vers Fichiers / iCloud Drive)
- Fonctionne hors ligne (service worker ; les images sont mises en cache après la 1re consultation)

Images et instructions d'exercices : [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (domaine public, Unlicense).

## Mise en ligne sur GitHub Pages
1. Sur github.com, crée un dépôt **public** nommé `MyTrainingTracking`.
2. « Add file » → « Upload files » : glisse **tout le contenu** de ce dossier (index.html, app.js, styles.css, sw.js, manifest.webmanifest et le dossier icons). Clique « Commit changes ».
3. Settings → Pages → Source : « Deploy from a branch », branche `main`, dossier `/ (root)` → Save.
4. Après 1 à 2 minutes, l'app est en ligne sur `https://<ton-pseudo>.github.io/MyTrainingTracking/`.

## Installation sur iPhone
1. Ouvre l'adresse ci-dessus dans **Safari**.
2. Bouton Partager → « Sur l'écran d'accueil » → Ajouter.
3. Lance l'app depuis l'icône (plein écran, hors ligne).

## Mises à jour
Remplace les fichiers dans le dépôt, puis modifie `CACHE = 'mtt-v1'` dans `sw.js` (ex. `mtt-v2`).
L'iPhone récupère la nouvelle version au lancement suivant (parfois il faut fermer/rouvrir l'app deux fois).

## Important : tes données
Les données restent **uniquement sur ton iPhone** (dans l'app installée, séparément de Safari).
Supprimer l'icône de l'écran d'accueil efface les données → fais un export régulier (Réglages → Exporter).
