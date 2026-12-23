# Mission

Tu reçois dans cette archive le site complet et fini du chanteur Alioune ABN (Thiès, Sénégal). Ta mission est de le mettre en service **à l'identique**. Ce n'est pas une inspiration ni une maquette : c'est le code final, déjà testé.

La seule façon d'obtenir un résultat identique est d'utiliser les fichiers fournis. **Ne réécris rien, ne régénère rien, ne « modernise » rien.** Un site recodé à partir d'une description sera forcément différent.

## 1. Règles absolues

1. Copie `public/` tel quel. Ne reformate, minifie, convertis ou renomme aucun fichier.
2. N'ajoute aucune bibliothèque, aucun framework CSS, aucun effet, aucune section, aucun texte.
3. Ne remplace aucune image, aucune police, aucun son. N'en génère aucun.
4. Garde Three.js en version **0.160.0** exactement (fichier `public/vendor/three.min.js`). L'avertissement de dépréciation affiché dans la console est normal.
5. Garde l'ordre des scripts : `site.js`, puis `vendor/three.min.js`, puis `piano.js`. `piano.js` utilise des variables globales de `site.js` (`PHOTOS`, `NOTES`, `au`, `calm`, `clamp`, `openPhoto`). Ne les transforme pas en modules.
6. N'invente aucune information : ni date de sortie, ni concert, ni partenaire, ni chiffre.
7. Si quelque chose te semble être un bug, compare d'abord avec `reference/`, puis signale-le avant de modifier.

## 2. Contenu de l'archive

| Chemin | Rôle |
|---|---|
| `public/index.html` | Toute la structure et tous les textes |
| `public/style.css` | Tout le style, couleurs en variables dans `:root` |
| `public/site.js` | Lecteur audio, accueil, navigation, vidéo, galerie agrandie, carte de fan, booking |
| `public/piano.js` | Scène 3D : piano, courbure en cercle, anneau de photos, caméra |
| `public/vendor/three.min.js` | Three.js 0.160.0 |
| `public/fonts/mona-sans.woff2` | Police Mona Sans variable |
| `public/media/ca-finira-jamais-teaser.mp3` | Teaser, 52 secondes, lu en boucle |
| `public/media/notes.json` | Notes détectées dans le teaser (15 images par seconde) et forme d'onde |
| `public/media/tournage.mp4` | Vidéo muette du tournage |
| `public/img/` | Photos. `n_*` : nouveau shooting. `p_*` : anciennes photos. `t_*` : vignettes de l'anneau. `*_wide` : version large. `*_cut` : silhouette détourée placée devant le nom |
| `reference/` | Captures de contrôle, bureau 1440 × 900 et mobile 390 × 844 |
| `serve.mjs` | Serveur local sans dépendance |
| `CHECKSUMS.txt` | Empreintes de tous les fichiers de `public/` |

## 3. Étapes

1. Vérifie les fichiers : `npm run check`. Tout doit répondre `OK`.
2. Lance le site : `npm run dev` (Node 18 ou plus, rien à installer), puis ouvre `http://localhost:3000`. N'ouvre pas `index.html` par double-clic : le navigateur bloquerait les photos 3D et les notes.
3. Compare chaque écran avec `reference/`.
4. Passe la liste de contrôle de la section 6.
5. Mets en ligne le dossier `public/` comme site statique (Vercel, Netlify, Nginx ou autre). Il n'y a pas de commande de build. Dossier de sortie : `public`.
6. L'hébergeur doit accepter les requêtes partielles (`Range`) pour le MP3 et le MP4. Vercel, Netlify et Nginx le font.
7. Demande-moi avant de publier en ligne ou d'acheter un domaine.

### Si le projet doit vivre dans Next.js

N'en fais une migration que si je te le demande. Dans ce cas, garde le rendu intact :

- copie tout `public/` dans `public/site/` du projet Next.js ;
- dans la configuration, ajoute une redirection permanente de `/` vers `/site/index.html`, plutôt qu'une simple réécriture, qui casserait les chemins relatifs ;
- laisse l'administration, l'API et la base de données dans des routes séparées ;
- ne traduis pas `piano.js` en React Three Fiber et ne convertis pas `style.css` en Tailwind.

## 4. Comportement attendu

