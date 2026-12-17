# Pizzaria do Detinho

Site oficial da Pizzaria do Detinho, a primeira pizzaria construída em Monte Santo, Bahia.

> O verdadeiro sabor da pizza.

## Sobre a empresa

Reginaldo, conhecido como Detinho, filho de Tereza e Pedro, começou a vida na roça, foi para a cidade e trabalhou como pedreiro. Seu primeiro comércio foi um barzinho. Hoje ele é o dono da primeira pizzaria construída em Monte Santo.

- Instagram: [@pizzdodetinho](https://www.instagram.com/pizzdodetinho)
- Localização: [ver no Google Maps](https://maps.app.goo.gl/SegHuN6iSks8NaBL7)

## Funcionalidades

- Banner interativo com pizza em destaque, partículas de brasa e efeito de profundidade
- Cardápio com busca em tempo real, contagem por categoria e suporte opcional a tamanhos/valores
- Sacola lateral para montar pedidos com vários sabores, modalidade (entrega, retirada ou mesa) e observações, enviando tudo formatado para o WhatsApp
- Pedido direto por sabor em um toque
- Roleta interativa de sabores (ajustável dinamicamente à lista de `SABORES`)
- Seção de história, ambiente do salão (`img/salao.webp`), galeria com ampliação (lightbox) e mapa
- Layout responsivo para computador, tablet e celular, com suporte a `prefers-reduced-motion`

## Tecnologias

HTML, CSS e JavaScript puro, sem etapa de build. As fontes e o mapa são carregados da internet.

## Como executar

1. Baixe ou clone este repositório.
2. Abra o arquivo `index.html` no navegador (ou sirva a pasta localmente com Live Server / servidor HTTP).

## Estrutura

```
index.html        página e seções principais
css/style.css     identidade visual Dark Forno a Lenha, layout e responsividade
js/dados.js       contatos, horário e sabores
js/script.js      cardápio, sacola, roleta, galeria, navegação e animações
img/              logo, pizzas, ingredientes e fotos da casa
```

## Como atualizar

Os dados da loja e os sabores ficam centralizados em `js/dados.js`:

- `whatsapp`: código do país, DDD e número, somente dígitos (ex.: `"5575991877126"`)
- `instagram`: link completo do perfil
- `horario`: texto livre com os horários de atendimento (ex.: `"Terça a domingo, 18h às 23h"`)
- `SABORES`: `nome`, `img`, `cat` (categoria), `itens` e `tamanhos` (ex.: `{"Média": 40, "Grande": 55}` ou `{}` para consulta pelo WhatsApp)

Para adicionar um sabor, coloque a foto em `img/` no formato `.webp` e inclua o item em `SABORES`. A roleta e os filtros de categoria se ajustam automaticamente.

## Direitos

A marca, a logo e as fotos pertencem aos seus respectivos titulares. Não reutilize sem autorização.
