import type { Category, CmsState, Company, MediaAsset, Product } from './domain'

const asterisk: Company = {
  id: 'asterisk', name: 'Asterisk Laboratories', logo: '/media/companies/asterisk.svg',
  monogram: 'AL', tagline: 'Dermatology', visible: true,
}

export const realCompanies: Company[] = [
  { id: 'eustoma', name: 'Eustoma Laboratories', logo: '/media/companies/eustoma.png', monogram: 'EL', tagline: 'Pharma', visible: true },
  { id: 'ikon', name: 'iKON', logo: '/media/companies/ikon.png', monogram: 'iK', tagline: 'Pharma & dermatology', visible: true },
  { id: 'milkyway', name: 'Eustoma Milky Way', logo: '/media/companies/milkyway.svg', monogram: 'MW', tagline: 'Pharma', visible: true },
  { id: 'synthokind', name: 'Synthokind', logo: '/media/companies/synthokind.svg', monogram: 'SK', tagline: 'Pharma', visible: true },
  asterisk,
]

export const realCategories: Category[] = [
  { id: 'dermatology', name: 'Dermatology', icon: 'flask', tone: 'clinical', visible: true },
  { id: 'rx', name: 'Prescription Rx', icon: 'pill', tone: 'mint', visible: true },
  { id: 'injectable', name: 'Injectables', icon: 'drop', tone: 'coral', visible: true },
  { id: 'nutrition', name: 'Nutrition', icon: 'leaf', tone: 'olive', visible: true },
]

type Pack = [name: string, pack: string, company: string, category: string, composition: string]

const packs: Pack[] = [
  ['Lycoma Plus', '200 mL', 'eustoma', 'nutrition', 'Soya protein, iron, cyanocobalamin, L-lysine, L-arginine, citrus bioflavonoids, lutein, lycopene, B-complex and zinc'],
  ['Codema-O', '200 mL', 'eustoma', 'rx', 'Sucralfate and oxetacaine suspension'],
  ['Axtron-S Injection', '', 'eustoma', 'injectable', 'Ceftriaxone and sulbactam for injection'],
  ['Asilul Cream', '20 g', asterisk.id, 'dermatology', 'Luliconazole cream IP'],
  ['Meroma-S', '1.5 g', 'milkyway', 'injectable', 'Meropenem and sulbactam for injection'],
  ['Maltop Infusion', '100 mL', 'eustoma', 'injectable', 'Paracetamol infusion IP (1.0% w/v)'],
  ['Meroma 1 g', '1 g', 'milkyway', 'injectable', 'Meropenem injection IP'],
  ['Doxyway', '10 × 10 capsules', 'eustoma', 'rx', 'Doxycycline and lactic acid bacillus capsules'],
  ['Pantonim-40', '10 × 10 tablets', 'eustoma', 'rx', 'Pantoprazole gastro-resistant tablets IP'],
  ['Tacromist 0.1%', '10 g', 'ikon', 'dermatology', 'Tacrolimus ointment'],
  ['Candidac-B', '', 'ikon', 'dermatology', 'Clotrimazole and beclomethasone cream'],
  ['Cloviva', '', 'ikon', 'dermatology', 'Clobetasol propionate cream IP'],
  ['Deslotag 5 mg', '10 × 10 tablets', 'ikon', 'rx', 'Desloratadine tablets'],
  ['Aclozest SP', '10 × 10 tablets', 'ikon', 'rx', 'Aceclofenac, paracetamol and serratiopeptidase tablets'],
  ['Acebran Plus', '10 × 10 tablets', 'ikon', 'rx', 'Acebrophylline and N-acetylcysteine tablets'],
  ['Zincomax', '10 × 10 tablets', 'ikon', 'nutrition', 'Multivitamin and multimineral with alpha lipoic acid and grape seed extract'],
  ['Flucozox 150 mg', '10 × 1 capsules', 'ikon', 'rx', 'Fluconazole capsules IP'],
  ['Rebway-DSR', '10 × 10 capsules', 'milkyway', 'rx', 'Rabeprazole sodium (EC) and domperidone (SR) capsules'],
  ['Aclozest-P', '10 × 10 tablets', 'ikon', 'rx', 'Aceclofenac and paracetamol tablets'],
  ['Finahist Plus', '10 × 10 tablets', 'ikon', 'rx', 'Finasteride and biotin tablets'],
  ['Diclosaid Injection', '10 × 5 × 1 mL', 'ikon', 'injectable', 'Diclofenac sodium injection IP'],
  ['Muderma', '5 g', 'ikon', 'dermatology', 'Mupirocin ointment IP'],
  ['Truclave 625 mg', '10 × 1 × 10 tablets', 'ikon', 'rx', 'Amoxycillin, potassium clavulanate and lactic acid bacillus tablets'],
  ['Maycal XT', '1 × 15 tablets', 'ikon', 'nutrition', 'Calcium carbonate, vitamin D3, methylcobalamin, L-methylfolate calcium and pyridoxal-5 phosphate tablets'],
  ['Diclosaid Gel', '', 'ikon', 'dermatology', 'Diclofenac sodium, methyl salicylate, linseed oil and menthol gel'],
  ['Rio-D3 60000 IU', '10 × 1 × 4 softgels', 'ikon', 'nutrition', 'Cholecalciferol softgel capsules'],
  ['Betama-16', '10 × 10 tablets', 'eustoma', 'rx', 'Betahistine dihydrochloride tablets IP'],
  ['Lvway-M', '10 × 10 tablets', 'milkyway', 'rx', 'Levocetirizine dihydrochloride and montelukast sodium tablets IP'],
  ['Cefowin O', '10 × 1 × 10 tablets', 'synthokind', 'rx', 'Cefixime and ofloxacin tablets'],
  ['Eustodef-6', '10 × 10 tablets', 'eustoma', 'rx', 'Deflazacort tablets 6 mg'],
  ['Pantiac DSR', '25 × 10 capsules', 'ikon', 'rx', 'Pantoprazole gastro-resistant and domperidone prolonged release capsules IP'],
]

