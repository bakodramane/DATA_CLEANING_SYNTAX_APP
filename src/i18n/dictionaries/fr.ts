import type { TranslationDictionary } from '../types'

export const fr: TranslationDictionary = {
  'app.title': "Générateur de syntaxe d'apurement",
  'app.subtitle': "Flux d'apurement des données d'enquête",
  'app.offlineFirst': 'PWA utilisable hors ligne',
  'app.language': 'Langue',
  'app.language.english': 'English',
  'app.language.french': 'Français',
  'app.languageSelector': "Langue de l'interface",

  'common.back': 'Retour',
  'common.continue': 'Continuer',
  'common.add': 'Ajouter',
  'common.edit': 'Modifier',
  'common.remove': 'Supprimer',
  'common.save': 'Enregistrer',
  'common.cancel': 'Annuler',
  'common.copy': 'Copier',
  'common.copied': 'Copie',
  'common.download': 'Télécharger',
  'common.none': 'Aucun',
  'common.more': '{count} de plus',
  'common.noMinimum': 'pas de minimum',
  'common.noMaximum': 'pas de maximum',
  'common.to': 'a',
  'common.ready': 'Prêt',
  'common.review': 'À réviser',
  'common.warnings': 'Avertissements',
  'common.warning': 'Avertissement',
  'common.citations': 'Citations',
  'common.filename': 'Nom du fichier',
  'common.extension': 'Extension',

  'workflow.aria': 'Étapes du flux de travail',
  'workflow.project': 'Projet',
  'workflow.metadata': 'Métadonnées',
  'workflow.variables': 'Variables',
  'workflow.rules': 'Règles',
  'workflow.plan': "Plan d'apurement",
  'workflow.syntax': 'Syntaxe',
  'workflow.export': 'Exportation',
  'workflow.step': 'Étape {number}',

  'status.online': 'En ligne',
  'status.offline': 'Hors ligne',
  'status.optional.notConfigured':
    'En ligne : les mises a jour facultatives des modeles sont prevues pour une version ulterieure et ne sont pas encore configurees.',
  'status.optional.offline':
    'Mode hors ligne : les fonctions principales continuent de fonctionner localement. Les mises a jour facultatives des modeles ne sont pas disponibles.',

  'project.title': 'Informations sur le projet',
  'project.help':
    'Le nom du projet apparait dans les scripts generes, les noms de fichiers et le rapport de synthese pour identifier le travail.',
  'project.surveyName': 'Nom de l enquete ou du projet',
  'project.country': 'Pays ou organisation',
  'project.year': "Année de l'enquête",
  'project.notes': 'Notes du projet',
  'project.targetLanguages': 'Langages de syntaxe cibles',

  'metadata.title': 'Saisie des métadonnées',
  'metadata.help':
    'Collez un CSV, importez un dictionnaire local, chargez la demonstration ou ajoutez des variables manuellement. Les fichiers sont traites localement dans votre navigateur.',
  'metadata.loadDemo':
    'Charger le dictionnaire de démonstration ménage/travail',
  'metadata.pasteCsv': 'Coller le texte CSV du dictionnaire',
  'metadata.importPastedCsv': 'Importer le CSV colle',
  'metadata.uploadLabel':
    'Importer des metadonnees CSV, Excel, DDI XML, Stata DTA ou SPSS SAV',
  'metadata.privacyTitle': 'Avertissement de confidentialité SPSS et Stata',
  'metadata.privacyAria': 'Avertissement de confidentialité SPSS et Stata',
  'metadata.privacyWarning':
    'Les fichiers SPSS et Stata peuvent contenir des microdonnees confidentielles. Cette application traite les fichiers localement dans votre navigateur et tente d extraire uniquement les metadonnees. Verifiez les regles de confidentialite de votre organisation avant d ouvrir des fichiers de donnees.',
  'metadata.privacyPreference':
    'Preferez les dictionnaires de metadonnees exportes lorsque les regles de confidentialite interdisent l ouverture de fichiers de donnees complets.',
  'metadata.importSummary': "Résumé de l'importation",
  'metadata.importedVariables': 'Variables importées',
  'metadata.dictionaryRows': 'Lignes du dictionnaire',
  'metadata.unmappedColumns': 'Colonnes non mappees conservees',
  'metadata.mappingTitle': 'Correspondance des colonnes détectée',
  'metadata.importWarnings': 'Avertissements d importation',
  'metadata.noImportWarnings':
    'Aucun avertissement d importation. Continuez vers la revue des variables et verifiez le type et le role detectes.',
  'metadata.importError': 'Erreur d importation',
  'metadata.continueWithoutVariables':
    'Ajoutez, importez ou chargez au moins une variable avant de continuer.',
  'metadata.fileImportError':
    "Le fichier de métadonnées n'a pas pu être importé.",

  'manual.title': 'Saisie manuelle des variables',
  'manual.aria': 'Saisie manuelle des variables',
  'manual.help':
    'Ajoutez les variables une par une lorsqu aucun fichier de dictionnaire n est disponible. Les etiquettes de valeurs et les codes manquants acceptent des entrees comme 1=Homme; 2=Femme ou -8=Ne sait pas; -9=Refus.',
  'manual.variableName': 'Nom de la variable',
  'manual.variableLabel': 'Libellé de la variable',
  'manual.variableType': 'Type de variable',
  'manual.variableRole': 'Rôle de la variable',
  'manual.storageType': 'Type de stockage',
  'manual.allowedValues': 'Valeurs autorisees',
  'manual.valueLabels': 'Étiquettes de valeurs',
  'manual.missingCodes': 'Codes de valeurs manquantes',
  'manual.validMinimum': 'Minimum valide',
  'manual.validMaximum': 'Maximum valide',
  'manual.skipPatternNote': 'Note sur le filtre',
  'manual.userNotes': 'Notes utilisateur',
  'manual.selectType': 'Sélectionner un type',
  'manual.addVariable': 'Ajouter une variable manuelle',
  'manual.updateVariable': 'Mettre a jour la variable manuelle',
  'manual.cancelEdit': 'Annuler la modification',
  'manual.validationTitle': 'Validation de la saisie manuelle',
  'manual.variables': 'Variables manuelles',

  'variables.title': 'Revue des variables',
  'variables.help':
    'Verifiez chaque type et role, car ils determinent les regles de revue et la syntaxe recommandees.',
  'variables.empty':
    'Aucune variable n est prete pour la revue. Ajoutez une variable manuelle, importez un dictionnaire ou chargez la demonstration depuis la saisie des metadonnees.',
  'variables.name': 'Nom',
  'variables.label': 'Libellé',
  'variables.type': 'Type',
  'variables.role': 'Rôle',
  'variables.valueLabels': 'Étiquettes de valeurs',
  'variables.missingCodes': 'Codes manquants',
  'variables.validRange': 'Intervalle valide',
  'variables.detectionNote': 'Note de détection',
  'variables.typeFor': 'Type pour {name}',
  'variables.roleFor': 'Role pour {name}',
  'variables.noDetectionNotes': 'Aucune note de detection enregistree.',

  'rules.title': 'Revue des règles recommandées',
  'rules.help':
    'Les regles sont des recommandations pour des controles et une documentation approuves par le reviseur, pas des actions d apurement automatiques.',
  'rules.empty':
    'Aucune recommandation de regle n est disponible. Importez ou ajoutez des variables, puis revenez a cette etape.',
  'rules.noneSelected':
    'Aucune regle n est selectionnee pour cette variable. Selectionnez les controles a inclure avant de previsualiser le plan.',
  'rules.groupSummary': '{recommended} recommandées, {blocked} bloquées',
  'rules.userReviewNeeded': 'Revue utilisateur requise',
  'rules.methodWarnings': 'Avertissement methodologique',
  'rules.viewBlocked': 'Voir les règles bloquées et les explications',
  'rules.noBlocked':
    'Aucune regle bloquee pour cette variable. Continuez la revue des recommandations selectionnees.',

  'presets.title': 'Profil méthodologique',
  'presets.help':
    'Choisissez un point de depart prudent pour les regles selectionnees par defaut. Vous pouvez toujours revoir et modifier chaque regle.',
  'presets.useCase': 'Cas d utilisation',
  'presets.includes': 'Inclut',
  'presets.excludes': 'Exclut',
  'preset.documentation_only.name': 'Documentation uniquement',
  'preset.documentation_only.description':
    'Conserve les libelles, la tracabilite des metadonnees et la documentation de revue avec un minimum de regles d apurement.',
  'preset.documentation_only.useCase':
    'A utiliser lorsque l objectif immediat est la documentation d audit ou la transmission, pas un apurement pret pour l analyse.',
  'preset.documentation_only.caution':
    'Les regles de validation, d examen des valeurs atypiques et d imputation ne sont pas selectionnees par defaut.',
  'preset.basic_validation.name': 'Validation de base uniquement',
  'preset.basic_validation.description':
    'Sélectionne les libellés, déclarations de valeurs manquantes, contrôles d’intervalle ou de domaine, contrôle des identifiants vides, contrôle des doublons sur une clé d’identification choisie et avertissements de protection.',
  'preset.basic_validation.useCase':
    'A utiliser pour une premiere validation des metadonnees lorsque les decisions de traitement sont hors perimetre.',
  'preset.basic_validation.caution':
    'L examen des valeurs atypiques et les suggestions d imputation ne sont pas selectionnes par defaut.',
  'preset.validation_outlier_review.name':
    'Validation et examen des valeurs atypiques',
  'preset.validation_outlier_review.description':
    'Ajoute des marquages transparents des valeurs numeriques atypiques a la validation de base, sans suppression ni traitement automatique.',
  'preset.validation_outlier_review.useCase':
    'A utiliser lorsque les reviseurs doivent voir les valeurs numeriques inhabituelles avant toute decision de traitement.',
  'preset.validation_outlier_review.caution':
    'L imputation et le traitement des valeurs atypiques restent non selectionnes; les marquages generes exigent toujours une revue.',
  'preset.analysis_ready_imputation.name':
    'Préparation pour l’analyse avec suggestions d’imputation',
  'preset.analysis_ready_imputation.description':
    'Ajoute le diagnostic des valeurs manquantes et des suggestions prudentes d imputation lorsque les metadonnees et les protections le permettent.',
  'preset.analysis_ready_imputation.useCase':
    'A utiliser pour preparer un jeu de donnees d analyse lorsque les reviseurs sont prets a evaluer les hypotheses d imputation.',
  'preset.analysis_ready_imputation.caution':
    'Les suggestions restent a reviser; les protections des identifiants, valeurs manquantes structurelles et variables de plan de sondage restent appliquees.',

  'plan.title': "Aperçu du Plan d'apurement",
  'plan.help':
    'Le Plan d apurement est une liste auditable des controles, actions, hypotheses, avertissements et citations proposes.',
  'plan.empty':
    'Aucun Plan d apurement n a encore ete genere. Importez des variables, revisez les regles, puis continuez vers cette etape.',
  'plan.summary': "Résumé du Plan d'apurement",
  'plan.variables': 'Variables',
  'plan.cleaningSteps': "Étapes d'apurement",
  'plan.validationStatus': 'Structure du plan',
  'plan.validationMessages': 'Messages de validation',
  'plan.validationErrors': 'Erreurs de structure du plan',
  'plan.validationWarnings': 'Avertissements sur le plan',
  'plan.noValidationErrors':
    'Aucune erreur dans la structure du plan. Les scripts peuvent être écrits. Aucune donnée n’a été contrôlée.',
  'plan.noValidationWarnings':
    'Aucun avertissement sur la structure du plan. Aucune donnée n’a été contrôlée. Passez à l’aperçu de la syntaxe et relisez les scripts générés.',
  'plan.step': 'Étape',
  'plan.type': 'Type',
  'plan.action': 'Action',
  'plan.rationale': 'Justification',

  'syntax.title': 'Aperçu de la syntaxe',
  'syntax.help':
    'Chaque script est genere a partir du meme Plan d apurement et doit etre revise avant utilisation en production.',
  'syntax.invalid':
    'Resolvez les erreurs de validation du Plan d apurement avant d exporter la syntaxe.',
  'syntax.languages': 'Langages de syntaxe',
  'syntax.rendererWarnings': 'Avertissements du moteur de rendu',
  'syntax.generatedScript': 'Script généré {language}',
  'syntax.empty':
    'Aucun apercu de syntaxe n a encore ete genere. Generez un Plan d apurement valide et gardez au moins un langage cible selectionne.',
  'syntax.noRendererWarnings':
    'Aucun avertissement du moteur de rendu pour ce script. Le script n’a pas été exécuté ; relisez tout le code.',

  'export.title': 'Exportation et téléchargement',
  'export.help':
    'Telechargez le Plan d apurement reutilisable, les scripts generes et un resume en langage clair pour revue.',
  'export.blocked':
    'Les telechargements de syntaxe sont bloques jusqu a la resolution des erreurs de validation.',
  'export.empty': "Générez un Plan d'apurement avant l'exportation.",

  'download.cleaningPlanJson': "Plan d'apurement JSON",
  'download.cleaningPlanJsonDescription':
    'Configuration de projet reutilisable pour audit, revue ou comparaison ulterieure.',
  'download.spssSyntax': 'Syntaxe SPSS',
  'download.spssScriptDescription': 'Script pour SPSS v18.',
  'download.stataDoFile': 'Do-file Stata',
  'download.stataDoFileDescription': 'Script pour Stata v14.',
  'resultsScript.title': 'Script de r\u00e9sultats R',
  'resultsScript.help':
    'Exécute en R chaque contrôle du plan sur les données telles qu’importées, sur une copie, et écrit un fichier de dénombrements. L’application ne l’a pas exécuté et ne voit jamais vos données. Ce fichier contient des dénombrements exacts, petits effectifs compris : traitez-le comme confidentiel. Il est proposé quels que soient les langages choisis.',
  'project.refusal.not_results':
    'Ce n’est pas un fichier de résultats de cette application.',
  'project.refusal.results_is_project':
    'C’est un fichier de projet, pas un fichier de résultats. Ouvrez-le avec « Ouvrir un projet ».',
  'project.refusal.results_is_plan':
    'C’est un plan d’apurement, pas un fichier de résultats.',
  'project.refusal.results_newer':
    'Le fichier utilise la version {saved} du schéma de résultats. Cette application lit jusqu’à la version {known} : ouvrez-le avec une version plus récente.',
  'project.refusal.results_weighted':
    'Le fichier indique des dénombrements pondérés. Cette application ne lit que des dénombrements non pondérés.',
  'project.refusal.results_no_identity':
    'Le fichier n’indique pas pour quelle révision du projet il a été produit. Téléchargez le script de résultats depuis ce projet et exécutez-le de nouveau.',
  'project.refusal.results_bad_count':
    'Un dénombrement n’est pas un nombre entier positif ou nul : {check}.',
  'project.refusal.results_duplicate_check':
    'Un contrôle figure deux fois : {check}.',
  'project.refusal.results_counts_without_completion':
    'Un contrôle non terminé contient des dénombrements : {check}.',
  'project.refusal.results_bad_reason':
    'Un motif ne correspond pas au statut de son contrôle : {check}.',
  'project.refusal.results_counts_missing':
    'Le statut est « terminé » mais un dénombrement manque : {check}.',
  'project.refusal.results_not_adding_up':
    'Les enregistrements évaluables, non concernés et avec information manquante ne totalisent pas le nombre de lignes : {check}.',
  'project.refusal.results_flagged_above_eligible':
    'Il y a plus d’enregistrements signalés que d’évaluables : {check}.',
  'project.refusal.results_nothing_eligible':
    'Un contrôle est dit terminé sans aucun enregistrement évaluable : {check}.',
  'project.refusal.results_other_project':
    'Ces résultats proviennent d’un autre projet.',
  'project.refusal.results_no_plan':
    'Aucun plan d’apurement valide ne permet de comparer les résultats.',
  'project.refusal.results_other_revision':
    'Ces résultats portent sur les contrôles de la révision {saved}, différents de ceux de la révision {current}. Exécutez de nouveau le script de résultats actuel.',
  'project.refusal.results_unknown_check':
    'Le fichier contient un contrôle absent du plan : {check}.',
  'project.refusal.results_missing_check':
    'Un contrôle du plan manque dans le fichier : {check}.',
  'project.refusal.results_availability':
    'Le fichier et le plan ne s’accordent pas sur la possibilité d’exécuter ce contrôle : {check}.',
  'history.results_imported': 'Résultats importés (exécution {run}).',
  'project.notice.results_not_read':
    'Les résultats conservés dans ce fichier n’ont pas été repris et ne figureront pas dans le prochain fichier enregistré. {reason}',
  'project.notice.results_not_current':
    'Les résultats conservés avec ce projet sont gardés mais non utilisés. {reason}',
  'results.title': 'Résultats importés',
  'results.help':
    'Exécutez le script de résultats R sur vos données, puis importez le fichier qu’il écrit. Seuls des dénombrements sont lus.',
  'results.import': 'Importer des résultats',
  'results.reading': 'Lecture du fichier de résultats…',
  'results.refused':
    'Le fichier de résultats n’a pas été importé. Rien n’a changé.',
  'results.imported': 'Résultats importés.',
  'results.otherLanguage':
    'Le script a été produit avec l’interface en {language}. Les contrôles sont les mêmes.',
  'results.otherRevision':
    'Le script a été produit à la révision {saved}. Les contrôles sont les mêmes qu’à présent.',
  'results.language.en': 'anglais',
  'results.language.fr': 'français',
  'results.outOfDate':
    'Périmés : ces résultats sont conservés mais ne doivent pas être utilisés.',
  'results.run':
    'Exécution du {time} : {rows} enregistrements, {columns} colonnes (R {r}, dplyr {dplyr}).',
  'results.unweighted': 'Dénombrements non pondérés.',
  'results.confidential':
    'Ce sont des dénombrements exacts, petits effectifs compris : traitez-les comme confidentiels.',
  'results.check': 'Contrôle',
  'results.status': 'Statut',
  'results.eligible': 'Évaluables',
  'results.flagged': 'Signalés',
  'results.notApplicable': 'Non concernés',
  'results.missingInformation': 'Information manquante',
  'results.none': 'aucun',
  'results.measure.duplicate': 'Enregistrements en double',
  'results.measure.missing_identifier': 'Identifiant manquant',
  'results.status.flagged': 'Terminé : enregistrements signalés',
  'results.status.zero': 'Terminé : aucun signalement',
  'results.status.skipped': 'Non évalué',
  'results.status.failed': 'Échec',
  'results.status.unavailable': 'Non exécuté',
  'results.reason.too_few_values': 'Trop peu de valeurs',
  'results.reason.no_spread': 'Aucune dispersion des valeurs',
  'results.reason.no_eligible_record': 'Aucun enregistrement évaluable',
  'results.reason.no_rows': 'Le jeu de données n’a aucune ligne',
  'results.reason.variable_not_in_data':
    'Une variable est absente du jeu de données',
  'results.reason.declaration_failed':
    'Les codes manquants n’ont pas pu être déclarés',
  'results.reason.type_mismatch': 'Une colonne n’est pas du type attendu',
  'results.reason.error': 'R s’est arrêté sur une erreur',
  'results.reason.warning': 'R a émis un avertissement',
  'results.reason.counts_inconsistent': 'Les dénombrements ne concordaient pas',
  'results.replace.title': 'Remplacer les résultats conservés ?',
  'results.replace.stored': 'Conservés',
  'results.replace.new': 'Nouveaux',
  'results.replace.runAt': 'Exécution du',
  'results.replace.rows': 'Enregistrements',
  'results.replace.rowsDiffer': 'Le nombre d’enregistrements diffère.',
  'results.replace.namesDiffer':
    'Les noms de variables des deux jeux de données diffèrent.',
  'results.replace.keep': 'Garder les résultats conservés',
  'results.replace.confirm': 'Remplacer les résultats',
  'download.rScript': 'Script R',
  'download.rScriptDescription': 'Script pour R.',
  'download.pythonScript': 'Script Python',
  'download.pythonScriptDescription': 'Script pour Python.',
  'download.summaryReport': 'Rapport de synthèse en langage clair',
  'download.summaryReportDescription':
    'Documentation en langage clair pour la revue et la transmission.',
  'download.script': 'Script {language}',

  'summary.defaultTitle': "Résumé du Plan d'apurement",
  'summary.project': 'Résumé du projet',
  'summary.country': 'Pays ou organisation',
  'summary.year': "Année de l'enquête",
  'summary.notProvided': 'Non renseigné',
  'summary.importedVariables': 'Variables importées',
  'summary.selectedSteps': "Étapes d'apurement sélectionnées",
  'summary.methodologyPreset': 'Profil méthodologique',
  'summary.presetSelected': 'Profil selectionne',
  'summary.presetReason': 'Pourquoi il a ete selectionne',
  'summary.presetIncluded': 'Familles de regles selectionnees par defaut',
  'summary.presetExcluded': 'Familles de regles exclues par defaut',
  'summary.presetReviewRequired':
    'Une revue utilisateur reste obligatoire avant d executer toute syntaxe generee.',
  'summary.selectedRules': 'Règles sélectionnées',
  'summary.noRules': 'Aucune règle sélectionnée pour le moment.',
  'summary.cleaningSteps': "Étapes du Plan d'apurement",
  'summary.noSteps': "Aucune étape d'apurement n'a encore été générée.",
  'summary.warnings': 'Avertissements',
  'summary.noWarnings':
    'Aucun avertissement sur la structure du plan. Aucune donnée n’a été contrôlée.',
  'summary.citations': 'Références',
  'summary.noCitations': 'Aucune',
  'summary.review': 'À examiner avant utilisation en production.',

  'type.binary': 'binaire',
  'type.continuous': 'continue',
  'type.count': 'denombrement',
  'type.date': 'date',
  'type.geographic_code': 'code geographique',
  'type.identifier': 'identifiant',
  'type.nominal': 'nominale',
  'type.ordinal': 'ordinale',
  'type.string': 'chaine',
  'type.time': 'heure',
  'type.weight': 'poids',

  'role.analysis': 'analyse',
  'role.identifier': 'identifiant',
  'role.metadata': 'metadonnees',
  'role.psu': 'unite primaire',
  'role.stratum': 'strate',
  'role.weight': 'poids',

  'action.delete': 'supprimer',
  'action.derive': 'deriver',
  'action.flag': 'marquer',
  'action.impute': 'imputer',
  'action.no_action': 'aucune action',
  'action.set_missing': 'declarer manquant',
  'action.winsorize': 'winsoriser',

  'stepType.audit_log': 'journal d audit',
  'stepType.consistency_check': 'controle de coherence',
  'stepType.domain_check': 'controle de domaine',
  'stepType.duplicate_id_check': 'contrôle des identifiants en double',
  'stepType.missing_id_check': 'contrôle des identifiants manquants',
  'stepType.imputation': 'imputation',
  'stepType.import_declaration': 'declaration d importation',
  'stepType.missing_value_declaration': 'declaration des valeurs manquantes',
  'stepType.missingness_diagnosis': 'diagnostic des valeurs manquantes',
  'stepType.outlier_flag': 'marquage des valeurs atypiques',
  'stepType.range_check': 'controle d intervalle',
  'stepType.skip_pattern_check': 'controle de filtre',
  'stepType.structural_missing_check':
    'controle des valeurs manquantes structurelles',
  'stepType.summary_report': 'rapport de synthese',
  'stepType.variable_label': 'libelle de variable',
  'stepType.value_label': 'etiquette de valeur',

  'ruleFamily.metadata_preservation': 'conservation des metadonnees',
  'ruleFamily.variable_labelling': 'libelles de variables',
  'ruleFamily.value_labelling': 'etiquettes de valeurs',
  'ruleFamily.missing_value_declaration': 'declarations de valeurs manquantes',
  'ruleFamily.range_and_domain_checks': 'controles d intervalle et de domaine',
  'ruleFamily.structural_missingness_protection':
    'protection des valeurs manquantes structurelles',
  'ruleFamily.skip_pattern_checks': 'controles de filtre',
  'ruleFamily.duplicate_identifier_checks':
    'contrôles des identifiants et de la clé d’identification',
  'ruleFamily.consistency_checks': 'controles de coherence',
  'ruleFamily.outlier_detection': 'marquage des valeurs atypiques',
  'ruleFamily.outlier_treatment': 'traitement des valeurs atypiques',
  'ruleFamily.missingness_diagnosis': 'diagnostic des valeurs manquantes',
  'ruleFamily.imputation': 'suggestions d imputation',
  'ruleFamily.audit_logging': 'journal d audit',
  'ruleFamily.summary_reporting': 'rapport de synthese',

  'message.manual.nameRequired': 'Le nom de la variable est obligatoire.',
  'message.manual.invalidName':
    'Le nom de variable ne doit contenir que des lettres, des chiffres et des traits de soulignement, et ne doit pas commencer par un chiffre.',
  'message.manual.duplicateName': 'Ce nom de variable est deja utilise.',
  'message.manual.typeRequired': 'Le type de variable est obligatoire.',
  'message.manual.unsupportedType':
    'Le type de variable selectionne n est pas pris en charge.',
  'message.manual.unsupportedRole':
    'Le role de variable selectionne n est pas pris en charge.',
  'message.manual.invalidRange':
    'La valeur minimale ne peut pas etre superieure a la valeur maximale.',
  'message.packageFallback':
    'L extraction directe des metadonnees de ce fichier n a pas ete possible. Exportez depuis SPSS ou Stata un dictionnaire de variables contenant uniquement les metadonnees vers CSV/Excel, avec les noms de variables, libelles, types de stockage, etiquettes de valeurs, codes manquants, intervalles valides et notes disponibles, puis importez ce dictionnaire.',

  'rule.preserve_import_metadata.label': 'Conserver les metadonnees importees',
  'rule.preserve_import_metadata.description':
    'Documenter la ligne source du dictionnaire et les colonnes non mappees pour assurer la tracabilite.',
  'rule.preserve_import_metadata.rationale':
    'Les metadonnees importees doivent rester tracables afin que les analystes puissent reviser la maniere dont les champs du dictionnaire ont ete interpretes.',
  'rule.preserve_variable_label.label': 'Conserver le libelle de variable',
  'rule.preserve_variable_label.description':
    'Creer une syntaxe qui applique le libelle du codebook au jeu de donnees analytique.',
  'rule.preserve_variable_label.rationale':
    'Les libelles des variables d enquete conservent le sens du questionnaire et du dictionnaire pendant l analyse.',
  'rule.preserve_value_labels.label': 'Conserver les etiquettes de valeurs',
  'rule.preserve_value_labels.description':
    'Creer une syntaxe qui preserve les codes categoriels libelles.',
  'rule.preserve_value_labels.rationale':
    'Les etiquettes de valeurs documentent le sens des codes categoriels d enquete et reduisent les erreurs d interpretation.',
  'rule.declare_missing_codes.label':
    'Declarer les codes de valeurs manquantes',
  'rule.declare_missing_codes.description':
    'Creer une syntaxe pour documenter ou recoder les codes de valeurs manquantes declares.',
  'rule.declare_missing_codes.rationale':
    'Les codes de valeurs manquantes declares doivent etre explicites avant l analyse afin que la non-reponse ne soit pas traitee comme une donnee valide.',
  'rule.range_check_from_metadata.label':
    'Controle d intervalle a partir des metadonnees',
  'rule.range_check_from_metadata.description':
    'Signaler les valeurs hors du minimum et du maximum valides declares.',
  'rule.range_check_from_metadata.rationale':
    'Les valeurs situees hors des intervalles valides declares doivent etre marquees pour revue sans ecraser les donnees source.',
  'rule.non_negative_quantity_check.label':
    'Controle des quantites non negatives',
  'rule.non_negative_quantity_check.description':
    'Signaler les valeurs negatives pour les variables qui semblent etre des quantites non negatives.',
  'rule.non_negative_quantity_check.rationale':
    'Les denombrements et mesures de quantite d enquete sont generalement attendus comme non negatifs et doivent etre revises lorsqu ils sont negatifs.',
  'rule.domain_check_from_labels.label':
    'Controle de domaine a partir des valeurs libellees',
  'rule.domain_check_from_labels.description':
    'Signaler les valeurs categorielles absentes des etiquettes de valeurs ou des codes manquants declares.',
  'rule.domain_check_from_labels.rationale':
    'Les variables categorielles doivent etre controlees par rapport a leur domaine de codes documente avant l analyse.',
  'rule.string_blank_check.label': 'Controle des chaines vides',
  'rule.string_blank_check.description':
    'Signaler les chaines vides pour revue lorsque les champs texte sont analyses.',
  'rule.string_blank_check.rationale':
    'Les chaines vides peuvent representer une non-reponse item et doivent etre documentees avant l analyse.',
  'rule.string_length_check.label': 'Controle de longueur de chaine',
  'rule.string_length_check.description':
    'Signaler les chaines qui depassent les contraintes de longueur documentees.',
  'rule.string_length_check.rationale':
    'Les controles de longueur de chaine sont utiles lorsque le dictionnaire de donnees definit des longueurs de texte valides.',
  'rule.structural_missingness_check.label':
    'Proteger les valeurs manquantes structurelles',
  'rule.structural_missingness_check.description':
    'Signaler et documenter les regles de valeurs manquantes structurelles creees par des filtres valides.',
  'rule.structural_missingness_check.rationale':
    'Les valeurs manquantes structurelles proviennent d un routage valide du questionnaire et ne doivent pas etre traitees comme une non-reponse item ordinaire.',
  'rule.structural_missingness_check.warning.protect_structural_missingness':
    'Les valeurs manquantes structurelles doivent etre exclues de l imputation sauf si une revue avancee leve explicitement cette protection.',
  'rule.skip_pattern_check.label': 'Controle de filtre',
  'rule.skip_pattern_check.description':
    'Signaler les valeurs qui violent le routage documente du questionnaire.',
  'rule.skip_pattern_check.rationale':
    'Les dependances de filtre definissent quand une question est applicable et doivent etre controlees avant de traiter les valeurs manquantes.',
  'rule.duplicate_identifier_check.label':
    'Contrôle des identifiants manquants',
  'rule.duplicate_identifier_check.description':
    'Signale les identifiants vides. Les doublons d’enregistrements ne sont contrôlés que sur une clé d’identification choisie.',
  'rule.duplicate_identifier_check.rationale':
    'Les identifiants sont des clés d’audit et d’appariement ; un identifiant vide rompt l’appariement et doit être signalé. Les doublons ne sont contrôlés que sur une clé d’identification choisie.',
  'rule.design_variable_protection_warning.label':
    'Avertissement de protection des variables de plan de sondage',
  'rule.design_variable_protection_warning.description':
    'Documenter que les variables de plan de sondage exigent une revue specialisee.',
  'rule.design_variable_protection_warning.rationale':
    'Les poids d enquete, strates et unites primaires influencent l inference fondee sur le plan de sondage et ne doivent pas etre modifies sans revue specialisee.',
  'rule.design_variable_protection_warning.warning.design_variable_review_required':
    'Les variables de plan de sondage ne doivent pas etre imputees, recodees ni traitees comme valeurs atypiques sans revue specialisee.',
  'rule.missingness_diagnosis_basic.label': 'Diagnostic des valeurs manquantes',
  'rule.missingness_diagnosis_basic.description':
    'Resumer le nombre et le pourcentage de valeurs manquantes.',
  'rule.missingness_diagnosis_basic.rationale':
    'Les resumes des valeurs manquantes aident a distinguer les enregistrements complets, incomplets et structurellement manquants avant les decisions de traitement.',
  'rule.date_plausibility_check.label': 'Controle de plausibilite des dates',
  'rule.date_plausibility_check.description':
    'Signaler les dates situees hors d une plage plausible documentee.',
  'rule.date_plausibility_check.rationale':
    'Les variables de date doivent etre controlees par rapport a des bornes plausibles propres a l enquete lorsqu elles sont documentees.',
  'rule.date_chronology_consistency_check.label':
    'Controle de coherence chronologique',
  'rule.date_chronology_consistency_check.description':
    'Proposer des controles chronologiques lorsque des variables de date liees existent.',
  'rule.date_chronology_consistency_check.rationale':
    'Les dates liees doivent etre revisees pour leur coherence chronologique uniquement lorsque l ordre attendu est connu.',
  'rule.outlier_tukey_flag.label':
    'Marquage des valeurs atypiques par la methode de Tukey',
  'rule.outlier_tukey_flag.description':
    'Signaler les valeurs numeriques atypiques au moyen des bornes de boite a moustaches de Tukey.',
  'rule.outlier_tukey_flag.rationale':
    'Les bornes de Tukey fournissent un premier marquage transparent des valeurs numeriques inhabituelles sans suppression ni modification des donnees.',
  'rule.outlier_mad_flag.label':
    'Marquage robuste des valeurs atypiques par MAD',
  'rule.outlier_mad_flag.description':
    'Signaler les valeurs numeriques atypiques au moyen de la deviation absolue mediane.',
  'rule.outlier_mad_flag.rationale':
    'Les marquages fondes sur la deviation absolue mediane sont robustes aux valeurs extremes et doivent etre revises plutot que traites automatiquement.',
  'rule.outlier_adjusted_boxplot_flag.label':
    'Marquage des valeurs atypiques par boite ajustee',
  'rule.outlier_adjusted_boxplot_flag.description':
    'Marquage robuste prevu pour les variables numeriques asymetriques.',
  'rule.outlier_adjusted_boxplot_flag.rationale':
    'Les boites ajustees peuvent etre preferables pour les variables asymetriques, mais le rendu actuel les marque comme option specialisee planifiee.',
  'rule.outlier_adjusted_boxplot_flag.warning.planned_outlier_method':
    'Le rendu de la boite ajustee est planifie et doit etre traite comme partiellement pris en charge.',
  'rule.outlier_hidiroglou_berthelot_flag.label':
    'Marquage Hidiroglou-Berthelot des valeurs atypiques',
  'rule.outlier_hidiroglou_berthelot_flag.description':
    'Methode de valeurs atypiques prevue pour les enquetes aupres des entreprises avec taille ou periode precedente.',
  'rule.outlier_hidiroglou_berthelot_flag.rationale':
    'Les methodes Hidiroglou-Berthelot exigent une revue specialisee et des variables auxiliaires de taille ou de periode precedente.',
  'rule.outlier_hidiroglou_berthelot_flag.warning.specialist_outlier_method':
    'Cette regle exige une variable de taille ou de periode precedente et ne fait pas partie du chemin de rendu MVP.',
  'rule.outlier_treatment_review_only.label':
    'Traitement des valeurs atypiques sur revue uniquement',
  'rule.outlier_treatment_review_only.description':
    'Documenter que les decisions de traitement ne doivent pas etre automatiques.',
  'rule.outlier_treatment_review_only.rationale':
    'Le traitement des valeurs atypiques peut modifier les estimations et doit etre une decision explicite du reviseur, non une action automatique par defaut.',
  'rule.outlier_treatment_review_only.warning.treatment_requires_user_action':
    'Ne pas supprimer, plafonner, winsoriser ni declarer des valeurs manquantes sans revue utilisateur explicite.',
  'rule.impute_continuous_mice_pmm.label':
    'Exemple d’imputation multiple pour variables continues ou de comptage',
  'rule.impute_continuous_mice_pmm.description':
    'Écrit un exemple à adapter, et non une imputation aboutie. R (mice) et Stata (mi impute chained) utilisent l’appariement prédictif moyen ; SPSS (METHOD=AUTO) et Python (IterativeImputer) utilisent d’autres méthodes.',
  'rule.impute_continuous_mice_pmm.rationale':
    'L imputation multiple avec des predicteurs appropries peut soutenir la production de jeux de donnees prets pour l analyse en presence de non-reponse partielle.',
  'rule.impute_binary_logistic_mice.label':
    'Exemple d’imputation multiple logistique pour variables binaires',
  'rule.impute_binary_logistic_mice.description':
    'Écrit un exemple à adapter. R (mice) et Stata (mi impute chained) utilisent un modèle logistique ; SPSS (METHOD=AUTO) choisit sa propre méthode et Python (IterativeImputer) n’ajuste pas de modèle logistique.',
  'rule.impute_binary_logistic_mice.rationale':
    'L imputation binaire doit utiliser un modele adapte aux resultats a deux categories et etre revue avant utilisation en production.',
  'rule.impute_nominal_multinomial_mice.label':
    'Exemple d’imputation multinomiale pour variables nominales',
  'rule.impute_nominal_multinomial_mice.description':
    'Écrit un exemple à adapter. R (mice) et Stata (mi impute chained) utilisent un modèle multinomial ; SPSS (METHOD=AUTO) choisit sa propre méthode et Python (IterativeImputer) traite les codes comme des nombres.',
  'rule.impute_nominal_multinomial_mice.rationale':
    'L imputation nominale exige un modele categoriel et une revue attentive de la prevalence des categories et des predicteurs.',
  'rule.impute_nominal_multinomial_mice.warning.categorical_imputation_support_varies':
    'La prise en charge de l imputation multinomiale par les moteurs de rendu est partielle et la syntaxe generee peut exiger une adaptation utilisateur.',
  'rule.impute_ordinal_mice.label': 'Exemple d’imputation ordinale',
  'rule.impute_ordinal_mice.description':
    'Écrit un exemple à adapter. R (mice) et Stata (mi impute chained) utilisent un modèle logistique ordinal ; SPSS (METHOD=AUTO) choisit sa propre méthode et Python (IterativeImputer) traite les codes comme des nombres.',
  'rule.impute_ordinal_mice.rationale':
    'L imputation ordinale doit preserver les hypotheses d ordre et etre revue avant utilisation en production.',
  'rule.impute_ordinal_mice.warning.ordinal_model_review_required':
    'La prise en charge de l imputation ordinale varie selon le logiciel et exige une revue du modele.',
  'rule.impute_hot_deck_donor.label':
    'Imputation par donneur hot deck (non implémentée : une autre méthode est écrite)',
  'rule.impute_hot_deck_donor.description':
    'Aucun code hot deck n’est écrit. Chaque script contient à la place un exemple d’imputation fondée sur un modèle : mice, mi impute chained, METHOD=AUTO de SPSS ou IterativeImputer.',
  'rule.impute_hot_deck_donor.rationale':
    'L imputation par donneur peut etre pratique en production, mais exige des classes de donneurs bien definies et une revue.',
  'rule.impute_regression_warning.label':
    'Avertissement sur l’imputation par régression (exemple d’une autre méthode)',
  'rule.impute_regression_warning.description':
    'L’imputation par régression désignée n’est pas écrite. Chaque script contient à la place un exemple avec mice, mi impute chained, METHOD=AUTO de SPSS ou IterativeImputer.',
  'rule.impute_regression_warning.rationale':
    'L imputation par regression peut sous-estimer l incertitude si elle est appliquee naivement et doit etre proposee avec un avertissement clair.',
  'rule.impute_regression_warning.warning.regression_imputation_uncertainty_warning':
    'Une imputation par regression unique peut sous-estimer l incertitude et n equivaut pas a une inference par imputation multiple complete.',
  'rule.impute_median_fill_discouraged.label':
    'Remplissage par la mediane deconseille',
  'rule.impute_median_fill_discouraged.description':
    'Documenter le remplissage par la mediane comme option simple mais deconseillee pour les valeurs numeriques manquantes.',
  'rule.impute_median_fill_discouraged.rationale':
    'Le remplissage par la mediane est simple, mais peut deformer les relations et ne doit etre utilise qu apres revue explicite.',
  'rule.impute_median_fill_discouraged.warning.simple_fill_discouraged':
    'Les methodes de remplissage simple peuvent deformer la variance et les relations; privilegier les diagnostics ou une imputation fondee.',
  'rule.impute_mode_fill_discouraged.label':
    'Remplissage par le mode deconseille',
  'rule.impute_mode_fill_discouraged.description':
    'Documenter le remplissage par le mode comme option simple mais deconseillee pour les valeurs categorielles manquantes.',
  'rule.impute_mode_fill_discouraged.rationale':
    'Le remplissage par le mode peut surestimer les categories dominantes et ne doit etre utilise qu apres revue explicite.',
  'rule.impute_mode_fill_discouraged.warning.simple_fill_discouraged':
    'Les methodes de remplissage simple peuvent deformer les distributions de categories; privilegier les diagnostics ou une imputation fondee.',
  'rule.date_imputation_specialist_review.label':
    'Revue specialisee pour l imputation des dates',
  'rule.date_imputation_specialist_review.description':
    'Ne pas recommander l imputation des dates par defaut; exiger une revue specialisee.',
  'rule.date_imputation_specialist_review.rationale':
    'L imputation des dates peut creer une chronologie invalide et ne doit pas etre automatisee par defaut.',
  'rule.date_imputation_specialist_review.warning.date_imputation_not_recommended':
    'L imputation des dates n est pas recommandee par defaut et exige une revue specialisee.',
  'rule.audit_log_basic.label': 'Creer des champs de journal d audit',
  'rule.audit_log_basic.description':
    'Documenter les indicateurs generes et les decisions de revue.',
  'rule.audit_log_basic.rationale':
    'Les champs d audit documentent les marquages et les decisions de revue sans ecraser les valeurs source.',
  'rule.summary_report_basic.label': 'Creer un rapport de synthese',
  'rule.summary_report_basic.description':
    'Resumer les controles proposes, les avertissements et les hypotheses.',
  'rule.summary_report_basic.rationale':
    'Un rapport de synthese en langage clair appuie la documentation transparente de l enquete et la transmission aux reviseurs.',

  'blockedRule.rule_excluded_by_user':
    'La regle « {rule} » n est pas selectionnee dans la configuration actuelle.',
  'blockedRule.missing_required_metadata':
    'La regle « {rule} » exige des metadonnees qui ne sont pas disponibles pour {variable}.',
  'blockedRule.variable_type_not_applicable':
    'La regle « {rule} » n est pas applicable au type de variable de {variable}.',
  'blockedRule.variable_role_not_applicable':
    'La regle « {rule} » n est pas applicable au role de {variable}.',
  'blockedRule.record_key_imputation':
    'Les variables de la clé d’identification ne doivent pas être imputées : les modifier peut changer l’identité d’un enregistrement.',
  'blockedRule.identifier_imputation':
    'Les identifiants ne doivent pas etre imputes, car leur modification peut compromettre le couplage des enregistrements et les pistes d audit.',
  'blockedRule.structural_missing_imputation':
    'Les valeurs manquantes structurelles proviennent de filtres valides et ne doivent pas etre traitees comme une non-reponse partielle.',
  'blockedRule.design_variable_imputation':
    'Les poids, strates et unites primaires sont des variables de plan de sondage et ne doivent pas etre imputes sans revue specialisee.',
  'blockedRule.imputation_disabled':
    'Les regles d imputation sont desactivees dans le contexte actuel du moteur de regles.',
  'blockedRule.invalid_outlier_variable_type':
    'Les methodes de Tukey et MAD concernent des variables numeriques continues ou de denombrement; elles ne sont pas pertinentes pour les variables nominales, ordinales, binaires, texte, date ou identifiant.',
  'blockedRule.weight_outlier_requires_specialist_review':
    'Les poids d enquete sont des variables de plan de sondage et ne doivent pas recevoir un traitement arbitraire des valeurs atypiques sans revue specialisee.',
  'blockedRule.specialist_mode_required':
    'La regle « {rule} » exige un mode de revue specialisee avant de pouvoir etre proposee.',
  'blockedRule.advanced_mode_required':
    'La regle « {rule} » exige le mode avance avant de pouvoir etre proposee.',

  'decision.fromPreset.selected': 'Valeur par défaut du profil : sélectionnée',
  'decision.fromPreset.deselected':
    'Valeur par défaut du profil : non sélectionnée',
  'decision.fromAnalyst.selected': 'Votre décision : sélectionnée',
  'decision.fromAnalyst.deselected': 'Votre décision : non sélectionnée',
  'decision.reset': 'Revenir à la valeur par défaut',
  'decision.resetFor':
    'Revenir à la valeur par défaut : {rule} pour {variable}',
  'notInEffect.title': 'Vos décisions sans effet actuellement',
  'notInEffect.blockedHelp':
    'Ces décisions sont conservées. Chacune reprend effet si la modification qui la bloque est annulée.',
  'notInEffect.removedHelp':
    'Ces décisions concernaient des variables supprimées. Elles ne reprendront pas effet, même si vous ajoutez une variable du même nom.',
  'notInEffect.removedReason': 'La variable a été supprimée.',
  'table.variable': 'Variable',
  'table.rule': 'Règle',
  'table.decision': 'Votre décision',
  'table.reason': 'Motif',
  'value.selected': 'sélectionnée',
  'value.deselected': 'non sélectionnée',
  'change.title': 'Effets de votre dernière modification',
  'change.dismiss': 'Fermer cet avis',
  'change.dismissShort': 'Fermer',
  'change.lost': 'Règles qui ne sont plus sélectionnées',
  'change.notInEffect': 'Vos décisions désormais sans effet',
  'change.removed': 'Vos décisions écartées avec des variables supprimées',
  'change.notes': 'Contrôles qui doivent maintenant être adaptés',
  'change.reason.not_preset_default':
    'Le profil ne sélectionne pas cette règle par défaut.',
  'change.reason.deselected': 'Vous avez désélectionné cette règle.',
  'change.reason.variable_removed': 'La variable a été supprimée.',
  'preview.title': 'Aperçu du profil : {preset}',
  'preview.help':
    'Rien n’a encore changé. Les nombres ci-dessous supposent que vous conservez vos décisions.',
  'preview.gained': 'Règles ajoutées : {count}',
  'preview.lost': 'Règles retirées : {count}',
  'preview.kept': 'Vos décisions conservées : {count}',
  'preview.notInEffect': 'Vos décisions qui ne s’appliquent pas : {count}',
  'preview.apply': 'Appliquer et conserver mes décisions',
  'preview.discard':
    'Appliquer et abandonner mes décisions ({count} seront perdues)',
  'preview.cancel': 'Annuler, ne rien changer',
  'replace.title': 'Remplacer les variables actuelles ?',
  'replace.help':
    'Le nouveau dictionnaire remplace vos variables. Vous perdrez :',
  'replace.decisions': 'Décisions sur les règles : {count}',
  'replace.manual': 'Variables ajoutées à la main : {count}',
  'replace.corrections':
    'Variables dont le type ou le rôle a été corrigé : {count}',
  'replace.confirm': 'Remplacer et perdre ce travail',
  'replace.cancel': 'Conserver mon travail actuel',
  'import.keptWork':
    'Aucune variable trouvée : rien n’a été remplacé. Votre travail actuel est inchangé.',
  'change.count.lost.one': '{count} règle n’est plus sélectionnée',
  'change.count.lost.many': '{count} règles ne sont plus sélectionnées',
  'change.count.notInEffect.one': '{count} décision sans effet',
  'change.count.notInEffect.many': '{count} décisions sans effet',
  'change.count.removed.one': '{count} décision écartée',
  'change.count.removed.many': '{count} décisions écartées',
  'change.count.notes.one': '{count} contrôle à adapter',
  'change.count.notes.many': '{count} contrôles à adapter',
  'change.count.gained.one': '{count} règle nouvellement sélectionnée',
  'change.count.gained.many': '{count} règles nouvellement sélectionnées',
  'change.summary': 'Votre dernière modification : {counts}',
  'change.show': 'Afficher le détail',
  'change.hide': 'Masquer le détail',
  'change.short.rule_excluded_by_user':
    'Elle n’est pas sélectionnée dans la configuration actuelle.',
  'change.short.missing_required_metadata':
    '{variable} n’a pas les métadonnées que cette règle exige.',
  'change.short.variable_type_not_applicable':
    'Elle ne s’applique pas au type de {variable}.',
  'change.short.variable_role_not_applicable':
    'Elle ne s’applique pas au rôle de {variable}.',
  'change.short.specialist_mode_required':
    'Elle exige le mode de revue spécialisée.',
  'change.short.advanced_mode_required': 'Elle exige le mode avancé.',
  'plan.structureOk': 'Aucune erreur',
  'plan.structureErrors': 'Erreurs à corriger',
  'coverage.title': 'Ce que contrôle le script {language}',
  'coverage.notRun':
    'L’application n’a pas exécuté le script et n’a lu aucune donnée.',
  'coverage.total': 'Contrôles du Plan d’apurement',
  'coverage.status': 'Statut',
  'coverage.checks': 'Contrôles',
  'coverage.executable': 'Avec des lignes exécutables',
  'coverage.requires_adaptation': 'À adapter (pas prêt à exécuter)',
  'coverage.unavailable': 'Indisponibles dans ce langage',
  'coverage.noChecks': 'Le plan ne contient aucun contrôle.',
  'coverage.reasons':
    'Contrôles sans lignes exécutables, avec les motifs ({count})',
  'coverage.otherSteps':
    'Autres étapes, non comptées comme contrôles ({count})',
  'coverage.other.rendered': 'Commandes écrites',
  'coverage.other.example': 'Exemple à adapter',
  'coverage.other.comment_only': 'Commentaire seulement',
  'coverage.unusable':
    'Le script s’arrêtera tant que ces variables ne seront pas renommées : {names}.',
  'coverage.noScript':
    'Aucun script ne peut être généré tant que le plan contient des erreurs : il n’y a donc aucun décompte de contrôles.',
  'coverage.noLanguage':
    'Aucun langage cible n’est sélectionné : il n’y a donc ni script ni décompte de contrôles.',
  'coverage.step': 'Étape',
  'coverage.reason': 'Motif',
  'coverage.has': 'Ce que contient le script',
  'coverage.reason.unparsed':
    'Le texte de la condition n’est pas une condition prise en charge.',
  'coverage.reason.unknown_variable':
    '« {variable} » n’est pas une variable du plan.',
  'coverage.reason.type_mismatch':
    'La condition compare « {variable} » d’une manière incompatible avec son type.',
  'coverage.reason.declared_missing_code':
    'La condition teste un code manquant déclaré de « {variable} ».',
  'coverage.reason.unsafe_text':
    'Une valeur entre guillemets comparée à « {variable} » contient des caractères non pris en charge.',
  'coverage.reason.several_conditions':
    'La variable a plusieurs conditions différentes.',
  'coverage.reason.no_condition': 'Aucune condition n’est donnée.',
  'coverage.reason.length_not_tested':
    'La longueur du texte de « {variable} » n’est pas testée.',
  'coverage.reason.limits_not_numeric':
    'Les limites de « {variable} » ne peuvent être testées que sur des nombres.',
  'coverage.reason.unsupported_method':
    'La méthode de valeurs atypiques n’est pas prise en charge.',
  'coverage.reason.no_limits': 'Aucun minimum ni maximum n’est donné.',
  'coverage.reason.no_allowed_values': 'Aucune valeur autorisée n’est donnée.',
  'coverage.reason.no_identifier':
    'Aucune variable d’identification n’est donnée.',
  'coverage.reason.outlier_type':
    'Les valeurs atypiques ne sont contrôlées que sur des variables continues ou de comptage.',
  'coverage.reason.rename_first':
    'Renommez d’abord la variable « {variable} » : ce logiciel ne peut pas contenir ce nom.',
  'punctuation.colon': ' :',
  'app.build': 'Version de l’application : {build}',
  'summary.build': 'Version de l’application : {build}',
  'coverage.reason.not_written':
    'Aucune ligne exécutable n’a été écrite pour ce contrôle.',
  'verification.executed_by_tests':
    'Vérification : les contrôles générés sont exécutés par les tests de ce projet avec {version} (exécution du {date}). Votre script n’a pas été exécuté.',
  'verification.pspp_only':
    'Vérification : exécutés seulement avec {version} ({date}), qui n’est pas IBM SPSS. Non exécutés dans IBM SPSS.',
  'verification.checked_with_kit':
    'Vérification : le kit de vérification du projet a été exécuté avec {version} ({date}). Votre script n’a pas été exécuté.',
  'verification.not_run':
    'Vérification : non exécutée. Aucune syntaxe générée n’a été exécutée dans ce logiciel.',
  'summary.title': 'Plan d’apurement · contrôles non exécutés',
  'summary.notRun':
    'Aucune donnée n’a été lue et aucun contrôle n’a été exécuté. Ce document liste ce qui est proposé et choisi.',
  'summary.presetDefaults': 'Valeurs par défaut du profil',
  'summary.presetDefaultsHelp':
    'Ce que le profil sélectionne avant toute décision de l’analyste.',
  'summary.analystDecisions': 'Décisions de l’analyste',
  'summary.noDecisions': 'Aucune décision de l’analyste n’a été enregistrée.',
  'summary.decisionsInEffect': 'Décisions en vigueur',
  'summary.finalSelection': 'Sélection finale',
  'summary.wholePlan': 'Plan entier',
  'summary.default.selected': 'par défaut : sélectionnée',
  'summary.default.deselected': 'par défaut : non sélectionnée',
  'summary.decision.selected': 'décision : sélectionnée',
  'summary.decision.deselected': 'décision : non sélectionnée',
  'summary.mark.default': 'par défaut',
  'summary.mark.decision': 'décision',
  'summary.noneSelected': 'Aucune règle sélectionnée.',
  'summary.coverage': 'Contrôles de chaque script (aucun n’a été exécuté)',
  'project.refusal.too_large':
    'Le fichier dépasse {limit} Mo et n’a pas été ouvert.',
  'project.refusal.bad_encoding': 'Le fichier n’est pas un texte UTF-8.',
  'project.refusal.not_json':
    'Le fichier n’est pas un JSON valide. Il est peut-être endommagé ou incomplet.',
  'project.refusal.too_deep':
    'Le fichier comporte plus de {limit} niveaux d’imbrication.',
  'project.refusal.non_finite_number':
    'Le fichier contient un nombre trop grand pour être lu.',
  'project.refusal.forbidden_key':
    'Le fichier utilise le nom réservé « {key} » comme clé.',
  'project.refusal.not_a_project':
    'Ce n’est ni un fichier de projet ni un Plan d’apurement.',
  'project.refusal.newer_version':
    'Le fichier utilise la version {saved} du schéma de projet. Cette application lit jusqu’à la version {known} : ouvrez-le avec une version plus récente de l’application.',
  'project.refusal.unsupported_version':
    'La version {saved} du schéma de projet ne peut pas être lue.',
  'project.refusal.invalid_structure':
    'Le contenu n’est pas conforme au schéma publié à l’emplacement {path} (règle : {rule}).',
  'project.refusal.invalid_date':
    'Le fichier contient une date qui n’existe pas.',
  'project.refusal.duplicate_id':
    'Un identifiant interne de variable, ou une colonne de la variable {id}, figure deux fois.',
  'project.refusal.inconsistent_ids':
    'Les identifiants internes des variables du fichier ne concordent pas entre eux.',
  'project.refusal.unreadable': 'Le fichier n’a pas pu être lu.',
  'project.notice.app_build_differs':
    'Le fichier a été enregistré par la version {saved} de l’application. Ceci est la version {current} : le plan et les scripts peuvent différer.',
  'project.notice.app_build_unknown':
    'Le fichier n’indique pas quelle version de l’application l’a enregistré. Ceci est la version {current} : le plan et les scripts peuvent différer.',
  'project.notice.rule_library_differs':
    'Le fichier a été enregistré avec la bibliothèque de règles {saved}. Cette application a la bibliothèque {current} : vérifiez les règles sélectionnées.',
  'project.notice.unknown_rule_decision':
    'La décision « {decision} » pour {variable} désigne la règle {ruleId}, que cette application n’a pas. Elle est conservée mais reste sans effet.',
  'project.notice.converted_from_plan':
    'Ceci est un Plan d’apurement et non un fichier de projet. Un nouveau projet a été créé à partir de ce qu’il enregistre.',
  'project.notice.plan_preset_unknown':
    'Le plan n’enregistre aucun profil méthodologique connu. Le profil {used} a été utilisé.',
  'project.notice.plan_targets_unknown':
    'Les langages cibles ne sont pas enregistrés. Les quatre ont été sélectionnés.',
  'project.notice.plan_language_unknown':
    'La langue des commentaires des scripts n’est pas enregistrée. La langue actuelle ({used}) est utilisée.',
  'project.notice.plan_details_unknown':
    'Le pays ou l’organisation et l’année de l’enquête ne sont pas enregistrés.',
  'project.notice.plan_decision_origin_unknown':
    'Un plan n’indique pas quelles sélections venaient de l’analyste, ni pourquoi une règle a été écartée. Chaque écart par rapport au profil est enregistré comme une décision.',
  'project.notice.plan_import_warnings_unknown':
    'Les avertissements d’importation ne sont pas enregistrés.',
  'project.notice.plan_imported_values_unknown':
    'Les types et rôles tels qu’importés à l’origine ne sont pas enregistrés ; les corrections antérieures ne sont donc pas comptées.',
  'project.notice.plan_removed_variables_unknown':
    'Les variables supprimées, et les décisions prises à leur sujet, ne sont pas enregistrées.',
  'project.notice.plan_history_unknown':
    'L’historique de la revue n’est pas enregistré.',
  'project.notice.plan_assumptions_differ':
    'Les hypothèses écrites dans le plan diffèrent de celles du nouveau plan et n’ont pas été conservées.',
  'project.notice.plan_decision_inferred':
    'Enregistré comme décision : {variable}, règle {ruleId}, {decision}.',
  'project.notice.plan_step_not_restored':
    'L’étape {stepId} du plan n’a pas été restaurée.',
  'project.notice.plan_step_differs':
    'L’étape {stepId} a été restaurée, mais ses paramètres diffèrent de ceux du plan.',
  'project.notice.record_key_needed':
    'Les doublons ne sont plus contrôlés sur chaque identifiant. Choisissez l’unité d’enregistrement et la clé d’identification à l’étape Variables. Aucune clé n’a été devinée.',
  'project.notice.duplicate_deselected_kept':
    'Votre décision de ne pas appliquer la règle des identifiants à {variable} est conservée : ses valeurs vides ne sont pas signalées. Elle ne commande pas le contrôle des doublons sur la clé d’identification.',
  'project.notice.plan_record_unknown':
    'Ce plan ne contient aucune clé d’identification. Le contrôle des doublons exige l’unité d’enregistrement et la clé : choisissez-les à l’étape Variables. Aucune clé n’a été devinée.',
  'project.notice.plan_deselected_rules_unknown':
    'Les règles de comparaison non sélectionnées ne figurent pas dans un plan et ne sont pas restaurées.',
  'project.notice.plan_step_added':
    'L’étape {stepId} figure dans le nouveau plan et non dans le plan ouvert.',
  'projectFile.title': 'Projet',
  'projectFile.save': 'Enregistrer le projet',
  'projectFile.saveFile': 'Enregistrer le fichier de projet',
  'projectFile.open': 'Ouvrir un projet',
  'projectFile.new': 'Nouveau projet',
  'projectFile.file': 'Fichier de projet',
  'projectFile.outputs': 'Résultats',
  'projectFile.help':
    'Le fichier de projet (.cleaning-project.json) permet de reprendre votre travail. Le Plan d’apurement JSON est un résultat ; il peut aussi être ouvert, mais contient moins d’informations. Il contient aussi les dénombrements des résultats importés : traitez-le comme confidentiel.',
  'projectFile.revision': 'Révision {revision}',
  'projectFile.unsaved': 'Modifications non enregistrées',
  'projectFile.untouched': 'Rien à enregistrer pour le moment',
  'projectFile.noChanges': 'Aucune modification non enregistrée',
  'projectFile.savedRevision': 'Révision enregistrée : {revision}',
  'projectFile.reading': 'Lecture du fichier…',
  'projectFile.prepared': 'Fichier préparé : {filename}.',
  'projectFile.checkSaved':
    'Vérifiez que votre navigateur l’a bien enregistré avant de continuer.',
  'projectFile.history': 'Historique de la revue ({count})',
  'projectFile.refused.open':
    'Le fichier n’a pas été ouvert. Votre travail en cours est inchangé.',
  'projectFile.refused.save': 'Le fichier de projet n’a pas été préparé.',
  'projectFile.dismissRefusal': 'Fermer ce message',
  'projectFile.notices': 'À propos du fichier ouvert',
  'projectFile.group.notRestored': 'N’a pas pu être restauré',
  'projectFile.group.versions': 'Version différente',
  'projectFile.group.check': 'À vérifier',
  'projectFile.dismissNotices': 'Masquer ces remarques',
  'projectFile.replaceTitle': 'Remplacer le projet en cours ?',
  'projectFile.replaceHelp':
    'Le projet en cours comporte des modifications non enregistrées. Si vous continuez, il est remplacé et ces modifications sont perdues.',
  'projectFile.saveFirst': 'Enregistrer d’abord le projet en cours',
  'projectFile.replaceConfirm': 'Remplacer et perdre ce travail',
  'projectFile.replaceSaved': 'Remplacer le projet en cours',
  'history.source.demo': 'dictionnaire de démonstration',
  'history.source.pasted': 'texte CSV collé',
  'autosave.title': 'Enregistrement automatique',
  'autosave.idle':
    'L’enregistrement automatique est activé. Il n’y a rien à conserver pour le moment.',
  'autosave.pending':
    'Enregistrement automatique : conservation de votre dernière modification…',
  'autosave.kept':
    'Enregistrement automatique : conservé dans ce navigateur à {time}. Ce n’est pas un fichier de projet.',
  'autosave.off':
    'L’enregistrement automatique est désactivé. Les copies déjà conservées restent jusqu’à ce que vous les supprimiez.',
  'autosave.deleted':
    'Données conservées supprimées. L’enregistrement automatique reste désactivé jusqu’à ce que vous l’activiez, que vous commenciez ou ouvriez un autre projet, ou que vous rechargiez la page.',
  'autosave.full':
    'L’enregistrement automatique n’a pas pu conserver votre travail : le stockage du navigateur est plein. Enregistrez le fichier de projet.',
  'autosave.blocked':
    'L’enregistrement automatique n’a pas pu conserver votre travail : ce navigateur bloque le stockage ici (fenêtre privée ou données de site désactivées). Enregistrez le fichier de projet.',
  'autosave.failed':
    'L’enregistrement automatique n’a pas pu conserver votre travail : le stockage du navigateur a échoué. Enregistrez le fichier de projet.',
  'autosave.refused':
    'L’enregistrement automatique n’a pas pu conserver votre travail.',
  'autosave.deleting': 'Suppression des données conservées…',
  'autosave.delete_failed':
    'Les données conservées n’ont pas encore pu être supprimées : elles sont toujours dans ce navigateur. Rien d’autre n’est conservé. L’application réessaiera à sa prochaine ouverture, ou utilisez de nouveau « Supprimer les données conservées ».',
  'autosave.delete_failed_unrecorded':
    'Les données conservées n’ont pas pu être supprimées : elles sont toujours dans ce navigateur, et la demande ne peut pas être mémorisée. Utilisez de nouveau « Supprimer les données conservées » avant de quitter la page.',
  'autosave.unkept':
    'Ce navigateur n’a pas pu enregistrer ce choix : il vaut jusqu’à la fermeture de la page.',
  'recovery.deleting': 'Suppression…',
  'recovery.deleteFailed':
    'Cette copie n’a pas encore pu être supprimée : elle est toujours dans ce navigateur. Confirmez de nouveau, ou l’application réessaiera à sa prochaine ouverture.',
  'autosave.turnOff': 'Désactiver l’enregistrement automatique',
  'autosave.turnOn': 'Activer l’enregistrement automatique',
  'stored.delete': 'Supprimer les données conservées',
  'stored.title': 'Supprimer les données conservées ?',
  'stored.what':
    'L’enregistrement automatique conserve votre projet dans ce navigateur, sur cet appareil : le dictionnaire, vos décisions et les saisies inachevées. Toute personne utilisant ce compte sur cet appareil peut les lire. Les fenêtres privées les effacent à leur fermeture. Le texte collé n’est conservé que s’il se lit comme un dictionnaire. Les dénombrements des résultats importés sont aussi conservés.',
  'stored.removes':
    'La suppression efface toutes les copies conservées, y compris celles des autres onglets. Le projet affiché reste jusqu’à ce que vous fermiez ou rechargiez la page.',
  'stored.stays':
    'Vos choix de langue et d’enregistrement automatique restent, ainsi que les fichiers de l’application utilisés hors ligne et les fichiers que vous avez téléchargés.',
  'stored.confirm': 'Supprimer toutes les copies conservées',
  'recovery.title': 'Restaurer votre travail ?',
  'recovery.help':
    'Ce navigateur conserve un travail d’une visite précédente. Rien n’est restauré sans votre choix. Repartir de zéro ne supprime rien.',
  'recovery.restore': 'Restaurer',
  'recovery.download': 'Télécharger une copie',
  'recovery.delete': 'Supprimer cette copie',
  'recovery.confirmDelete': 'Confirmer la suppression',
  'recovery.afresh': 'Repartir de zéro',
  'recovery.damaged': 'Une copie conservée n’a pas pu être lue.',
  'update.ready': 'Une nouvelle version de l’application est prête.',
  'update.elsewhere':
    'L’application a été mise à jour dans un autre onglet. Cet onglet continue de fonctionner ; rechargez-le quand vous le souhaitez.',
  'update.now': 'Mettre à jour maintenant',
  'update.reload': 'Recharger maintenant',
  'update.later': 'Plus tard',
  'update.unsafe':
    'L’enregistrement automatique ne conserve pas tout votre travail, et le rechargement le perdrait. Enregistrez d’abord le fichier de projet. Les saisies inachevées ne font pas partie du fichier.',
  'update.anyway': 'Recharger et perdre ce qui n’est pas conservé',
  'autosave.textNotKept':
    'Le texte collé n’est pas conservé : il ne se lit pas comme un dictionnaire.',
  'stored.limits':
    'Au chargement de l’application, les copies de plus de {days} jours sont supprimées, ainsi que les copies d’onglets fermés au-delà des {copies} plus récentes.',
  'stored.limitsAge':
    'Au chargement de l’application, les copies de plus de {days} jours sont supprimées. Ce navigateur ne peut pas savoir quels onglets sont ouverts : le nombre de copies n’est donc pas limité.',
  'stored.removed.one':
    '{count} ancienne copie conservée a été supprimée au chargement de l’application.',
  'stored.removed.many':
    '{count} anciennes copies conservées ont été supprimées au chargement de l’application.',
  'history.dropped': '{count} entrées plus anciennes ont été supprimées.',
  'history.revision': 'révision {revision}',
  'history.metadata_imported':
    'Métadonnées importées depuis {source} : {count} variables.',
  'history.variable_corrected': 'Type ou rôle de {variable} corrigé.',
  'history.variable_added': 'Variable {variable} ajoutée.',
  'history.variable_edited': 'Variable {variable} modifiée.',
  'history.variable_removed': 'Variable {variable} supprimée.',
  'history.rule_selected': 'Règle {ruleId} sélectionnée pour {variable}.',
  'history.rule_deselected': 'Règle {ruleId} désélectionnée pour {variable}.',
  'history.rule_decision_cleared':
    'Règle {ruleId} revenue à la valeur du profil pour {variable}.',
  'history.decisions_discarded': '{count} décisions abandonnées.',
  'history.preset_changed': 'Profil méthodologique remplacé par {preset}.',
  'history.project_opened': 'Fichier de projet ouvert.',
  'history.project_saved': 'Projet enregistré.',
  'history.plan_converted': 'Projet créé à partir d’un Plan d’apurement.',
  'summary.unknownRule': 'règle absente de cette version de l’application',
  'record.title': 'Unité d’enregistrement et clé d’identification',
  'record.help':
    'Indiquez ce qu’est un enregistrement (une ligne) de vos données et quelles variables l’identifient. Les doublons d’enregistrements sont contrôlés sur cette clé seulement.',
  'record.unit': 'Un enregistrement est',
  'record.unit.none': 'Non choisi',
  'record.unit.household': 'Un ménage',
  'record.unit.person': 'Une personne',
  'record.unit.plot': 'Une parcelle',
  'record.unit.other': 'Autre chose',
  'record.unitName': 'Nom de l’unité d’enregistrement',
  'record.addKey': 'Ajouter une variable à la clé',
  'record.addKey.choose': 'Choisir une variable',
  'record.key': 'Clé d’identification',
  'record.key.none': 'Aucune clé choisie.',
  'record.removeKey': 'Retirer {variable} de la clé',
  'record.lost':
    'Retirées de la clé parce que la variable n’existe plus : {variables}. Une clé raccourcie donnerait de faux doublons : aucun contrôle des doublons n’est fait. Ajoutez de nouveau les variables de la clé, puis confirmez.',
  'record.confirm': 'La clé affichée est complète',
  'record.confirmNone': 'Continuer sans clé',
  'record.checkDuplicates':
    'Contrôler les doublons d’enregistrements sur cette clé',
  'record.duplicates.included':
    'Les doublons d’enregistrements sont contrôlés sur la clé affichée.',
  'record.duplicates.no_key':
    'Les doublons d’enregistrements ne sont pas contrôlés : aucune clé d’identification n’est choisie.',
  'record.duplicates.key_incomplete':
    'Les doublons d’enregistrements ne sont pas contrôlés : la clé n’est pas complète tant que vous ne l’avez pas confirmée.',
  'record.duplicates.deselected':
    'Les doublons d’enregistrements ne sont pas contrôlés : vous avez désactivé ce contrôle.',
  'record.duplicates.not_in_preset':
    'Les doublons d’enregistrements ne sont pas contrôlés : le préréglage méthodologique n’inclut pas les contrôles de doublons.',
  'record.deselectedIdentifiers':
    'Vous avez désactivé la règle des identifiants pour {variables}. Cette décision est conservée pour leurs valeurs vides ; elle ne commande pas le contrôle des doublons sur la clé.',
  'record.warning.weight':
    '{variable} est une pondération. Une pondération identifie rarement un enregistrement.',
  'record.warning.missingCodes':
    '{variable} a des codes manquants déclarés. Si la déclaration des codes est sélectionnée, un enregistrement portant un tel code n’a pas de clé complète ; sinon le code compte comme une valeur.',
  'ruleForm.title': 'Vos règles de comparaison',
  'ruleForm.help':
    'Écrivez la condition d’une anomalie. Un enregistrement est signalé quand elle est vraie. Une règle ne fait que signaler : elle ne modifie ni ne supprime aucune valeur.',
  'ruleForm.none': 'Aucune règle de comparaison pour le moment.',
  'ruleForm.name': 'Nom de la règle',
  'ruleForm.condition': 'Un enregistrement est une anomalie quand',
  'ruleForm.reason': 'Motif de la règle',
  'ruleForm.examples':
    'Utilisez les noms de variables, ==, !=, <, <=, >, >=, and, or, not, missing( ). Exemples :',
  'ruleForm.runnable':
    'Cette condition peut être exécutée. Un enregistrement n’est pas évalué quand une valeur nécessaire à la condition manque.',
  'ruleForm.add': 'Ajouter la règle',
  'ruleForm.update': 'Enregistrer les modifications de la règle',
  'ruleForm.cancel': 'Abandonner la modification',
  'ruleForm.editRule': 'Modifier la règle {name}',
  'ruleForm.removeRule': 'Supprimer la règle {name}',
  'ruleForm.selected': 'Sélectionnée',
  'ruleForm.deselected': 'Non sélectionnée : elle n’est pas dans les scripts.',
  'ruleForm.notApplicable':
    'Non applicable : aucun enregistrement n’est contrôlé.',
  'ruleForm.notAccepted': 'Refusée comme contrôle.',
  'ruleForm.name_required': 'Donnez un nom à la règle.',
  'ruleForm.reason_required': 'Indiquez le motif de la règle.',
  'ruleForm.problem.unparsed':
    'Ce texte ne peut pas être exécuté comme contrôle. Écrivez des comparaisons de variables, de nombres ou de textes entre guillemets, reliées par and, or, not. L’arithmétique et les phrases ne sont pas comprises.',
  'ruleForm.problem.unknown_variable':
    'Aucune variable ne s’appelle « {variable} ». Les majuscules comptent.',
  'ruleForm.problem.type_mismatch':
    '« {variable} » ne peut pas être comparée ainsi. Comparez des nombres à des nombres et du texte à du texte entre guillemets ; seule l’égalité s’applique au texte ; les dates ne sont pas comparées.',
  'ruleForm.problem.declared_missing_code':
    'Ceci teste un code manquant déclaré de « {variable} ». Les valeurs manquantes ne sont pas évaluées ; utilisez missing({variable}) pour les tester.',
  'ruleForm.problem.unsafe_text':
    'Le texte entre guillemets comparé à « {variable} » contient des caractères qui ne peuvent pas être écrits sans risque dans un script.',
  'ruleForm.problem.variable_removed':
    'La variable « {variable} » a été supprimée après l’enregistrement de la règle. Modifiez la règle et enregistrez-la de nouveau.',
  'ruleForm.problem.name_not_writable':
    'Le nouveau nom de « {variable} » ne peut pas être écrit dans une condition. Renommez la variable ou modifiez la règle.',
  'coverage.reason.variable_removed':
    'La variable « {variable} » a été supprimée après l’enregistrement de la règle.',
  'coverage.reason.name_not_writable':
    'Le nouveau nom de « {variable} » ne peut pas être écrit dans une condition.',
  'coverage.duplicates.no_key':
    'Les doublons d’enregistrements ne sont pas contrôlés : aucune clé d’identification n’est choisie.',
  'coverage.duplicates.key_incomplete':
    'Les doublons d’enregistrements ne sont pas contrôlés : une variable de la clé a été supprimée et la clé n’est pas confirmée.',
  'coverage.duplicates.deselected':
    'Les doublons d’enregistrements ne sont pas contrôlés : vous avez désactivé ce contrôle.',
  'coverage.duplicates.not_in_preset':
    'Les doublons d’enregistrements ne sont pas contrôlés : le préréglage méthodologique n’inclut pas les contrôles de doublons.',
  'coverage.duplicates.no_step':
    'Les doublons d’enregistrements ne sont pas contrôlés : le plan n’a aucun contrôle des doublons.',
  'recordKey.rationale':
    'Chaque enregistrement doit être unique sur la clé d’identification. Les enregistrements qui partagent une clé sont signalés ; aucun n’est supprimé.',
  'summary.record': 'Unité d’enregistrement et clé d’identification',
  'summary.unit': 'Unité d’enregistrement',
  'summary.key': 'Clé d’identification',
  'summary.notChosen': 'Non choisi',
  'summary.keyLost': 'Incomplète : {variables} supprimée(s), sans confirmation',
  'summary.duplicateDecision.selected':
    'Contrôle des doublons sur la clé (décision : sélectionné)',
  'summary.duplicateDecision.deselected':
    'Contrôle des doublons sur la clé (décision : non sélectionné)',
  'summary.ownRules': 'Vos règles de comparaison',
  'summary.ownRulesNone': 'Aucune règle de comparaison n’a été saisie.',
  'summary.ruleCondition': 'Anomalie quand',
  'summary.ruleReason': 'Motif',
  'preview.duplicates.included':
    'Le contrôle des doublons sur la clé d’identification sera fait.',
  'preview.duplicates.not_in_preset':
    'Le contrôle des doublons sur la clé d’identification ne sera pas fait : ce préréglage ne l’inclut pas.',
  'preview.comparisonRules':
    'Vos règles de comparaison ne sont pas modifiées par le préréglage : {count}.',
  'replace.recordKey': 'La clé d’identification, à choisir de nouveau',
  'replace.comparisonRules':
    'Règles de comparaison que vous avez écrites : {count}',
  'change.lostKey': 'Variables de la clé supprimées',
  'change.lostKeyHelp':
    '{variables}. Les doublons ne sont pas contrôlés tant que vous n’avez pas confirmé la clé à l’étape Variables.',
  'change.rules': 'Vos règles de comparaison qui ne s’appliquent plus',
  'change.count.lostKey.one': '{count} variable de la clé supprimée',
  'change.count.lostKey.many': '{count} variables de la clé supprimées',
  'change.count.rules.one': '{count} règle de comparaison ne s’applique plus',
  'change.count.rules.many':
    '{count} règles de comparaison ne s’appliquent plus',
  'history.record_unit_changed': 'Unité d’enregistrement modifiée.',
  'history.record_key_changed': 'Clé d’identification modifiée : {key}.',
  'history.record_key_confirmed': 'Clé d’identification confirmée : {key}.',
  'history.duplicate_check_selected':
    'Contrôle des doublons sur la clé sélectionné.',
  'history.duplicate_check_deselected':
    'Contrôle des doublons sur la clé désélectionné.',
  'history.duplicate_check_cleared':
    'Contrôle des doublons sur la clé revenu au préréglage.',
  'history.consistency_rule_added': 'Règle de comparaison ajoutée : {rule}.',
  'history.consistency_rule_edited': 'Règle de comparaison modifiée : {rule}.',
  'history.consistency_rule_removed':
    'Règle de comparaison supprimée : {rule}.',
  'history.consistency_rule_selected':
    'Règle de comparaison sélectionnée : {rule}.',
  'history.consistency_rule_deselected':
    'Règle de comparaison désélectionnée : {rule}.',
}
