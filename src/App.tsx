import { useEffect, useRef, useState } from 'react'
import { createBrowserRouter, Link, NavLink, RouterProvider, useLocation, useNavigate, useOutlet } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BarChart3, BrainCircuit, ChevronDown, ChevronRight, ChevronsLeft, CodeXml, Database, ExternalLink, FlaskConical, GitFork, History, Info, LayoutDashboard, Menu, Network, Scale, Search, Settings, Sparkles } from 'lucide-react'
import { motion, MotionConfig } from 'framer-motion'
import { repository } from './data'
import { Aurora, BrandMark, Connection, Empty, field, glass, iconButton, Modal, PageMotion, primary } from './ui'
import { WorkspaceProvider, useWorkspace } from './workspace'
import Overview from './Overview'

const groups = [
  { title: 'Workspace', links: [
    { path: '/', label: 'Overview', icon: LayoutDashboard },
    { path: '/playground', label: 'AI Playground', icon: FlaskConical },
    { path: '/analytics', label: 'Intent Analytics', icon: BarChart3 },
    { path: '/history', label: 'Prediction History', icon: History },
  ] },
  { title: 'AI Intelligence', links: [
    { path: '/architecture', label: 'Model Architecture', icon: Network },
    { path: '/comparison', label: 'Model Comparison', icon: Scale },
    { path: '/dataset', label: 'Dataset Explorer', icon: Database },
  ] },
  { title: 'Developers', links: [
    { path: '/api', label: 'API Documentation', icon: CodeXml },
    { path: repository, label: 'GitHub Repository', icon: GitFork, external: true },
  ] },
  { title: 'Preferences', links: [
    { path: '/settings', label: 'Settings', icon: Settings },
    { path: '/about', label: 'About SupportSense', icon: Info },
  ] },
]
const commands = [...groups.flatMap(group => group.links), { path: '/home', label: 'Public landing page', icon: BrainCircuit }]

function Navigation({ collapsed = false, onNavigate, onCollapse }: { collapsed?: boolean; onNavigate?: () => void; onCollapse?: () => void }) {
  const [hidden, setHidden] = useState<string[]>([])
  return <>
    <div className={`flex items-center gap-2.5 border-b border-line/70 pb-4 ${collapsed ? 'justify-center' : ''}`}>
      <Link to="/home" onClick={onNavigate} aria-label="SupportSense AI landing page" className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-xl">
        <BrandMark />
        {!collapsed && <span className="min-w-0"><span className="block font-display text-lg leading-tight font-bold tracking-[-.045em]">SupportSense <span className="text-primary">AI</span></span><span className="block text-xs font-medium whitespace-nowrap text-muted">Customer Support Intelligence</span></span>}
      </Link>
    </div>
    <nav aria-label="Workspace navigation" className="flex-1 space-y-2.5 overflow-y-auto pt-3">
      {groups.map(({ title, links }) => <div key={title}>
        {!collapsed && <button aria-expanded={!hidden.includes(title)} onClick={() => setHidden(prev => prev.includes(title) ? prev.filter(item => item !== title) : [...prev, title])} className="flex min-h-11 w-full items-center justify-between px-2.5 text-left text-xs font-bold tracking-[.12em] text-muted uppercase hover:text-secondary">{title}<ChevronDown size={13} className={hidden.includes(title) ? '-rotate-90' : ''} /></button>}
        {(collapsed || !hidden.includes(title)) && <ul className={`space-y-0.5 ${collapsed ? 'border-b border-line/65 pb-2' : ''}`}>
          {links.map(({ path, label, icon: Icon, ...item }) => {
            const base = `relative isolate flex min-h-11 items-center gap-2.5 rounded-[10px] font-medium whitespace-nowrap ${collapsed ? 'justify-center' : 'px-2.5'}`
            return <li key={path}>{'external' in item && item.external
              ? <a className={`${base} text-muted hover:bg-ice hover:text-primary`} href={path} target="_blank" rel="noreferrer" aria-label={label} title={collapsed ? label : undefined}><Icon size={17} />{!collapsed && <>{label}<ExternalLink className="ml-auto" size={13} /></>}</a>
              : <NavLink end={path === '/'} className={({ isActive }) => `${base} ${isActive ? 'font-semibold text-primary' : 'text-muted hover:bg-ice hover:text-primary'}`} to={path} onClick={onNavigate} aria-label={label} title={collapsed ? label : undefined}>
                {({ isActive }) => <>{isActive && <motion.span layoutId={onNavigate ? 'drawer-active' : 'sidebar-active'} className="absolute inset-0 -z-10 rounded-[10px] border border-blue-100 bg-ice" />}<Icon size={17} />{!collapsed && <>{label}{isActive && <span className="ml-auto size-1.5 rounded-full bg-primary" />}</>}</>}
              </NavLink>}</li>
          })}
        </ul>}
      </div>)}
    </nav>
    <div className={`mt-3 flex items-center gap-2 border-t border-line/80 pt-3 ${collapsed ? 'flex-col' : ''}`}>
      <Link to="/about" onClick={onNavigate} aria-label="About developer Sovan Barik" className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-blue-100 bg-ice font-display text-xs font-bold text-primary">SB</span>
        {!collapsed && <span className="min-w-0"><span className="block font-semibold whitespace-nowrap">Sovan Barik</span><span className="block text-xs text-muted">Project developer</span></span>}
      </Link>
      {onCollapse && <button onClick={onCollapse} className={`${iconButton} ${collapsed ? 'rotate-180' : ''}`} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed}><ChevronsLeft size={17} /></button>}
    </div>
  </>
}

