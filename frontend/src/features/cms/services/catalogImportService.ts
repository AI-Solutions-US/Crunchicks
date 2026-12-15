import { apiRequest } from "@/src/lib/api/client";
import type {
  CatalogImportRequest,
  CatalogImportResult,
} from "../types/catalogImport.types";

const IMPORT_PATH = "/api/v1/cms/catalog-imports";
const IMPORT_TIMEOUT_MS = 60_000;

function sendImport(request: CatalogImportRequest, dryRun: boolean) {
  return apiRequest<CatalogImportResult>(IMPORT_PATH, {
    method: "POST",
    body: { ...request, dryRun },
    timeoutMs: IMPORT_TIMEOUT_MS,
  });
}

/** Validates the files and reports what an import would change. Writes nothing. */
export function checkCatalogImport(request: CatalogImportRequest) {
  return sendImport(request, true);
}

export function applyCatalogImport(request: CatalogImportRequest) {
  return sendImport(request, false);
}

/**
 * Reads a CSV as text. Excel saves plain "CSV" in the Windows code page rather
 * than UTF-8, which would otherwise damage accented letters.
 */
export async function readCsvFile(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
