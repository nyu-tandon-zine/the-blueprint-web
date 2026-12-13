// ----------------------------------------------------------------
// Row breaks for a justified gallery (used by VisualGallery).
//
// A "justified" row holds pieces of different shapes at one shared height,
// stretched so the row exactly fills the line. Given every piece's aspect
// ratio (width / height), the height of a row is fixed by which pieces are
// in it:
//
//     height = (line width − gaps) / (sum of the row's ratios)
//
// So the only decision is where to break the rows. This picks the breaks
// that keep every row as close as possible to a target height — which is
// what avoids a lone piece stranded on the last line, or one row twice as
// tall as its neighbours.
//
// A row that would come out taller than `maxHeight` (e.g. a single portrait
// on its own) is not stretched: it is held at `maxHeight` and centred. That
// is allowed but discouraged, so it only happens when nothing better exists
// (an issue with one or two works).
// ----------------------------------------------------------------

export interface RowOptions {
  width: number        // px available to a row
  gap: number          // px between pieces in a row
  targetHeight: number // px a row would ideally be
  maxHeight: number    // px a row may never exceed
}

const MAX_PER_ROW = 8

function rowCost(ratioSum: number, count: number, o: RowOptions): number {
  const gaps = (count - 1) * o.gap
  const height = (o.width - gaps) / ratioSum

  if (height > o.maxHeight) {
    // Held at maxHeight and centred. Worse the emptier the line is.
    const filled = Math.min(1, (ratioSum * o.maxHeight + gaps) / o.width)
    return Math.log(o.maxHeight / o.targetHeight) ** 2 + 0.15 + 0.35 * (1 - filled)
  }

  const off = Math.log(height / o.targetHeight) ** 2
  // Too small hurts more than too big: tiny previews with cramped captions.
  return height < o.targetHeight ? off * 3 : off
}

/**
 * How many pieces go in each row, in order. e.g. [3, 4] for seven pieces.
 * `ratios` are width / height for each piece.
 */
export function justifiedRows(ratios: number[], options: RowOptions): number[] {
  const n = ratios.length
  if (n === 0) return []
  if (!(options.width > 0)) return [n]

  // best[i] = lowest total cost of laying out the first i pieces
  const best = new Array<number>(n + 1).fill(Infinity)
  const from = new Array<number>(n + 1).fill(0)
  best[0] = 0

  for (let end = 1; end <= n; end++) {
    let sum = 0
    for (let start = end - 1; start >= 0 && end - start <= MAX_PER_ROW; start--) {
      sum += ratios[start]
      const cost = best[start] + rowCost(sum, end - start, options)
      if (cost < best[end]) {
        best[end] = cost
        from[end] = start
      }
    }
  }

  const rows: number[] = []
  for (let end = n; end > 0; end = from[end]) rows.unshift(end - from[end])
  return rows
}
