import { notFound } from "next/navigation";
import { listSuggestions } from "../sharedChoices";
import { choiceListsPath } from "../services/sharedChoicesService";
import { requireStaff, staffRequest } from "../services/staffSession.server";
import type { ChoiceList } from "../types/sharedChoices.types";
import { loadCatalog, NoMenu } from "./CmsProducts";
import { SharedChoices } from "./SharedChoices";

/** Lists of sauces, sides, and drinks that many products use. */
export async function CmsSharedChoices() {
  const staff = await requireStaff();
  if (staff.role !== "admin") notFound();
  const [catalog, lists] = await Promise.all([
    loadCatalog(),
    staffRequest<{ items: ChoiceList[] }>(choiceListsPath),
  ]);
  if (!catalog) return <NoMenu />;

  return (
    <SharedChoices
      releaseId={catalog.releaseId}
      lists={lists.items}
      suggestions={listSuggestions(catalog.products, lists.items.map((list) => list.name))}
    />
  );
}
