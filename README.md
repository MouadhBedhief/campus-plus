# Campus+ : IHM pervasive pour le campus universitaire El Manar

**Projet de contrôle continu · M1 Informatique pervasive · FST 2026–2027**
Binôme : **Mouadh BEDHIEF** · **Abdelhalim MARS**

Campus+ affiche aux étudiants des cinq établissements du campus El Manar (FST, ENIT, FSEGT, FDSPT, IPEIEM) les informations utiles au bon moment et sous la bonne forme. Ces informations sont triées selon le **profil**, la **localisation**, l'**emploi du temps** et la **situation courante**. La chaîne **contexte → interprétation → décision → adaptation de l'IHM** est observable en direct.

- **Démo en ligne** : https://mouadhbedhief.github.io/campus-plus/ (GitHub Pages)
- **Démo hors ligne** : télécharger le dépôt puis ouvrir `index.html` (double-clic)

## Fonctionnalités
- **Moteur de contexte** : 11 situations inférées, score de priorité `0,35·U + 0,30·T + 0,15·S + 0,20·R + bonus`, règles ECA R1 à R9 et réactions proactives.
- **Adaptations** :
  - R1 : grands caractères ;
  - R2 : coup d'œil quand l'étudiant marche ;
  - R3 : thème sombre ;
  - R4 : contraste fort en plein soleil ;
  - R5 : économie d'énergie ;
  - R6 : silencieux en cours ;
  - R7 : arabe, de droite à gauche ;
  - R8 : alerte pour les imprévus ;
  - R9 : rejet du contexte incohérent.
- **Explicabilité** : bouton « Pourquoi ? » (score U·T·S·R·B, règle E/C/A), panneau « Moteur de contexte », journal des adaptations.
- **Contrôle et réversibilité** : chaque adaptation de présentation s'annule (✕) et se rétablit (↺) ; préférences ; confirmation ou correction de la position.
- **Stabilité** : hystérésis (batterie 20/25 %, lumière 30/40 %), fenêtre glissante pour le mouvement, saut GPS isolé ignoré.
- **Simulateur (mode démo)** : heure (lecture ×1, ×4, ×20), lieu, mouvement, batterie, lumière, GPS normal, perdu ou incohérent, batterie sans valeur, imprévus. Il propose le scénario TD5 (E1 → E7) et 10 scénarios.
- **Capteurs réels** hors mode démo : GPS converti en bâtiment du campus, batterie, accéléromètre, réseau, notifications.
- **PWA** : installable sur PC et téléphone, fonctionne hors ligne.

## Lancer
| Usage | Commande |
|---|---|
| Démo rapide | Double-clic sur `index.html` |
| Installer sur PC | `python -m http.server 8080`, puis ouvrir http://localhost:8080, puis « Installer » |
| Téléphone | Ouvrir l'URL GitHub Pages, puis « Ajouter à l'écran d'accueil » |

## Structure
```
index.html              structure de l'application
app.css                 styles, thèmes, droite à gauche
core.js                 données du campus + moteur de contexte (situations, score, règles)
app.js                  capteurs, simulateur, écrans, règles ECA, contrôle utilisateur, journal
manifest.webmanifest    installation (PWA)
sw.js                   hors ligne (service worker)
icons/                  icônes
docs/simulateur-v1.html première version du prototype (simulateur + téléphone)
docs/DEMO.md            déroulé de la démonstration de 5 minutes
```

## Technologies
HTML5, CSS3, JavaScript (sans framework), SVG. API web utilisées : Geolocation, Battery Status, DeviceMotion, AmbientLightSensor (si disponible), Notifications, Service Worker. Aucun serveur ni base de données : tout le traitement est fait sur l'appareil.

## Limites
Les données du campus (emplois du temps, annonces, menus, horaires des navettes U1 et U2) sont **simulées**. Le plan est redessiné à partir de Google Maps : la position de la FSEGT et de la FDSPT est à confirmer.
