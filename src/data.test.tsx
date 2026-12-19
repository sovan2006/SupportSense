// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { band, csvCell, percent, readRecords, summarize } from './data'
import { Empty } from './ui'

afterEach(cleanup)

describe('prediction presentation', () => {
  it('applies confidence bands at the documented boundaries', () => {
    expect([.9, .8999, .75, .7499, .5, .4999].map(band)).toEqual(['Very High', 'High', 'High', 'Moderate', 'Moderate', 'Low'])
    expect(percent(.43721896)).toBe('43.72%')
  })
  it('does not fabricate analytics for an empty history', () => {
    expect(summarize([])).toMatchObject({ count: 0, confidence: null, duration: null, low: 0, topIntent: undefined })
    render(<Empty title="No predictions yet" text="Analyze your first query." />)
    expect(screen.getByText('Analyze your first query.')).toBeTruthy()
  })
  it('computes confidence, latency, and counts from accepted records', () => {
    const item = { id: '1', timestamp: '2026-01-01T00:00:00.000Z', model: 'ANN', intent: 'example', confidence: .4, inference_time_ms: 12 }
    const records = readRecords([item, { ...item, id: '2', confidence: .9, inference_time_ms: 8 }])
    expect(summarize(records)).toMatchObject({ count: 2, confidence: .65, low: 1, duration: 10, activity: { '2026-01-01': 2 }, intents: { example: 2 } })
    expect(readRecords([{ ...item, confidence: 2 }])).toEqual([])
  })
  it('prevents a query from becoming a spreadsheet formula', () => {
    expect(csvCell(' =1+1')).toBe("\"' =1+1\"")
    expect(csvCell('hello, "world"')).toBe('"hello, ""world"""')
  })
})
