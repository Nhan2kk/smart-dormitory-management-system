import type { Theme } from '../../common/types'

function mixHex(first: string, second: string, firstWeight: number): string {
  const channels = [1, 3, 5].map((index) => {
    const a = Number.parseInt(first.slice(index, index + 2), 16)
    const b = Number.parseInt(second.slice(index, index + 2), 16)
    return Math.round(a * firstWeight + b * (1 - firstWeight))
      .toString(16)
      .padStart(2, '0')
  })
  return `#${channels.join('')}`
}

export function getSidebarShades(color: string) {
  return {
    start: mixHex(color, '#181025', 0.4),
    end: mixHex(color, '#130b20', 0.26),
  }
}

export function getAutomaticCanvasColor(color: string, theme: Theme): string {
  return theme === 'light' ? mixHex(color, '#ffffff', 0.1) : mixHex(color, '#080b15', 0.16)
}
