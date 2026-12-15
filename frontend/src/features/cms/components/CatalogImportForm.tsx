"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { isApiError } from "@/src/lib/api/errors";
import {
  applyCatalogImport,
  checkCatalogImport,
  readCsvFile,
} from "../services/catalogImportService";
import type {
  CatalogImportIssue,
  CatalogImportRequest,
  CatalogImportResult,
} from "../types/catalogImport.types";

const MAX_FILE_BYTES = 1_500_000;

const fileInputs = [
  {
    name: "restaurants",
    label: "Restaurants",
    help: "Adds new restaurants and updates existing ones by ID.",
    template: "/templates/restaurants.csv",
  },
  {
    name: "menu",
    label: "Menu and prices",
    help: "The complete menu. It replaces the current one in every restaurant.",
    template: "/templates/menu.csv",
  },
  {
    name: "modifiers",
    label: "Product options",
    help: "Sauces, sides, and other choices. Needs the menu file.",
    template: "/templates/options.csv",
  },
] as const;

type FileName = (typeof fileInputs)[number]["name"];

function fileLabel(name: string) {
  return fileInputs.find((input) => input.name === name)?.label ?? name;
}

function errorText(cause: unknown, applying: boolean): string {
  if (isApiError(cause)) {
    if (cause.status === 401) return "Your session has ended. Sign in again.";
    if (cause.status === 403) return "Only administrators can import data.";
    if (cause.status === 422) {
      return cause.details[0]?.message ?? cause.message;
    }
  }
  return applying
    ? "The import was not confirmed. Look at Products before trying again."
    : "Unable to check the files. Please try again.";
}

function IssueList({
  title,
  issues,
  total,
  tone,
}: {
  title: string;
  issues: CatalogImportIssue[];
  total: number;
  tone: string;
}) {
  if (issues.length === 0) return null;
  return (
    <div className="mt-5">
      <h3 className={`text-sm font-bold ${tone}`}>{title}</h3>
      <ul className="mt-2 max-h-80 space-y-2 overflow-y-auto text-sm text-primary">
        {issues.map((issue, index) => (
          <li key={index}>
            <span className="font-bold">
              {fileLabel(issue.file)}
              {issue.row ? `, row ${issue.row}` : ""}
              {issue.column ? `, ${issue.column}` : ""}:
            </span>{" "}
            {issue.message}
          </li>
        ))}
      </ul>
      {total > issues.length ? (
        <p className="mt-2 text-sm text-secondary">
          Showing the first {issues.length} of {total}.
        </p>
      ) : null}
    </div>
  );
}

function Report({ result }: { result: CatalogImportResult }) {
  const { summary } = result;
  const lines = [
    summary.restaurantsAdded.length > 0 &&
      `Restaurants added: ${summary.restaurantsAdded.join(", ")}`,
    summary.restaurantsUpdated > 0 &&
      `Restaurants updated: ${summary.restaurantsUpdated}`,
    summary.restaurantsRemoved.length > 0 &&
      `Restaurants removed: ${summary.restaurantsRemoved.join(", ")}`,
    summary.products > 0 &&
      `Menu: ${summary.categories} categories, ${summary.products} products, ${summary.variants} variants, ${summary.prices} restaurant prices, ${summary.modifierOptions} options`,
  ].filter((line): line is string => Boolean(line));

  return (
    <>
      <h2 className="text-xl font-bold text-primary">
        {result.applied
          ? "Import complete"
          : result.valid
            ? "Ready to import"
            : `${result.errorCount} ${result.errorCount === 1 ? "problem" : "problems"} to fix`}
      </h2>
      {result.applied ? (
        <p className="mt-2 text-sm text-secondary">The storefront now shows this data.</p>
      ) : (
        <p className="mt-2 text-sm text-secondary">Nothing has been changed yet.</p>
      )}
      {result.valid ? (
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-primary">
          {lines.map((line) => <li key={line}>{line}</li>)}
        </ul>
      ) : null}
      <IssueList title="Problems" issues={result.errors} total={result.errorCount} tone="text-error" />
      <IssueList title="Please note" issues={result.warnings} total={result.warnings.length} tone="text-primary" />
    </>
  );
}

