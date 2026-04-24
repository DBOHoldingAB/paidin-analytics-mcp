#!/usr/bin/env node
/**
 * Paidin Analytics MCP Server
 *
 * Exponerar Paidin Analytics reporting-API till AI-verktyg (Claude Code, ChatGPT,
 * Cursor och andra) via Model Context Protocol.
 *
 * Konfiguration via miljövariabler:
 *   PAIDIN_ANALYTICS_API_KEY   (obligatorisk) - site-specifik API-nyckel
 *   PAIDIN_ANALYTICS_BASE_URL  (valfri)       - default https://analytics.paidin.se
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { PaidinAnalyticsClient } from "./client.js";

const apiKey = process.env.PAIDIN_ANALYTICS_API_KEY;
if (!apiKey) {
  console.error("[paidin-analytics-mcp] PAIDIN_ANALYTICS_API_KEY saknas i miljön. Generera en nyckel i /Portal/Sites/Settings och sätt den som miljövariabel.");
  process.exit(1);
}

const client = new PaidinAnalyticsClient({
  apiKey,
  baseUrl: process.env.PAIDIN_ANALYTICS_BASE_URL
});

// Zod-scheman för validering av tool-argument
const DateRangeSchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Datum måste vara YYYY-MM-DD"),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Datum måste vara YYYY-MM-DD")
});

const TakeSchema = z.object({
  take: z.number().int().min(1).max(100).optional().default(20)
});

const tools = [
  {
    name: "get_overview",
    description: "Hämtar översikt över webbtrafik (pageviews och unika besökare) för en vald period.",
    inputSchema: {
      type: "object",
      properties: {
        from: { type: "string", description: "Startdatum YYYY-MM-DD i sitens tidszon" },
        to: { type: "string", description: "Slutdatum YYYY-MM-DD (inklusive) i sitens tidszon" }
      },
      required: ["from", "to"]
    }
  },
  {
    name: "get_top_pages",
    description: "Listar de mest besökta sidorna (path och pageviews) för perioden, sorterat fallande.",
    inputSchema: {
      type: "object",
      properties: {
        from: { type: "string" },
        to: { type: "string" },
        take: { type: "number", description: "Max antal rader (1-100). Default 20.", default: 20 }
      },
      required: ["from", "to"]
    }
  },
  {
    name: "get_top_referrers",
    description: "Listar de vanligaste referrer-domänerna (varifrån besökare kommer).",
    inputSchema: {
      type: "object",
      properties: {
        from: { type: "string" },
        to: { type: "string" },
        take: { type: "number", default: 20 }
      },
      required: ["from", "to"]
    }
  },
  {
    name: "get_top_campaigns",
    description: "Listar UTM-kampanjer (source, medium, campaign) och deras trafik.",
    inputSchema: {
      type: "object",
      properties: {
        from: { type: "string" },
        to: { type: "string" },
        take: { type: "number", default: 20 }
      },
      required: ["from", "to"]
    }
  },
  {
    name: "get_event_summary",
    description: "Listar custom events och hur många gånger de skickats under perioden.",
    inputSchema: {
      type: "object",
      properties: {
        from: { type: "string" },
        to: { type: "string" },
        take: { type: "number", default: 20 }
      },
      required: ["from", "to"]
    }
  },
  {
    name: "get_top_outbound_clicks",
    description: "Listar de vanligaste externa länkarna besökarna klickar på (outbound clicks). Inkluderar totalsumma, destinations-domäner, exempel på länktext och unika klickare.",
    inputSchema: {
      type: "object",
      properties: {
        from: { type: "string" },
        to: { type: "string" },
        take: { type: "number", default: 20 }
      },
      required: ["from", "to"]
    }
  },
  {
    name: "get_engagement",
    description: "Hämtar engagemangsmått: antal sessioner, bouncade sessioner, bounce-rate (procent) och genomsnittlig tid på sida (sekunder).",
    inputSchema: {
      type: "object",
      properties: {
        from: { type: "string" },
        to: { type: "string" }
      },
      required: ["from", "to"]
    }
  }
];

const server = new Server(
  {
    name: "paidin-analytics-mcp",
    version: "0.1.0"
  },
  {
    capabilities: {
      tools: {}
    }
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    const range = DateRangeSchema.parse(args);
    const takeParsed = TakeSchema.safeParse(args);
    const take = takeParsed.success ? takeParsed.data.take : 20;

    let result: unknown;
    switch (name) {
      case "get_overview":
        result = await client.getOverview(range);
        break;
      case "get_top_pages":
        result = await client.getTopPages(range, take);
        break;
      case "get_top_referrers":
        result = await client.getTopReferrers(range, take);
        break;
      case "get_top_campaigns":
        result = await client.getTopCampaigns(range, take);
        break;
      case "get_event_summary":
        result = await client.getEventSummary(range, take);
        break;
      case "get_top_outbound_clicks":
        result = await client.getTopOutboundClicks(range, take);
        break;
      case "get_engagement":
        result = await client.getEngagement(range);
        break;
      default:
        throw new Error(`Okänt verktyg: ${name}`);
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      content: [
        {
          type: "text",
          text: `Fel vid anrop till ${name}: ${message}`
        }
      ],
      isError: true
    };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("[paidin-analytics-mcp] Server startad. Lyssnar på stdio.");
