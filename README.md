# Roleta do Caos

[![Banner da Roleta do Caos](assets/banner.png)](https://gabrielaraujo-eng.github.io/roleta-do-caos/)

> Roleta de sorteios para a sala de aula, criada por [Gabriel Lúcio de Araújo](https://github.com/gabrielaraujo-eng).

![Top Language](https://img.shields.io/github/languages/top/gabrielaraujo-eng/roleta-do-caos)
![Languages Count](https://img.shields.io/github/languages/count/gabrielaraujo-eng/roleta-do-caos)
![Code Size](https://img.shields.io/github/languages/code-size/gabrielaraujo-eng/roleta-do-caos)
![Repository Size](https://img.shields.io/github/repo-size/gabrielaraujo-eng/roleta-do-caos)
![Deploy Status](https://github.com/gabrielaraujo-eng/roleta-do-caos/actions/workflows/pages.yml/badge.svg)

**[▶ Abrir a Roleta do Caos](https://gabrielaraujo-eng.github.io/roleta-do-caos/)** · **[Ver o código no GitHub](https://github.com/gabrielaraujo-eng/roleta-do-caos)**

Roleta do Caos é uma aplicação de navegador para sortear participantes, funções e desafios em uma turma. O professor cola os nomes da sala, escolhe o tipo de sorteio e gira. O resultado aparece em um cartão grande, com confetes e som, pronto para ser lido de longe em um projetor ou televisão.

O projeto foi feito para funcionar sem instalação, sem cadastro e sem servidor: basta abrir a página. As listas, as configurações e o histórico ficam no próprio navegador, em `localStorage`.

## O que dá para sortear

- **Participantes:** um nome por giro, com a opção de retirar quem já foi sorteado da próxima volta.
- **Funções:** apresentador, cronometrista, relator, fiscal do silêncio, apoio técnico e outros papéis de sala.
- **Desafios:** tarefas curtas para a turma, como resumir a aula em uma frase ou comandar um quiz relâmpago.
- **Modo caos:** um único giro encadeia participante, função e desafio, revelando o combo completo no final.

As três listas são editáveis. Dá para colar os nomes da turma de uma vez, adicionar funções próprias, trocar os desafios ou restaurar o conteúdo padrão. Nomes repetidos são removidos automaticamente.

## Como usar em sala

1. Abra a página no navegador do computador ligado ao projetor.
2. Clique em **Editar listas** e cole os nomes dos alunos, um por linha.
3. Escolha **Participantes**, **Funções** ou **Desafios** — ou ligue o **Modo caos**.
4. Clique em **Girar** (ou pressione `Espaço`).
5. Use `F` para entrar em tela cheia e `M` para ligar ou desligar o som.

Quando o **sem repetir** está ligado, o nome sorteado sai da roleta seguinte. O cartão **Rodada** mostra quantos nomes já foram chamados; **Recomeçar rodada** devolve todos. O botão pede uma confirmação antes de apagar o progresso.

## Detalhes de interação

- A roleta é desenhada em Canvas 2D e gira com desaceleração; o ponteiro marca o segmento sorteado.
- Os efeitos sonoros são sintetizados com Web Audio API, sem arquivos de áudio.
- Os confetes são partículas desenhadas em um canvas separado, atrás do cartão de resultado.
- O resultado fecha com `Esc`, com o botão **Fechar** ou com um clique fora do cartão.
- O histórico guarda os últimos sorteios com horário e tipo; o botão **Limpar** apaga a lista.
- O tema acompanha `prefers-reduced-motion` e o layout se adapta a celular, projetor e TV.

## Salvamento e privacidade

Tudo fica no navegador: listas, configurações, nomes já sorteados e histórico. A chave usada é `roleta-do-caos:v1`. Não há login, backend, banco de dados externo ou envio de dados para servidores. Limpar os dados do site no navegador apaga as listas e o histórico.

As fontes vêm do Google Fonts e caem para as fontes do sistema quando não carregam; todo o restante é servido junto com a página.

## Stack

- HTML5, CSS3 e JavaScript puro com módulos ES.
- Canvas 2D para a roleta e para os confetes.
- Web Audio API para os sons de giro, vitória e interface.
- `localStorage` para listas, configurações, rodada e histórico.
- SVG para o favicon e a identidade visual.
- Sem backend, sem dependências, sem build.
- SEO com Open Graph, Twitter Card, JSON-LD `WebApplication`, `robots.txt`, `sitemap.xml` e `site.webmanifest`.

## Estrutura

```text
.
├── index.html                      interface e metadados SEO
├── style.css                       tema escuro, layout e animações
├── js/
│   ├── data.js                     listas padrão, cores e constantes
│   ├── engine.js                   estado, localStorage e regras de sorteio
│   ├── wheel.js                    desenho e animação da roleta
│   ├── audio.js                    efeitos sonoros sintetizados
│   ├── fx.js                       confetes em canvas
│   └── main.js                     interface, modais, teclado e histórico
├── assets/
│   ├── banner.png                  banner do README e imagem social
│   ├── favicon.svg                 ícone do navegador
│   ├── icon-192.png                ícone do webmanifest
│   └── icon-512.png                ícone do webmanifest
├── .github/workflows/pages.yml     publicação no GitHub Pages
├── robots.txt
├── sitemap.xml
├── site.webmanifest
└── .nojekyll
```

## Rodar localmente

Como o projeto usa módulos ES, abra por um servidor local simples:

```bash
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000/`. Não há `npm install`, build ou etapa de compilação.

## Publicação

O repositório é estático e está pronto para o GitHub Pages. O workflow em `.github/workflows/pages.yml` publica a raiz do projeto a cada push na branch `main`. Nas configurações do repositório, em **Pages**, selecione **GitHub Actions** como origem.

Também é possível publicar pela branch: em **Settings → Pages**, escolha **Deploy from a branch**, branch `main` e pasta `/ (root)`. O arquivo `.nojekyll` evita o processamento desnecessário pelo Jekyll.

## Créditos

Idealização, design e desenvolvimento:

**Gabriel Lúcio de Araújo**

[GitHub: gabrielaraujo-eng](https://github.com/gabrielaraujo-eng)
