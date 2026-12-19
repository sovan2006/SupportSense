import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CodeXml, Copy, ExternalLink, Play, ShieldCheck } from 'lucide-react'
import { api, apiBase, examples } from './data'
import { Card, CardTitle, Connection, copy, field, Offline, PageHeading, primary, secondary } from './ui'
import { useWorkspace } from './workspace'

const endpoints = [
  { method: 'GET', path: '/health', description: 'Service readiness, availability, and request limits.', response: '{ status, model_ready, dataset_available, max_query_length, max_batch_size }' },
  { method: 'GET', path: '/api/v1/model/info', description: 'Configuration read from the loaded model.', response: '{ model, intent_count, max_sequence_length, vocabulary_limit, embedding_dimensions, parameter_count, layers, … }' },
  { method: 'GET', path: '/api/v1/intents', description: 'Return classes from the original label encoder.', response: '{ intents: string[] }' },
  { method: 'POST', path: '/api/v1/predict', description: 'Classify one nonblank customer query.', response: '{ intent: string, confidence: number, model: string, inference_time_ms: number, input_token_count: number }', body: { query: examples[0] } },
  { method: 'POST', path: '/api/v1/predict/batch', description: 'Classify a bounded array of queries in order.', response: 'Prediction[]', body: { queries: examples.slice(0, 2).map(query => ({ query })) } },
  { method: 'GET', path: '/api/v1/dataset/summary', description: 'CSV counts and distributions.', response: '{ samples, columns, intents, categories, text_lengths }' },
  { method: 'GET', path: '/api/v1/dataset/samples', description: 'Server-paginated rows. Accepts search, category, intent, page, and page_size.', response: '{ rows, total, page, page_size }' },
  { method: 'GET', path: '/api/v1/dataset/export', description: 'Filtered reference CSV download. Accepts search, category, and intent.', response: 'text/csv' },
]
const code = {
  cURL: `curl -X POST "${apiBase}/api/v1/predict" \\\n  -H 'Content-Type: application/json' \\\n  -d '${JSON.stringify({ query: examples[0] })}'`,
  JavaScript: `const response = await fetch('${apiBase}/api/v1/predict', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify({ query: '${examples[0]}' }),\n});\nif (!response.ok) throw new Error(await response.text());\nconsole.log(await response.json());`,
  Python: `import requests\n\nr = requests.post("${apiBase}/api/v1/predict",\n    json={"query": "${examples[0]}"}, timeout=45)\nr.raise_for_status()\nprint(r.json())`,
}
const pre = 'max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-blue-100 bg-ice p-3 font-mono text-sm text-secondary'
export function ApiDocs() {
  const { ready, health, notify } = useWorkspace()
  const [language, setLanguage] = useState<keyof typeof code>('cURL')
  const [selected, setSelected] = useState(3)
  const endpoint = endpoints[selected]
  const [body, setBody] = useState(JSON.stringify(endpoints[3].body, null, 2))
  const [response, setResponse] = useState('')
  const [pending, setPending] = useState(false)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  const requiresModel = endpoint.method === 'POST' || endpoint.path.endsWith('/info') || endpoint.path.endsWith('/intents')
  async function test(event: FormEvent) {
    event.preventDefault()
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    setResponse('')
    try {
      if (endpoint.body) JSON.parse(body)
      const options = { method: endpoint.method, ...(endpoint.body ? { headers: { 'Content-Type': 'application/json' }, body } : {}), signal: AbortSignal.any([controller.signal, AbortSignal.timeout(45000)]) }
      if (endpoint.path.endsWith('/export')) {
        const out = await fetch(`${apiBase}${endpoint.path}`, options)
        if (!out.ok) throw new Error(`HTTP ${out.status}`)
        setResponse(`HTTP ${out.status} · Content-Type: ${out.headers.get('content-type')}`)
        await out.body?.cancel()
      } else {
        const data = await api(endpoint.path, options)
        setResponse(JSON.stringify(data, null, 2))
      }
    } catch (error) { if (!controller.signal.aborted) setResponse(error instanceof SyntaxError ? 'Enter valid JSON before sending a request.' : error instanceof Error ? error.message : 'Request failed.') }
    finally { if (!controller.signal.aborted) setPending(false) }
  }
  return <>
    <PageHeading title="API Documentation" description="Integrate directly with the FastAPI service running the trained TensorFlow classifier." aside={<a href={`${apiBase}/docs`} className={secondary} target="_blank" rel="noreferrer">Swagger UI <ExternalLink size={16} /></a>} />
    <Card className="p-5"><CardTitle title="API base URL" description="Configured through VITE_API_BASE_URL." icon={CodeXml} aside={<Connection />} /><code className={`${pre} mt-3 block`}>{apiBase}</code></Card>
    {!ready && <Offline />}
    <div className="grid gap-4 xl:grid-cols-2">
      <Card className="p-5"><CardTitle title="Endpoints" description="Select an endpoint to view its request and response." />
        <div className="mt-3 space-y-1">{endpoints.map((item, index) => <button disabled={pending} aria-pressed={selected === index} className={`flex min-h-11 w-full items-center gap-2 rounded-xl border px-2.5 text-left ${index === selected ? 'border-blue-200 bg-ice' : 'border-transparent hover:bg-canvas'}`} key={item.path} onClick={() => { setSelected(index); setBody(item.body ? JSON.stringify(item.body, null, 2) : ''); setResponse('') }}><span className="shrink-0 font-mono text-xs font-bold text-primary">{item.method}</span><code className="min-w-0 break-all">{item.path}</code></button>)}</div>
        <p className="mt-3 text-muted">Errors: 422 invalid input, 429 model busy, 500 inference failed, 503 model or dataset unavailable.</p>
      </Card>
      <Card className="p-5"><CardTitle title="Request tester" description={endpoint.description} />
        <p className="mt-3 font-semibold">Response schema</p><pre className={`${pre} mt-1`}>{endpoint.response}</pre>
        <form className="mt-3 space-y-3" onSubmit={test}>{endpoint.body && <label className="flex flex-col gap-1 font-semibold">JSON request body<textarea className={`${field} min-h-28 p-3 font-mono font-normal`} value={body} onChange={e => setBody(e.target.value)} disabled={pending} spellCheck={false} /></label>}
          <p className="text-muted">Requests sent here do not enter Playground history.</p>
          <button className={primary} disabled={pending || (requiresModel ? !ready : (!health.data || health.isError) && endpoint.path !== '/health')}><Play size={16} /> {pending ? 'Sending…' : 'Send request'}</button>
        </form>
        {response && <pre role="status" className={`${pre} mt-4`}>{response}</pre>}
      </Card>
    </div>
    <Card className="p-5"><CardTitle title="Integration examples" aside={<button className={secondary} onClick={() => void copy(code[language], notify)}><Copy size={16} /> Copy code</button>} />
      <div className="my-3 flex flex-wrap gap-2">{Object.keys(code).map(item => <button className={item === language ? primary : secondary} key={item} aria-pressed={item === language} onClick={() => setLanguage(item as keyof typeof code)}>{item}</button>)}</div>
      <pre className={pre}>{code[language]}</pre>
    </Card>
  </>
}

