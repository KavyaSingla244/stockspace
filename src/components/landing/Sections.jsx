

/* ══ FULL-WIDTH SECTION WRAPPER ══ */
export function FullBleed({ id, bg, children, py = '96px' }) {
  return (
    <div id={id} style={{
      width: '100vw', marginLeft: 'calc(-50vw + 50%)',
      background: bg, padding: `${py} 0`,
      scrollMarginTop: '0px',
    }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 72px' }}>
        {children}
      </div>
    </div>
  );
}

/* ══ FEATURE SECTION ══ */
export function Feature({ tag, tagColor = '#3b82f6', tagBg = 'rgba(59,130,246,0.08)', tagBorder = 'rgba(59,130,246,0.2)', title, desc, bullets, bulletColor = '#2563eb', mockup, reverse, isMobile }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: isMobile ? 'column' : reverse ? 'row-reverse' : 'row',
      alignItems: 'center', gap: isMobile ? '40px' : '72px',
    }}>
      <div style={{ flex: '0 0 420px', minWidth: 0 }}>
        <div style={{
          display: 'inline-block', fontSize: '11px', fontWeight: 700,
          letterSpacing: '0.1em', textTransform: 'uppercase',
          color: tagColor, background: tagBg,
          border: `1px solid ${tagBorder}`,
          borderRadius: '6px', padding: '4px 12px', marginBottom: '18px',
        }}>{tag}</div>
        <h2 style={{
          fontFamily: "'Syne',sans-serif",
          fontSize: isMobile ? '28px' : '38px',
          fontWeight: 800, color: '#0f172a',
          lineHeight: 1.12, letterSpacing: '-0.025em', marginBottom: '16px',
        }}>{title}</h2>
        <p style={{ fontSize: '16px', color: '#475569', lineHeight: 1.75, marginBottom: '28px' }}>{desc}</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '13px' }}>
          {bullets.map((b, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <div style={{
                width: '22px', height: '22px', borderRadius: '50%', flexShrink: 0, marginTop: '1px',
                background: `linear-gradient(135deg, ${bulletColor}, ${bulletColor}cc)`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="10" height="10" viewBox="0 0 10 10">
                  <polyline points="2,5 4,7 8,3" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span style={{ fontSize: '15px', color: '#334155', lineHeight: 1.6 }}>{b}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 0, width: '100%' }}>{mockup}</div>
    </div>
  );
}

/* ══ STATS BAR ══ (added AI stat) */
export function StatsBar({ isMobile }) {
  const items = [
    { icon: '📦', val: '100%', label: 'Free forever' },
    { icon: '⚡', val: '< 1s', label: 'Real-time sync' },
    { icon: '🔄', val: '5+', label: 'Transaction types' },
    { icon: '🤖', val: 'Gemini', label: 'AI forecasting & search' },
    { icon: '🔒', val: 'Role-based', label: 'Access control' },
  ];
  return (
    <div style={{
      width: '100vw', marginLeft: 'calc(-50vw + 50%)',
      background: 'linear-gradient(90deg, #1e3a8a 0%, #1d4ed8 50%, #2563eb 100%)',
      padding: '28px 0',
      display: 'flex', justifyContent: 'center',
      overflow: 'hidden',
    }}>
      <div style={{
        maxWidth: '1280px', width: '100%', padding: '0 72px',
        display: 'flex',
        flexWrap: isMobile ? 'wrap' : 'nowrap',
        justifyContent: 'space-between', gap: '20px',
      }}>
        {items.map(({ icon, val, label }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: isMobile ? '1 0 40%' : 1 }}>
            <span style={{ fontSize: '22px' }}>{icon}</span>
            <div>
              <div style={{
                fontFamily: "'JetBrains Mono',monospace",
                fontSize: '17px', fontWeight: 700, color: '#fff', letterSpacing: '-0.02em',
              }}>{val}</div>
              <div style={{ fontSize: '11px', color: '#93c5fd', fontWeight: 500 }}>{label}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ══ HOW IT WORKS ══ */
export function HowItWorks({ isMobile }) {
  const steps = [
    { n: '01', icon: '🏢', title: 'Create your organisation', desc: 'Sign up and set up your workspace in under 60 seconds. Name it, done.' },
    { n: '02', icon: '📦', title: 'Add your products', desc: 'Import via Excel or add products manually with stock levels, groups, and MOQ.' },
    { n: '03', icon: '👥', title: 'Invite your team', desc: 'Add team members and assign roles — Admin, Manager, or Staff.' },
    { n: '04', icon: '📊', title: 'Track & analyse', desc: 'Log transactions in real time and watch your analytics update instantly.' },
  ];
  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: isMobile ? '40px' : '60px' }}>
        <p style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#6366f1', marginBottom: '10px' }}>Simple by design</p>
        <h2 style={{
          fontFamily: "'Syne',sans-serif",
          fontSize: isMobile ? '28px' : '40px',
          fontWeight: 800, color: '#0f172a', letterSpacing: '-0.025em', lineHeight: 1.15,
        }}>Up and running in minutes.</h2>
      </div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr' : 'repeat(4,1fr)',
        gap: '24px',
      }}>
        {steps.map(({ n, icon, title, desc }, i) => (
          <div key={n} style={{
            background: '#fff',
            border: '1.5px solid #e2e8f0',
            borderRadius: '16px',
            padding: '28px 24px',
            position: 'relative',
            transition: 'box-shadow 0.2s, transform 0.2s',
          }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 32px rgba(99,102,241,0.12)'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'none'; }}
          >
            <div style={{
              position: 'absolute', top: '-12px', left: '20px',
              fontFamily: "'JetBrains Mono',monospace",
              fontSize: '11px', fontWeight: 700, letterSpacing: '0.05em',
              color: '#6366f1', background: '#eef2ff',
              border: '1px solid #c7d2fe', borderRadius: '6px',
              padding: '2px 8px',
            }}>{n}</div>
            <div style={{ fontSize: '32px', marginBottom: '14px', marginTop: '6px' }}>{icon}</div>
            <h3 style={{
              fontFamily: "'Syne',sans-serif",
              fontSize: '17px', fontWeight: 700, color: '#0f172a',
              marginBottom: '8px', letterSpacing: '-0.01em',
            }}>{title}</h3>
            <p style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.65 }}>{desc}</p>
            {i < steps.length - 1 && !isMobile && (
              <div style={{
                position: 'absolute', right: '-14px', top: '50%',
                transform: 'translateY(-50%)',
                fontSize: '20px', color: '#c7d2fe', zIndex: 1,
              }}>→</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ══ CTA BANNER ══ */
export function CTABanner({ isMobile }) {
  return (
    <div style={{
      width: '100vw', marginLeft: 'calc(-50vw + 50%)',
      background: 'linear-gradient(135deg, #0c1a3a 0%, #1e3a8a 40%, #1d4ed8 100%)',
      padding: isMobile ? '56px 20px' : '80px 0',
      position: 'relative', overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.05,
        backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)',
        backgroundSize: '44px 44px',
      }}/>
      <div style={{ position: 'absolute', top: '-40%', left: '50%', transform: 'translateX(-50%)', width: '600px', height: '400px', background: 'radial-gradient(ellipse,rgba(99,102,241,0.3) 0%,transparent 70%)', pointerEvents: 'none' }}/>
      <div style={{ maxWidth: '700px', margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 1, padding: '0 24px' }}>
        <p style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#818cf8', marginBottom: '14px' }}>Get started today</p>
        <h2 style={{
          fontFamily: "'Syne',sans-serif",
          fontSize: isMobile ? '30px' : '44px',
          fontWeight: 800, color: '#fff',
          letterSpacing: '-0.025em', lineHeight: 1.15, marginBottom: '16px',
        }}>Your inventory.<br/><span style={{ color: '#818cf8' }}>Finally under control.</span></h2>
        <p style={{ fontSize: '16px', color: '#93c5fd', lineHeight: 1.7, marginBottom: '36px', maxWidth: '480px', margin: '0 auto 36px' }}>
          Free forever. No credit card. No limits. Just your team and your stock, in perfect sync.
        </p>
        <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href="/signup" style={{
            display: 'inline-block', padding: '15px 36px',
            background: 'linear-gradient(135deg,#6366f1,#4f46e5)',
            color: '#fff', borderRadius: '12px', fontSize: '16px', fontWeight: 700,
            fontFamily: "'Syne',sans-serif", textDecoration: 'none',
            boxShadow: '0 4px 20px rgba(99,102,241,0.45)',
            letterSpacing: '-0.01em',
          }}>Create free account →</a>
          <a href="#login" style={{
            display: 'inline-block', padding: '15px 36px',
            background: 'rgba(255,255,255,0.08)',
            border: '1.5px solid rgba(255,255,255,0.2)',
            color: '#e2e8f0', borderRadius: '12px', fontSize: '16px', fontWeight: 600,
            textDecoration: 'none', letterSpacing: '-0.01em',
          }}>Sign in</a>
        </div>
      </div>
    </div>
  );
}

/* ══ FOOTER ══ */
export function Footer({ isMobile }) {
  return (
    <div style={{
      width: '100vw', marginLeft: 'calc(-50vw + 50%)',
      background: '#0f172a', padding: isMobile ? '48px 20px 32px' : '64px 0 40px',
    }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: isMobile ? '0' : '0 72px' }}>
        <div style={{
          display: 'flex', flexDirection: isMobile ? 'column' : 'row',
          justifyContent: 'space-between', gap: isMobile ? '36px' : '0', marginBottom: '48px',
        }}>
          <div style={{ maxWidth: '280px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'linear-gradient(135deg,#3b82f6,#1d4ed8)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>📦</div>
              <span style={{ fontFamily: "'Syne',sans-serif", fontSize: '17px', fontWeight: 700, color: '#fff' }}>StockSpace</span>
            </div>
            <p style={{ fontSize: '14px', color: '#475569', lineHeight: 1.7 }}>
              Inventory management made simple. Free for teams of all sizes — no credit card required.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: isMobile ? '28px' : '80px' }}>

            <div>
              <p style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '14px' }}>Product</p>
              {[
                { label: 'Features', href: '/#features' },
                { label: 'Dashboard', href: '/#dashboard' },
                { label: 'Analytics', href: '/#analytics' },
                { label: 'AI Forecast', href: '/#ai' },
                { label: 'Team Access', href: '/#team' },
                { label: 'Excel Import', href: '/#features' },
              ].map(({ label, href }) => (
                <a key={label} href={href} style={{ display: 'block', fontSize: '14px', color: '#475569', marginBottom: '10px', textDecoration: 'none', transition: 'color 0.15s' }}
                  onMouseEnter={e => e.target.style.color = '#60a5fa'}
                  onMouseLeave={e => e.target.style.color = '#475569'}>
                  {label}
                </a>
              ))}
            </div>

            <div>
              <p style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '14px' }}>Legal</p>
              {[
                { label: 'Privacy Policy', href: '/privacy' },
                { label: 'Terms of Service', href: '/tos' },
              ].map(({ label, href }) => (
                <a key={label} href={href} style={{ display: 'block', fontSize: '14px', color: '#475569', marginBottom: '10px', textDecoration: 'none', transition: 'color 0.15s' }}
                  onMouseEnter={e => e.target.style.color = '#60a5fa'}
                  onMouseLeave={e => e.target.style.color = '#475569'}>
                  {label}
                </a>
              ))}
            </div>

            <div>
              <p style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '14px' }}>Connect</p>
              {[
                { label: 'GitHub', href: 'https://github.com/KavyaSingla244', external: true },
                { label: 'Contact Us', href: 'mailto:stockspacesupport@gmail.com', external: true },
                { label: 'Support', href: 'mailto:stockspacesupport@gmail.com', external: true },
              ].map(({ label, href, external }) => (
                <a key={label} href={href}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noreferrer' : undefined}
                  style={{ display: 'block', fontSize: '14px', color: '#475569', marginBottom: '10px', textDecoration: 'none', transition: 'color 0.15s' }}
                  onMouseEnter={e => e.target.style.color = '#60a5fa'}
                  onMouseLeave={e => e.target.style.color = '#475569'}>
                  {label}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div style={{
          borderTop: '1px solid #1e293b', paddingTop: '24px',
          display: 'flex', flexDirection: isMobile ? 'column' : 'row',
          justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', gap: '8px',
        }}>
          <p style={{ fontSize: '13px', color: '#334155' }}>© 2026 StockSpace. All rights reserved.</p>
          <div style={{ display: 'flex', gap: '20px' }}>
            <a href="/privacy" style={{ fontSize: '13px', color: '#334155', textDecoration: 'none' }}
              onMouseEnter={e => e.target.style.color = '#60a5fa'}
              onMouseLeave={e => e.target.style.color = '#334155'}>Privacy</a>
            <a href="/tos" style={{ fontSize: '13px', color: '#334155', textDecoration: 'none' }}
              onMouseEnter={e => e.target.style.color = '#60a5fa'}
              onMouseLeave={e => e.target.style.color = '#334155'}>Terms</a>
            <a href="mailto:stockspacesupport@gmail.com" style={{ fontSize: '13px', color: '#334155', textDecoration: 'none' }}
              onMouseEnter={e => e.target.style.color = '#60a5fa'}
              onMouseLeave={e => e.target.style.color = '#334155'}>Contact</a>
          </div>
        </div>
      </div>
    </div>
  );
}
