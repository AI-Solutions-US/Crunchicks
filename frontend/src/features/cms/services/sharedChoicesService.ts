import { apiRequest } from "@/src/lib/api/client";
import type { ChoiceList, ChoiceListInput } from "../types/sharedChoices.types";

/** Admin-only lists of choices that many products share. */

export const choiceListsPath = "/api/v1/cms/choice-lists";

function choiceListPath(id: string) {
  return `${choiceListsPath}/${encodeURIComponent(id)}`;
}

/** `useWhereSame` also puts every question that offers exactly these choices on the list. */
export function addChoiceList(
  input: ChoiceListInput & { releaseId: string; useWhereSame: boolean },
): Promise<ChoiceList> {
  return apiRequest(choiceListsPath, { method: "POST", body: input });
}

export function saveChoiceList({ id, updatedAt }: ChoiceList, input: ChoiceListInput): Promise<ChoiceList> {
  return apiRequest(choiceListPath(id), { method: "PUT", body: { ...input, updatedAt } });
}

export function removeChoiceList({ id, updatedAt }: ChoiceList): Promise<void> {
  return apiRequest(choiceListPath(id), { method: "DELETE", query: { updatedAt } });
}
