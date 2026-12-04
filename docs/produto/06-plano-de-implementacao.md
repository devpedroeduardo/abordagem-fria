# Plano de implementação · Máquina de Abordagem Fria (v1)
> Documento 6 de 6. Ao fim de cada etapa: rodar, conferir os critérios de aceite, anotar o que ficou aberto e só então liberar a próxima. Aprovado em 2026-11-18.

| Etapa | Tarefa | Entrega | Pronto quando | Depende de |
|---|---|---|---|---|
| 1. Configuração ✅ 2026-11-18 | Repo `~/abordagem-fria`, `docs/produto/`, tsconfig, CI (tsc + node --test), README curto | Repo com CI verde | `tsc` e o teste vazio passam local e no CI | - |
| 2. Busca e identificação ✅ 2026-11-18 | Serper (via interface de buscador), catálogos, @, telefone, certeza | `src/core/busca.ts` + testes com HTML salvo | As 3 clínicas de exemplo dão o mesmo resultado do teste manual de 18/11 | 1 |
| 3. Análise de site e mensagem ✅ 2026-11-18 | Observações sem IA + `claude -p` + barreira | `src/core/site.ts`, `mensagem.ts` | Uma clínica com site e uma sem geram mensagem coerente; a barreira recusa 3 casos falsos | 2 |
| 4. Relatório e funil ✅ 2026-11-18 | Arquivo no vault + linhas no funil sem duplicar | `src/cli.ts` completo | 2 rodadas com a mesma lista não duplicam o funil | 3 |
| 5. Qualidade ✅ 2026-11-18 | Medir 10 clínicas reais; ajustar | Números no relatório | ≤ 15 min para 10, 0 observação sem fonte, 0 travessão | 4 |
| 6. Lançamento (em andamento: README e limpeza de dados reais em 2026-12-04) | Uso real no bloco das 18h; README com exemplo fictício; GitHub público | Repo público + 1ª rodada real | 10 clínicas reais abordadas pelo Pedro | 5 |

## Conferência (2026-11-18, todas as sugestões aceitas pelo Pedro)
1. A mensagem-base 2 trocou "Bom dia!" por "Olá!", porque o envio é das 18h às 20h30.
2. "Aqui de Sobral" virou "de Sobral, atendo toda a região".
3. Lista no formato `Nome | Cidade`.
4. Relatório em `negocio/abordagens/`.
5. Repo privado até a etapa 6.
6. A v2 (custo da IA na página pública e direção visual) fica para depois e não bloqueia a v1.

## Problemas em aberto por etapa
- **Etapa 2 (2026-11-18):**
  - Telefone achado só em 1 de 3 clínicas de teste (o Instagram é o canal mais encontrado).
  - O fixo achado para uma clínica de outra cidade tinha o prefixo de Sobral. O relatório mostra a fonte, e o Pedro confere antes de usar.
  - Site oficial exige palavra do nome no domínio ou página inicial. Um site com domínio genérico, em página interna, pode escapar; vale observar nos usos reais. Na etapa 3, um site com título "Início - ..." era descartado: agora o domínio com 2 palavras do nome também identifica a clínica.
- **Etapa 3 (2026-11-18):**
  - Em Sobral, as clínicas com site testadas (3) tinham tudo: celular, WhatsApp, agendamento e HTTPS. Para elas a máquina não escreve (sem gancho honesto). O gancho mais comum vai ser "sem site". Vale pensar numa 2ª oferta para quem já tem site (automação de agendamento, por exemplo).
  - Quando há dois @ (o da clínica e o do médico), o relatório mostra os dois e o Pedro escolhe.
  - "Sem site" é uma afirmação de ausência: a mensagem diz "não encontrei" quando a IA escreve assim, e o relatório traz a busca usada como fonte.
- **Etapa 4 (2026-11-18):**
  - Na 1ª rodada, o gancho trouxe julgamento ("só o Instagram pode limitar a busca de novos pacientes"). O prompt agora pede só o fato, e o limite caiu para 100 a 120 caracteres.
  - O relatório virou `AAAA-MM-DD-abordagens.md`, para não colidir com `carreira/vagas/AAAA-MM-DD.md` nos links do Obsidian.
- **Etapa 5 (2026-11-18), medição real com 10 clínicas de Sobral:**
  - 34 s, contra a meta de 15 min. 15 créditos. 0 travessão. 0 observação sem fonte.
  - 5 mensagens prontas e 5 para conferir (4 com site completo, 1 não encontrada).
  - **Erro grave na 1ª rodada:** disse "sem site" para uma clínica que tem site. Pego na conferência, antes de qualquer envio.
  - **Causa:** o Serper devolve resultados diferentes para a mesma busca, então "sem site" nunca é certeza.
  - **Correções:**
    - 2ª busca "site oficial" com 20 resultados;
    - "possível site" vira conferir;
    - a frase obrigatória passa a ser "não encontrei um site próprio de vocês" (a barreira recusa "não têm");
    - lembrete no relatório para conferir no Google antes de enviar;
    - marca de rede no domínio (ex.: redefranquia.com.br) conta como site;
    - nome junto e separado casam ("VidaMais" e "Vida Mais");
    - linhas repetidas da lista são ignoradas.
