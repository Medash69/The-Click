import { mkdirSync, writeFileSync } from 'node:fs'

const avatars = {
  solar: ['#ffcc73', '#412c21', 'M18 33h44L54 19H26z M32 19l-3 14m20-14 3 14M21 26h38'],
  scientist: ['#87e4bf', '#163b35', 'M19 34c9-18 31-19 42 0M24 41h12m8 0h12M35 47h10'],
  robot: ['#9deed0', '#183940', 'M40 12v8m-3-9h6M19 31h42v22H19z M27 39h7m12 0h7m-17 8h8'],
  traveler: ['#a5d7ff', '#2b3151', 'M18 42c0-16 9-24 22-24s22 8 22 24H18zm8-6c8-8 20-8 28 0'],
  architect: ['#d0bbff', '#342c55', 'M19 34h42M24 33V23l17-7 15 7v10M35 20v13m12-13v13'],
  nature: ['#baf689', '#263c22', 'M23 33c2-13 12-18 18-12 6-9 16-5 18 7M40 18v15m-8-8 8 8 11-9'],
}
const badges = {
  energy: ['#ffd480', 'M31 10 15 31h11l-1 15 15-22H29z'], mobility: ['#92d9ff', 'M13 25h30l-6-10H21zm3 1v10h25V26m-21 10v4m17-4v4'], agriculture: ['#a6f0a2', 'M28 44V28m0 7c-14 0-16-9-16-14 8 0 16 4 16 14zm0-4c1-13 9-16 16-16-1 9-6 16-16 16z'], habitat: ['#8ce1d4', 'M11 26 28 12l17 14M16 23v19h24V23M25 42V30h7v12'], technology: ['#c7a5ff', 'M15 15h26v26H15z M22 22h12v12H22z M21 9v6m14-6v6m-14 26v6m14-6v6M9 21h6m-6 14h6m26-14h6m-6 14h6'], humanity: ['#ffadc1', 'M28 43 15 30c-12-12 6-20 13-9 7-11 25-3 13 9z'], detective: ['#f7cf87', 'M34 34l11 11M37 25a12 12 0 1 1-24 0 12 12 0 0 1 24 0z'], eco: ['#b4f56b', 'M14 40c2-21 17-26 29-26 0 16-8 26-23 26m-8 6 22-23'], game: ['#a7dbff', 'M11 21h34l4 17c0 5-5 7-9 2l-4-5H20l-4 5c-4 5-9 3-9-2zm5 7h11m-6-6v12m14-7h2m5 5h2'], architect: ['#d4bbff', 'M28 10 46 26 28 46 10 26z M18 26h20m-10-7v14'],
}

mkdirSync('public/avatars', { recursive: true })
mkdirSync('public/badges', { recursive: true })
for (const [id, [accent, shadow, detail]] of Object.entries(avatars)) {
  writeFileSync(`public/avatars/${id}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" rx="18" fill="${shadow}"/><circle cx="40" cy="41" r="29" fill="none" stroke="${accent}" stroke-opacity=".5"/><path d="M14 78c1-15 14-24 26-24s25 9 26 24z" fill="${accent}"/><rect x="24" y="26" width="32" height="35" rx="13" fill="${accent}"/><path d="M31 44h3m12 0h3m-13 8h8" stroke="${shadow}" stroke-width="3" stroke-linecap="round"/><path d="${detail}" stroke="${shadow}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="${accent}"/></svg>`)
}
for (const [id, [accent, detail]] of Object.entries(badges)) {
  writeFileSync(`public/badges/${id}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><path d="m28 2 23 13v26L28 54 5 41V15z" fill="#132a22" stroke="${accent}" stroke-width="2"/><path d="${detail}" fill="none" stroke="${accent}" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"/></svg>`)
}
