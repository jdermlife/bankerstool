import { useState, type FormEvent } from 'react'
import { Save } from 'lucide-react'

type Props = {
  title: string
  storageKey: string
  sections: { title: string; fields: string[][] }[]
}

export default function InstitutionProfileForm({ title, storageKey, sections }: Props) {
  const [draft] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) ?? '{}') ?? {}
    } catch {
      return {}
    }
  })
  const [status, setStatus] = useState('')

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    try {
      localStorage.setItem(storageKey, JSON.stringify(values))
      setStatus('Profile saved in this browser.')
    } catch {
      setStatus('Unable to save. Check browser storage settings and try again.')
    }
  }

  return (
    <div className="psychometric-page sme-page">
      <header className="psychometric-hero sme-page-header">
        <div className="psychometric-hero-copy">
          <span className="psychometric-eyebrow">Administration</span>
          <h1>{title}</h1>
          <p>One profile is saved per admin account in this browser. Saving replaces the previous profile.</p>
        </div>
      </header>
      <form className="sme-form" onChange={() => setStatus('Unsaved changes')} onSubmit={save}>
        {sections.map(({ title, fields }, index) => (
          <section key={title} className="sme-section">
            <div className="sme-section-heading">
              <span>0{index + 1}</span>
              <h2>{title}</h2>
            </div>
            <div className="sme-field-grid">
              {fields.map(([name, label, type]) => (
                <label key={name}>
                  {label}{name === 'name' && ' (required)'}
                  <input name={name} type={type ?? 'text'} required={name === 'name'} defaultValue={draft[name] ?? ''} />
                </label>
              ))}
            </div>
          </section>
        ))}
        <footer className="sme-form-actions">
          <span role="status">{status}</span>
          <button type="submit"><Save size={18} /> Save profile</button>
        </footer>
      </form>
    </div>
  )
}
