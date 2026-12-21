import { themes as prismThemes } from 'prism-react-renderer'
import type { Config } from '@docusaurus/types'
import type * as Preset from '@docusaurus/preset-classic'

// This runs in Node.js, so no client-side code here.

const config: Config = {
  title: 'cnotv games documentation',
  tagline: 'How the lobby and its games are built, and what went wrong on the way',
  favicon: 'img/favicon.svg',

  future: {
    v4: true
  },

  url: 'https://games.cnotv.xyz',
  baseUrl: '/',

  organizationName: 'cnotv',
  projectName: 'games-lobby',

  // A dead link in a journey page sends the next reader after something that is gone
  onBrokenLinks: 'throw',

  markdown: {
    mermaid: true
  },

  themes: ['@docusaurus/theme-mermaid'],

  i18n: {
    defaultLocale: 'en',
    locales: ['en']
  },

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          editUrl: 'https://github.com/cnotv/games-lobby/tree/main/documentation/'
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css'
        }
      } satisfies Preset.Options
    ]
  ],

  themeConfig: {
    colorMode: {
      respectPrefersColorScheme: true
    },
    docs: {
      sidebar: {
        hideable: false,
        autoCollapseCategories: false
      }
    },
    navbar: {
      title: 'cnotv games',
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'tutorialSidebar',
          position: 'left',
          label: 'Docs'
        },
        {
          href: 'https://github.com/cnotv/games-lobby',
          label: 'GitHub',
          position: 'right'
        }
      ]
    },
    footer: {
      style: 'dark',
      copyright: 'cnotv games documentation'
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula
    }
  } satisfies Preset.ThemeConfig
}

export default config
