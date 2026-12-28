export const tokenSource = (key: string) => `{{${key}}}`

export const metricSource = (label: string, value: string) => `[metric: ${label} | ${value}]`

export const progressSource = (label: string, value: string, maximum: string) =>
  `[progress: ${label} | ${value} | ${maximum}]`
