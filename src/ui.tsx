import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Activity, ArrowRight, BrainCircuit, CircleHelp, X, type LucideIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import gsap from 'gsap'
import { motionTokens, premiumEase, streamlit } from './data'
import { useWorkspace } from './workspace'

export const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:transform-none'
export const primary = `${button} bg-primary text-white shadow-[0_4px_12px_#2563eb30] hover:bg-primary-hover`
export const secondary = `${button} border border-line bg-white/85 text-ink hover:border-accent hover:text-secondary`
export const iconButton = 'grid size-11 shrink-0 place-items-center rounded-xl text-muted transition hover:bg-ice hover:text-primary'
export const field = 'min-h-11 min-w-0 rounded-xl border border-line bg-white px-3 text-ink placeholder:text-muted'
export const glass = 'min-w-0 rounded-[20px] border border-line/90 bg-white/80 shadow-glass backdrop-blur-xl'

export function Aurora() {
  return <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-canvas">
    <div className="absolute inset-[-20%] animate-aurora bg-[radial-gradient(ellipse_at_19%_20%,#2563eb15,transparent_34%),radial-gradient(ellipse_at_79%_15%,#60a5fa24,transparent_33%),radial-gradient(ellipse_at_65%_94%,#93c5fd35,transparent_44%),radial-gradient(ellipse_at_40%_48%,#fff,transparent_40%)]" />
    <svg className="absolute inset-0 size-full opacity-[.13]"><filter id="noise"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" stitchTiles="stitch" /></filter><rect width="100%" height="100%" opacity=".19" filter="url(#noise)" /></svg>
  </div>
}

export function BrandMark() {
  return <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-[image:var(--gradient-primary)] text-white shadow-[0_4px_12px_#2563eb42]"><BrainCircuit size={21} strokeWidth={1.7} /></span>
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`${glass} ${className}`}>{children}</section>
}
export function CardTitle({ title, description, icon: Icon, aside }: { title: string; description?: string; icon?: LucideIcon; aside?: ReactNode }) {
  return <div className="flex flex-wrap items-start justify-between gap-2">
    <div className="flex min-w-0 items-start gap-3">
      {Icon && <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ice text-primary"><Icon size={18} /></span>}
      <div><h2 className="font-display text-[17px] font-bold tracking-[-.025em]">{title}</h2>{description && <p className="mt-0.5 leading-relaxed text-muted">{description}</p>}</div>
    </div>
    {aside}
  </div>
}
export function PageHeading({ title, description, aside }: { title: string; description: string; aside?: ReactNode }) {
  return <div className="flex flex-wrap items-end justify-between gap-4">
    <div><p className="mb-2 font-mono text-xs font-semibold tracking-[.16em] text-primary uppercase">SupportSense AI</p><h1 className="text-3xl font-bold tracking-[-.05em] sm:text-4xl">{title}</h1><p className="mt-2 max-w-3xl leading-relaxed text-muted">{description}</p></div>{aside}
  </div>
}
export function Empty({ title, text, icon: Icon = Activity, action }: { title: string; text: string; icon?: LucideIcon; action?: ReactNode }) {
  return <div className="flex flex-col items-center justify-center gap-2 px-3 py-6 text-center">
    <span className="grid size-11 place-items-center rounded-[14px] border border-blue-100 bg-white text-primary shadow-sm"><Icon size={20} /></span>
    <p className="font-display text-base font-semibold">{title}</p><p className="max-w-xs leading-relaxed text-muted">{text}</p>{action}
  </div>
}
export function Connection() {
  const { ready, health } = useWorkspace()
  const connected = !!health.data && !health.isError
  const label = ready ? 'Model online' : health.isPending ? 'Checking API' : connected ? 'Model unavailable' : 'API disconnected'
  return <span role="status" className={`inline-flex min-h-7 items-center gap-2 rounded-full border px-2.5 text-xs font-semibold whitespace-nowrap ${ready ? 'border-green-200 bg-green-50 text-green-800' : 'border-blue-100 bg-ice text-secondary'}`}>
    <span className={`size-1.5 rounded-full ${ready ? 'bg-success shadow-[0_0_0_3px_#16a34a22]' : 'bg-warning shadow-[0_0_0_3px_#f59e0b22]'}`} />{label}
  </span>
}
export function Offline() {
  const { health } = useWorkspace()
  return <div className="rounded-xl border border-blue-100 bg-ice p-4 text-secondary">
    <p>{health.isPending ? 'Checking the API connection…' : 'Live inference is unavailable. Start FastAPI and verify the API URL and allowed origins, or use the original Streamlit app.'}</p>
    {!health.isPending && <div className="mt-2 flex flex-wrap items-center gap-2"><button className={secondary} onClick={() => void health.refetch()} disabled={health.isFetching}>Retry connection</button><a className={button} href={streamlit} target="_blank" rel="noreferrer">Open Streamlit <ArrowRight size={15} /></a></div>}
  </div>
}
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const node = ref.current
    const previous = document.activeElement
    node?.showModal()
    node?.querySelector<HTMLElement>('[data-modal-focus]')?.focus()
    return () => {
      node?.close()
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])
  return <dialog ref={ref} aria-labelledby={id} onCancel={event => { event.preventDefault(); onClose() }}
    className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-auto rounded-[22px] border border-line bg-white p-5 text-ink shadow-2xl sm:p-6">
    <div className="mb-3 flex items-center justify-between gap-3"><h2 id={id} className="text-xl font-bold">{title}</h2><button className={iconButton} aria-label="Close dialog" onClick={onClose}><X size={20} /></button></div>{children}
  </dialog>
}
export function Metric({ icon: Icon, label, value, detail, tone = 'blue' }: { icon: LucideIcon; label: string; value: string | number; detail: string; tone?: 'blue' | 'cyan' | 'slate' }) {
  return <Card className="group p-4 transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 sm:p-5">
    <div className="flex items-center gap-2.5"><span className={`grid size-9 shrink-0 place-items-center rounded-[11px] ${tone === 'cyan' ? 'bg-sky-50 text-sky-800' : tone === 'slate' ? 'bg-slate-100 text-secondary' : 'bg-ice text-primary'}`}><Icon size={17} strokeWidth={1.8} /></span><h2 className="text-sm leading-tight font-semibold text-muted">{label}</h2></div>
    <p className="mt-3 font-display text-[32px] leading-none font-bold tracking-[-.055em] tabular-nums">{value}</p><p className="mt-2 text-sm text-muted">{detail}</p>
  </Card>
}

