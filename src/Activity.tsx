import { useMemo, useState } from 'react'
import { Activity, BarChart3, BrainCircuit, ChevronLeft, ChevronRight, Clock3, Copy, Download, History, PieChart, Timer, Trash2 } from 'lucide-react'
import { band, bands, exportRecords, percent, summarize, titleIntent, type RecordItem } from './data'
import { AnalyzeLink, Card, CardTitle, copy, Empty, field, Metric, Modal, PageHeading, secondary } from './ui'
import { useWorkspace } from './workspace'
import Chart from './charts'

const initial = { search: '', intent: '', band: '', dates: '' }
function useFilters(records: RecordItem[]) {
  const [filters, set] = useState(initial)
  const filtered = useMemo(() => records.filter(row => {
    const matches = !filters.search || `${titleIntent(row.intent)} ${row.intent} ${row.query ?? ''}`.toLowerCase().includes(filters.search.trim().toLowerCase())
    const cutoff = filters.dates ? Date.now() - Number(filters.dates) * 86400000 : 0
    return matches && (!filters.intent || filters.intent === row.intent) && (!filters.band || filters.band === band(row.confidence)) && Date.parse(row.timestamp) >= cutoff
  }), [records, filters])
  return { filters, set, filtered, intents: [...new Set(records.map(row => row.intent))].sort() }
}
function Filters({ state, search = false, changed }: { state: ReturnType<typeof useFilters>; search?: boolean; changed?: () => void }) {
  const { filters, set, intents } = state
  function update(key: keyof typeof initial, value: string) { set(prev => ({ ...prev, [key]: value })); changed?.() }
  return <div className="flex flex-wrap items-end gap-2.5">
    {search && <label className="flex min-w-0 grow flex-col gap-1 font-medium">Search records<input className={field} placeholder="Search intent or saved query…" value={filters.search} onChange={e => update('search', e.target.value)} /></label>}
    <label className="flex min-w-0 flex-1 flex-col gap-1 font-medium">Intent<select className={field} value={filters.intent} onChange={e => update('intent', e.target.value)}><option value="">All intents</option>{intents.map(intent => <option key={intent} value={intent}>{titleIntent(intent)}</option>)}</select></label>
    <label className="flex min-w-0 flex-1 flex-col gap-1 font-medium">Confidence<select className={field} value={filters.band} onChange={e => update('band', e.target.value)}><option value="">All confidence bands</option>{bands.map(item => <option key={item}>{item}</option>)}</select></label>
    <label className="flex min-w-0 flex-1 flex-col gap-1 font-medium">Date range<select className={field} value={filters.dates} onChange={e => update('dates', e.target.value)}><option value="">All dates</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></label>
    <button className={secondary} onClick={() => { set(initial); changed?.() }}>Reset filters</button>
  </div>
}
export function Analytics() {
  const { records } = useWorkspace()
  const state = useFilters(records)
  const stats = summarize(state.filtered)
  return <>
    <PageHeading title="Intent Analytics" description="Analyze actual predictions saved in this browser. Records are not shared across devices." aside={<button className={secondary} onClick={() => exportRecords(state.filtered)} disabled={!stats.count}><Download size={17} /> Export CSV</button>} />
    <Card className="p-4"><Filters state={state} /></Card>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={Activity} label="Recorded predictions" value={stats.count} detail={`${stats.low} low-confidence predictions`} />
      <Metric icon={BarChart3} label="Average confidence" value={stats.confidence === null ? '—' : percent(stats.confidence)} detail="Mean top-class probability" />
      <Metric icon={BrainCircuit} label="Most frequent intent" value={stats.topIntent ? titleIntent(stats.topIntent) : '—'} detail="Among filtered records" />
      <Metric icon={Timer} label="Mean inference duration" value={stats.duration === null ? '—' : `${stats.duration.toFixed(1)} ms`} detail={stats.count ? `${Math.min(...state.filtered.map(row => row.inference_time_ms)).toFixed(0)}–${Math.max(...state.filtered.map(row => row.inference_time_ms)).toFixed(0)} ms range` : 'Measured by FastAPI'} />
    </div>
    {!stats.count ? <Card><Empty title={records.length ? 'No matching predictions' : 'No analytics to display yet'} text={records.length ? 'Try resetting the filters.' : 'Analyze a query with history enabled to begin building your analytics.'} action={<AnalyzeLink />} /></Card> :
      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-4"><CardTitle title="Prediction activity" icon={Activity} description="Dates shown in UTC." /><Chart type="area" values={Object.fromEntries(Object.entries(stats.activity).sort())} label="Recorded predictions by day" /></Card>
        <Card className="p-4"><CardTitle title="Confidence distribution" icon={BarChart3} /><Chart type="bar" values={stats.confidenceBands} label="Recorded predictions by confidence band" /></Card>
        <Card className="p-4"><CardTitle title="Intent distribution" icon={PieChart} /><Chart type="donut" values={stats.intents} label="Recorded predictions by intent" /></Card>
        <Card className="p-4"><CardTitle title="Intent frequency" icon={BrainCircuit} /><ul className="mt-2 space-y-2">{Object.entries(stats.intents).sort((a, b) => b[1] - a[1]).map(([intent, count]) => <li key={intent}><div className="flex justify-between gap-2"><span>{titleIntent(intent)}</span><span>{count}</span></div><div aria-hidden="true" className="h-2 rounded-full bg-ice"><div className="h-2 rounded-full bg-primary" style={{ width: `${count / stats.count * 100}%` }} /></div></li>)}</ul></Card>
      </div>}
  </>
}

