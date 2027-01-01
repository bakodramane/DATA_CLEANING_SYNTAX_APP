# Dossier de vérification pour SPSS v18 et Stata v14

English version: [README.md](README.md).

**Aucun des deux scripts n'a encore été exécuté dans IBM SPSS ni dans Stata.**
Le script SPSS a été exécuté dans PSPP, qui n'est pas SPSS : ce n'est qu'un
premier signal. Le do-file Stata n'a jamais été exécuté. Ce dossier permet à
une personne disposant des deux licences de les vérifier.

## Contenu

| Fichier               | Contenu                                                                                                                       |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `verification.csv`    | 30 enregistrements synthétiques. Aucune donnée réelle.                                                                        |
| `expected-counts.csv` | Pour chaque indicateur, le nombre attendu de 1, de 0 et de valeurs manquantes. Écrit à la main ; R et Python le reproduisent. |
| `run-spss.sps`        | Charge les données, exécute les contrôles SPSS générés, compare.                                                              |
| `run-stata.do`        | La même chose pour Stata.                                                                                                     |

Les contrôles couvrent les plages à une et deux bornes, les domaines, les filtres
et les valeurs structurellement manquantes avec filtre inconnu, les conditions
composées, les tests de valeur manquante, les identifiants numériques, textuels,
composés et vides, plus de trois codes manquants (forme intervalle et forme
RECODE de SPSS), les valeurs aberrantes Tukey et MAD avec 19, 20 et 30 valeurs
et sans dispersion, le texte vide, une condition que l'outil ne sait pas lire
(une note, aucun indicateur) et des noms de sortie de plus de 32 caractères.

## Étapes

1. Copiez ce dossier sur votre ordinateur.
2. SPSS : ouvrez `run-spss.sps`, remplacez `C:\path\to\verification` sur la
   ligne `CD` par le chemin du dossier, puis choisissez Exécuter > Tout.
3. Stata : ouvrez `run-stata.do`, remplacez `C:/path/to/verification` sur la
   ligne `cd`, puis exécutez tout le fichier (`do run-stata.do`). Il commence
   par `clear all` : enregistrez d'abord votre travail.
4. Chaque indicateur affiche `PASS` (réussi) ou `FAIL` (échec), et la dernière
   ligne est `FINAL RESULT`.

Ne modifiez rien d'autre. Le résultat est un échec s'il n'y a pas de ligne
`FINAL RESULT: PASS`, si le script s'arrête ou si le logiciel signale une
erreur, même au-dessus d'un PASS. Signalez aussi tout avertissement.

## Comment rendre compte

Envoyez toute la sortie du logiciel (SPSS : exportez le visualiseur en texte ;
Stata : `log using result.txt, text` avant `do run-stata.do`, puis `log close`)
et remplissez :

| Logiciel            | Version exacte | Système | Date | Résultat (PASS / FAIL) | Erreurs ou avertissements |
| ------------------- | -------------- | ------- | ---- | ---------------------- | ------------------------- |
| IBM SPSS Statistics |                |         |      |                        |                           |
| Stata               |                |         |      |                        |                           |

## Pour les mainteneurs

`verification.csv`, `expected-counts.csv` et les deux scripts sont générés.
`npm test` échoue lorsqu'ils ne correspondent plus aux générateurs. Pour les
régénérer : `UPDATE_VERIFICATION_KIT=1 npx vitest run tests/verification`.
