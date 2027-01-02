// One step per older schema version, applied in turn before validation.
export type ProjectDocument = Record<string, unknown>

/** Keyed by the version a step reads; it returns the next version. */
export type Migrations = Record<
  number,
  (document: ProjectDocument) => ProjectDocument
>

export const PROJECT_SCHEMA_VERSION = 1

// Version 1 is the first: there is nothing to migrate from yet.
export const PROJECT_MIGRATIONS: Migrations = {}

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
