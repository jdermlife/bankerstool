import { ArrowRight, BadgeCheck, Search, ShieldCheck, Sparkles } from 'lucide-react'
import { useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'

import { platformTools } from './toolCatalog'
import './UnifiedPlatformSuite.css'

export default function UnifiedPlatformSuite() {
  const [query, setQuery] = useState('')
  const normalizedQuery = query.trim().toLowerCase()
  const visibleTools = useMemo(
    () =>
      platformTools.filter((tool) =>
        `${tool.name} ${tool.portalName} ${tool.description}`.toLowerCase().includes(normalizedQuery),
      ),
    [normalizedQuery],
  )

  return (
    <div className="unified-suite">
      <section className="unified-suite-hero">
        <div>
          <p><Sparkles size={16} aria-hidden="true" /> Enterprise banking intelligence</p>
          <h1>Banking Unified Platform Suite</h1>
          <span>
            One secure workspace connecting banking, lending, risk, compliance, treasury,
            customer service, and financial management.
          </span>
        </div>
        <div className="unified-suite-status" aria-label="Platform status">
          <ShieldCheck size={28} aria-hidden="true" />
          <div><strong>12 tools connected</strong><span>Enterprise services operational</span></div>
        </div>
      </section>

      <section className="unified-suite-toolbar" aria-label="Tool finder">
        <div>
          <h2>Enterprise AI solutions</h2>
          <p>Select a tool to open its focused workspace.</p>
        </div>
        <label>
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search tools</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search platform tools"
          />
        </label>
      </section>

      {visibleTools.length > 0 ? (
        <section className="unified-tool-grid" aria-label="Banking platform tools">
          {visibleTools.map(({ id, name, portalName, description, accent, icon: Icon }) => (
            <article className="unified-tool-card" key={id} style={{ '--tool-accent': accent } as CSSProperties}>
              <div className="unified-tool-icon"><Icon size={25} strokeWidth={1.8} aria-hidden="true" /></div>
              <div className="unified-tool-copy">
                <span>{portalName}</span>
                <h3>{name}</h3>
                <p>{description}</p>
              </div>
              <Link to={`/platform/${id}`}>
                Open workspace <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </section>
      ) : (
        <div className="unified-suite-empty">
          <Search size={28} aria-hidden="true" />
          <h2>No tools found</h2>
          <p>Try a banking function such as lending, risk, treasury, or compliance.</p>
        </div>
      )}

      <footer className="unified-suite-footer">
        <BadgeCheck size={18} aria-hidden="true" />
        Role-based access, auditable workflows, and shared financial intelligence across every tool.
      </footer>
    </div>
  )
}
