import type { Category, Company, Product } from './domain'

export interface TocEntry {
  product: Product
  pageNumber: number
  index: number
  company?: Company
  category?: Category
}

export type EbookPage =
  | { key: string; kind: 'cover'; label: string }
  | {
      key: string
      kind: 'toc'
      part: 1 | 2
      pageNumber: number
      label: string
      items: TocEntry[]
      totalProducts: number
    }
  | {
      key: string
      kind: 'product'
      product: Product
      pageNumber: number
      index: number
      totalProducts: number
      company?: Company
      category?: Category
      label: string
    }
  | {
      key: string
      kind: 'brands'
      pageNumber: number
      label: string
      companies: { company: Company; count: number; firstPage: number }[]
    }
  | { key: string; kind: 'guide'; pageNumber: number; label: string }
  | { key: string; kind: 'back'; label: string }

export interface EbookSheet {
  index: number
  front: EbookPage
  back: EbookPage
}

export function buildEbookPages(
  products: Product[],
  companies: Company[],
  categories: Category[],
): EbookPage[] {
  const companyMap = new Map(companies.map(c => [c.id, c]))
  const categoryMap = new Map(categories.map(c => [c.id, c]))
  const total = products.length

  const entries: TocEntry[] = products.map((product, index) => ({
    product,
    pageNumber: index + 3,
    index,
    company: companyMap.get(product.companyId),
    category: categoryMap.get(product.categoryId),
  }))

  const splitAt = Math.ceil(entries.length / 2)
  const pages: EbookPage[] = [
    { key: 'cover', kind: 'cover', label: 'Cover' },
    {
      key: 'toc-1',
      kind: 'toc',
      part: 1,
      pageNumber: 1,
      label: 'Contents (1)',
      items: entries.slice(0, splitAt),
      totalProducts: total,
    },
    {
      key: 'toc-2',
      kind: 'toc',
      part: 2,
      pageNumber: 2,
      label: 'Contents (2)',
      items: entries.slice(splitAt),
      totalProducts: total,
    },
    ...entries.map(entry => ({
      key: 'product-' + entry.product.id,
      kind: 'product' as const,
      product: entry.product,
      pageNumber: entry.pageNumber,
      index: entry.index,
      totalProducts: total,
      company: entry.company,
      category: entry.category,
      label: entry.product.name,
    })),
  ]

  // Ensure the final back cover always sits on a verso (left-hand back) face of a sheet.
  // With 3 intro faces (cover + toc-1 + toc-2) + N products + guide + back:
  // Total = N + 5. Odd N -> even total (exact pairs). Even N -> add Partner Brands directory page.
  if (total % 2 === 0) {
    const brandRows = companies
      .map(company => {
        const matching = entries.filter(e => e.product.companyId === company.id)
        return { company, count: matching.length, firstPage: matching[0]?.pageNumber ?? 1 }
      })
      .filter(row => row.count > 0)
    const pageNumber = pages.length
    pages.push({
      key: 'brands',
      kind: 'brands',
      pageNumber,
      label: 'Partner brands',
      companies: brandRows,
    })
  }

  pages.push({
    key: 'guide',
    kind: 'guide',
    pageNumber: pages.length,
    label: 'Ordering guide',
  })
  pages.push({ key: 'back', kind: 'back', label: 'Back cover' })
  return pages
}

export function buildEbookSheets(pages: EbookPage[]): EbookSheet[] {
  const sheets: EbookSheet[] = []
  for (let i = 0; i < pages.length; i += 2) {
    sheets.push({
      index: i / 2,
      front: pages[i],
      back: pages[i + 1],
    })
  }
  return sheets
}

export function padPage(num: number): string {
  return String(num).padStart(2, '0')
}
