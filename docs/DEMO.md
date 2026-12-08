# Démonstration de 5 minutes (soutenance du 11/12/2026)

**Avant de passer.** Ouvrir le prototype en ligne (GitHub Pages). En secours, ouvrir `index.html` hors ligne sur une clé USB. Plein écran (F11). Mode démo activé, mode explication activé.

| Temps | Action | Ce qu'on montre | Qui parle |
|---|---|---|---|
| 0:00 | Clic **E1** | État initial : hors campus, carte « Prochain cours » | Abdelhalim |
| 0:30 | Clic **E2** | Mouvement détecté → **R2 coup d'œil** + alerte « Risque de retard » (proactif) | Abdelhalim |
| 1:00 | Toucher la pastille « 🚶 Coup d'œil », puis **✕**, puis **↺** | **Explication** (événement, condition, action), **contrôle** et **réversibilité** | Abdelhalim |
| 1:45 | Clic **E3** | Séance détectée → **R6 silencieux** ; panneau de droite : règle ECA active, journal | Mouadh |
| 2:15 | Clic **E4** | Annonce → **R8** alerte rouge « Changement de salle » | Mouadh |
| 2:45 | Clic **E6** | **Scénario dégradé** : GPS incohérent → **R9**. Pas de fausse alerte ; « Oui, je suis ici » | Mouadh |
| 3:30 | Simulateur : mettre GPS = « Normal », lieu = « Hors campus » | Ce qui arriverait **sans R9** : EN_RETARD (fausse alerte) | Mouadh |
| 4:00 | Clic **E7**, puis batterie de 15 à 22 puis 26 % | **R5 économie** + bus ; **stabilité** : reste actif jusqu'à 25 % | Abdelhalim |
| 4:30 | Scénario « FDSPT : 52 ans » | **R1 + R7** : arabe, de droite à gauche, grands caractères | Abdelhalim |
| 4:50 | Conclure | Résultat attendu / constaté / limite / amélioration | Les deux |

**Questions probables.** Qu'est-ce qu'une règle ECA ? Quelle initiative (système, utilisateur, mixte) ? Pourquoi un score pondéré plutôt qu'un LLM ? Comment évitez-vous les oscillations ? Que se passe-t-il sans GPS ? Que reste-t-il simulé ?
