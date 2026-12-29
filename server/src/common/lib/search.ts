/**
 * An "or" filter that finds a text in any of the columns, or undefined when
 * there is nothing to search for.
 */
export function searchIn(columns: string[], search: string | undefined) {
  // The value is quoted, so only these characters could change the filter
  const text = search?.replace(/["\\%*]/g, '').trim();
  if (!text) return undefined;

  return columns.map((column) => `${column}.ilike."%${text}%"`).join(',');
}
