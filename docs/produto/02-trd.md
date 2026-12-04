# TRD · Máquina de Abordagem Fria
> Documento 2 de 6. Escolhas técnicas fixas. Aprovado em 2026-11-18 junto com a conferência.

## Plataformas
- **v1:** linha de comando no WSL do Pedro.
- **v2:** página web (Next.js), para portfólio.

## Linguagem e execução
- **TypeScript rodando direto no Node 24** (`node arquivo.ts`, sem build). O núcleo é escrito uma vez em `src/core/` e reaproveitado na v2.
- **Dependências:** só `typescript` (checagem de tipos) como dependência de desenvolvimento. Requisições com o `fetch` do Node e testes com `node:test`.

## Busca (revisado em 2026-11-18)
- **Serper** (`POST https://google.serper.dev/search`, cabeçalho `X-API-KEY`, `gl=br`, `hl=pt-br`): devolve os resultados do Google em JSON.
  - Chave em `~/.config/abordagem-fria/serper.env` (`SERPER_API_KEY`).
  - Plano grátis: 2.500 buscas, uma vez só, sem cartão.
  - Orçamento: 1 busca por clínica (`<nome> <cidade>`), mais 1 extra só quando faltar o Instagram (`<nome> <cidade> instagram`).
- **Buscador como interface** (`src/core/buscador.ts`): `buscar(consulta) → Resultado[] {titulo, url, resumo}`. Trocar de fornecedor (Tavily, por exemplo) não mexe no resto.
- Erro, cota esgotada ou chave ausente: a clínica sai como "conferir manualmente", com o motivo. A máquina nunca adivinha.
- **Histórico da escolha:** o DuckDuckGo HTML funcionou nas 3 primeiras buscas e passou a devolver verificação anti-robô em 18/11 (não se contorna). A busca web do Claude achou menos que o DuckDuckGo (sem @ nem Facebook de uma das clínicas de teste). A Custom Search API do Google está fechada a clientes novos desde 20/01/2026 e será desligada em 01/01/2027.

## Identificação de cada achado
- **Site oficial:** domínio que não seja rede social nem catálogo. Lista de bloqueio em `src/core/catalogos.ts`: solutudo, cebes, cnpj.biz, maiscnpj, guia.agendarconsulta, hospitaleclinicas, applocal, brasil-infos, bula, eguias, doctoralia, facebook, instagram.
- **Instagram:** só o @ do resultado `instagram.com/<usuario>/` (ignorar `/reel/` e `/p/`). **Nunca acessar o instagram.com.**
- **Facebook:** guardar o link, sem ler.
- **WhatsApp e telefone, por prioridade:**
  1. link `wa.me` ou `api.whatsapp.com` no site oficial;
  2. telefone no site oficial;
  3. telefone em página de catálogo (`(88)`, `(85)`, com 8 ou 9 dígitos).

  Sempre registrar a fonte. Telefone fixo é marcado como "fixo, pode não ter WhatsApp".
- **Certeza da identificação:** o nome da clínica (tokens principais) precisa aparecer no título do resultado, e a cidade em pelo menos um resultado. Sem isso, "conferir manualmente".

## Análise do site (determinística, sem IA)
- **Existe:** responde 200 em até 10 s.
- **Celular:** tem `<meta name="viewport">`.
- **WhatsApp:** tem link `wa.me` ou `api.whatsapp.com`.
- **Agendamento:** tem link ou texto de agendamento (`agend`, `marcar consulta`, doctoralia, boaconsulta).
- **HTTPS:** sim ou não.
- **Tempo de resposta:** em ms, medido.

## Mensagem
- `claude -p --model sonnet`, com o token de `~/.config/claude-agendado.env`, em 1 chamada por lote.
- **Entrada da IA:**
  - a mensagem-base 2 (clínicas) aprovada em `negocio/prospeccao.md`;
  - as observações em JSON, cada uma com a fonte.
- **A IA escreve só o gancho** ("reparei que ..."; quando começa com "não encontrei", entra sem o "reparei que", desde 2026-12-04) e o artigo do nome (o/a). O resto é o texto aprovado, montado pelo código (`MENSAGEM_BASE` em `src/core/mensagem.ts`).
- Clínica sem nenhuma observação (site completo): não ganha mensagem.
- **Barreira, que recusa a mensagem quando ela:**
  - cita observação que não está no JSON;
  - tem travessão;
  - passa de 900 caracteres.

  Recusada: "conferir manualmente".
- **v2:** a página pública não pode usar o login do Pedro. Decidir antes da v2: chave de API da Anthropic com limite, ou modo demonstração com dados de exemplo.

## Saídas
- **Relatório:** `negocio/abordagens/YYYY-MM-DD-abordagens.md` (o sufixo evita conflito com `carreira/vagas/YYYY-MM-DD.md` nos links do Obsidian) no vault, um bloco por clínica (decisão do Pedro, 2026-11-18).
- **Funil:** linhas novas em `negocio/prospeccao.md`, status "a contatar", sem duplicar (chave: nome normalizado + cidade).
- **Dado real de clínica nunca vai para o repositório.** O repo tem só código, docs e uma lista de exemplo.

## Segurança e privacidade
- Nenhum segredo no repositório. O token fica em `~/.config`.
- A máquina não envia mensagem a ninguém.
- Respeitar `robots.txt` não se aplica ao buscador HTML, mas o ritmo fica limitado a 1 busca a cada 3 s.

## Metas de desempenho
- 10 clínicas em até 15 min, medido no relatório.
- Busca e site: até ~30 s por clínica. Chamada da IA: até 3 min por lote de 10.

## Ambientes e entrega
- **Repositório:** `~/abordagem-fria` e `github.com/devpedroeduardo/abordagem-fria`, **privado até a etapa 6**. Fica público só com o README e a lista de exemplo fictícia (decisão do Pedro, 2026-11-18).
- **CI no GitHub Actions:** `tsc --noEmit` e `node --test`.
- **Merge:** só o Pedro faz. Nenhum agente faz merge.

## Decisões técnicas
| Decisão | Motivo | Alternativa descartada |
|---|---|---|
| Serper (Google em JSON) | Resultados do Google por API permitida, grátis sem cartão no volume da v1 | DuckDuckGo HTML (bloqueia robôs), busca do Claude (qualidade baixa no teste), Custom Search do Google (fechada a clientes novos), Places API (cartão) |
| Não ler Instagram | Termos de uso; bloqueado pelo ambiente de segurança no teste | API interna do Instagram |
| Análise de site sem IA | Verificável, barata e sem alucinação | Pedir à IA para "avaliar o site" |
| TypeScript sem build | Mesmo núcleo na v1 e na v2; stack do Pedro | Python (como a máquina de candidaturas) |
