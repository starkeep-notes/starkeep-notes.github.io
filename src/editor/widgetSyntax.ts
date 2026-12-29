import { MAX_PICK_LINES, MAX_STOCKS, parseQuotedDirective } from '../document/widgetDocument'

export type SyntaxIssue = { line: number; message: string }

export const validateWidgetSyntax = (content: string): SyntaxIssue[] =>
  content.split('\n').flatMap((line, index) => {
    const issues: SyntaxIssue[] = []
    const opens = (line.match(/\{\{/g) ?? []).length
    const closes = (line.match(/\}\}/g) ?? []).length
    if (opens !== closes)
      issues.push({ line: index + 1, message: 'Dynamic values must have matching {{ and }}.' })
    if (/\[metric:/i.test(line) && !/^\s*\[metric:[^|]*\|.*\]\s*$/i.test(line))
      issues.push({ line: index + 1, message: 'Metric blocks need [metric: Label | value].' })
    if (/\[progress:/i.test(line) && !/^\s*\[progress:[^|]*\|[^|]*\|.*\]\s*$/i.test(line))
      issues.push({ line: index + 1, message: 'Progress blocks need [progress: Label | value | maximum].' })
    if (/\[counter:/i.test(line)) {
      const counterMatch = line.match(
        /^\s*\[counter:\s*(?:"(?:\\.|[^"\\])*"|[^|]+)\s*\|\s*(\d+)\s*\|\s*(?:"(?:\\.|[^"\\])*"|[^|]+)\s*\]\s*$/i,
      )
      if (!counterMatch)
        issues.push({
          line: index + 1,
          message: 'Counter blocks need [counter: label | non-negative integer | caption].',
        })
      else if (!Number.isSafeInteger(Number(counterMatch[1])))
        issues.push({ line: index + 1, message: 'Counter values must be safe non-negative integers.' })
    }
    if (
      /\[countdown:/i.test(line) &&
      !/^\s*\[countdown:\s*(?:"(?:\\.|[^"\\])*"|[^|]+)\s*\|\s*friday\s*\]\s*$/i.test(line)
    )
      issues.push({ line: index + 1, message: 'Countdown blocks need [countdown: label | friday].' })
    if (/\[life-adaptation:/i.test(line)) {
      const payload = line.match(/^\s*\[life-adaptation:\s*(\{.*\})\s*\]\s*$/i)?.[1]
      if (!payload)
        issues.push({
          line: index + 1,
          message:
            'Life adaptation blocks need a JSON object with when, wisdom, response, and result strings.',
        })
      else {
        try {
          const fields: unknown = JSON.parse(payload)
          if (
            typeof fields !== 'object' ||
            fields === null ||
            !['when', 'wisdom', 'response', 'result'].every(
              (key) => typeof (fields as Record<string, unknown>)[key] === 'string',
            )
          )
            issues.push({
              line: index + 1,
              message: 'Life adaptation fields when, wisdom, response, and result must all be strings.',
            })
        } catch {
          issues.push({ line: index + 1, message: 'Life adaptation block contains invalid JSON.' })
        }
      }
    }
    if (/\[pick:/i.test(line)) {
      const fields = parseQuotedDirective(line, 'pick')
      if (!fields || fields.length < 2)
        issues.push({
          line: index + 1,
          message: 'Pick blocks need [pick: "Name" | "last result" | "line" | "line"], all in quotes.',
        })
      else if (fields.slice(2).filter((text) => text.trim()).length > MAX_PICK_LINES)
        issues.push({ line: index + 1, message: `Pick blocks can have up to ${MAX_PICK_LINES} lines.` })
    }
    if (/\[stocks:/i.test(line)) {
      const fields = parseQuotedDirective(line, 'stocks')
      if (!fields)
        issues.push({
          line: index + 1,
          message: 'Stocks blocks need [stocks: "Name" | "stock" | "stock"], all in quotes.',
        })
      else if (fields.slice(1).filter((text) => text.trim()).length > MAX_STOCKS)
        issues.push({ line: index + 1, message: `Stocks blocks can have up to ${MAX_STOCKS} names.` })
    }
    if (/\{\{\s*}}/.test(line)) issues.push({ line: index + 1, message: 'Dynamic values cannot be empty.' })
    return issues
  })
