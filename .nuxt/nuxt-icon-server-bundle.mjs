function createRemoteCollection(fetchEndpoint) {
  let _cache
  return async () => {
    if (_cache)
      return _cache
    const res = await fetch(fetchEndpoint).then(r => r.json())
    _cache = res
    return res
  }
}

export const collections = {
  'devicon': () => import('@iconify-json/devicon/icons.json', { with: { type: 'json' } }).then(m => m.default),
  'fa6-brands': () => import('@iconify-json/fa6-brands/icons.json', { with: { type: 'json' } }).then(m => m.default),
  'fluent-emoji-flat': () => import('@iconify-json/fluent-emoji-flat/icons.json', { with: { type: 'json' } }).then(m => m.default),
  'heroicons': () => import('@iconify-json/heroicons/icons.json', { with: { type: 'json' } }).then(m => m.default),
  'logos': () => import('@iconify-json/logos/icons.json', { with: { type: 'json' } }).then(m => m.default),
  'material-symbols': () => import('@iconify-json/material-symbols/icons.json', { with: { type: 'json' } }).then(m => m.default),
  'material-symbols-light': () => import('@iconify-json/material-symbols-light/icons.json', { with: { type: 'json' } }).then(m => m.default),
  'octicon': () => import('@iconify-json/octicon/icons.json', { with: { type: 'json' } }).then(m => m.default),
  'simple-icons': () => import('@iconify-json/simple-icons/icons.json', { with: { type: 'json' } }).then(m => m.default),
  'skill-icons': () => import('@iconify-json/skill-icons/icons.json', { with: { type: 'json' } }).then(m => m.default),
  'tabler': () => import('@iconify-json/tabler/icons.json', { with: { type: 'json' } }).then(m => m.default),
}