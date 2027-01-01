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

const messages: Array<[RegExp, (...parts: string[]) => string | undefined]> = [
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
