# Abordagem fria

Ferramenta de linha de comando que transforma uma lista de clínicas numa mensagem de prospecção pronta para revisar. Para cada clínica, ela acha o site, o @ do Instagram e o telefone, confere o site **sem IA** (abre? funciona no celular? tem WhatsApp e agendamento?) e escreve a primeira linha da mensagem a partir do que viu. Cada afirmação sai com a fonte, e quem envia é sempre uma pessoa.

Eu uso no meu trabalho como desenvolvedor freelancer para abordar clínicas da minha região. 10 clínicas levam cerca de 35 segundos, contra os 15 minutos que eu levava à mão.

## Como funciona

```
lista.txt ──► busca (Serper) ──► identificação ──► análise do site ──► gancho (Claude) ──► barreira ──► relatório
"Nome | Cidade"   resultados      site, @, telefone   HTML, sem IA        1 frase curta       recusa invenção   Markdown + funil
```

1. **Busca.** Duas consultas por clínica no Google (via [Serper](https://serper.dev)): uma geral e uma de "site oficial".
2. **Identificação.** Um resultado só conta se cobre o nome e a cidade. Site oficial precisa ter palavras do nome no domínio ou no título; catálogos e redes sociais não contam como site. O Instagram nunca é acessado: só o @ que aparece no buscador.
3. **Análise do site, sem IA.** Abre o site e mede: responde? tem `viewport` (celular)? link de WhatsApp? agendamento? HTTPS?
4. **Gancho.** O Claude (`claude -p`) recebe só as observações e escreve uma frase de até 120 caracteres. O resto da mensagem é texto fixo.
5. **Barreira contra invenção.** Recusa o gancho que fala de algo que não foi observado, que afirma ausência como certeza ("não têm site" em vez de "não encontrei"), que passa do limite ou que traz travessão. Clínica com site completo não ganha mensagem: sem gancho honesto, não se escreve.
6. **Relatório.** As prontas vêm primeiro, cada observação com a fonte e o link do WhatsApp quando há celular. As novas entram no funil de prospecção sem duplicar.

## Exemplo (dados fictícios)

`exemplos/lista-exemplo.txt`:
```
Clínica Vale Verde | Serra Azul
Centro Oftalmológico Aurora | Vila Nova
Oftalmoclínica do Vale | Serra Azul
```

```bash
node src/cli.ts exemplos/lista-exemplo.txt
```

Trecho do relatório gerado:

````markdown
## Prontas para enviar (1)

### Clínica Vale Verde · Serra Azul

- Instagram: @clinicavaleverde (abra e dê uma olhada antes de enviar)
- Telefone: (88) 99876-5432 (celular) ([fonte](https://catalogo.example/clinica-vale-verde))
- Observado: sem site próprio encontrado ([fonte](https://www.google.com/search?q=...))
- **Antes de enviar:** procure no Google "Clínica Vale Verde site" (10 s). A busca da máquina pode não ter mostrado o site.

```
Olá! Aqui é o Pedro Eduardo, desenvolvedor de Sobral, atendo toda a região.

Vi a Clínica Vale Verde no Google e reparei que não encontrei um site próprio de vocês, só o Instagram.

Eu faço sites para clínicas e consultórios: serviços, equipe, localização e um botão que leva direto para o WhatsApp de agendamento, com o Google Meu Negócio ajustado junto.

Posso te mostrar em 10 minutos como ficaria o site da Clínica Vale Verde, sem compromisso? Com quem eu falo sobre isso aí?
```

[Abrir conversa no WhatsApp](https://wa.me/5588998765432)

## Conferir manualmente (2)

### Centro Oftalmológico Aurora · Vila Nova
**Conferir manualmente:** site completo (celular, WhatsApp, agendamento e HTTPS): sem gancho honesto, a máquina não escreve

### Oftalmoclínica do Vale · Serra Azul
**Conferir manualmente:** nenhum resultado com o nome da clínica
````

## Decisões que valem mais que o código

- **A máquina nunca envia nada.** Ela prepara, e uma pessoa confere e envia.
- **"Sem site" nunca é certeza.** O buscador devolve resultados diferentes para a mesma consulta. Numa das primeiras rodadas reais, a máquina disse "sem site" para uma clínica que tinha site; o erro foi pego na conferência, antes de qualquer envio. Desde então: segunda busca de "site oficial", a frase obrigatória é "não encontrei um site próprio de vocês", e o relatório pede uma busca de 10 segundos antes de enviar.
- **A IA escreve o mínimo.** Tudo o que dá para medir é medido por código. A IA só transforma observações em uma frase, e a barreira confere essa frase.
- **Dado real não entra no repositório.** Os testes usam clínicas, domínios e telefones fictícios.

## Rodar

Requer Node 24 (o TypeScript roda direto, sem build) e o [Claude Code](https://docs.claude.com/en/docs/claude-code/overview) logado.

```bash
npm ci
npm run typecheck
npm test          # 34 testes, todos com dados fictícios
```

Configuração em `~/.config/abordagem-fria/serper.env`:
```
SERPER_API_KEY=sua-chave
# opcional: pasta do vault (Obsidian) para o relatório e o funil; sem ela, o relatório vai para ./saida
ABORDAGEM_VAULT=/caminho/do/vault
```

## Stack

TypeScript no Node 24 (sem build, `node --test`), Serper para busca, `claude -p` para o gancho, GitHub Actions (typecheck e testes em todo push e PR).

## Documentos

O projeto começou pelos 6 documentos antes de qualquer código, em [`docs/produto/`](docs/produto/): PRD, TRD, fluxo, UI/UX, schema e [plano de implementação](docs/produto/06-plano-de-implementacao.md), com os problemas encontrados em cada etapa.