### Son
- Rien ne se joue tout seul : les navigateurs l'interdisent. Un clic sur n'importe quel bouton « Écouter le teaser » suffit.
- Le teaser tourne **en boucle sans fin** (attribut `loop`). Il s'arrête seulement si le visiteur clique sur Pause ou Fermer.
- Il continue pendant tout le défilement. Tous les boutons de lecture affichent le même état. Un petit lecteur apparaît en bas.

### Accueil
- Trois photos plein écran s'enchaînent toutes les 5,2 secondes. Trois plans : photo, nom géant, silhouette détourée devant le nom.
- Au défilement, la scène grossit vers le clavier et passe au bleu nuit.
- Format portrait : les images verticales remplacent les larges, et le nom passe sur deux lignes.

### Piano (section de 920vh, écran fixe)
- La progression va de 0 à 1. Étapes : « Le premier musicien de la famille » (0 à 0,115), 2016 (0,135 à 0,245), 2017 (0,265 à 0,375), Marodi TV (0,395 à 0,505), 2026 (0,525 à 0,63).
- De 0,635 à 0,775, le clavier se courbe jusqu'au cercle complet. La galerie s'affiche à partir de 0,8.
- 56 touches blanches et 40 noires. Chaque étape enfonce un accord. Pendant la lecture, les touches suivent `notes.json`.
- Cliquer sur une touche joue une note.

### Anneau de photos
- 17 photos tournent sans arrêt au-dessus du clavier circulaire. On peut faire glisser, cliquer pour agrandir, utiliser Précédente et Suivante, ou arrêter la rotation.

### Accessibilité et secours
- Avec « réduire les animations » : pas de diaporama, pas de rotation automatique, pas de zoom d'accueil.
- Sans WebGL : les étapes s'affichent en texte et le bouton « Voir les photos » ouvre la galerie.

## 5. Identité visuelle, à ne pas modifier

| Rôle | Valeur |
|---|---|
| Nuit | `#02020f` |
| Bleu | `#07063a` |
| Papier | `#f4f4f2` |
| Encre | `#0d0d14` |
| Gris chiné, grands titres | `#d9d5ce` |
| Rouge du fauteuil, seul accent | `#d5401f` |

Police unique : Mona Sans variable. Largeur 78 % et graisse 800 pour le nom et les années.

## 6. Liste de contrôle

- [ ] `npm run check` : tout est `OK`.
- [ ] Aucune erreur dans la console, aucun fichier en 404.
- [ ] Le teaser démarre en un clic, dépasse 0:52 et repart à 0:00 sans action, au moins deux fois.
- [ ] Pause fonctionne depuis la barre du haut, l'accueil, la section Musique et le petit lecteur.
- [ ] Le micro et la casquette passent devant le nom géant sur l'accueil.
- [ ] Les cinq étapes s'affichent dans l'ordre, et le clavier se referme en cercle.
- [ ] Les 17 photos sont visibles et l'anneau tourne sans s'arrêter.
- [ ] La galerie agrandie se ferme avec Échap et se parcourt avec les flèches.
- [ ] Le booking sans nom affiche une erreur. Avec un nom, il ouvre WhatsApp vers +221 77 032 50 20 avec le message prêt.
- [ ] La carte de fan reprend le prénom saisi et change selon le montant.
- [ ] Aucun défilement horizontal à 320, 390, 768, 1024 et 1920 px.
- [ ] Test sur un vrai téléphone Android et un iPhone : son, fluidité, anneau au doigt.

Rapporte le résultat de chaque ligne. N'écris pas « terminé » pour une ligne que tu n'as pas vérifiée.

## 7. Ce qui n'est volontairement pas branché

Ne simule pas ces éléments et ne les ajoute pas sans mon accord :

- **Paiement de la carte de fan** (Wave, Orange Money) : la page indique que ce n'est pas ouvert. La carte ne devra être émise qu'après confirmation du paiement côté serveur.
- **Administration, billetterie, boutique, comptes de fans** : phases suivantes du cahier des charges.
- **Mentions légales** : l'hébergeur, le responsable de publication et les crédits photo sont à compléter. Demande-les-moi.
- **Image de partage** : dans `index.html`, remplace `img/og.jpg` par son adresse absolue une fois le domaine connu. C'est la seule modification prévue, avec les mentions légales. Après ces deux changements, l'empreinte de `index.html` ne correspondra plus, c'est normal.
- **Date de sortie de « Ça finira jamais »** : non communiquée, le site dit « bientôt ».
