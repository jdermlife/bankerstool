import { useRef, type RefObject } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { House, LayoutGrid, X } from 'lucide-react'
import { getSuiteMenus, type Page } from './suiteMenus'
import './SuiteNav.css'

export function SuiteNav({ pages, closeMenu, mobileNavigation }: { pages: Page[]; closeMenu: () => void; mobileNavigation?: RefObject<HTMLDialogElement> }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { pathname } = useLocation()
  const menus = getSuiteMenus(pages)
  const active = menus.find(menu => pathname === '/' + menu.overview || pathname.startsWith('/' + menu.home + '/') || menu.pages.some(page => pathname === '/' + page.id))
  const close = () => {
    closeMenu()
    if (mobileNavigation?.current?.open) mobileNavigation.current.close()
  }
  const links = (
    <nav className="bank-navigation" aria-label="Bankers Tool">
      <NavLink to="/financial-health-summary" title="Home" onClick={close}><House /><span>Home</span></NavLink>
      <button type="button" aria-haspopup="dialog" title="All modules" onClick={() => {
        close()
        dialog.current?.showModal()
      }}><LayoutGrid /><span>All modules</span></button>
      <p>Banking modules</p>
      {menus.filter(menu => menu.pages.length).map(menu => {
        const current = active === menu
        return <div key={menu.home}>
          <NavLink to={'/' + menu.home} title={menu.name} onClick={close}
            className={current ? 'selected' : ''}>
            <menu.Icon /><span>{menu.name}</span>
          </NavLink>
          {current && menu.pages.filter(page => page.id !== menu.home).map(page =>
            <NavLink className="bank-subpage" key={page.id} to={'/' + page.id} onClick={close}>{page.label}</NavLink>
          )}
        </div>
      })}
    </nav>
  )
  return (
    <>
      <aside id="suite-rail">{links}</aside>
      {mobileNavigation && <dialog className="bank-drawer" ref={mobileNavigation} aria-label="Banking navigation"
        onClick={event => { if (event.target === event.currentTarget) close() }}>
        <div className="bank-drawer-title">BANKERS TOOL<button type="button" aria-label="Close navigation" onClick={close}><X /></button></div>
        {links}
      </dialog>}
      <dialog ref={dialog} className="suite-dialog" aria-labelledby="suite-title">
        <div className="suite-heading">
          <div>Bankers Tool<h2 id="suite-title">Enterprise Banking AI Suite</h2></div>
          <button type="button" aria-label="Close modules" onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        <div className="suite-grid">
          {menus.map(({ name, domain, Icon, home, pages: links, configured }) => {
            const content = <>
              <Icon size={18} aria-hidden="true" />
              <small>{domain}</small>
              <strong>{name}</strong>
              <span>{links.length ? 'Dashboard' : (configured ? 'Restricted' : 'Not connected')}</span>
            </>
            return links.length
              ? <Link key={name} to={'/' + home} onClick={() => dialog.current?.close()}>{content}</Link>
              : <div key={name} aria-disabled="true">{content}</div>
          })}
        </div>
      </dialog>
    </>
  )
}
