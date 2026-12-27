import type { DefaultTheme } from 'vitepress'

type Page = [text: string, link: string]

/** Texts of the site around the pages, in one language. */
export interface Labels {
	description: string
	nav: Page[]
	groups: { text: string, pages: Page[] }[]
	edit: string
	theme?: DefaultTheme.Config
}

export const english: Labels = {
	description: 'A router for JavaScript and TypeScript, with no dependencies. You add your routes, Reminist finds the one that answers each request, and TypeScript knows the parameters of each route.',
	nav: [['Guide', 'guide/start'], ['Reference', 'reference/api'], ['Playground', 'playground']],
	groups: [
		{
			text: 'Guide',
			pages: [
				['Install and first route', 'guide/start'],
				['How to write a route', 'guide/routes'],
				['Which route wins', 'guide/search'],
				['Types of params and store', 'guide/types'],
				['Reminist in a server', 'guide/server'],
				['Playground', 'playground'],
			],
		},
		{
			text: 'Reference',
			pages: [
				['Router API', 'reference/api'],
				['A search, step by step', 'reference/trace'],
			],
		},
		{
			text: 'Project',
			pages: [
				['Performance', 'project/performance'],
				['From version 1 to 2', 'project/upgrade'],
				['Changelog', 'project/changelog'],
			],
		},
	],
	edit: 'Edit this page on GitHub',
}

export const portuguese: Labels = {
	description: 'Um roteador para JavaScript e TypeScript, sem dependências. Você cadastra as rotas, o Reminist acha a que responde a cada requisição, e o TypeScript sabe os parâmetros de cada rota.',
	nav: [['Guia', 'guide/start'], ['Referência', 'reference/api'], ['Playground', 'playground']],
	groups: [
		{
			text: 'Guia',
			pages: [
				['Instalação e primeira rota', 'guide/start'],
				['Como escrever uma rota', 'guide/routes'],
				['Qual rota vence', 'guide/search'],
				['Tipos de params e store', 'guide/types'],
				['Reminist em um servidor', 'guide/server'],
				['Playground', 'playground'],
			],
		},
		{
			text: 'Referência',
			pages: [
				['API do roteador', 'reference/api'],
				['Passo a passo de uma busca', 'reference/trace'],
			],
		},
		{
			text: 'Projeto',
			pages: [
				['Desempenho', 'project/performance'],
				['Da versão 1 para a 2', 'project/upgrade'],
				['Histórico de versões', 'project/changelog'],
			],
		},
	],
	edit: 'Editar esta página no GitHub',
	theme: {
		outline: { label: 'Nesta página' },
		docFooter: { prev: 'Página anterior', next: 'Próxima página' },
		darkModeSwitchLabel: 'Aparência',
		lightModeSwitchTitle: 'Mudar para o tema claro',
		darkModeSwitchTitle: 'Mudar para o tema escuro',
		sidebarMenuLabel: 'Menu',
		returnToTopLabel: 'Voltar ao topo',
		langMenuLabel: 'Mudar idioma',
		skipToContentLabel: 'Pular para o conteúdo',
		notFound: {
			title: 'PÁGINA NÃO ENCONTRADA',
			quote: 'O endereço pode ter mudado. Volte ao início ou use a busca.',
			linkLabel: 'Ir para o início',
			linkText: 'Voltar ao início',
		},
	},
}

export const searchPortuguese: Partial<Omit<DefaultTheme.LocalSearchOptions, 'locales'>> = {
	translations: {
		button: { buttonText: 'Buscar', buttonAriaLabel: 'Buscar' },
		modal: {
			displayDetails: 'Mostrar detalhes',
			resetButtonTitle: 'Limpar a busca',
			backButtonTitle: 'Fechar a busca',
			noResultsText: 'Nenhum resultado para',
			footer: {
				selectText: 'para abrir',
				selectKeyAriaLabel: 'enter',
				navigateText: 'para navegar',
				navigateUpKeyAriaLabel: 'seta para cima',
				navigateDownKeyAriaLabel: 'seta para baixo',
				closeText: 'para fechar',
				closeKeyAriaLabel: 'esc',
			},
		},
	},
}
