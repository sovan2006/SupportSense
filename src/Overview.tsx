import { lazy, Suspense, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Activity, ArrowRight, BrainCircuit, ChartNoAxesCombined, Clock3, Database, Layers3, ListFilter, Network, PieChart, Radio, ScanLine, Sparkles, Timer, Type } from 'lucide-react'
import { band, percent, reference, summarize, titleIntent } from './data'
import { AnalyzeLink, Card, CardTitle, Connection, Empty, field, Metric, NeuralArt, primary, secondary } from './ui'
import { useWorkspace } from './workspace'

const Chart = lazy(() => import('./charts'))

export default function Overview() {
  const { records, ready, health, model, dataset } = useWorkspace()
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const stats = summarize(records)
  const info = ready ? model.data : undefined
  const metrics = [
    { icon: Database, label: 'Dataset Samples', value: (dataset.data?.samples ?? reference.samples).toLocaleString('en-US'), detail: dataset.data ? 'Rows in the reference CSV' : 'Verified source dataset' },
    { icon: BrainCircuit, label: 'Selected Model', value: info?.model ?? reference.model, detail: 'Artificial neural network' },
    { icon: Type, label: 'Vocabulary Limit', value: (info?.vocabulary_limit ?? reference.vocabulary).toLocaleString('en-US'), detail: 'Tokenizer word limit' },
    { icon: ScanLine, label: 'Max Sequence Length', value: info?.max_sequence_length ?? reference.length, detail: 'Tokens per model input' },
  ]
  function openQuery(event: FormEvent) {
    event.preventDefault()
    void navigate('/playground', { state: { query } })
  }
  return <>
    <section className="relative isolate flex min-h-[273px] items-center overflow-hidden rounded-[24px] border border-blue-200/65 bg-[linear-gradient(109deg,#ffffff_0%,#f6faff_43%,#dcecff_100%)] px-5 py-7 shadow-glass sm:px-8 lg:px-9">
      <NeuralArt className="pointer-events-none absolute -right-[6%] bottom-0 -z-10 hidden h-full w-[57%] sm:block lg:right-[-2%] xl:right-[0%]" />
      <div className="max-w-xl sm:max-w-[58%]">
        <div className="mb-3 flex flex-wrap items-center gap-2.5"><span className="inline-flex min-h-7 items-center gap-1.5 rounded-full border border-blue-200/80 bg-white/80 px-2.5 font-mono text-xs font-semibold tracking-[.08em] text-primary uppercase"><Sparkles size={13} /> Intelligence Workspace</span><Connection /></div>
        <h1 className="font-display text-[clamp(2rem,4vw,3.25rem)] leading-[1.05] font-bold tracking-[-.062em]">Welcome to<br/><span className="text-primary">SupportSense AI</span></h1>
        <p className="mt-3 max-w-[425px] text-sm leading-relaxed text-muted sm:text-base">Turn customer queries into actionable intent with a trained neural network, real-time inference, and transparent model analytics.</p>
        <div className="mt-5 flex flex-wrap gap-2.5"><Link to="/playground" className={primary}><Sparkles size={16} /> Launch AI Playground <ArrowRight size={16} /></Link><Link to="/architecture" className={secondary}><Network size={16} /> Model Architecture</Link></div>
      </div>
    </section>
    <section aria-labelledby="snapshot" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 id="snapshot" className="text-xl font-bold tracking-[-.035em]">Workspace snapshot</h2><p className="mt-0.5 text-muted">A quick look at the dataset and trained model.</p></div><Link className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-semibold text-primary hover:bg-ice" to="/architecture">Model details <ArrowRight size={15} /></Link></div>
      <div className="grid grid-cols-1 gap-3 min-[430px]:grid-cols-2 xl:grid-cols-4">{metrics.map((metric, i) => <Metric key={metric.label} {...metric} tone={i === 2 ? 'cyan' : i === 3 ? 'slate' : 'blue'} />)}</div>
    </section>
    <div className="grid grid-cols-12 gap-4">
      <Card className="col-span-12 p-5 min-[880px]:col-span-7 xl:col-span-8">
        <CardTitle title="Prediction Activity" description="Actual inference requests recorded in this browser." icon={ChartNoAxesCombined} aside={<Link to="/analytics" className={`${secondary} px-3`}><ListFilter size={15} /> Analytics</Link>} />
        <div className="relative mt-4 min-h-[192px] overflow-hidden rounded-xl border border-blue-100 bg-[linear-gradient(180deg,#f8fbff,#fff)]">
          {stats.count ? <Suspense fallback={<p className="p-4 text-muted">Loading chart…</p>}><Chart type="area" values={stats.activity} label="Predictions by UTC date" /></Suspense> :
            <><div aria-hidden="true" className="absolute inset-0 bg-[repeating-linear-gradient(to_bottom,transparent_0px,transparent_35px,#dbeafe80_36px,#dbeafe80_37px)]"/><div className="relative"><Empty title="No predictions yet" text="Analyze your first query to see activity here." action={<AnalyzeLink />} /></div></>}
        </div>
      </Card>
      <Card className="col-span-12 p-5 min-[880px]:col-span-5 xl:col-span-4">
        <CardTitle title="Intent Distribution" description="Recognized intents across your predictions." icon={PieChart} />
        {stats.count ? <Suspense fallback={<p className="p-4 text-muted">Loading chart…</p>}><Chart type="donut" values={stats.intents} label="Predicted intents" /></Suspense> :
          <div className="mt-2 flex min-h-[188px] flex-col items-center justify-center text-center"><div aria-hidden="true" className="relative mb-3 grid size-[95px] place-items-center rounded-full border border-blue-100 bg-[conic-gradient(#d8e8ff_0deg_133deg,#edf5ff_133deg_236deg,#e2eeff_236deg_360deg)]"><span className="grid size-[72px] place-items-center rounded-full bg-white font-display text-2xl font-bold text-secondary">0</span></div><p className="font-semibold">No intents recorded</p><p className="mt-1 text-muted">Distribution appears after analysis.</p></div>}
      </Card>
      <Card className="col-span-12 p-5 md:col-span-7">
        <CardTitle title="Recent Predictions" description="The latest results saved to your history." icon={Clock3} aside={<Link className={`${secondary} px-3`} to="/history">View history <ArrowRight size={16} /></Link>} />
        {records.length ? <ul className="mt-3 divide-y divide-line">{records.slice(0, 4).map(row => <li className="flex flex-wrap justify-between gap-2 py-3" key={row.id}><span className="font-semibold">{titleIntent(row.intent)}</span><span className="text-muted">{percent(row.confidence)} · {band(row.confidence)} · {new Date(row.timestamp).toLocaleTimeString()}</span></li>)}</ul> : <Empty title="Nothing recorded" text="Results appear here if history is enabled." />}
      </Card>
      <Card className="col-span-12 p-5 md:col-span-5">
        <CardTitle title="Quick Intent Classifier" description="Take a query straight to the Playground." icon={Sparkles} />
        <form onSubmit={openQuery} className="mt-4 flex flex-wrap gap-2"><input className={`${field} min-w-44 flex-1`} aria-label="Customer query" placeholder="Enter a customer query…" value={query} onChange={event => setQuery(event.target.value)} /><button className={primary} disabled={!query.trim()}>Open in Playground <ArrowRight size={16} /></button></form>
      </Card>
      <Card className="col-span-12 p-5 md:col-span-6">
        <CardTitle title="Confidence Distribution" description="Presentation bands, not calibrated reliability." icon={Layers3} />
        {stats.count ? <Suspense fallback={<p className="p-4 text-muted">Loading chart…</p>}><Chart type="bar" values={stats.confidenceBands} label="Confidence distribution" /></Suspense> : <Empty title="Awaiting results" text="Confidence bands are calculated from recorded predictions." />}
      </Card>
      <Card className="col-span-12 p-5 md:col-span-6">
        <CardTitle title="System Health" description="Connection and inference performance." icon={Radio} aside={<Connection />} />
        <dl className="mt-3 divide-y divide-line">{[
          ['API', ready ? 'Serving predictions' : health.isPending ? 'Checking…' : health.isError ? 'Disconnected' : 'Model unavailable'],
          ['Supported intent classes', info ? String(info.intent_count) : `${reference.intents} · source artifact`],
          ['Recorded predictions', String(stats.count)],
          ['Average confidence', stats.confidence === null ? '—' : percent(stats.confidence)],
          ['Low-confidence predictions', String(stats.low)],
          ['Mean inference duration', stats.duration === null ? '—' : `${stats.duration.toFixed(1)} ms`],
        ].map(([label, value]) => <div className="flex justify-between gap-3 py-2.5" key={label}><dt className="text-muted">{label}</dt><dd className="text-right font-medium tabular-nums">{value}</dd></div>)}</dl>
        {!ready && <button className={`${secondary} mt-3`} onClick={() => void health.refetch()} disabled={health.isFetching}><Activity size={16} /> Retry connection</button>}
      </Card>
      <Card className="col-span-12 p-5 md:col-span-6"><CardTitle title="Model Configuration" description={`${info?.embedding_dimensions ?? reference.dimensions}-dimensional embeddings · post-padding and post-truncation`} icon={Timer} /><Link to="/architecture" className={`${secondary} mt-3`}>Explore architecture <ArrowRight size={16}/></Link></Card>
      <Card className="col-span-12 p-5 md:col-span-6"><CardTitle title="Dataset Overview" description="Browse original Bitext instructions, intents, categories, and reference responses." icon={Database} /><Link to="/dataset" className={`${secondary} mt-3`}>Explore dataset <ArrowRight size={16}/></Link></Card>
    </div>
  </>
}
