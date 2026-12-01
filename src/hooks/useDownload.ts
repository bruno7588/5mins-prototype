import { useCallback, useState } from 'react'

/** How long the prototype "prepares" a file before it is downloaded. */
export const DOWNLOAD_DELAY_MS = 1200

/**
 * The download pattern for every Download button: the button shows its DS loading
 * state while the file is prepared, then the file is saved (if there is one) and a
 * success toast confirms it, e.g. "Report downloaded".
 *
 *   const download = useDownload((message) => showToast('success', message))
 *   <Button loading={download.isBusy('report')}
 *     onClick={() => download.start('report', 'Report downloaded', saveCsv)}>
 *
 * `key` tells buttons on the same page apart; one download runs at a time.
 */
export function useDownload(onDone?: (message: string) => void) {
  const [busy, setBusy] = useState<string | null>(null)

  const start = useCallback(
    (key: string, message: string, work?: () => void) => {
      if (busy) return
      setBusy(key)
      window.setTimeout(() => {
        work?.()
        setBusy(null)
        if (message) onDone?.(message)
      }, DOWNLOAD_DELAY_MS)
    },
    [busy, onDone],
  )

  return { busy, start, isBusy: (key: string) => busy === key }
}
