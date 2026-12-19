import { z } from 'zod'

export const repository = 'https://github.com/sovan2006/SupportSense'
export const streamlit = 'https://supportsense-knjrgwx8uvhzwuxbhr98xx.streamlit.app/'
export const apiBase = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/+$/, '')
export const examples = [
  'Why was my card payment declined?',
  'I want to cancel my transfer',
  "I don't recognize this transaction",
  'How can I change my PIN?',
  'My cash withdrawal failed',
]
export const reference = { samples: 26872, model: 'ANN', vocabulary: 10000, length: 30, dimensions: 128, intents: 27 }
export const motionTokens = { micro: .18, hover: .22, component: .32, card: .4, page: .5, stagger: .08, chart: 1, aurora: 24 }
export const premiumEase: [number, number, number, number] = [.22, 1, .36, 1]

const predictionSchema = z.object({
  intent: z.string().min(1),
  confidence: z.number().min(0).max(1),
  model: z.string(),
  inference_time_ms: z.number().nonnegative(),
  input_token_count: z.number().int().nonnegative().optional(),
})
export type Prediction = z.infer<typeof predictionSchema>
export type RecordItem = Prediction & { id: string; timestamp: string; query?: string }
export type Health = { status: string; model_ready: boolean; dataset_available: boolean; max_query_length: number; max_batch_size: number }
export type Layer = { name: string; type: string; output_shape: (number | null)[]; parameters: number; configuration: Record<string, string | number> }
export type ModelInfo = { model: string; intent_count: number; max_sequence_length: number; embedding_dimensions: number; vocabulary_limit: number; vocabulary_size: number; oov_token: string; parameter_count: number; input_shape: (number | null)[]; output_shape: (number | null)[]; file: string; file_size_bytes: number; layers: Layer[] }
export type Distribution = Record<string, number>
export type Dataset = { samples: number; columns: string[]; intents: Distribution; categories: Distribution; text_lengths: Distribution }
export type DatasetRow = { id: number; instruction: string; category: string; intent: string; response: string; flags: string }

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${apiBase}${path}`, { ...init, signal: init?.signal ?? AbortSignal.timeout(15000) })
  } catch (err) {
    if (init?.signal?.aborted) throw err
    throw new Error('Could not reach the inference API. Check the backend connection and CORS settings.')
  }
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error?.message ?? `API request failed (${response.status}).`)
  if (!payload) throw new Error('The API returned an invalid response.')
  return payload as T
}
export async function predict(query: string, signal: AbortSignal) {
  const payload = await api('/api/v1/predict', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query }), signal: AbortSignal.any([signal, AbortSignal.timeout(45000)]) })
  const result = predictionSchema.safeParse(payload)
  if (!result.success) throw new Error('The API returned an invalid prediction.')
  return result.data
}

export const bands = ['Very High', 'High', 'Moderate', 'Low'] as const
export const band = (v: number) => v >= .9 ? bands[0] : v >= .75 ? bands[1] : v >= .5 ? bands[2] : bands[3]
export const percent = (v: number) => `${(v * 100).toFixed(2)}%`
export const titleIntent = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, char => char.toUpperCase())
export const csvCell = (value: unknown) => {
  const text = String(value ?? '')
  return `"${(/^\s*[=+\-@]|^[\t\r\n]/.test(text) ? "'" + text : text).replaceAll('"', '""')}"`
}
export function download(name: string, content: Blob | string, type = 'application/json') {
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }))
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function exportRecords(records: RecordItem[]) {
  const header = ['timestamp', 'intent', 'confidence', 'model', 'inference_time_ms', 'query']
  download('supportsense-predictions.csv', [header.join(','), ...records.map(item => header.map(key => csvCell(item[key as keyof RecordItem])).join(','))].join('\r\n'), 'text/csv')
}
const recordSchema = predictionSchema.extend({ id: z.string(), timestamp: z.string().datetime(), query: z.string().optional() })
export function readRecords(value: unknown): RecordItem[] {
  return z.array(recordSchema).safeParse(value).data ?? []
}

export function summarize(records: RecordItem[]) {
  const count = records.length
  const confidence = count ? records.reduce((sum, row) => sum + row.confidence, 0) / count : null
  const duration = count ? records.reduce((sum, row) => sum + row.inference_time_ms, 0) / count : null
  const low = records.filter(row => row.confidence < .5).length
  const intents: Distribution = Object.create(null)
  const confidenceBands: Distribution = Object.fromEntries(bands.map(label => [label, 0]))
  const activity: Distribution = Object.create(null)
  for (const row of records) {
    intents[row.intent] = (intents[row.intent] ?? 0) + 1
    confidenceBands[band(row.confidence)]++
    const day = row.timestamp.slice(0, 10)
    activity[day] = (activity[day] ?? 0) + 1
  }
  return { count, confidence, duration, low, intents, confidenceBands, activity, topIntent: Object.entries(intents).sort((a, b) => b[1] - a[1])[0]?.[0] }
}
