import { useRef } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { LayoutGrid, X } from 'lucide-react'
import { getSuiteMenus, type Page } from './suiteMenus'
import './SuiteNav.css'

export function SuiteNav({ pages, closeMenu }: { pages: Page[]; closeMenu: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { pathname } = useLocation()
  const menus = getSuiteMenus(pages)
  const active = menus.find(menu => menu.pages.some(page => pathname === '/' + page.id))
  return (
    <nav className="suite-nav" aria-label="Bankers Tool">
      <button type="button" aria-haspopup="dialog" onClick={() => {
        closeMenu()
        dialog.current?.showModal()
      }}><LayoutGrid size={17} /> All modules</button>
      <NavLink to="/financial-health-summary" onClick={closeMenu}>Home</NavLink>
      <strong>{active?.name ?? 'Suite overview'}</strong>
      {active?.pages.map(page => (
        <NavLink key={page.id} to={'/' + page.id} onClick={closeMenu}>{page.label}</NavLink>
      ))}
      <dialog ref={dialog} className="suite-dialog" aria-labelledby="suite-title">
        <div className="suite-heading">
          <div>Bankers Tool<h2 id="suite-title">Enterprise Banking AI Suite</h2></div>
          <button type="button" aria-label="Close modules" onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        <div className="suite-grid">
          {menus.map(({ name, domain, Icon, pages: links, configured }) => {
            const content = <>
              <Icon size={18} aria-hidden="true" />
              <small>{domain}</small>
              <strong>{name}</strong>
              <span>{links[0]?.label ?? (configured ? 'Restricted' : 'Not connected')}</span>
            </>
            return links.length
              ? <Link key={name} to={'/' + links[0].id} onClick={() => dialog.current?.close()}>{content}</Link>
              : <div key={name} aria-disabled="true">{content}</div>
          })}
        </div>
      </dialog>
    </nav>
  )
}
