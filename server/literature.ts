export interface OpenAlexWork {
  id: string;
  title: string;
  publication_year: number | null;
  doi: string | null;
  landing_page_url: string | null;
  authorships: Array<{
    author: {
      id: string;
      display_name: string;
    };
    institutions?: Array<{
      display_name: string;
    }>;
  }>;
  primary_location?: {
    source?: {
      display_name: string;
      issn_l?: string;
    };
  };
  cited_by_count: number;
  abstract: string;
}

/**
 * Reconstruct text from OpenAlex's abstract_inverted_index
 */
function reconstructAbstract(invertedIndex: Record<string, number[]> | null | undefined): string {
  if (!invertedIndex || Object.keys(invertedIndex).length === 0) {
    return 'No abstract provided in OpenAlex record.';
  }

  const wordPositionPairs: Array<{ word: string; pos: number }> = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    for (const pos of positions) {
      wordPositionPairs.push({ word, pos });
    }
  }

  wordPositionPairs.sort((a, b) => a.pos - b.pos);
  return wordPositionPairs.map((pair) => pair.word).join(' ');
}

/**
 * Query OpenAlex public API for scholarly works matching search query
 */
export async function searchOpenAlexLiterature(query: string, limit = 5): Promise<OpenAlexWork[]> {
  try {
    const encodedQuery = encodeURIComponent(query.trim());
    const url = `https://api.openalex.org/works?search=${encodedQuery}&per-page=${limit}&sort=relevance_score:desc`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    const res = await fetch(url, {
      headers: {
        'User-Agent': 'ScholarFlow-Research-AI/1.0 (mailto:scholarflow-academic@example.org)',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      console.warn(`OpenAlex returned HTTP status ${res.status}`);
      return [];
    }

    const data = await res.json();
    if (!data.results || !Array.isArray(data.results)) {
      return [];
    }

    return data.results.map((item: any) => ({
      id: item.id || '',
      title: item.title || 'Untitled Work',
      publication_year: item.publication_year || null,
      doi: item.doi || null,
      landing_page_url: item.doi || item.primary_location?.landing_page_url || item.id,
      authorships: (item.authorships || []).slice(0, 5).map((a: any) => ({
        author: {
          id: a.author?.id || '',
          display_name: a.author?.display_name || 'Anonymous Researcher',
        },
        institutions: (a.institutions || []).map((inst: any) => ({
          display_name: inst.display_name,
        })),
      })),
      primary_location: {
        source: {
          display_name: item.primary_location?.source?.display_name || item.host_venue?.name || 'Academic Venue',
          issn_l: item.primary_location?.source?.issn_l,
        },
      },
      cited_by_count: item.cited_by_count || 0,
      abstract: reconstructAbstract(item.abstract_inverted_index),
    }));
  } catch (error) {
    console.error('Error fetching literature from OpenAlex:', error);
    return [];
  }
}
