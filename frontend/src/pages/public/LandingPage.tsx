import {
  ArrowRight,
  LineChart,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import phoneFinancialHealth from '../../assets/phone-financial-health.jpg'
import { APP_NAME, brandLogoDataUri } from '../../brand'
import { platformTools } from '../platform/toolCatalog'
import './LandingPage.css'

const outcomes = [
  'Connect banking operations in one secure workspace',
  'Coordinate lending, risk, compliance, and collections',
  'Turn enterprise data into prioritized decisions',
  'Keep every tool focused to one clear workspace',
] as const

export default function LandingPage() {
  return (
    <div className="landing-page">
      <header className="landing-nav">
        <Link className="landing-brand" to="/" aria-label={`${APP_NAME} home`}>
          <img src={brandLogoDataUri} alt="" aria-hidden="true" />
          <span>{APP_NAME}<small>Financial intelligence for life</small></span>
        </Link>
        <nav aria-label="Main navigation">
          <a href="#tools">Tools</a>
          <a href="#trial">Trial</a>
          <a href="#about">About</a>
          <Link className="landing-sign-in" to="/login">Sign In</Link>
        </nav>
      </header>

      <main>
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-hero-visual">
            <img
              src={phoneFinancialHealth}
              alt="FILSCORE financial health dashboard displayed on a phone"
            />
          </div>
          <img className="landing-hero-mark" src={brandLogoDataUri} alt="" aria-hidden="true" />
          <div className="landing-hero-content">
            <div className="landing-hero-copy">
              <p className="landing-eyebrow">One platform. Twelve connected banking tools.</p>
              <h1 id="landing-title">Banking Unified Platform Suite</h1>
              <p className="landing-hero-lead">
                Connect core banking, advisory, fraud, AMLA, lending, risk, treasury, customer
                service, and finance in one enterprise workspace.
              </p>
              <div className="landing-hero-actions">
                <Link className="landing-primary-action" to="/register">
                  Create Free Account <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </div>
              <p className="landing-trust-line"><ShieldCheck size={17} aria-hidden="true" /> Secure, role-based, and audit ready.</p>
            </div>
            <div className="landing-hero-score" aria-label="Unified banking platform preview">
              <span>Enterprise platform</span>
              <strong>12 connected tools</strong>
              <div className="landing-score-track"><i /></div>
              <dl>
                <div><dt>Banking operations</dt><dd>Connected</dd></div>
                <div><dt>Risk & compliance</dt><dd>Monitored</dd></div>
                <div><dt>Decision support</dt><dd>Prioritized</dd></div>
              </dl>
            </div>
            <a className="landing-secondary-action landing-hero-bottom-action" href="#tools">
              Explore the tools
            </a>
          </div>
        </section>

        <section className="landing-tools" id="tools" aria-labelledby="tools-title">
          <div className="landing-section-heading">
            <p>Enterprise AI solutions</p>
            <h2 id="tools-title">A focused workspace for every banking function</h2>
            <span>Each tool is intentionally limited to a clear operational page with access to its connected detailed module.</span>
          </div>
          <div className="landing-tool-grid">
            {platformTools.map(({ icon: Icon, name, description }, index) => (
              <article className="landing-tool" key={name}>
                <div className="landing-tool-number">{String(index + 1).padStart(2, '0')}</div>
                <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
                <h3>{name}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-outcomes" aria-labelledby="outcomes-title">
          <div>
            <p className="landing-eyebrow">Built for coordinated decisions</p>
            <h2 id="outcomes-title">Banking intelligence should move securely across the enterprise.</h2>
          </div>
          <ul>
            {outcomes.map((outcome) => (
              <li key={outcome}><LineChart size={20} aria-hidden="true" />{outcome}</li>
            ))}
          </ul>
        </section>

        <section className="landing-trial" id="free-access" aria-labelledby="free-access-title">
          <div className="landing-trial-copy">
            <p>Free account access</p>
            <h2 id="free-access-title">Start with one connected banking workspace.</h2>
            <span>Create an account to access the unified platform and the tools assigned to your role.</span>
          </div>
          <div className="landing-trial-actions">
            <Link className="landing-primary-action" to="/register">
              Create Free Account <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/fees">View plans and fees</Link>
            <Link className="landing-bottom-sign-in" to="/login">Sign In</Link>
          </div>
        </section>
      </main>

      <footer className="landing-footer" id="about">
        <div className="landing-footer-about">
          <img src={brandLogoDataUri} alt="FILSCORE" />
          <div>
            <h2>About Quantech International</h2>
            <p>
              Quantech.International Solutions builds practical digital systems that help
              people and organizations use financial intelligence with greater clarity and confidence.
              Company  mission is to empower users with actionable insights, transforming complex financial data into clear, strategic decisions.
              Quantech.International Solutions  is committed to delivering innovative financial solutions that drive informed decision-making.
              Quantech has offices in New York, London and Dubai. QT head office is located at Level 6, Ayala Triangle Gardens Tower 2, Paseo de Roxas corner Makati Avenue, 
              Bel Air 1209 City of Makati NCR,  Philippines. 
            </p>
          </div>
        </div>
        <nav aria-label="Legal and support links">
          <Link to="/about-filscore">About FILSCORE</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/customer-service">Customer Service</Link>
        </nav>
        <p className="landing-copyright">© {new Date().getFullYear()} Quantech.International Solutions OPC</p>
      </footer>
    </div>
  )
}