function Shell() {
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [palette, setPalette] = useState(false)
  const [search, setSearch] = useState('')
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const outlet = useOutlet()
  const main = useRef<HTMLElement>(null)
  const previous = useRef(pathname)
  const { notice } = useWorkspace()
  const title = commands.find(item => item.path === pathname)?.label ?? 'Page not found'
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearch('')
        setPalette(current => !current)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => {
    document.title = `${title} · SupportSense AI`
    if (previous.current !== pathname) {
      window.scrollTo(0, 0)
      const frame = requestAnimationFrame(() => main.current?.focus({ preventScroll: true }))
      previous.current = pathname
      return () => cancelAnimationFrame(frame)
    }
  }, [pathname, title])
  const matches = commands.filter(item => item.label.toLowerCase().includes(search.trim().toLowerCase()))
  function go(path: string) {
    setPalette(false)
    if (path.startsWith('https://')) window.open(path, '_blank', 'noopener,noreferrer')
    else void navigate(path)
  }
  const landing = pathname === '/home'
  return <div className="relative isolate min-h-dvh">
    <Aurora />
    <a href="#main-content" className="sr-only z-50 rounded-xl bg-white p-3 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
    {!landing && <aside className={`${glass} fixed top-4 bottom-4 left-4 z-20 hidden flex-col p-3 transition-[width] duration-300 lg:flex xl:top-5 xl:bottom-5 xl:left-5 ${collapsed ? 'w-[72px]' : 'w-[230px] xl:w-[238px]'}`}>
      <Navigation collapsed={collapsed} onCollapse={() => setCollapsed(!collapsed)} />
    </aside>}
    <div className={`min-w-0 transition-[margin] duration-300 ${landing ? '' : collapsed ? 'lg:ml-[89px] xl:ml-[96px]' : 'lg:ml-[248px] xl:ml-[259px]'}`}>
      <header className="sticky top-0 z-10 border-b border-line/65 bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex min-h-[68px] max-w-[1660px] items-center justify-between gap-2 px-3 sm:px-6 xl:px-7">
          {landing ? <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold"><BrandMark /> SupportSense AI</Link> :
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
              <button className={`${iconButton} lg:hidden`} aria-label="Open navigation" aria-expanded={drawer} onClick={() => setDrawer(true)}><Menu size={20} /></button>
              <Link to="/home" aria-label="SupportSense AI landing page" className="hidden min-h-11 items-center rounded-xl sm:flex lg:hidden"><BrandMark /></Link>
              <span className="hidden font-medium text-muted sm:inline">Workspace</span><ChevronRight size={14} className="hidden shrink-0 text-muted sm:inline" /><span className="truncate font-semibold" aria-current="page">{title}</span>
            </div>}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
            {!landing && <><button className={`${iconButton} sm:flex sm:w-auto sm:justify-start sm:gap-2 sm:border sm:border-line sm:bg-white/80 sm:px-3`} onClick={() => { setSearch(''); setPalette(true) }} aria-label="Search workspace, Control or Command K"><Search size={16} /><span className="hidden sm:inline">Search...</span><kbd className="ml-5 hidden rounded-md border border-line px-1.5 py-0.5 font-mono text-xs xl:inline">⌘ K</kbd></button>
            <div className="hidden md:block"><Connection /></div>
            <Link className={`${iconButton} hidden sm:grid`} to="/settings" aria-label="Settings"><Settings size={17} /></Link></>}
            <Link to={landing ? '/' : '/playground'} className={`${primary} px-3 sm:px-4`} aria-label={landing ? 'Open workspace' : 'Quick Analyze'}><Sparkles size={16} /><span className={landing ? '' : 'hidden sm:inline'}>{landing ? 'Workspace' : 'Quick Analyze'}</span></Link>
          </div>
        </div>
      </header>
      <main id="main-content" ref={main} tabIndex={-1} className="mx-auto max-w-[1660px] px-4 pt-5 pb-10 outline-none sm:px-6 sm:pt-6 xl:px-7">
        <PageMotion key={pathname}>{outlet}</PageMotion>
        {!landing && <footer className="mt-7 flex flex-wrap justify-between gap-3 border-t border-line pt-4 text-muted"><span>SupportSense AI · Customer Support Intelligence</span><Link to="/home" className="text-primary underline-offset-4 hover:underline">Project website</Link></footer>}
      </main>
    </div>
    {drawer && <Modal title="Workspace navigation" onClose={() => setDrawer(false)}><Navigation onNavigate={() => setDrawer(false)} /></Modal>}
    {palette && <Modal title="Search workspace" onClose={() => setPalette(false)}>
      <input data-modal-focus aria-label="Find a workspace page" placeholder="Search pages…" className={`${field} mb-2 w-full`} value={search} onChange={event => setSearch(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && matches[0]) { event.preventDefault(); go(matches[0].path) } }} />
      <ul>{matches.map(({ path, label, icon: Icon }) => <li key={path}><button className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left hover:bg-ice" onClick={() => go(path)}><Icon size={17} className="text-primary" />{label}<ChevronRight size={15} className="ml-auto text-muted" /></button></li>)}</ul>
      {matches.length === 0 && <p className="p-3 text-muted">No matching pages.</p>}
    </Modal>}
    <div role="status" className={`fixed right-5 bottom-5 z-40 max-w-[calc(100%-2.5rem)] ${notice ? `${glass} px-4 py-3 font-medium text-secondary` : ''}`}>{notice}</div>
  </div>
}

