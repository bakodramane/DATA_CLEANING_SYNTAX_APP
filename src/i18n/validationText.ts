// French text for the validation and renderer messages about conditions and
// protections, which carry step and variable names.

const conditionReasons: Array<[RegExp, (variable: string) => string]> = [
  [
    /^the text is not a supported condition$/,
    () => "le texte n'est pas une condition prise en charge",
  ],
  [
    /^variable "([^"]*)" is not in the plan$/,
    (v) => `la variable "${v}" n'est pas dans le plan`,
  ],
  [
    /^variable "([^"]*)" is compared in a way that does not fit its type$/,
    (v) =>
      `la variable "${v}" est comparée d'une manière incompatible avec son type`,
  ],
  [
    /^it tests a declared missing code of "([^"]*)"$/,
    (v) => `elle teste un code manquant déclaré de "${v}"`,
  ],
  [
    /^a quoted value compared with "([^"]*)" contains unsupported characters$/,
    (v) =>
      `une valeur entre guillemets comparée à "${v}" contient des caractères non pris en charge`,
  ],
  [
    /^the variable has several different conditions$/,
    () => 'la variable a plusieurs conditions différentes',
  ],
]

conditionReasons.push(
  [/^no condition is given$/, () => "aucune condition n'est donnée"],
  [
    /^the text length of "([^"]*)" is not tested$/,
    (v) => `la longueur du texte de "${v}" n'est pas testée`,
  ],
  [
    /^the limits of "([^"]*)" can only be tested on numbers$/,
    (v) => `les limites de "${v}" ne peuvent être testées que sur des nombres`,
  ],
  [
    /^the outlier method for "([^"]*)" is not supported$/,
    (v) =>
      `la méthode de valeurs aberrantes pour "${v}" n'est pas prise en charge`,
  ],
)

conditionReasons.push(
  [
    /^variable "([^"]*)" was removed after the rule was saved$/,
    (v) =>
      `la variable "${v}" a été supprimée après l'enregistrement de la règle`,
  ],
  [
    /^the new name of "([^"]*)" cannot be written in a condition$/,
    (v) => `le nouveau nom de "${v}" ne peut pas être écrit dans une condition`,
  ],
)

const imputationRuns: Record<string, string> = {
  'SPSS MULTIPLE IMPUTATION with METHOD=AUTO':
    'MULTIPLE IMPUTATION de SPSS avec METHOD=AUTO',
  'chained-equation multiple imputation (mi impute chained)':
    'une imputation multiple par équations chaînées (mi impute chained)',
  'multiple imputation with mice, by variable type,':
    'une imputation multiple avec mice, selon le type de variable,',
  'one dataset from scikit-learn IterativeImputer':
    'un seul jeu de données avec IterativeImputer de scikit-learn',
}

