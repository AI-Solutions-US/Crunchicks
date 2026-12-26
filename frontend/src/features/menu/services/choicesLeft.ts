/** What a customer still has to choose, or still may, in a question with several answers. */
export function choicesLeftText(chosen: number, min: number, max: number): string {
  if (chosen < min) return `${min - chosen} more to choose`;
  return chosen < max ? `${chosen} chosen, ${max - chosen} left` : `All ${max} chosen`;
}
