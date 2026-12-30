import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import FraudNavigation from '../FraudNavigation'
import { loadCases, saveCases, type Case } from '../fraudCases'
import { isFraudTool, toolTitles } from './routes'
import AnalysisTools from './AnalysisTools'
import BatchTools from './BatchTools'
import CaseTools from './CaseTools'
import ListTools from './ListTools'
import RuleTools from './RuleTools'
import ResourceTools from './ResourceTools'
import './FraudWorkspace.css'

type Props = { page: string; userId: string; onLogout?: () => void }

export default function FraudWorkspace({ page, userId, onLogout }: Props) {
  const [cases, setCases] = useState(() => loadCases(userId))
  const [error, setError] = useState('')
  const navigate = useNavigate()
  if (!isFraudTool(page)) return <Navigate to="/fraud-management" replace />
  const props = { page, userId, cases }

  function importCases(items: Case[]) {
    try {
      const current = loadCases(userId)
      const next = [...items, ...current]
      if (new Set(next.map(item => item.id)).size !== next.length) {
        setError('Duplicate transaction ID. Refresh the batch before importing.')
        return false
      }
      saveCases(userId, next)
      setCases(next)
      setError('')
      return true
    } catch {
      setError('The batch was not saved. Check available browser storage.')
      return false
    }
  }

  function view() {
    switch (page) {
      case 'case-history':
      case 'investigation-templates':
      case 'workflow-automation':
        return <CaseTools {...props} />
      case 'risk-heatmap':
      case 'behavioral-analysis':
      case 'entity-network':
        return <AnalysisTools {...props} />
      case 'batch-processing':
        return <BatchTools cases={cases} onImport={importCases} />
      case 'rules-engine':
      case 'risk-models':
      case 'thresholds':
        return <RuleTools {...props} />
      case 'watchlists':
      case 'merchant-whitelists':
        return <ListTools {...props} />
      default:
        return <ResourceTools {...props} />
    }
  }

  const active = cases.filter(c => c.status === 'Flagged').length
  return <div className="fd">
    <div className="fd-head">
      <ShieldCheck size={32} />
      <div><Link to="/fraud-management">FraudGuard Pro</Link><h1>{toolTitles[page]}</h1></div>
      <span>Simulation</span>
      <Link to="/fraud-management?view=cases">Manage Cases</Link>
      <FraudNavigation alerts={active + 4} activeCases={active} onLogout={onLogout}
        onSection={section => navigate('/fraud-management?section=' + section)} />
    </div>
    <p className="ft-muted">Use fictional data only. Cases stay in this browser. Configuration drafts can sync to your account. No live payment decisions are made here.</p>
    {error && <p role="alert">{error}</p>}
    <div className="fraud-tools">{view()}</div>
  </div>
}
