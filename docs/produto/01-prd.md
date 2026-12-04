# PRD · Máquina de Abordagem Fria
> Documento 1 de 6. Aprovado pelo Pedro em 2026-11-18. Rascunho no vault até existir o repositório.

## Ideia em uma frase
O Pedro cola uma lista de negócios (clínicas e distribuidoras do noroeste do Ceará), e a máquina pesquisa cada um e escreve a primeira linha personalizada da mensagem de prospecção, em cima das mensagens-base aprovadas.

## Usuários
| Quem | O que precisa | Com que frequência usa |
|---|---|---|
| Pedro (freela) | Abordar 20 negócios por semana com mensagem que não pareça em massa | Diário, no bloco das 18h |

## Entrada
- Lista colada pelo Pedro, com o nome do negócio e a cidade (decisão de 2026-11-18). Sem Google Maps API.
- Região: Sobral, Forquilha, Santa Quitéria, Tianguá, Ipu, São Benedito, Guaraciaba do Norte, Camocim, Preá, Jericoacoara, Jijoca de Jericoacoara, Icaraí de Amontada, Flecheiras, Marco, Cruz, Bela Cruz, Acaraú, Mundaú, Guajiru.
- Exemplos (fictícios): Centro Oftalmológico Aurora, Oftalmoclínica do Vale, Clínica Visão Serra Azul.

## Saída e canal
- A máquina acha o WhatsApp comercial e o Instagram (@) de cada negócio, o que existir. O Pedro escolhe o canal na hora (decisão de 2026-11-18).
- Quem envia é sempre o Pedro. A máquina só pesquisa e escreve.

## O que a pesquisa observa (decisão de 2026-11-18)
- **Site:** existe? Abre bem no celular? Tem botão de agendamento ou de WhatsApp?
- **Instagram:** a máquina só acha e confere o @ pelo buscador, e o relatório traz o link. **Ela não lê o Instagram** (decisão de 2026-11-18): os termos de uso proíbem coleta automática. O Pedro dá uma olhada de 20 a 30 s antes de enviar.
- Avaliações do Google ficam fora da v1 (exigem a API paga).

## Problema e o jeito improvisado de hoje
Hoje o Pedro levaria uns **10 minutos por clínica**: abrir o Google, achar site e Instagram, olhar o que falta e escrever a mensagem na mão. Com a meta de 20 abordagens por semana no bloco das 18h, isso consome o tempo da prospecção, e mensagem genérica não recebe resposta.

## Objetivo e medida de sucesso (números do Pedro, 2026-11-18)
- **Tempo:** 10 clínicas pesquisadas e com mensagem pronta em **15 minutos**. Hoje seriam ~100.
- **Resposta:** **2 respostas a cada 20 mensagens** (10%).

## Forma de uso (decisão de 2026-11-18)
- **v1, terminal:** um comando lê a lista colada e grava um relatório no vault, com o que achou de cada negócio e a mensagem pronta. Precisa sair em 1 ou 2 dias, para servir à meta de 20 abordagens até 21/11.
- **v2, página web (portfólio):** colar a lista e ver um cartão por negócio, com "copiar" e "abrir WhatsApp". Reaproveita o núcleo da v1.

## Fora da versão 1 (aprovado pelo Pedro em 2026-11-18)
- Página web (vem na v2).
- Avaliações do Google e busca automática de negócios no Maps (a lista continua colada).
- Follow-up automático e lembretes.
- **Envio automático de mensagem: nunca, em nenhuma versão.** Quem envia é sempre o Pedro.

## Dentro da versão 1
- **Só clínicas** (decisão de 2026-11-18). Distribuidoras ficam para depois: o gancho delas é o WinThor, que não aparece em site nem em Instagram.
- Pesquisar site e Instagram de cada negócio da lista.
- Achar o WhatsApp comercial e o @ do Instagram.
- Escrever a mensagem completa, com a primeira linha personalizada pelo que foi observado, sobre a mensagem-base aprovada.
- Acrescentar cada negócio no funil de `negocio/prospeccao.md`, com status "a contatar". O Pedro troca para "contatado" quando envia.

## Funcionalidades
| Funcionalidade | Benefício para o Pedro | Prioridade |
|---|---|---|
| Ler a lista colada (nome + cidade, uma por linha) | Começar em segundos, sem cadastro | P1 |
| Achar site, Instagram e WhatsApp de cada clínica | Fim dos 10 min de busca manual | P1 |
| Observar o site (existe, celular, botão de agendamento/WhatsApp) e o Instagram (frequência, link na bio, agendamento por direct) | Gancho real para a primeira linha | P1 |
| Escrever a mensagem completa sobre a base 2 (clínicas), com a primeira linha personalizada | Mensagem que não parece em massa | P1 |
| Relatório no vault, um bloco por clínica | Copiar e enviar no bloco das 18h | P1 |
| Acrescentar no funil de `negocio/prospeccao.md` com status "a contatar" | Números da semana sem trabalho extra | P2 |

## Histórias de usuário
- Como Pedro, eu quero colar 10 nomes de clínicas com a cidade, para receber 10 mensagens prontas sem pesquisar uma por uma.
- Como Pedro, eu quero ver o que a máquina observou (e onde), para conferir antes de enviar e não falar algo errado para a clínica.
- Como Pedro, eu quero saber quando a máquina não achou site ou Instagram, para não mandar uma mensagem com gancho inventado.

## Critérios de aceite
- Dado uma lista de 10 clínicas reais da região, quando eu rodar a máquina, então em até 15 minutos o relatório tem 10 blocos, cada um com site, Instagram e WhatsApp (ou "não encontrado") e a mensagem pronta.
- Dado uma clínica sem site, quando a máquina escrever, então o gancho é "ainda não tem site", nunca um defeito de site inventado.
- Dado uma observação qualquer, quando ela aparecer na mensagem, então o relatório mostra a fonte (link do site ou do Instagram) de onde ela veio.
- Dado uma clínica que a máquina não conseguiu identificar com segurança (nome ambíguo, outra cidade), quando o relatório sair, então ela aparece como "conferir manualmente", sem mensagem.
- Dado a mesma clínica rodada duas vezes, quando o funil for atualizado, então ela não é duplicada.
- Nenhuma mensagem usa travessão, e nenhuma é enviada pela máquina.

## Perguntas em aberto
- [x] Busca sem API paga: o DuckDuckGo (versão HTML) achou as 3 clínicas de exemplo, o @ do Instagram de 2 e o Facebook. Nenhuma tem site próprio, só sites de catálogo (Solutudo, guias de CNPJ). Testado em 2026-11-18.
- [x] Instagram: não lê. Só o @ vindo do buscador (ver acima).
