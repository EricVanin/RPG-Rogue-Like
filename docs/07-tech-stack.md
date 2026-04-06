# Stack de Desenvolvimento

## Stack oficial do MVP

- Runtime: `Three.js`
- Linguagem: `TypeScript`
- Bundler e dev server: `Vite`
- UI: HTML + CSS + TypeScript com DOM overlay
- Assets 3D: `GLB`

## Bibliotecas recomendadas

- `three`
- `vite`
- `typescript`
- `zod` para validar conteudo e dados
- `vitest` para testes unitarios da simulacao
- `eslint` e `prettier` para consistencia

## Decisao de stack

Escolhemos `Three.js + Vite` porque:

- o jogo precisa ser genuinamente 3D
- a camera e a composicao da cena importam
- o loop de combate pede controle direto da simulacao e do render
- nao precisamos do custo adicional de um app React-first neste momento

## Convencoes

- Simulacao e a fonte da verdade
- Render apenas projeta estado
- UI textual e menus ficam em DOM
- Dados de conteudo devem ser serializaveis
- Assets devem usar chaves estaveis, nao nomes de arquivo como API publica

## O que evitar no MVP

- React Three Fiber
- fisica completa
- multiplayer
- pathfinding complexo
- editor interno
- pipeline de assets sofisticado demais

## Ambiente alvo

- Desktop web em navegador moderno
- Teclado e mouse
- Mobile pode ser analisado depois da validacao do vertical slice