export const realProducts: Product[] = packs.map(([name, pack, companyId, categoryId, composition], index) => {
  const number = (index + 1).toString().padStart(2, '0')
  return {
    id: 'pack-' + number, name, pack, companyId, categoryId, composition,
    image: '/media/products/' + number + '.webp', sku: 'DS-' + number.padStart(3, '0'),
    mrp: 0, discount: 0, moq: 1, inStock: false, availabilityPending: true, visible: true,
    featured: [0, 1, 3, 9].includes(index), batch: '', description: '', usage: '',
  }
})

const companyMedia = realCompanies.map(({ id, name, logo }) => ({ id: 'logo-' + id, name: name + ' logo', source: logo }))
export const realMedia: MediaAsset[] = [
  ...realProducts.map(({ id, name, image }) => ({ id, name, source: image })),
  ...companyMedia,
]

// Only fill missing defaults once. Clearing or replacing a logo in the CMS must survive reloads.
function addCompanyLogos(state: CmsState): CmsState {
  if (state.companyLogosAdded) return state
  const asilul = state.products.find(p => p.id === 'pack-04' && p.name === 'Asilul Cream' && !p.companyId)
  if (asilul && !state.companies.some(c => c.id === asterisk.id || c.name.toLowerCase().startsWith('asterisk'))) {
    state.companies.push({ ...asterisk })
    asilul.companyId = asterisk.id
  }
  for (const company of state.companies) {
    const original = realCompanies.find(c => c.id === company.id && c.name === company.name)
    if (original && !company.logo) company.logo = original.logo
  }
  for (const asset of companyMedia) {
    if (!state.media.some(m => m.id === asset.id || m.source === asset.source)) state.media.push({ ...asset })
  }
  state.companyLogosAdded = true
  return state
}

