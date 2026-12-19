import { useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useReducedMotion } from 'framer-motion'
import { type Distribution } from './data'

const colors = ['#2563eb', '#60a5fa', '#1e3a8a', '#38bdf8', '#93c5fd', '#1d4ed8']
const show = (s: string) => s.replaceAll('_', ' ')

export default function Chart({ type, values, label, metric = 'Count' }: { type: 'area' | 'bar' | 'donut'; values: Distribution; label: string; metric?: string }) {
  const [hidden, setHidden] = useState<string[]>([])
  const reduced = useReducedMotion()
  const data = Object.entries(values).map(([name, value], i) => ({ name: show(name), value, color: colors[i % colors.length] }))
  const visible = data.filter(row => !hidden.includes(row.name))
  return <figure className="mt-2 min-w-0" aria-label={label}>
    <div className="h-[186px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        {type === 'area' ? <AreaChart data={data} margin={{ top: 12, left: 2, right: 18, bottom: 4 }}>
          <CartesianGrid stroke="#e2e8f0" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} minTickGap={20} /><YAxis allowDecimals={false} width={38} tick={{ fontSize: 12, fill: '#64748b' }} /><Tooltip /><Area dataKey="value" name={metric} stroke="#2563eb" strokeWidth={2.5} fill="#dbeafe" dot={{ r: 3 }} isAnimationActive={!reduced} />
        </AreaChart> : type === 'bar' ? <BarChart data={data} margin={{ top: 12, left: 2, right: 12, bottom: 4 }}>
          <CartesianGrid stroke="#e2e8f0" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} minTickGap={15} /><YAxis allowDecimals={false} width={42} tick={{ fontSize: 12, fill: '#64748b' }} /><Tooltip /><Bar dataKey="value" name="Count" fill="#2563eb" radius={[5, 5, 0, 0]} maxBarSize={42} isAnimationActive={!reduced} />
        </BarChart> : <PieChart><Tooltip /><Pie data={visible} dataKey="value" nameKey="name" innerRadius={50} outerRadius={76} paddingAngle={visible.length > 1 ? 2 : 0} isAnimationActive={!reduced}>{visible.map(row => <Cell fill={row.color} key={row.name} />)}</Pie></PieChart>}
      </ResponsiveContainer>
    </div>
    {type === 'donut' && <ul aria-label="Interactive chart legend" className="flex max-h-32 flex-wrap gap-x-2 overflow-auto">{data.map(row => <li key={row.name}><button aria-pressed={!hidden.includes(row.name)} onClick={() => setHidden(prev => prev.includes(row.name) ? prev.filter(name => name !== row.name) : [...prev, row.name])} className={`flex min-h-11 items-center gap-1.5 rounded-lg px-1.5 text-muted hover:bg-ice ${hidden.includes(row.name) ? 'line-through' : ''}`}><span className="size-2.5 shrink-0 rounded-full" style={{ background: row.color }} />{row.name} · {row.value}</button></li>)}</ul>}
    <details className="px-2"><summary className="flex min-h-11 items-center font-medium text-secondary">View chart data</summary><dl className="max-h-48 overflow-auto">{data.map(row => <div key={row.name} className="flex justify-between gap-2 border-t border-line px-2 py-1.5"><dt>{row.name}</dt><dd>{row.value.toLocaleString()}</dd></div>)}</dl></details>
  </figure>
}
