import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { ApiStatusNotice } from './ApiStatusNotice'
import { BillingIcon, CloseIcon, DashboardIcon, MenuIcon, SpacesIcon } from './icons'
import { Logo } from './Logo'

const links = [
  { to: '/dashboard', label: 'Dashboard', Icon: DashboardIcon },
  { to: '/spaces', label: 'Spaces', Icon: SpacesIcon },
  { to: '/billing', label: 'Billing', Icon: BillingIcon },
]

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <div className="min-h-dvh md:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:bg-surface focus:p-3">
        Skip to content
      </a>
      <header
        className="border-b border-line bg-surface md:sticky md:top-0 md:flex md:h-dvh md:w-60 md:shrink-0 md:flex-col md:border-r md:border-b-0"
        onKeyDown={(event) => event.key === 'Escape' && closeMenu()}
      >
        <div className="flex items-center justify-between px-4 py-3 md:px-5 md:py-6">
          <Link to="/dashboard" onClick={closeMenu}>
            <Logo />
          </Link>
          <button
            type="button"
            className="-mr-2 grid size-11 place-items-center rounded-md md:hidden"
            aria-expanded={menuOpen}
            aria-controls="app-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
        <div id="app-menu" className={`${menuOpen ? 'block' : 'hidden'} px-3 pb-4 md:flex md:flex-1 md:flex-col`}>
          <nav aria-label="Main">
            <ul className="space-y-1">
              {links.map(({ to, label, Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    onClick={closeMenu}
                    className={({ isActive }) =>
                      `flex min-h-11 items-center gap-3 rounded-md px-3 font-medium ${
                        isActive ? 'bg-brand-soft text-brand-strong' : 'text-muted hover:bg-canvas hover:text-ink'
                      }`
                    }
                  >
                    <Icon />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <div className="min-w-0 flex-1">
        <ApiStatusNotice />
        <main id="main" className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
