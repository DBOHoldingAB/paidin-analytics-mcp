# Paidin Analytics MCP Server

**MCP-server för [Paidin Analytics](https://analytics.paidin.se).** Exponerar din webbtrafik, annonsdata och AI-insikter till Claude Code, ChatGPT, Cursor och andra AI-verktyg via [Model Context Protocol](https://modelcontextprotocol.io).

Koppla din AI-agent direkt mot din Paidin Analytics-data. Fråga "vilka är mina topp-sidor senaste veckan" eller "visa hur outbound-klicken utvecklats" i naturligt språk och få strukturerade svar tillbaka.

## Snabbstart

### 1. Generera en API-nyckel

Logga in i [Paidin Analytics](https://analytics.paidin.se/Portal) och gå till `Sites → Settings` för din site. Klicka "Generera API-nyckel". Kopiera nyckeln (visas bara en gång).

### 2. Konfigurera Claude Code

Lägg till i din `~/.claude/mcp.json` (eller per projekt i `.mcp.json`):

```json
{
  "mcpServers": {
    "paidin-analytics": {
      "command": "npx",
      "args": ["-y", "paidin-analytics-mcp"],
      "env": {
        "PAIDIN_ANALYTICS_API_KEY": "din-api-nyckel-här"
      }
    }
  }
}
```

Starta om Claude Code. Servern laddas automatiskt och verktygen blir tillgängliga.

### 3. Andra AI-agenter

MCP är plattformsoberoende. Samma server fungerar med ChatGPT Projects, Cursor, Continue.dev och andra verktyg som stödjer MCP. Se respektive klients dokumentation för konfigurationssyntax.

## Tillgängliga verktyg

| Verktyg | Vad det gör |
|---------|-------------|
| `get_overview` | Pageviews och unika besökare för period |
| `get_top_pages` | Mest besökta sidor |
| `get_top_referrers` | Varifrån trafiken kommer |
| `get_top_campaigns` | UTM-kampanjer och deras trafik |
| `get_event_summary` | Custom events (signup, CTA-klick etc.) |
| `get_top_outbound_clicks` | Mest klickade externa länkar |
| `get_engagement` | Bounce-rate och tid på sida |

Alla verktyg tar `from` och `to` som YYYY-MM-DD i sitens tidszon. Listverktyg tar ett valfritt `take` (1-100, default 20).

## Exempel på interaktion

```
Du:    Vilka sidor på min site har flest pageviews denna månad?
Claude: [kör get_top_pages med period aktuell månad]
       Här är de fem mest besökta sidorna:
       1. /blogg/starta-som-hantverkare (8 452 pageviews)
       2. /priser (3 210)
       3. / (2 899)
       ...
```

```
Du:    Jämför outbound-klicken förra veckan mot veckan innan.
Claude: [kör get_top_outbound_clicks för båda perioder]
       Förra veckan: 142 outbound-klick mot 98 veckan innan, en ökning
       med 45 procent. Topp-destinationerna var github.com och
       linkedin.com...
```

## Konfiguration

| Miljövariabel | Syfte |
|---------------|-------|
| `PAIDIN_ANALYTICS_API_KEY` | **Obligatorisk.** Site-specifik API-nyckel från Paidin Analytics Portal |
| `PAIDIN_ANALYTICS_BASE_URL` | Valfri. Default `https://analytics.paidin.se`. Används för lokal utveckling eller on-prem-installationer |

## Krav

1. Node.js 18.17 eller nyare
2. En aktiv Paidin Analytics-site (Free-plan fungerar för pageviews, Pro och uppåt för ads-data)
3. En AI-klient med MCP-stöd (Claude Code, Cursor, Continue.dev, ChatGPT Projects m.fl.)

## Installation utan npx

```bash
npm install -g paidin-analytics-mcp
paidin-analytics-mcp
```

Eller klona och bygg själv:

```bash
git clone https://github.com/DBOHoldingAB/paidin-analytics-mcp.git
cd paidin-analytics-mcp
npm install
npm run build
node dist/index.js
```

## Felsökning

### Servern startar inte

1. Kontrollera att `PAIDIN_ANALYTICS_API_KEY` är satt i miljön.
2. Kör `npx paidin-analytics-mcp` direkt i terminalen och kolla felmeddelandet.

### "API returnerade 401"

1. API-nyckeln är ogiltig eller för gammal. Generera en ny i portalen.
2. Nyckeln är bunden till en specifik site. Om du genererade nyckeln för fel site fungerar den inte.

### Datum-fel

1. Datumformat måste vara YYYY-MM-DD.
2. `from` får inte vara efter `to`.
3. Datumen tolkas i sitens tidszon, inte UTC.

## Relaterat

1. [Paidin Analytics](https://analytics.paidin.se) — huvudprodukten
2. [Paidin Analytics Marketing Skills](https://github.com/DBOHoldingAB/paidin-analytics-marketing-skills) — öppna Claude Code-skills för marknadsföring
3. [Model Context Protocol](https://modelcontextprotocol.io) — specifikationen

## Licens

MIT. Se [LICENSE](LICENSE).

## Support

Issues: [github.com/DBOHoldingAB/paidin-analytics-mcp/issues](https://github.com/DBOHoldingAB/paidin-analytics-mcp/issues)
Kontakt: daniel@paidin.se
