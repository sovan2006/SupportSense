import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Database, Download, Search } from 'lucide-react'
import { api, apiBase, download, titleIntent, type DatasetRow } from './data'
import { Card, CardTitle, Empty, field, Modal, PageHeading, secondary } from './ui'
import { useWorkspace } from './workspace'
import Chart from './charts'
import { Pagination } from './Activity'

export default function DatasetExplorer() {
  const { dataset, health, notify } = useWorkspace()
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const [intent, setIntent] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<DatasetRow | null>(null)
  const [exporting, setExporting] = useState(false)
  useEffect(() => { const timer = setTimeout(() => { setTerm(search.trim()); setPage(1) }, 220); return () => clearTimeout(timer) }, [search])
  const filters = new URLSearchParams({ search: term, category, intent })
  const size = 10
  const rows = useQuery({
    queryKey: ['dataset-rows', term, category, intent, page],
    enabled: !!dataset.data && !health.isError,
    queryFn: ({ signal }) => api<{ rows: DatasetRow[]; total: number }>(`/api/v1/dataset/samples?${filters}&page=${page}&page_size=${size}`, { signal }),
    retry: false,
  })
  async function exportCSV() {
    setExporting(true)
    try {
      const response = await fetch(`${apiBase}/api/v1/dataset/export?${filters}`, { signal: AbortSignal.timeout(60000) })
      if (!response.ok) throw new Error()
      download('supportsense-dataset.csv', await response.blob())
    } catch { notify('Dataset export failed. Check the API connection.') }
    finally { setExporting(false) }
  }
  return <>
    <PageHeading title="Dataset Explorer" description="Explore the original Bitext support dataset. Responses shown are reference dataset content, not AI-generated replies." aside={<button className={secondary} onClick={() => void exportCSV()} disabled={!dataset.data || health.isError || exporting}><Download size={17} /> {exporting ? 'Exporting…' : 'Export filtered CSV'}</button>} />
    {!dataset.data || health.isError ? <Card><Empty icon={Database} title={health.isPending || dataset.isFetching ? 'Loading dataset metadata' : 'Dataset API unavailable'} text="Start FastAPI to view live distributions and browse paginated rows." action={<button className={secondary} onClick={() => { void health.refetch(); if (health.data?.dataset_available) void dataset.refetch() }}>Retry connection</button>} /></Card> : <>
      <Card className="p-4"><CardTitle title={`${dataset.data.samples.toLocaleString()} reference samples`} description={`Columns: ${dataset.data.columns.join(', ')} · ${Object.keys(dataset.data.categories).length} categories · ${Object.keys(dataset.data.intents).length} intents`} icon={Database} /></Card>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="p-4"><CardTitle title="Intent distribution" /><Chart type="donut" values={dataset.data.intents} label="Dataset samples by intent" /></Card>
        <Card className="p-4"><CardTitle title="Categories" /><Chart type="bar" values={dataset.data.categories} label="Dataset samples by category" /></Card>
        <Card className="p-4"><CardTitle title="Instruction length" description="Whitespace-separated words" /><Chart type="bar" values={dataset.data.text_lengths} label="Instruction length distribution" /></Card>
      </div>
      <Card className="p-4 sm:p-5">
        <CardTitle title="Reference samples" description="Search instructions and responses, then select a row to inspect it." icon={Search} />
        <div className="my-4 grid gap-3 md:grid-cols-3">
          <label className="flex min-w-0 flex-col gap-1 font-medium">Search dataset<input className={field} placeholder="Search instructions or responses…" maxLength={200} value={search} onChange={e => setSearch(e.target.value)} /></label>
          <label className="flex min-w-0 flex-col gap-1 font-medium">Category<select className={field} value={category} onChange={e => { setCategory(e.target.value); setPage(1) }}><option value="">All categories</option>{Object.keys(dataset.data.categories).map(name => <option key={name}>{name}</option>)}</select></label>
          <label className="flex min-w-0 flex-col gap-1 font-medium">Intent<select className={field} value={intent} onChange={e => { setIntent(e.target.value); setPage(1) }}><option value="">All intents</option>{Object.keys(dataset.data.intents).map(name => <option key={name} value={name}>{titleIntent(name)}</option>)}</select></label>
        </div>
        {rows.isPending ? <p role="status" className="py-4 text-muted">Loading rows…</p> : rows.isError ? <p role="alert" className="py-4 text-error">{rows.error.message} <button className={secondary} onClick={() => void rows.refetch()}>Retry</button></p> :
          rows.data?.rows.length ? <div tabIndex={0} aria-label="Scrollable dataset table" className="overflow-x-auto"><table className="w-full min-w-[620px] text-left"><thead className="bg-ice text-secondary"><tr>{['Instruction', 'Category', 'Intent', 'Details'].map(label => <th key={label} className="p-2.5">{label}</th>)}</tr></thead><tbody>{rows.data.rows.map(row => <tr key={row.id} className="border-b border-line"><td className="p-2.5">{row.instruction}</td><td className="p-2.5">{row.category}</td><td className="p-2.5">{titleIntent(row.intent)}</td><td className="p-2.5"><button className={secondary} onClick={() => setSelected(row)} aria-label={`View dataset row ${row.id}`}>View</button></td></tr>)}</tbody></table></div> : <Empty title="No matching samples" text="Change the category, intent, or search text." />}
        <Pagination page={page} count={rows.data?.total ?? 0} size={size} set={setPage} />
      </Card>
    </>}
    {selected && <Modal title={`Dataset sample #${selected.id}`} onClose={() => setSelected(null)}>
      <dl className="space-y-4">{[['Instruction', selected.instruction], ['Category', selected.category], ['Intent', selected.intent], ['Flags', selected.flags], ['Reference response', selected.response]].map(([label, value]) => <div key={label}><dt className="font-semibold">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-muted">{value}</dd></div>)}</dl>
    </Modal>}
  </>
}
