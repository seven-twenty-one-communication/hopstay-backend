import { apiRequest } from "./client";
import { AttractionItem, DestinationSummary } from "./marketplace";

export interface AutocompleteItem {
  id: string;
  kind: string;
  name: string;
  slug: string;
  subtitle: string;
  latitude: number;
  longitude: number;
}

export type { AttractionItem, DestinationSummary };

export function formatPaiseToInr(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
  })}`;
}

export const mobileLocationApi = {
  async autocomplete(query: string): Promise<AutocompleteItem[]> {
    const q = query.trim();
    if (!q) return [];
    try {
      return await apiRequest(
        `/locations/autocomplete?q=${encodeURIComponent(q)}&limit=8`
      );
    } catch {
      throw new Error("Could not search Hopstay destinations. Please try again.");
    }
  },
};
