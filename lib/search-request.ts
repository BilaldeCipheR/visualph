const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
export const MAX_PRODUCT_SEARCH_LENGTH = 100;
export const MIN_PRODUCT_SEARCH_LENGTH = 2;

type ProductSearchRequestResult =
  | { ok: true; query: string; selectedDate: string }
  | { ok: false; error: string };

function isValidDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value);

  if (!match) {
    return false;
  }

  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toISOString().slice(0, 10) === value;
}

export function parseProductSearchRequest(
  queryValue: string | null,
  dateValue: string | null
): ProductSearchRequestResult {
  const query = queryValue?.trim() ?? "";

  if (query.length < MIN_PRODUCT_SEARCH_LENGTH) {
    return { ok: false, error: "Search query must be at least 2 characters." };
  }

  if (query.length > MAX_PRODUCT_SEARCH_LENGTH) {
    return {
      ok: false,
      error: `Search query must be ${MAX_PRODUCT_SEARCH_LENGTH} characters or fewer.`
    };
  }

  if (!dateValue || !isValidDate(dateValue)) {
    return { ok: false, error: "A valid date in YYYY-MM-DD format is required." };
  }

  return { ok: true, query, selectedDate: dateValue };
}