const messages: Array<[RegExp, (...parts: string[]) => string | undefined]> = [
  [
    /^Step "([^"]*)": Stata cannot attach some value labels of "([^"]*)"; they are listed in a comment\.$/,
    (step, variable) =>
      `Étape "${step}" : Stata ne peut pas attacher certaines étiquettes de valeurs de "${variable}"; elles sont listées dans un commentaire.`,
  ],
  [
    /^Stata cannot attach some value labels of "([^"]*)"; they are listed in a comment\.$/,
    (variable) =>
      `Stata ne peut pas attacher certaines étiquettes de valeurs de "${variable}"; elles sont listées dans un commentaire.`,
  ],
  [
    /^Step "([^"]*)": Stata cannot hold some characters of a label of "([^"]*)" exactly; they were replaced\.$/,
    (step, variable) =>
      `Étape "${step}" : Stata ne peut pas contenir exactement certains caractères d'une étiquette de "${variable}" ; ils ont été remplacés.`,
  ],
  [
    /^Stata cannot hold some characters of a label of "([^"]*)" exactly; they were replaced\.$/,
    (variable) =>
      `Stata ne peut pas contenir exactement certains caractères d'une étiquette de "${variable}" ; ils ont été remplacés.`,
  ],
  [
    /^Step "([^"]*)": Text variable "([^"]*)" was left out of the Stata imputation model\.$/,
    (step, variable) =>
      `Étape "${step}" : la variable textuelle "${variable}" a été écartée du modèle d’imputation Stata.`,
  ],
  [
    /^Text variable "([^"]*)" was left out of the Stata imputation model\.$/,
    (variable) =>
      `La variable textuelle "${variable}" a été écartée du modèle d’imputation Stata.`,
  ],
  [
    /^Imputation method "([^"]*)" is not implemented; (.*) is run instead\.$/,
    (method, run) =>
      `La méthode d’imputation « ${method} » n’est pas implémentée ; ${imputationRuns[run] ?? run} est exécutée à la place.`,
  ],
  [
    /^Step "([^"]*)": Imputation method "([^"]*)" is not implemented; (.*) is run instead\.$/,
    (step, method, run) =>
      `Étape "${step}" : la méthode d’imputation « ${method} » n’est pas implémentée ; ${imputationRuns[run] ?? run} est exécutée à la place.`,
  ],
  [
    /^Step "([^"]*)" requires adaptation: (.*)\. No check was generated\.$/,
    (step, reason) => {
      for (const [pattern, french] of conditionReasons) {
        const match = reason.match(pattern)

        if (match) {
          return `L'étape "${step}" doit être adaptée : ${french(match[1])}. Aucun contrôle n'a été généré.`
        }
      }

      return undefined
    },
  ],
  [
    /^The dictionary does not say whether "([^"]*)" is numeric or text; the SPSS syntax treats it as numeric\.$/,
    (v) =>
      `Le dictionnaire ne dit pas si "${v}" est numérique ou textuelle; la syntaxe SPSS la traite comme numérique.`,
  ],
  [
    /^Condition of step "([^"]*)" requires adaptation: (.*)\. No check was generated\.$/,
    (step, reason) => {
      for (const [pattern, french] of conditionReasons) {
        const match = reason.match(pattern)

        if (match) {
          return `La condition de l'étape "${step}" doit être adaptée : ${french(match[1])}. Aucun contrôle n'a été généré.`
        }
      }

      return undefined
    },
  ],
  [
    /^The record key names variable "([^"]*)", but it is not present in the plan\.$/,
    (v) => `La clé d’identification nomme la variable "${v}", absente du plan.`,
  ],
  [
    /^The record key includes the weight "([^"]*)"\. A weight rarely identifies a record\.$/,
    (v) =>
      `La clé d’identification contient la pondération "${v}". Une pondération identifie rarement un enregistrement.`,
  ],
  [
    /^The record key includes "([^"]*)", which has declared missing codes\. A record with such a code has no complete key\.$/,
    (v) =>
      `La clé d’identification contient "${v}", qui a des codes manquants déclarés. Un enregistrement portant un tel code n’a pas de clé complète.`,
  ],
  [
    /^Cleaning step "([^"]*)" reads variable "([^"]*)" before its missing codes are declared\.$/,
    (step, variable) =>
      `L'étape "${step}" lit la variable "${variable}" avant la déclaration de ses codes manquants.`,
  ],
  [
    /^Cleaning step "([^"]*)" requests imputation for design variable "([^"]*)"\. Weights, strata and sampling units must not be imputed\.$/,
    (step, variable) =>
      `L'étape "${step}" demande l'imputation de la variable de plan de sondage "${variable}". Les poids, strates et unités de sondage ne doivent pas être imputés.`,
  ],
  [
    /^Cleaning step "([^"]*)" requests imputation for record key variable "([^"]*)"\. Key variables must not be imputed\.$/,
    (step, variable) =>
      `L'étape "${step}" demande l'imputation de la variable "${variable}" de la clé d’identification. Les variables de la clé ne doivent pas être imputées.`,
  ],
  [
    /^Design variable "([^"]*)" was excluded from imputation\.$/,
    (variable) =>
      `La variable de plan de sondage "${variable}" a été exclue de l'imputation.`,
  ],
  [
    /^Variable name "([^"]*)" is reserved or invalid in (SPSS|Stata): the data cannot hold it under this name\./,
    (variable, software) =>
      `Le nom de variable "${variable}" est réservé ou non valide dans ${software} : les données ne peuvent pas le contenir sous ce nom. Renommez-le dans les données et le dictionnaire avant d'utiliser le script ${software}.`,
  ],
]

export function translateValidationText(message: string): string | undefined {
  for (const [pattern, french] of messages) {
    const match = message.match(pattern)

    if (match) {
      return french(...match.slice(1))
    }
  }

  return undefined
}
