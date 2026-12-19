const DEFAULT_TRANSFORM = (s: string): string => s.replace(/_/g, " ");

export function renderStatusLabel(
  value: string | null | undefined,
  transform: (s: string) => string = DEFAULT_TRANSFORM,
): string {
  if (value === null || value === undefined) return "—";
  return transform(value);
}