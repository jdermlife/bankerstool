import { ArrowLeft, ArrowRight, CheckCircle2, CircleGauge, Workflow } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'

import { getPlatformTool } from './toolCatalog'
import './UnifiedPlatformSuite.css'

export default function ToolWorkspace() {
  const { toolId } = useParams()
  const tool = getPlatformTool(toolId)

  if (!tool) {
    return <Navigate to="/platform" replace />
  }

  const Icon = tool.icon

  return (
    <div className="tool-workspace" style={{ '--tool-accent': tool.accent } as CSSProperties}>
      <Link className="tool-workspace-back" to="/platform">
        <ArrowLeft size={17} aria-hidden="true" /> All platform tools
      </Link>

      <header className="tool-workspace-header">
        <div className="tool-workspace-identity">
          <div className="tool-workspace-icon"><Icon size={30} strokeWidth={1.8} aria-hidden="true" /></div>
          <div>
            <span>{tool.portalName}</span>
            <h1>{tool.name}</h1>
            <p>{tool.description}</p>
          </div>
        </div>
        <Link className="tool-workspace-launch" to={tool.launchPath}>
          {tool.launchLabel} <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </header>

      <section className="tool-metric-grid" aria-label={`${tool.name} operational summary`}>
        {tool.metrics.map((metric) => (
          <article key={metric.label}>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
            <small>{metric.detail}</small>
          </article>
        ))}
      </section>

      <section className="tool-workspace-body">
        <article className="tool-capability-panel">
          <div className="tool-section-heading">
            <Workflow size={21} aria-hidden="true" />
            <div><span>Focused workspace</span><h2>Core capabilities</h2></div>
          </div>
          <ul>
            {tool.capabilities.map((capability) => (
              <li key={capability}><CheckCircle2 size={18} aria-hidden="true" />{capability}</li>
            ))}
          </ul>
        </article>

        <article className="tool-action-panel">
          <CircleGauge size={25} aria-hidden="true" />
          <span>Operational view</span>
          <h2>Continue in the connected module</h2>
          <p>
            This compact tool page gives teams a shared status view. Use the connected module
            for detailed analysis and workflow actions.
          </p>
          <Link to={tool.launchPath}>{tool.launchLabel}<ArrowRight size={17} aria-hidden="true" /></Link>
        </article>
      </section>
    </div>
  )
}