const client = new QueryClient()
const router = createBrowserRouter([{ path: '/', Component: Shell, children: [
  { index: true, Component: Overview },
  { path: 'playground', lazy: async () => ({ Component: (await import('./Playground')).default }) },
  { path: 'analytics', lazy: async () => ({ Component: (await import('./Activity')).Analytics }) },
  { path: 'history', lazy: async () => ({ Component: (await import('./Activity')).HistoryPage }) },
  { path: 'dataset', lazy: async () => ({ Component: (await import('./Dataset')).default }) },
  { path: 'architecture', lazy: async () => ({ Component: (await import('./Project')).Architecture }) },
  { path: 'comparison', lazy: async () => ({ Component: (await import('./Project')).Comparison }) },
  { path: 'home', lazy: async () => ({ Component: (await import('./Project')).Landing }) },
  { path: 'api', lazy: async () => ({ Component: (await import('./Developers')).ApiDocs }) },
  { path: 'settings', lazy: async () => ({ Component: (await import('./Developers')).PrivacySettings }) },
  { path: 'about', lazy: async () => ({ Component: (await import('./Project')).About }) },
  { path: '*', Component: () => <Empty title="Page not found" text="Return to the workspace to keep exploring." action={<Link to="/" className={primary}>Go to Overview</Link>} /> },
] }])
export default function App() {
  return <QueryClientProvider client={client}><WorkspaceProvider><MotionConfig reducedMotion="user"><RouterProvider router={router} /></MotionConfig></WorkspaceProvider></QueryClientProvider>
}
