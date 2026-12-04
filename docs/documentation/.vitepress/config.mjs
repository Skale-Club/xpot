import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineConfig } from 'vitepress'

const app = 'https://xpot.place'
const site = 'https://docs.xpot.place'
const logo = `${app}/favicon.svg`
const languages = { root: 'en-US', pt: 'pt-BR', es: 'es-419' }
const guidePaths = ['getting-started', 'visits', 'tags']

function prefix(locale) {
  return locale === 'root' ? '/' : `/${locale}/`
}

function localizedDocs(locale, label, title, description, labels, themeConfig = {}) {
  const base = prefix(locale)
  return {
    label,
    lang: languages[locale],
    title,
    description,
    themeConfig: {
      ...themeConfig,
      nav: [{ text: labels.open, link: `${app}${base}` }],
      sidebar: [
        {
          text: labels.guides,
          items: guidePaths.map((guide, index) => ({ text: labels.pages[index], link: `${base}${guide}` })),
        },
        { text: labels.product, items: [{ text: labels.updates, link: `${base}updates` }] },
      ],
    },
  }
}

function searchTranslation(search, details, reset, back, none, select, navigate, close) {
  return {
    translations: {
      button: { buttonText: search, buttonAriaLabel: search },
      modal: {
        displayDetails: details,
        resetButtonTitle: reset,
        backButtonTitle: back,
        noResultsText: none,
        footer: { selectText: select, navigateText: navigate, closeText: close },
      },
    },
  }
}

export default defineConfig({
  title: 'Xpot Documentation',
  titleTemplate: ':title | Xpot',
  cleanUrls: true,
  srcDir: 'guides',
  vite: { css: { postcss: { plugins: [] } } },
  head: [['link', { rel: 'icon', href: logo }]],
  sitemap: { hostname: site },
  locales: {
    root: localizedDocs('root', 'English', 'Xpot Documentation',
      'Learn how to use Visits and Tags in Xpot.',
      { open: 'Open Xpot', guides: 'Guides', pages: ['Getting started', 'Visits', 'Tags'], product: 'Product updates', updates: 'What’s new' }),
    pt: localizedDocs('pt', 'Português', 'Documentação do Xpot',
      'Aprenda a usar Visitas e Tags no Xpot.',
      { open: 'Abrir Xpot', guides: 'Guias', pages: ['Primeiros passos', 'Visitas', 'Tags'], product: 'Atualizações', updates: 'Novidades' },
      {
        langMenuLabel: 'Idioma',
        sidebarMenuLabel: 'Menu',
        returnToTopLabel: 'Voltar ao topo',
        outline: { label: 'Nesta página' },
        docFooter: { prev: 'Página anterior', next: 'Próxima página' },
        darkModeSwitchLabel: 'Aparência',
        lightModeSwitchTitle: 'Usar tema claro',
        darkModeSwitchTitle: 'Usar tema escuro',
        skipToContentLabel: 'Pular para o conteúdo',
      }),
    es: localizedDocs('es', 'Español', 'Documentación de Xpot',
      'Aprende a usar Visitas y Tags en Xpot.',
      { open: 'Abrir Xpot', guides: 'Guías', pages: ['Primeros pasos', 'Visitas', 'Tags'], product: 'Actualizaciones', updates: 'Novedades' },
      {
        langMenuLabel: 'Idioma',
        sidebarMenuLabel: 'Menú',
        returnToTopLabel: 'Volver arriba',
        outline: { label: 'En esta página' },
        docFooter: { prev: 'Página anterior', next: 'Página siguiente' },
        darkModeSwitchLabel: 'Apariencia',
        lightModeSwitchTitle: 'Usar tema claro',
        darkModeSwitchTitle: 'Usar tema oscuro',
        skipToContentLabel: 'Ir al contenido',
      }),
  },
  themeConfig: {
    logo: { src: logo, alt: 'Xpot' },
    search: {
      provider: 'local',
      options: {
        locales: {
          pt: searchTranslation('Buscar', 'Mostrar detalhes', 'Limpar busca', 'Voltar', 'Nenhum resultado', 'Selecionar', 'Navegar', 'Fechar'),
          es: searchTranslation('Buscar', 'Mostrar detalles', 'Limpiar búsqueda', 'Volver', 'Sin resultados', 'Seleccionar', 'Navegar', 'Cerrar'),
        },
      },
    },
  },
  transformPageData(page) {
    if (page.relativePath === '404.md') return
    const path = page.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
    const route = path.replace(/^(pt|es)\//, '')
    page.frontmatter.head ??= []
    page.frontmatter.head.push(
      ['link', { rel: 'canonical', href: `${site}/${path}` }],
      ...Object.entries(languages).map(([locale, hreflang]) => [
        'link', { rel: 'alternate', hreflang, href: `${site}${prefix(locale)}${route}` },
      ]),
    )
  },
  async buildEnd(config) {
    const required = ['index.md', ...guidePaths.map((path) => `${path}.md`), 'updates.md']
    const pages = config.pages.filter((path) => path !== '404.md')
    const stems = new Set([...required, ...pages.map((path) => path.replace(/^(pt|es)\//, ''))])
    for (const name of stems) {
      for (const locale of Object.keys(languages)) {
        const path = `${prefix(locale).slice(1)}${name}`
        if (!pages.includes(path)) throw new Error(`Missing documentation translation: ${path}`)
      }
    }

    const commit = process.env.DEPLOY_SHA
    if (!commit) return
    if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error('DEPLOY_SHA must be a full Git commit SHA.')
    await writeFile(join(config.outDir, 'release.json'), `${JSON.stringify({ commit })}\n`)
  },
})
