import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, readRecords, type Dataset, type Health, type ModelInfo, type Prediction, type RecordItem } from './data'

const storageKey = 'supportsense.history.v1'
type Privacy = { record: boolean; persist: boolean; query: boolean }
const defaults: Privacy = { record: true, persist: false, query: false }
function initial(): { privacy: Privacy; records: RecordItem[] } {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (saved?.privacy?.persist === true) return {
      privacy: { record: saved.privacy.record === true, persist: true, query: saved.privacy.query === true },
      records: readRecords(saved.records).map(({ query, ...item }) => saved.privacy.query === true ? { ...item, query } : item),
    }
  } catch { /* Storage may be unavailable. */ }
  return { privacy: defaults, records: [] as RecordItem[] }
}

function useWorkspaceState() {
  const [boot] = useState(initial)
  const [privacy, setPrivacy] = useState(boot.privacy)
  const [records, setRecords] = useState(boot.records)
  const [notice, notify] = useState('')
  const health = useQuery({ queryKey: ['health'], queryFn: ({ signal }) => api<Health>('/health', { signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]) }), refetchInterval: 20000, retry: false })
  const ready = !health.isError && !!health.data?.model_ready
  const model = useQuery({ queryKey: ['model'], queryFn: ({ signal }) => api<ModelInfo>('/api/v1/model/info', { signal }), enabled: ready, retry: false })
  const dataset = useQuery({ queryKey: ['dataset'], queryFn: ({ signal }) => api<Dataset>('/api/v1/dataset/summary', { signal }), enabled: !health.isError && !!health.data?.dataset_available, retry: false, staleTime: 300000 })
  useEffect(() => {
    try {
      if (privacy.persist) localStorage.setItem(storageKey, JSON.stringify({ privacy, records }))
      else localStorage.removeItem(storageKey)
    } catch { /* Current-page history remains available. */ }
  }, [privacy, records])
  useEffect(() => {
    if (notice) {
      const timeout = setTimeout(() => notify(''), 3200)
      return () => clearTimeout(timeout)
    }
  }, [notice])
  function updatePrivacy(key: keyof Privacy, value: boolean) {
    setPrivacy(prev => ({ ...prev, [key]: value }))
    if (key === 'query' && !value) setRecords(prev => prev.map(({ query: _query, ...item }) => item))
  }
  function record(result: Prediction, query: string) {
    if (!privacy.record) return
    setRecords(prev => [{ ...result, id: crypto.randomUUID(), timestamp: new Date().toISOString(), ...(privacy.query ? { query } : {}) }, ...prev].slice(0, 1000))
  }
  return { privacy, updatePrivacy, records, setRecords, record, notice, notify, health, ready, model, dataset }
}
const Workspace = createContext<ReturnType<typeof useWorkspaceState> | null>(null)
export function useWorkspace() {
  const state = useContext(Workspace)
  if (!state) throw new Error('Workspace provider missing')
  return state
}
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const state = useWorkspaceState()
  return <Workspace.Provider value={state}>{children}</Workspace.Provider>
}
