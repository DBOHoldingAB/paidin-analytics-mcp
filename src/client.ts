/**
 * HTTP-klient mot Paidin Analytics reporting-API.
 *
 * Autentisering sker via X-Api-Key-header som kopplas mot en specifik site.
 * Generera en API-nyckel i portalen: /Portal/Sites/Settings?siteId=...
 *
 * Bas-URL är default analytics.paidin.se men kan överridas via
 * PAIDIN_ANALYTICS_BASE_URL för lokal utveckling eller on-prem.
 */

const DEFAULT_BASE_URL = "https://analytics.paidin.se";

export interface PaidinAnalyticsConfig {
  apiKey: string;
  baseUrl?: string;
}

export interface DateRange {
  from: string; // YYYY-MM-DD
  to: string;   // YYYY-MM-DD
}

export class PaidinAnalyticsClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(config: PaidinAnalyticsConfig) {
    if (!config.apiKey || config.apiKey.trim().length === 0) {
      throw new Error("PAIDIN_ANALYTICS_API_KEY saknas. Generera en nyckel i /Portal/Sites/Settings.");
    }
    this.apiKey = config.apiKey;
    this.baseUrl = (config.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
  }

  private async get<T>(path: string, query: Record<string, string | number | undefined>): Promise<T> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) {
        params.set(key, String(value));
      }
    }
    const url = `${this.baseUrl}${path}?${params.toString()}`;

    const res = await fetch(url, {
      method: "GET",
      headers: {
        "X-Api-Key": this.apiKey,
        "Accept": "application/json"
      }
    });

    if (!res.ok) {
      let errorText = res.statusText;
      try {
        const body = await res.json() as { error?: { message?: string } };
        errorText = body.error?.message || errorText;
      } catch {
        // ignore JSON parse-fel
      }
      throw new Error(`Paidin Analytics API ${res.status}: ${errorText}`);
    }

    return await res.json() as T;
  }

  // siteId läses från API-nyckeln serverside, men vi skickar med det ändå för tydlighet
  async getOverview(range: DateRange, siteId?: string) {
    return this.get<{
      siteId: string;
      from: string;
      to: string;
      timeZoneId: string;
      pageviews: number;
      uniqueClients: number;
    }>("/v1/reporting/overview", { siteId, from: range.from, to: range.to });
  }

  async getTopPages(range: DateRange, take = 20, siteId?: string) {
    return this.get<{
      items: Array<{ path: string; pageviews: number; uniqueClients: number }>;
    }>("/v1/reporting/pages", { siteId, from: range.from, to: range.to, take });
  }

  async getTopReferrers(range: DateRange, take = 20, siteId?: string) {
    return this.get<{
      items: Array<{ host: string; count: number }>;
    }>("/v1/reporting/referrers", { siteId, from: range.from, to: range.to, take });
  }

  async getTopCampaigns(range: DateRange, take = 20, siteId?: string) {
    return this.get<{
      items: Array<{ source?: string; medium?: string; campaign?: string; count: number }>;
    }>("/v1/reporting/campaigns", { siteId, from: range.from, to: range.to, take });
  }

  async getEventSummary(range: DateRange, take = 20, siteId?: string) {
    return this.get<{
      items: Array<{ name: string; count: number; uniqueClients: number }>;
    }>("/v1/reporting/events", { siteId, from: range.from, to: range.to, take });
  }

  async getTopOutboundClicks(range: DateRange, take = 20, siteId?: string) {
    return this.get<{
      totalClicks: number;
      items: Array<{
        domain: string;
        clicks: number;
        uniqueClickers: number;
        sampleUrl?: string;
        sampleText?: string;
      }>;
    }>("/v1/reporting/outbound-clicks", { siteId, from: range.from, to: range.to, take });
  }

  async getEngagement(range: DateRange, siteId?: string) {
    return this.get<{
      totalSessions: number;
      bouncedSessions: number;
      bounceRatePercent: number;
      avgTimeOnPageSeconds: number;
    }>("/v1/reporting/engagement", { siteId, from: range.from, to: range.to });
  }
}