export function Pagination({ page, count, size, set }: { page: number; count: number; size: number; set: (value: number) => void }) {
  const total = Math.max(1, Math.ceil(count / size))
  return <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-2 text-muted">
    <p>{count ? `${(page - 1) * size + 1}–${Math.min(page * size, count)} of ${count.toLocaleString()}` : '0 results'}</p>
    <div className="flex items-center gap-2"><button className={`${secondary} px-2.5`} aria-label="Previous page" disabled={page <= 1} onClick={() => set(page - 1)}><ChevronLeft size={18} /></button><span>Page {page} of {total.toLocaleString()}</span><button className={`${secondary} px-2.5`} aria-label="Next page" disabled={page >= total} onClick={() => set(page + 1)}><ChevronRight size={18} /></button></div>
  </div>
}
export function HistoryPage() {
  const { records, setRecords, notify, privacy } = useWorkspace()
  const state = useFilters(records)
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState('new')
  const [confirm, setConfirm] = useState(false)
  const [selected, setSelected] = useState<RecordItem | null>(null)
  const sorted = [...state.filtered].sort((a, b) => sort === 'high' ? b.confidence - a.confidence : sort === 'old' ? a.timestamp.localeCompare(b.timestamp) : b.timestamp.localeCompare(a.timestamp))
  const displayPage = Math.min(page, Math.max(1, Math.ceil(sorted.length / 8)))
  const visible = sorted.slice((displayPage - 1) * 8, displayPage * 8)
  return <>
    <PageHeading title="Prediction History" description={`${privacy.persist ? 'Stored only in this browser.' : 'Stored in memory until you reload or leave this app.'} Raw query storage is opt-in.`} aside={<div className="flex flex-wrap gap-2"><button className={secondary} onClick={() => exportRecords(sorted)} disabled={!sorted.length}><Download size={16} /> Export CSV</button><button className={secondary} onClick={() => setConfirm(true)} disabled={!records.length}><Trash2 size={16} /> Clear history</button></div>} />
    <Card className="p-5">
      <CardTitle title="Prediction records" description={privacy.record ? 'Recording enabled' : 'Recording is disabled in Settings'} icon={History} />
      <div className="my-4"><Filters state={state} search changed={() => setPage(1)} /></div>
      <div className="flex justify-end"><label className="flex items-center gap-2 text-muted">Sort by<select className={field} value={sort} onChange={e => { setSort(e.target.value); setPage(1) }}><option value="new">Newest</option><option value="old">Oldest</option><option value="high">Confidence</option></select></label></div>
      {!visible.length ? <Empty icon={Clock3} title={records.length ? 'No matching records' : 'No predictions recorded'} text={records.length ? 'Try a different search or reset your filters.' : 'Analyze a query to start building your prediction history.'} action={<AnalyzeLink />} /> :
        <div tabIndex={0} aria-label="Scrollable prediction records table" className="my-3 overflow-x-auto"><table className="w-full min-w-[580px] text-left"><thead className="bg-ice text-secondary"><tr>{['Intent', 'Confidence', 'Date', 'Actions'].map(x => <th className="p-2.5" key={x}>{x}</th>)}</tr></thead><tbody>{visible.map(row => <tr className="border-b border-line" key={row.id}><td className="p-2.5 font-semibold">{titleIntent(row.intent)}</td><td className="p-2.5 tabular-nums">{percent(row.confidence)}</td><td className="p-2.5">{new Date(row.timestamp).toLocaleString()}</td><td className="p-2.5"><button className={secondary} onClick={() => setSelected(row)}>Details</button></td></tr>)}</tbody></table></div>}
      <Pagination page={displayPage} count={sorted.length} size={8} set={setPage} />
    </Card>
    {confirm && <Modal title="Clear prediction history?" onClose={() => setConfirm(false)}><p className="text-muted">This removes all {records.length} records from this browser and its analytics.</p><div className="mt-4 flex flex-wrap gap-2"><button className={secondary} onClick={() => setConfirm(false)}>Cancel</button><button className={`${secondary} text-error`} onClick={() => { setRecords([]); setConfirm(false); setPage(1); notify('Prediction history cleared.') }}>Clear all records</button></div></Modal>}
    {selected && <Modal title={titleIntent(selected.intent)} onClose={() => setSelected(null)}>
      <p className="text-muted">{percent(selected.confidence)} · {band(selected.confidence)} · {selected.model} · {selected.inference_time_ms.toFixed(1)} ms</p><p className="mt-3 break-words">{selected.query ?? 'Raw query was not saved.'}</p><div className="mt-4 flex flex-wrap gap-2"><button className={secondary} onClick={() => void copy(JSON.stringify(selected, null, 2), notify)}><Copy size={16} /> Copy result</button><button className={`${secondary} text-error`} onClick={() => { setRecords(records.filter(row => row.id !== selected.id)); setSelected(null); notify('Prediction removed.') }}><Trash2 size={16} /> Delete record</button></div>
    </Modal>}
  </>
}