const leftNodes = [[18,94],[48,52],[74,130],[42,184],[82,218],[111,69],[119,163],[145,110],[152,197],[166,44],[186,77],[177,144],[202,192],[211,123]]
const rightNodes = [[527,65],[512,109],[553,142],[521,188],[484,219],[475,54],[454,148],[426,105],[429,195],[391,48],[389,79],[406,141],[386,179],[464,93]]
export function NeuralArt({ active = false, className = '' }: { active?: boolean; className?: string }) {
  const svg = useRef<SVGSVGElement>(null)
  const reduced = useReducedMotion()
  const id = useId().replaceAll(':', '')
  const specs = [...leftNodes, ...rightNodes].map(([x, y], i) => {
    const end = i < leftNodes.length ? 251 : 332
    const endY = 95 + i % 6 * 13
    return { x, y, d: `M ${x} ${y} C ${(x + end) / 2} ${y}, ${(x + end) / 2} ${endY}, ${end} ${endY}` }
  })
  useEffect(() => {
    if (reduced || !svg.current) return
    const context = gsap.context(() => {
      svg.current?.querySelectorAll<SVGCircleElement>('[data-particle]').forEach((dot, i) => {
        const path = svg.current?.querySelector<SVGPathElement>(`[data-edge="${i * 3}"]`)
        if (!path?.getTotalLength) return
        const length = path.getTotalLength()
        const progress = { value: 0 }
        gsap.to(progress, { value: 1, duration: active ? 1.25 : 3.2, repeat: -1, delay: i * .34, ease: 'none',
          onUpdate: () => {
            const point = path.getPointAtLength(length * progress.value)
            dot.setAttribute('cx', String(point.x))
            dot.setAttribute('cy', String(point.y))
            dot.setAttribute('opacity', String(Math.sin(Math.PI * progress.value)))
          },
        })
      })
    }, svg)
    return () => context.revert()
  }, [active, reduced])
  return <svg ref={svg} aria-hidden="true" className={className} viewBox="0 0 576 260" fill="none">
    <defs>
      <radialGradient id={`${id}glow`}><stop stopColor="#60a5fa" stopOpacity=".5"/><stop offset="1" stopColor="#60a5fa" stopOpacity="0"/></radialGradient>
      <linearGradient id={`${id}wire`}><stop stopColor="#60a5fa" stopOpacity=".3"/><stop offset=".5" stopColor="#3b82f6" stopOpacity=".64"/><stop offset="1" stopColor="#2563eb" stopOpacity=".25"/></linearGradient>
      <linearGradient id={`${id}chip`} x1="249" y1="83" x2="335" y2="175" gradientUnits="userSpaceOnUse"><stop stopColor="#60a5fa"/><stop offset=".5" stopColor="#2563eb"/><stop offset="1" stopColor="#1e3a8a"/></linearGradient>
      <pattern id={`${id}dots`} width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".75" fill="#60a5fa" fillOpacity=".38"/></pattern>
      <filter id={`${id}shadow`} x="-60%" width="220%" y="-60%" height="220%"><feDropShadow dx="0" dy="8" stdDeviation="11" floodColor="#2563eb" floodOpacity=".35"/></filter>
    </defs>
    <rect x="11" y="7" width="553" height="246" rx="20" fill={`url(#${id}dots)`}/>
    <ellipse cx="291" cy="129" rx="227" ry="126" fill={`url(#${id}glow)`}/>
    {[58, 78, 102, 125].map((r, i) => <circle key={r} cx="291" cy="129" r={r} stroke="#60a5fa" strokeWidth=".8" strokeOpacity={.35 - i * .06} strokeDasharray={i % 2 === 0 ? '3 6' : undefined} />)}
    {[...leftNodes.slice(0, 12), ...rightNodes.slice(0, 12)].map(([x, y], i) => {
      const [a, b] = (i < 12 ? leftNodes : rightNodes)[(i + 3) % 12]
      return <path key={i} d={`M${x},${y} L${a},${b}`} stroke="#60a5fa" strokeOpacity=".2" strokeWidth=".75"/>
    })}
    {specs.map(({ x, y, d }, i) => <g key={d}><path data-edge={i} d={d} stroke={`url(#${id}wire)`} strokeWidth={i % 4 === 0 ? 1.6 : 1} /><circle cx={x} cy={y} r={i % 4 === 0 ? 5 : 3} fill={i % 4 === 0 ? '#3b82f6' : '#f8fbff'} stroke="#60a5fa" strokeOpacity=".8" /><circle cx={x} cy={y} r={i % 4 === 0 ? 9 : 5.5} stroke="#60a5fa" strokeOpacity=".25"/></g>)}
    {Array.from({ length: 9 }, (_, i) => <circle key={i} data-particle r="2.6" fill="#fff" stroke="#2563eb" strokeWidth="1.1" opacity="0"/>)}
    <rect x="238" y="76" width="106" height="106" rx="29" fill="#fff" fillOpacity=".57" stroke="#fff" strokeWidth="1.5"/>
    <rect x="244" y="82" width="94" height="94" rx="24" fill="#c7dfff" stroke="#93c5fd"/>
    <rect x="251" y="89" width="80" height="80" rx="19" fill={`url(#${id}chip)`} filter={`url(#${id}shadow)`} stroke="#93c5fd"/>
    <svg x="270" y="108" width="42" height="42" viewBox="0 0 24 24"><BrainCircuit size={24} stroke="#fff" strokeWidth={1.45} /></svg>
    <path d="M29 132h12m-6-6v12m475-98h12m-6-6v12m-90 183h10m-5-5v10m-232-21h8m-4-4v8" stroke="#60a5fa" strokeWidth="1.3" opacity=".7"/>
  </svg>
}
export function AnalyzeLink() { return <Link className={`${button} text-primary`} to="/playground">Analyze a query <ArrowRight size={16} /></Link> }
export function Help() { return <CircleHelp size={16} /> }
export function PageMotion({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  return <motion.div initial={reduced ? false : { opacity: .96, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : motionTokens.page, ease: premiumEase }} className="space-y-5">{children}</motion.div>
}
export async function copy(value: string, notify: (message: string) => void) {
  try { await navigator.clipboard.writeText(value); notify('Copied to clipboard.') }
  catch { notify('Clipboard access is unavailable. You can download the result instead.') }
}