export function PrivacySettings() {
  const { privacy, updatePrivacy } = useWorkspace()
  return <>
    <PageHeading title="Settings" description="Control what prediction history stores. Nothing is synced to a server or shared between devices." />
    <Card className="p-5"><CardTitle title="Prediction privacy" description="The FastAPI service processes the query without storing it in a database." icon={ShieldCheck} />
      <div className="mt-4 divide-y divide-line">{([
        ['record', 'Record predictions', 'Record intent, confidence, inference duration, and timestamp in memory. Disabling stops new records.'],
        ['persist', 'Keep history after reload', 'Save history in this browser only. Turning this off removes the saved copy, but keeps the current session.'],
        ['query', 'Include raw customer queries', 'Opt in only if appropriate. Turning this off removes saved query text from existing records.'],
      ] as const).map(([key, title, description]) => <label key={key} className="flex min-h-16 cursor-pointer items-center justify-between gap-4 py-3">
        <span><span className="block font-semibold">{title}</span><span className="block text-muted">{description}</span></span>
        <span className="relative grid h-11 w-12 shrink-0 place-items-center"><input type="checkbox" role="switch" aria-label={title} className="peer absolute inset-0 size-full cursor-pointer opacity-0" checked={privacy[key]} onChange={event => updatePrivacy(key, event.target.checked)} /><span aria-hidden="true" className="pointer-events-none h-6 w-11 rounded-full bg-slate-500 transition peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-primary after:absolute after:top-1/2 after:left-1 after:size-4 after:-translate-y-1/2 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" /></span>
      </label>)}</div>
    </Card>
  </>
}
