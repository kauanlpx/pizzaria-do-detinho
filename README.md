# Pizzaria do Detinho

Site oficial da Pizzaria do Detinho, pizzaria com forno a lenha em Monte Santo, Bahia.

> O verdadeiro sabor da pizza.

## Sobre a empresa

Reginaldo, conhecido como Detinho, filho de Tereza e Pedro, começou a vida na roça, foi para a cidade e trabalhou como pedreiro. Seu primeiro comércio foi um barzinho. Hoje ele é o dono da primeira pizzaria construída em Monte Santo.

- Instagram: [@pizzdodetinho](https://www.instagram.com/pizzdodetinho)
- Localização: [ver no Google Maps](https://maps.app.goo.gl/SegHuN6iSks8NaBL7)

## Funcionalidades

- Banner com pizza animada e efeito de profundidade
- Cardápio com busca e filtros por categoria
- Roleta para sortear um sabor
- Pedido pelo WhatsApp com mensagem pronta
- História da casa, galeria de fotos e mapa
- Layout adaptado para computador e celular
- Animações reduzidas para quem ativa essa opção no sistema

## Tecnologias

HTML, CSS e JavaScript puro. Não há instalação nem etapa de build. As fontes e o mapa são carregados da internet.

## Como executar

1. Baixe ou clone este repositório.
2. Abra o arquivo `index.html` no navegador.

## Estrutura

```
index.html        página principal
css/style.css     estilos base
css/premium.css   visual, cores e animações
js/dados.js       contatos e sabores
js/script.js      cardápio, menu e links
js/motion.js      animações e pedidos
js/divertido.js   roleta e interações
img/              logo e fotos
```

## Como atualizar

Os contatos e os sabores ficam em `js/dados.js`:

- `whatsapp`: código do país, DDD e número, somente dígitos
- `instagram`: link completo do perfil
- `SABORES`: nome, imagem, categoria e ingredientes

Para adicionar um sabor, coloque a foto em `img/` no formato `.webp` e inclua o item na lista. A roleta se ajusta a partir das mesmas informações, mas foi desenhada para seis sabores.

## Pendências antes da publicação

- [ ] Confirmar o número do WhatsApp e o DDD
- [ ] Revisar sabores e ingredientes com a pizzaria
- [ ] Informar tamanhos, preços e horário de funcionamento
- [ ] Obter autorização das pessoas que aparecem nas fotos (dos responsáveis, no caso de crianças)
- [ ] Confirmar a licença das imagens de pizza ou substituir por fotos da casa

## Direitos

A marca, a logo e as fotos pertencem aos seus respectivos titulares. Não reutilize sem autorização.
