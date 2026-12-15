/** Wire types for `backend/app/features/catalog_import/schemas.py`. */

export type CatalogImportRequest = {
  restaurantsCsv?: string;
  menuCsv?: string;
  modifiersCsv?: string;
  removeMissingRestaurants: boolean;
};

export type CatalogImportIssue = {
  file: string;
  row: number | null;
  column: string | null;
  message: string;
};

export type CatalogImportResult = {
  valid: boolean;
  applied: boolean;
  releaseId: string | null;
  errorCount: number;
  errors: CatalogImportIssue[];
  warnings: CatalogImportIssue[];
  summary: {
    restaurantsAdded: string[];
    restaurantsUpdated: number;
    restaurantsRemoved: string[];
    categories: number;
    products: number;
    variants: number;
    prices: number;
    modifierOptions: number;
  };
};
