import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useForm } from 'react-hook-form'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowRight, BrainCircuit, CircleCheck, Copy, Download, FlaskConical, MessageSquareText, RotateCcw, ScanLine, Sparkles } from 'lucide-react'
import { band, download, examples, motionTokens, percent, predict, premiumEase, titleIntent, type Prediction } from './data'
import { Card, CardTitle, Connection, copy, Empty, NeuralArt, Offline, PageHeading, primary, secondary } from './ui'
import { useWorkspace } from './workspace'

const pipeline = ['Customer query', 'Tokenizer', 'Integer sequence', 'Sequence padding', 'Neural network', 'Softmax probabilities', 'Predicted intent']

function ConfidenceRing({ confidence }: { confidence: number }) {
  const reduced = useReducedMotion()
  return <div className="relative grid size-36 place-items-center">
    <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
      <circle cx="50" cy="50" r="42" stroke="#dbeafe" strokeWidth="6" fill="none" />
      <motion.circle cx="50" cy="50" r="42" stroke={confidence < .5 ? '#b45309' : '#2563eb'} strokeWidth="6" fill="none" strokeLinecap="round" initial={{ pathLength: reduced ? confidence : 0 }} animate={{ pathLength: confidence }} transition={{ duration: reduced ? 0 : motionTokens.chart, ease: premiumEase }} />
    </svg>
    <div className="text-center"><p className="font-display text-2xl font-bold tabular-nums">{percent(confidence)}</p><p className="text-muted">Confidence</p></div>
  </div>
}
function PredictionResult({ result, reset }: { result: Prediction; reset: () => void }) {
  const { notify } = useWorkspace()
  return <div className="mt-4 space-y-4" aria-live="polite">
    <div className="flex flex-col items-center gap-1 rounded-2xl border border-blue-100 bg-[image:var(--gradient-surface)] p-4 text-center">
      <span className="flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wider text-primary uppercase"><CircleCheck size={15} /> Predicted intent</span>
      <h3 className="text-2xl font-bold tracking-tight">{titleIntent(result.intent)}</h3><code className="text-sm break-all text-muted">{result.intent}</code>
      <ConfidenceRing confidence={result.confidence} />
      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-secondary">{band(result.confidence)} confidence</span>
      <p className="mt-2 text-muted">A model probability, not a guarantee of correctness.</p>
    </div>
    {result.confidence < .5 && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">The model is uncertain about this classification. Consider providing additional context.</p>}
    <dl className="grid grid-cols-2 gap-3 rounded-xl border border-line p-3 sm:grid-cols-3">{[
      ['Model', result.model], ['Inference time', `${result.inference_time_ms.toFixed(1)} ms`], ['Input tokens', result.input_token_count ?? '—'],
    ].map(([label, value]) => <div key={label}><dt className="text-muted">{label}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>)}</dl>
    <div className="flex flex-wrap gap-2"><button className={secondary} onClick={() => void copy(JSON.stringify(result, null, 2), notify)}><Copy size={16} /> Copy result</button><button className={secondary} onClick={() => download('supportsense-prediction.json', JSON.stringify(result, null, 2))}><Download size={16} /> JSON</button><button className={secondary} onClick={reset}><RotateCcw size={16} /> Analyze another</button></div>
  </div>
}
export default function Playground() {
  const location = useLocation()
  const { ready, health, record } = useWorkspace()
  const limit = health.data?.max_query_length ?? 2000
  const { register, handleSubmit, setValue, watch, setFocus, clearErrors, formState: { errors } } = useForm<{ query: string }>({ defaultValues: { query: typeof location.state?.query === 'string' ? location.state.query : '' } })
  const query = watch('query')
  const controller = useRef<AbortController | null>(null)
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<Prediction | null>(null)
  const [error, setError] = useState('')
  const reduced = useReducedMotion()
  useEffect(() => () => controller.current?.abort(), [])
  const analyze = handleSubmit(async ({ query }) => {
    if (!ready || controller.current) return
    setError('')
    setResult(null)
    setPending(true)
    const request = new AbortController()
    controller.current = request
    try {
      const response = await predict(query, request.signal)
      if (!request.signal.aborted) { setResult(response); record(response, query) }
    } catch (err) {
      if (!request.signal.aborted) setError(err instanceof Error ? err.message : 'Inference failed.')
    } finally {
      controller.current = null
      if (!request.signal.aborted) setPending(false)
    }
  })
  function reset() { setResult(null); setError(''); clearErrors(); setValue('query', ''); setFocus('query') }
  return <>
    <PageHeading title="AI Playground" description="Classify a customer support query with the original trained TensorFlow model." aside={<Connection />} />
    {!ready && <Offline />}
    <div className="grid gap-4 xl:grid-cols-2">
      <Card className="p-5 sm:p-6">
        <CardTitle title="Input Workspace" description="Enter a query or start with a Streamlit example." icon={MessageSquareText} />
        <form className="mt-5 space-y-4" onSubmit={analyze}>
          <div><div className="mb-2 flex items-center justify-between gap-3"><label htmlFor="customer-query" className="font-semibold">Customer query</label><span className="font-mono text-xs text-muted">{Array.from(query).length} / {limit}</span></div>
            <textarea id="customer-query" {...register('query', { validate: value => !!value.trim() && Array.from(value).length <= limit || `Enter a nonblank query of up to ${limit} characters.` })} aria-invalid={!!errors.query} aria-describedby={errors.query ? 'query-error' : 'query-hint'} disabled={pending} onKeyDown={event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); void analyze() } }} className="min-h-44 w-full resize-y rounded-2xl border border-line bg-canvas/80 p-4 leading-relaxed placeholder:text-muted" placeholder="e.g. Why was my card payment declined?" />
            {errors.query && <p id="query-error" role="alert" className="mt-1 text-error">{errors.query.message}</p>}
            <p id="query-hint" className="mt-1 text-muted">Avoid entering account details or other sensitive information.</p></div>
          <div className="flex flex-wrap items-center gap-2"><button className={primary} disabled={!ready || pending}><Sparkles size={17} /> {pending ? 'Analyzing…' : 'Analyze Intent'}</button><button type="button" className={secondary} disabled={pending || !query} onClick={reset}>Clear input</button><span className="sm:ml-auto text-muted"><kbd className="font-mono text-xs">Ctrl / ⌘ + Enter</kbd></span></div>
        </form>
        <div className="mt-5 border-t border-line pt-4"><h3 className="mb-2 font-semibold">Try an example</h3><div className="flex flex-wrap gap-2">{examples.map(example => <button key={example} className="min-h-11 rounded-xl border border-blue-100 bg-ice px-3 text-left font-medium text-secondary hover:border-accent disabled:opacity-60" disabled={pending} onClick={() => { setValue('query', example); clearErrors(); setFocus('query') }}>{example}</button>)}</div></div>
      </Card>
      <Card className="p-5 sm:p-6">
        <CardTitle title="Prediction Result" description="Intent, confidence, and measured inference time." icon={BrainCircuit} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={pending ? 'pending' : result ? 'result' : error ? 'error' : 'empty'} initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : motionTokens.micro, ease: premiumEase }}>
            {pending ? <div className="relative mt-4 overflow-hidden rounded-xl border border-blue-100 bg-ice text-center" role="status"><div aria-hidden="true" className="pointer-events-none absolute inset-x-0 h-9 animate-scan bg-gradient-to-b from-transparent to-accent/35" /><NeuralArt active className="mx-auto max-h-56 w-full" /><p className="font-semibold">Analyzing query…</p><p className="p-3 text-muted">Conceptual inference visualization</p></div> :
              result ? <PredictionResult result={result} reset={reset} /> : error ? <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">{error}</p> :
              <div className="mt-4 rounded-2xl border border-dashed border-blue-200 bg-ice/65 py-5"><Empty icon={ScanLine} title="Ready for a query" text="Your model result will appear here after a successful API request." /></div>}
          </motion.div>
        </AnimatePresence>
      </Card>
    </div>
    <Card className="p-5"><CardTitle icon={FlaskConical} title="Inference pipeline" description="Conceptual visualization, not live stage telemetry." />
      <ol className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">{pipeline.map((stage, i) => <li className="flex items-center gap-2" key={stage}><span className="rounded-xl border border-blue-100 bg-ice px-3 py-2 font-medium text-secondary">{stage}</span>{i < pipeline.length - 1 && <><ArrowRight size={15} className="hidden text-primary sm:block"/><ArrowDown size={15} className="text-primary sm:hidden"/></>}</li>)}</ol>
    </Card>
  </>
}
