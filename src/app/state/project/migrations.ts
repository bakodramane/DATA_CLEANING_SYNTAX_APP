// One step per older schema version, applied in turn before validation.
export type ProjectDocument = Record<string, unknown>

/** Keyed by the version a step reads; it returns the next version. */
export type Migrations = Record<
  number,
  (document: ProjectDocument) => ProjectDocument
>

export const PROJECT_SCHEMA_VERSION = 2

export const PROJECT_MIGRATIONS: Migrations = {
  // Version 2 adds the record unit, the key and the analyst's comparison rules.
  // No key is guessed.
  1: (document) => ({
    ...document,
    record: { unitName: '', key: [], lostKey: [] },
    consistencyRules: [],
    nextRuleNumber: 1,
  }),
}

export function migrateProject(
  document: ProjectDocument,
  from: number,
  migrations: Migrations,
): ProjectDocument | undefined {
  let current = document

  for (let version = from; version < PROJECT_SCHEMA_VERSION; version += 1) {
    const step = migrations[version]

    if (!step) {
      return undefined
    }

    current = { ...step(current), schemaVersion: version + 1 }
  }

  return current
}
