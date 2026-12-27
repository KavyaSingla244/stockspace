import Login from './Login';
import { useIsMobile } from '../components/landing/hooks';
import { Reveal } from '../components/landing/Reveal';
import { StockMockup, AnalyticsStockMockup, AnalyticsValueMockup, ActivityLogMockup, DashboardValueMockup, AIForecastMockup, TeamMockup } from '../components/landing/Mockups';
import { FullBleed, Feature, StatsBar, HowItWorks, CTABanner, Footer } from '../components/landing/Sections';

/* ══ MAIN ══ */
export default function LandingPage() {
  const isMobile = useIsMobile();

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=JetBrains+Mono:wght@400;600;700&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html { scroll-behavior: smooth; }
        body { -webkit-text-size-adjust: 100%; background: #f8fafc; overflow-x: hidden; }
      `}</style>

      {/* Hero */}
      <section id="login"><Login /></section>

      {/* Stats bar — immediately after hero */}
      <Reveal><StatsBar isMobile={isMobile} /></Reveal>

      <div style={{ position: 'relative', overflow: 'hidden' }}>

        {/* Feature 1 — Stock Management */}
        <Reveal>
          <FullBleed id="features" bg="linear-gradient(180deg, #f0f7ff 0%, #e8f0fe 100%)">
            <Feature
              tag="Stock Management" tagColor="#2563eb" tagBg="rgba(37,99,235,0.08)" tagBorder="rgba(37,99,235,0.2)"
              title="Every transaction, perfectly tracked."
              desc="Restock from suppliers, log sales, write-offs, returns, and adjustments — all in one unified view with colour-coded alerts."
              bullets={[
                'Five transaction types: Restock, Sale, Write-off, Return, Adjustment',
                'Instant low-stock warnings with red row highlights and badges',
                'Filter by product group — find anything in seconds',
                'Bulk Excel import & export for fast onboarding',
              ]}
              bulletColor="#2563eb"
              mockup={<StockMockup />}
              reverse={false} isMobile={isMobile}
            />
          </FullBleed>
        </Reveal>

        {/* Feature 2 — AI-Powered Intelligence (NEW) */}
        <Reveal delay={60}>
          <FullBleed id="ai" bg="linear-gradient(180deg, #eef2ff 0%, #e0e7ff 100%)">
            <Feature
              tag="AI-Powered" tagColor="#6366f1" tagBg="rgba(99,102,241,0.08)" tagBorder="rgba(99,102,241,0.2)"
              title="Let Gemini watch your stock for you."
              desc="StockSpace now ships with built-in AI — a demand forecast engine that predicts stockouts before they happen, and a natural-language search that turns plain English into instant activity log queries."
              bullets={[
                'Demand Forecast predicts days-until-stockout per product, with confidence scores',
                'Smart reorder suggestions — exact quantities, not guesswork',
                'AI Search on the Activity Log: ask "who sold the most last week" in plain English',
                'Forecasts cache for 24h and refresh on demand — fast, not flaky',
              ]}
              bulletColor="#6366f1"
              mockup={<AIForecastMockup />}
              reverse={true} isMobile={isMobile}
            />
          </FullBleed>
        </Reveal>

        {/* Feature 3 — Dashboard (dedicated page, multiple highlights) */}
        <Reveal delay={60}>
          <FullBleed id="dashboard" bg="linear-gradient(180deg, #f5f3ff 0%, #ede9fe 100%)">
            <div style={{ textAlign: 'center', marginBottom: isMobile ? '40px' : '64px' }}>
              <p style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#8b5cf6', marginBottom: '10px' }}>Your command center</p>
              <h2 style={{
                fontFamily: "'Syne',sans-serif",
                fontSize: isMobile ? '28px' : '42px',
                fontWeight: 800, color: '#0f172a', letterSpacing: '-0.025em', lineHeight: 1.15, marginBottom: '14px',
              }}>One dashboard. Everything that matters.</h2>
              <p style={{ fontSize: '16px', color: '#475569', maxWidth: '600px', margin: '0 auto', lineHeight: 1.7 }}>
                The moment you log in, you see exactly where your capital sits, how sales are trending, and which products need attention — no digging required.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '56px' : '88px' }}>
              <Feature
                tag="Inventory Value" tagColor="#8b5cf6" tagBg="rgba(139,92,246,0.08)" tagBorder="rgba(139,92,246,0.2)"
                title="Your capital, broken down at a glance."
                desc="A live Inventory Value card shows exactly where your money is tied up — toggle between a by-group breakdown and a top-items view, right on the dashboard."
                bullets={[
                  'Real-time total value, recalculated as stock and prices change',
                  'Toggle between By group and Top items breakdowns',
                  'Proportional bars show each group\'s share of total value',
                  'Clearly flags how many products still need a cost price set',
                ]}
                bulletColor="#8b5cf6"
                mockup={<DashboardValueMockup />}
                reverse={false} isMobile={isMobile}
              />
            </div>
          </FullBleed>
        </Reveal>

        {/* Feature 4 — Analytics (dedicated page, both tabs) */}
        <Reveal delay={60}>
          <FullBleed id="analytics" bg="linear-gradient(180deg, #eff6ff 0%, #dbeafe 100%)">
            <div style={{ textAlign: 'center', marginBottom: isMobile ? '40px' : '64px' }}>
              <p style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#2563eb', marginBottom: '10px' }}>Two views, one source of truth</p>
              <h2 style={{
                fontFamily: "'Syne',sans-serif",
                fontSize: isMobile ? '28px' : '42px',
                fontWeight: 800, color: '#0f172a', letterSpacing: '-0.025em', lineHeight: 1.15, marginBottom: '14px',
              }}>Know what's moving. Know what's worth.</h2>
              <p style={{ fontSize: '16px', color: '#475569', maxWidth: '620px', margin: '0 auto', lineHeight: 1.7 }}>
                Analytics splits cleanly into two tabs — Inventory &amp; Stock for movement and velocity, and Value &amp; Sales for revenue and ranking — so operational and financial insight never get mixed up.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '56px' : '88px' }}>
              <Feature
                tag="Inventory & Stock" tagColor="#2563eb" tagBg="rgba(37,99,235,0.08)" tagBorder="rgba(37,99,235,0.2)"
                title="Sales velocity, slow movers, and overstock — sorted."
                desc="See exactly how fast each product is moving, which items are gathering dust, and which ones you've over-ordered. Sales Velocity, Slow Movers, and Overstocked are all one click apart."
                bullets={[
                  'Stat cards: total products, units sold, write-offs, and slow movers',
                  'Sales Velocity bar chart ranks every product over your chosen period',
                  'Ranked table with units sold, average per day, and write-off counts',
                  'One-click Excel export or print for sharing with the team',
                ]}
                bulletColor="#2563eb"
                mockup={<AnalyticsStockMockup />}
                reverse={false} isMobile={isMobile}
              />
              <Feature
                tag="Value & Sales" tagColor="#16a34a" tagBg="rgba(22,163,74,0.08)" tagBorder="rgba(22,163,74,0.2)"
                title="Best sellers, dead stock, and revenue — split out."
                desc="A dedicated Value & Sales view pulls revenue insight away from stock counts entirely — best sellers, revenue by group, least sold items, and dead stock quietly tying up capital."
                bullets={[
                  'Total Revenue, Units Sold, Dead Stock SKUs, and Products Sold at a glance',
                  'Revenue by Group breakdown — once cost & sale prices are set',
                  'Best Sellers, Revenue, Least Sold, and Dead Stock sub-tabs',
                  'Same one-click Excel export and Print as Inventory Analytics',
                ]}
                bulletColor="#16a34a"
                mockup={<AnalyticsValueMockup />}
                reverse={true} isMobile={isMobile}
              />
            </div>
          </FullBleed>
        </Reveal>

        {/* Feature 5 — Activity Log + AI Search */}
        <Reveal delay={60}>
          <FullBleed bg="linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%)">
            <Feature
              tag="Activity Log" tagColor="#d97706" tagBg="rgba(217,119,6,0.08)" tagBorder="rgba(217,119,6,0.2)"
              title="Every action, searchable in plain English."
              desc="Every restock, sale, write-off, return, and adjustment is logged automatically. Filter by period, type, or user — or just ask the AI Search bar what you want to know."
              bullets={[
                'AI Search (powered by Gemini) — ask "write-offs by Rahul" and get pre-filled results',
                'Filter by period (24h, 7d, 30d, year, all-time), transaction type, or user',
                'Full audit trail: who did what, and when',
                'Export the entire log to Excel for record-keeping',
              ]}
              bulletColor="#d97706"
              mockup={<ActivityLogMockup />}
              reverse={false} isMobile={isMobile}
            />
          </FullBleed>
        </Reveal>

        {/* Feature 6 — Team Access */}
        <Reveal delay={60}>
          <FullBleed id="team" bg="linear-gradient(180deg, #f0fdf4 0%, #dcfce7 100%)">
            <Feature
              tag="Team Access" tagColor="#059669" tagBg="rgba(5,150,105,0.08)" tagBorder="rgba(5,150,105,0.2)"
              title="The right people see the right things."
              desc="Admin, Manager, and Staff roles built in. Admins control everything. Managers update stock. Staff see what they need — nothing more."
              bullets={[
                'Three roles: Admin, Manager, Staff — set it and forget it',
                'Admins manage users, products, and organisation settings',
                'Managers can update stock and log all transaction types',
                'All roles see live data — zero caching, zero stale views',
              ]}
              bulletColor="#059669"
              mockup={<TeamMockup />}
              reverse={false} isMobile={isMobile}
            />
          </FullBleed>
        </Reveal>

        {/* How it works — white */}
        <Reveal delay={40}>
          <FullBleed bg="#ffffff">
            <HowItWorks isMobile={isMobile} />
          </FullBleed>
        </Reveal>

        {/* CTA banner */}
        <Reveal delay={40}>
          <CTABanner isMobile={isMobile} />
        </Reveal>

        {/* Footer */}
        <Footer isMobile={isMobile} />

      </div>
    </>
  );
}
