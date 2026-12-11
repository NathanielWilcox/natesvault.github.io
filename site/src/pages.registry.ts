export interface VaultPage {
  id: string
  name: string
  description: string
  icon: string
  path: string
  tags: string[]
}

export const sitePages: VaultPage[] = [
  {
    id: 'trail-weather',
    name: 'Trail Weather',
    description: 'Compare five-day weather forecasts and plan what to bring on a PNW hike.',
    icon: '🌦️',
    path: '/weather',
    tags: ['weather', 'data visualization', 'trip planning'],
  },
]
