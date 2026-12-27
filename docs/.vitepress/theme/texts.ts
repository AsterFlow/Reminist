/** Routes and requests of ordinary sites, for the playground. */
export const SETS = [
	{ routes: ['/login', '/logout', '/users/:id', '/users/:id/posts', '/users/me/edit', '/posts/:slug', '/posts/:slug/likes', '/files/*'], paths: ['/users/42/posts', '/posts/hello-world', '/users/me/edit', '/files/2026/photo.png', '/users/42'] },
	{ routes: ['/cart', '/categories', '/products', '/products/:id', '/products/:id/reviews', '/orders/:order', '/images/*'], paths: ['/products/7/reviews', '/orders/1204', '/cart', '/images/shoes.png', '/products/7'] },
	{ routes: ['/songs/:id', '/songs/top', '/search', '/artists/:name', '/artists/:name/albums', '/playlists/:id'], paths: ['/songs/top', '/songs/81', '/artists/elis/albums', '/playlists/3', '/search'] },
] as const

export interface Texts {
	/** The names of the sets, in the same order. */
	sets: [string, string, string]
	/** The name of the field for a new route, its button, and the two reasons to refuse a route. */
	route: string
	add: string
	exists: string
	conflict: string
	remove: (route: string) => string
	/** The name of the field for a request and its button. */
	request: string
	send: string
	none: string
	/** What the drawing is, for a screen reader, and how to use it. */
	web: string
	hint: string
	/** One sentence for each moment of the scroll: routes, shared start, request, wrong turn, answer. */
	story: [string, string, string, string, string]
	/** What the scene shows, for a screen reader. */
	scene: string
	/** Under the searches that fit in one second, and how many were really made: the page uses only a small part of each second. */
	perSecond: string
	/** Under the average time of one search. */
	average: string
	total: (count: string) => string
}

export const english: Texts = {
	sets: ['Social app', 'Shop', 'Music'],
	route: 'New route',
	add: 'Add route',
	exists: 'This route is already registered.',
	conflict: 'This route is invalid, or another one answers the same requests.',
	remove: (route) => `Remove ${route}`,
	request: 'Request path',
	send: 'Find the route',
	none: 'no route answers this path',
	web: 'Tree of the registered routes, where each box is a part of a path',
	hint: 'Click a part to search for a route that contains it, or drag it to move it.',
	story: ["You add the routes of your site.", "Similar routes share the same beginning.", "Someone opens /users/me/posts.", "posts isn't edit, so it takes :id instead.", "You get the route and the id together."],
	scene: 'The code registers four routes, and the tree stores their parts. The search for /users/me/posts compares me/edit, which does not fit, then tries :id and returns /users/:id/posts with id = me.',
	perSecond: "searches fit in one second in your browser",
	average: "per search, on average",
	total: (count) => `Measured with ${count} searches, a few at a time`,
}

export const portuguese: Texts = {
	sets: ['Rede social', 'Loja', 'Música'],
	route: 'Nova rota',
	add: 'Adicionar rota',
	exists: 'Essa rota já está registrada.',
	conflict: 'Essa rota é inválida, ou outra já responde às mesmas requisições.',
	remove: (route) => `Remover ${route}`,
	request: 'Caminho da requisição',
	send: 'Achar a rota',
	none: 'nenhuma rota responde a esse caminho',
	web: 'Árvore das rotas registradas, em que cada caixa é uma parte de um caminho',
	hint: 'Clique em uma parte para buscar uma rota que passa por ela, ou arraste para mover.',
	story: ["Você cadastra as rotas do seu site.", "Rotas parecidas dividem o mesmo começo.", "Alguém abre /users/me/posts.", "posts não é edit, então ele segue por :id.", "Você recebe a rota e o id juntos."],
	scene: 'O código registra quatro rotas, e a árvore guarda as partes delas. A busca por /users/me/posts compara me/edit, que não serve, depois tenta :id e devolve /users/:id/posts com id = me.',
	perSecond: "buscas cabem em um segundo no seu navegador",
	average: "por busca, em média",
	total: (count) => `Medido com ${count} buscas, feitas aos poucos`,
}
