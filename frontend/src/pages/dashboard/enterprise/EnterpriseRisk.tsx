import { useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ChartPie, Compass, LogOut, Menu, ShieldCheck, X } from 'lucide-react'
import type { Page, SuiteModule } from '../../../suiteMenus'
import { development, home, riskMenu, titleOf, url, validation } from './riskMenu'
import RiskSummary from './RiskSummary'
import CreditDashboard from './CreditDashboard'
import Development from './Development'
import DefaultModels from './DefaultModels'
import Validation from './Validation'
import Workflow from './Workflow'
import Scenario from './Scenario'
import '../FinanceDashboard.css'
import '../ModuleDashboard.css'
import './EnterpriseRisk.css'

type Props = { menu: SuiteModule; pages: Page[]; username: string; userId: string; onLogout: () => void }
const related: Record<string, [string, string][]> = {
  market: [['Value at Risk', 'var'], ['Earnings at Risk', 'earnings'], ['Trading data', '/treasury?report=Market%20Data']],
  scorecards: [['Application Scorecard', '/lending-scorecard'], ['Behavior Scoring', 'behavior'], ['Collection Scorecard', 'collections']],
  behavior: [['Behavioral patterns', '/fraud-management/behavioral-analysis'], ['Portfolio monitoring', '/loan-monitoring'], ['Behavior scorecard validation', 'behavior-validation']],
  collections: [['Recovery queue', '/collections?report=Recovery%20Queue'], ['Aging summary', '/collections?report=Aging%20Summary'], ['Collection validation', 'collection-validation']],
  governance: [['Policy management', '/modules/governance-compliance?report=Policy%20Management'], ['Audit trail', '/audit-trail'], ['Model inventory', 'inventory'], ['Validation practices', 'validation-practices']],
  quality: [['Portfolio quality checks', 'development'], ['Validate predictions', 'validation']],
  lineage: [['1. Prepare the portfolio', 'development'], ['2. Estimate PD', 'pd'], ['3. Estimate LGD', 'lgd'], ['4. Estimate EAD', 'ead'], ['5. Compare scenarios', 'macro'], ['6. Classify staging', 'staging'], ['7. Calculate ECL', 'ecl']],
}
const checks: Record<string, [string, string]> = {
  'application-validation': ['Compare application-time scores with observed default outcomes. Exclude fields collected after the decision.', 'validation'],
  'behavior-validation': ['Sort rows by observation date and use time series split to examine performance in later periods.', 'validation'],
  'collection-validation': ['Compare predicted and observed recovery amounts with the regression metrics view.', 'metrics'],
  'ifrs-validation': ['Compare model output with observed losses. Review calibration, staging assumptions and evidence separately.', 'metrics'],
}

function Related({ page, pages }: { page: string; pages: Page[] }) {
  const check = checks[page]
  const links = check ? [['Evaluate predictions', check[1]], ['Review validation practices', 'validation-practices']] : related[page]
  return <section>
    <h2>{check ? 'Validation workflow' : 'Related workspaces'}</h2>
    {check && <p>{check[0]}</p>}
    {page === 'lineage' && <p>Reference workflow only. Use CSV exports to transfer reviewed values between steps. Imported rows remain in the active view.</p>}
    <div className="module-tools">{links.map(([label, dest]) => {
      const id = dest.split('?')[0].slice(1)
      if (dest.startsWith('/') && !pages.some(p => p.id === (id === 'modules/governance-compliance' ? 'compliance' : id))) return null
      return <Link key={dest} to={url(dest)}>{label}<ArrowRight /></Link>
    })}</div>
  </section>
}

function Workspace({ page, pages, userId }: { page: string; pages: Page[]; userId: string }) {
  if (page === 'credit') return <CreditDashboard pages={pages} />
  if (page === 'development') return <Development userId={userId} />
  if (['pd', 'lgd', 'ead'].includes(page)) return <DefaultModels page={page} />
  if (['macro', 'staging', 'ecl'].includes(page)) return <Workflow page={page} userId={userId} />
  if (validation.some(([, id]) => id === page)) return <Validation page={page} />
  if (['var', 'earnings', 'scenarios', 'portfolio', 'icaap', 'counterparty', 'ccar', 'basel'].includes(page)) return <Scenario page={page} />
  if (checks[page] || related[page]) return <Related page={page} pages={pages} />
  return <RiskSummary page={page} />
}

export default function EnterpriseRisk({ menu, pages, username, userId, onLogout }: Props) {
  const drawer = useRef<HTMLDialogElement>(null)
  const [params] = useSearchParams()
  const requested = params.get('page') ?? 'dashboard'
  const page = titleOf(requested) && !requested.startsWith('/') ? requested : 'dashboard'
  const close = () => drawer.current?.close()
  const steps = [development, validation].find(set => set.some(([, id]) => id === page))
  const title = page === 'dashboard' ? 'Unified Risk & Compliance Dashboard' :
    development.find(([, id]) => id === page)?.[0] ?? titleOf(page)
  return <div className="fin er">
    <div className="fin-top">
      <div><Link to={home}><ChartPie /> QUANTECH AI | Global Best Bank Analytics</Link>
        <em>Analytical Workbench &amp; Risk Modelling System</em></div>
      <span>Simulation workspace</span>
      <button aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}><Menu size={16} /> Menu</button>
      <div>Welcome, {username}</div>
    </div>
    <dialog className="fin-drawer er-drawer" ref={drawer} aria-label="Enterprise Risk menu"
      onClick={e => { if (e.target === e.currentTarget) close() }}>
      <div>
        <div className="fin-line"><b><Compass /> Navigation</b><button aria-label="Close menu" onClick={close}><X /></button></div>
        {riskMenu(pages).map(([group, Icon, entries]) => <div key={group}>
          <h3>{group}</h3>
          {entries.map(([label, target]) => <Link key={target} to={url(target)} onClick={close} aria-current={page === target ? 'page' : undefined}>
            <Icon />{label}
          </Link>)}
        </div>)}
        <button onClick={() => { close(); onLogout() }}><LogOut />Logout</button>
      </div>
    </dialog>
    <div className="fin-body er-body">
      {page !== 'dashboard' && <Link to={home}>← Main Dashboard</Link>}
      <h1><ShieldCheck />{title}</h1>
      <p className="fin-desc">{page === 'dashboard' ? 'Financial risk exposure, model performance, regulatory indicators and alerts · Sample data' :
        'Use fictional test data only. Results are for review and do not change decisions or submit filings.'}</p>
      {steps && <nav className="er-steps" aria-label="Model workflow">
        {steps.map(([label, id]) => <Link key={id} aria-current={page === id ? 'page' : undefined} to={url(id)}>{label}</Link>)}
      </nav>}
      <Workspace key={page + userId} page={page} pages={pages} userId={userId} />
      {page === 'dashboard' && <section>
        <h2>Enterprise Risk tools</h2>
        <div className="module-tools">{menu.pages.map(tool => <Link key={tool.id} to={'/' + tool.id}>{tool.label}<ArrowRight /></Link>)}</div>
      </section>}
    </div>
  </div>
}