export function CatalogImportForm() {
  const [files, setFiles] = useState<Partial<Record<FileName, File>>>({});
  const [removeMissing, setRemoveMissing] = useState(false);
  // The exact content that was checked, so the import cannot send anything else.
  const [checked, setChecked] = useState<CatalogImportRequest | null>(null);
  const [result, setResult] = useState<CatalogImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"check" | "import" | null>(null);

  function resetReport() {
    setChecked(null);
    setResult(null);
    setError(null);
  }

  function handleFile(name: FileName, event: ChangeEvent<HTMLInputElement>) {
    setFiles((current) => ({ ...current, [name]: event.target.files?.[0] }));
    if (name === "restaurants") setRemoveMissing(false);
    resetReport();
  }

  async function run(request: CatalogImportRequest, applying: boolean) {
    setError(null);
    setPending(applying ? "import" : "check");
    try {
      const response = await (applying ? applyCatalogImport : checkCatalogImport)(request);
      setResult(response);
      setChecked(response.valid && !response.applied ? request : null);
    } catch (cause) {
      setError(errorText(cause, applying));
      setChecked(null);
    } finally {
      setPending(null);
    }
  }

  async function handleCheck(event: FormEvent) {
    event.preventDefault();
    resetReport();
    if (!files.restaurants && !files.menu) {
      setError("Choose a restaurants file, a menu file, or both.");
      return;
    }
    if (files.modifiers && !files.menu) {
      setError("The product options file needs the menu file.");
      return;
    }
    const tooLarge = fileInputs.find(({ name }) => (files[name]?.size ?? 0) > MAX_FILE_BYTES);
    if (tooLarge) {
      setError(`The ${tooLarge.label.toLowerCase()} file is larger than 1.5 MB.`);
      return;
    }

    let request: CatalogImportRequest;
    try {
      request = {
        restaurantsCsv: files.restaurants && (await readCsvFile(files.restaurants)),
        menuCsv: files.menu && (await readCsvFile(files.menu)),
        modifiersCsv: files.modifiers && (await readCsvFile(files.modifiers)),
        removeMissingRestaurants: removeMissing,
      };
    } catch {
      setError("A file changed after you chose it. Choose it again.");
      return;
    }
    await run(request, false);
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h2 className="text-xl font-bold text-primary">Import from CSV</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary">
          Files are checked first. Nothing changes until you confirm the import.
        </p>
        <form onSubmit={handleCheck} className="mt-6 space-y-6">
          <fieldset disabled={pending !== null} className="space-y-6">
            {fileInputs.map((input) => (
              <div key={input.name}>
                <label htmlFor={`import-${input.name}`} className="block text-sm font-bold text-primary">
                  {input.label}
                </label>
                <p id={`import-${input.name}-help`} className="mt-1 text-sm text-secondary">
                  {input.help}{" "}
                  <a href={input.template} download className="font-bold text-brand hover:underline">
                    Download example
                  </a>
                </p>
                <input
                  id={`import-${input.name}`}
                  type="file"
                  accept=".csv,text/csv"
                  aria-describedby={`import-${input.name}-help`}
                  onChange={(event) => handleFile(input.name, event)}
                  className="mt-2 block w-full text-sm text-primary file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-full file:border file:border-border file:bg-white file:px-5 file:text-sm file:font-bold file:text-primary"
                />
              </div>
            ))}
            {files.restaurants ? (
              <label className="flex items-start gap-3 text-sm text-primary">
                <input
                  type="checkbox"
                  checked={removeMissing}
                  onChange={(event) => {
                    setRemoveMissing(event.target.checked);
                    resetReport();
                  }}
                  className="mt-0.5 h-4 w-4"
                />
                Remove restaurants that are not in the restaurants file
              </label>
            ) : null}
          </fieldset>
          <Button type="submit" variant={checked ? "secondary" : "primary"} disabled={pending !== null}>
            {pending === "check" ? "Checking…" : "Check files"}
          </Button>
        </form>
      </Card>

      <div aria-live="polite">
        {error ? (
          <Card className="p-6"><p role="alert" className="text-sm text-error">{error}</p></Card>
        ) : null}
        {result && !error ? (
          <Card className="p-6">
            <Report result={result} />
            {checked ? (
              <Button className="mt-6" disabled={pending !== null} onClick={() => run(checked, true)}>
                {pending === "import" ? "Importing…" : "Import now"}
              </Button>
            ) : null}
          </Card>
        ) : null}
      </div>
    </div>
  );
}