// Illustrative rates in INR for the demonstration workspace only, keyed by the supplied pack number.
const previewRates = [
  [245,18],[215,20],[285,15],[210,22],[2450,18],[345,15],[1790,20],[1290,22],
  [620,18],[395,15],[185,20],[149,18],[825,22],[1190,15],[1890,18],[980,20],
  [285,16],[1420,18],[720,20],[1650,22],[1190,15],[155,20],[2290,18],[245,12],
  [185,15],[1190,20],[980,18],[1590,25],[1980,20],[1040,15],[2950,22],
]

export function upgradeCatalogue(state: CmsState, defaults: CmsState, demo = true): CmsState {
  addCompanyLogos(state)
  if (state.settings.tagline === 'Wholesale Pharma & Derma Distribution') state.settings.tagline = defaults.settings.tagline
  if (state.catalogLayout) return state
  if (state.settings.logo === '/media/brand-lockup.png') state.settings.logo = defaults.settings.logo
  if (state.settings.icon === '/media/brand-icon.png') state.settings.icon = defaults.settings.icon
  for (const item of defaults.media.filter(m => m.id.startsWith('original') || m.id === 'logo' || m.id === 'icon')) {
    if (!state.media.some(m => m.source === item.source)) state.media.push({ ...item, id: 'v2-' + item.id })
  }
  // Upgrade unchanged starter copy without overwriting a customised homepage.
  if (state.hero.image.endsWith('/wholesale-hero.jpg')) {
    state.hero.image = defaults.hero.image
    if (state.hero.headline === 'Source smarter for your' && state.hero.accent === 'pharmacy or clinic.') {
      state.hero.headline = defaults.hero.headline
      state.hero.accent = defaults.hero.accent
    }
    if (state.hero.badge === 'PHARMA & DERMATOLOGY WHOLESALE') state.hero.badge = defaults.hero.badge
    if (state.hero.summary.startsWith('Discover multi-brand dermatology')) state.hero.summary = defaults.hero.summary
    if (state.hero.cards.every(c => ['hero-assortment','hero-pricing'].includes(c.id))) state.hero.cards = []
    if (state.hero.primary.label === 'Explore catalog') state.hero.primary.label = defaults.hero.primary.label
    if (state.announcement.text === 'Trade pricing for pharmacies, clinics, and healthcare businesses') state.announcement = structuredClone(defaults.announcement)
    const sections = state.sections
    if (sections[0].id === 'announcement' && sections[1].id === 'hero') sections.unshift(...sections.splice(1,1))
    for (const section of sections) {
      if (section.eyebrow === 'MULTI-BRAND CATALOG' && section.description.startsWith('Browse inventory by pharmaceutical')) section.eyebrow = section.description = ''
      if (section.title === 'Browse categories' && section.eyebrow === 'PRODUCT CATEGORIES') section.title = section.eyebrow = ''
      if (section.eyebrow === 'AVAILABLE FORMULATIONS') section.eyebrow = ''
    }
    if (state.copy.add === 'Add to Order') state.copy.add = defaults.copy.add
    if (state.copy.all === 'All categories') state.copy.all = defaults.copy.all
    const media = state.media.find(m => m.id === 'hero' && m.source.endsWith('/wholesale-hero.jpg'))
    if (media) media.source = defaults.hero.image
  }
  if (demo && state.settings.currency === 'INR') {
    for (const p of state.products) {
      const i = realProducts.findIndex(seed => seed.id === p.id && seed.sku === p.sku && seed.name === p.name)
      if (i < 0 || p.mrp || p.discount || !p.availabilityPending) continue
      const [rupees, discount] = previewRates[i]
      Object.assign(p, { mrp: rupees * 100, discount, samplePrice: true })
      if (i % 5 !== 4) Object.assign(p, { inStock: true, availabilityPending: false, sampleStock: true })
    }
  }
  state.catalogLayout = 1
  return state
}
