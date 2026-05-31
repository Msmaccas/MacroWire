# MacroWire – Product definition

## Broad field

Financial technology and macro‑market intelligence.  MacroWire sits at the intersection of macroeconomic analysis, cross‑asset portfolio management, and agentic software engineering.  It synthesises economic data, financial market signals, and user portfolios into actionable insights.

## Subfield

Cross‑asset macro intelligence platforms.  While traditional terminals provide data and charting, MacroWire focuses on how **macro surprises** propagate through rates, FX, sectors, commodities, factor baskets and individual equities.

## Specialised niche

Structured **macro transmission mapping** and scorecarding.  Existing platforms produce pre‑market briefings or list correlations but rarely maintain a ledger of when an expected macro impact materialises, lags, misfires or reverses.  MacroWire targets this gap by modelling transmissions as a dynamic graph and continuously updating the strength and direction of each link.

## Job‑to‑be‑done

Help professional traders and portfolio managers **think faster and more honestly** about how macro events should influence their positions.  MacroWire answers:

* What macro surprise just occurred (e.g., inflation shock, central‑bank surprise, oil supply disruption)?
* What is the expected transmission across rates, FX, sectors, commodities, factor baskets and my watchlist names?
* Which nodes are actually reacting and which are ignoring or contradicting the shock?
* Where is relative opportunity if the transmission completes or fails?

## Core promise

Deliver a **private macro‑to‑equity cockpit** that ingests calendars, realised data, expectations and market proxies; builds a graph connecting macro nodes to market nodes; uses specialised agents to interpret events; and produces a **morning note** and **live dashboard** highlighting active transmissions, broken links and lagged effects.  The platform continuously updates a scorecard so users can verify whether the market’s reaction aligns with theory and where mispricings may arise.

## Target user

* **Macro and cross‑asset portfolio managers** who need to understand how economic surprises ripple through their portfolios.
* **Equity sector specialists** seeking to contextualise their watchlists within macro narratives.
* **Quant strategists and researchers** building systematic strategies around macro signals and factor baskets.

## Maturity target

The first release should be a working **minimum viable product** that can run continuously in the background, ingest fixture macro events and market proxies, maintain a graph of transmissions, and generate a morning note summarising the strongest live paths and suspicious broken ones.  Subsequent releases will add real data ingestion, UI polish, and advanced analytics.

## Why this should exist

The modern macro environment is characterised by **data overload, policy divergence, volatility regime shifts and geopolitical uncertainty**【920779339313485†L49-L69】.  Traditional research desks struggle to synthesise these signals and to track whether expected cross‑asset reactions happen in real time.  Existing tools either provide static briefings【838843615341976†L15-L29】, narrative sentiment【676530586301860†L116-L167】 or multi‑agent trading frameworks that ignore macro calendars【738418791327085†L31-L57】.  There is no open, extensible platform that both **models transmission chains** and **scores their success or failure**.  MacroWire addresses this by combining dynamic graph modelling with a multi‑agent pipeline tailored to macro events.

## First demo goals

The first demo must prove:

1. **Continuous ingestion** – The system can ingest a simulated macro calendar and realised data releases with expectations, along with simplified market proxies (rates, FX indices, sector returns, commodity prices).
2. **Graph model** – Macro nodes (e.g., “CPI surprise”, “oil shock”) and market nodes (sectors, factor baskets, tickers) are created with edges encoding expected transmission direction and strength.
3. **Multi‑agent interpretation** – Agents parse events, adjust expected paths, compare realised moves against expectations and flag anomalies.
4. **Scorecard update** – For each edge, the system tracks whether the transmission occurred (e.g., “strong”, “weak”, “delayed”, “broken”) based on observed market moves.
5. **Morning note** – A report generator summarises the most active shocks, the strongest transmission paths and the most suspicious broken links, providing a narrative accessible to traders without overclaiming causality.

Meeting these goals will show that MacroWire can transform noisy macro releases into a structured propagation map and help users test their macro intuition against reality.
