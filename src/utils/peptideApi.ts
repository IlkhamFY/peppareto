import type { ApiScoreResult, PeptideMode } from '../types'

const API_BASE =
  (import.meta.env.VITE_PEPPARETO_API_URL as string | undefined) ??
  'https://ilkhamfy-peppareto-api.hf.space'

/**
 * Score a batch of peptide sequences.
 * Automatically retries once after 30s on HF Space cold start (503).
 */
export async function scorePeptides(
  sequences: string[],
  mode: PeptideMode,
  signal?: AbortSignal
): Promise<ApiScoreResult[]> {
  const doRequest = async () => {
    const res = await fetch(`${API_BASE}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sequences, mode }),
      signal,
    })
    if (res.status === 503) {
      const err = new Error('cold_start')
      ;(err as Error & { isColdStart: boolean }).isColdStart = true
      throw err
    }
    if (!res.ok) {
      const body = await res.text()
      throw new Error(`API error ${res.status}: ${body}`)
    }
    const data = await res.json() as { results: ApiScoreResult[] }
    return data.results
  }

  try {
    return await doRequest()
  } catch (e: unknown) {
    if ((e as Error & { isColdStart?: boolean })?.isColdStart) {
      // HF Space was sleeping -- wait 30s then retry once
      await new Promise(r => setTimeout(r, 30_000))
      return doRequest()
    }
    throw e
  }
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(5000) })
    return res.ok
  } catch {
    return false
  }
}
