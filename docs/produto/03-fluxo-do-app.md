# Fluxo do app · Máquina de Abordagem Fria (v1, terminal)
> Documento 3 de 6. Aprovado em 2026-11-18.

## Pontos de entrada
`node src/cli.ts lista.txt`, ou a lista colada no terminal (uma clínica por linha: `Nome | Cidade`, por exemplo `Oftalmoclínica do Vale | Serra Azul`; formato aprovado em 2026-11-18).

## Etapas
1. Ler a lista.
2. Para cada clínica: buscar, identificar, analisar o site e achar o contato.
3. Escrever as mensagens em lote.
4. Gravar o relatório.
5. Atualizar o funil.

## Por ação
| Ação | Gatilho | Validação | Carregando | Sucesso | Erro | Próximo |
|---|---|---|---|---|---|---|
| Ler lista | Comando | Linha sem cidade: pergunta não; marca "linha inválida" | - | N clínicas lidas | Arquivo vazio: encerra com aviso | Buscar |
| Buscar | Cada clínica | Nome e cidade presentes | `[3/10] Centro Oftalmológico Aurora · buscando…` | Resultados | Erro, cota esgotada ou chave ausente no Serper: "conferir manualmente", com o motivo | Identificar |
| Identificar | Resultados | Nome no título + cidade | - | Site/@/Facebook/telefone com fonte | Ambíguo: "conferir manualmente" | Analisar site |
| Analisar site | Site oficial achado | Responde em 10 s | - | Observações | Fora do ar: observação "site não abre" | Próxima clínica |
| Escrever | Fim das buscas | Barreira | `escrevendo 10 mensagens…` | Mensagens | IA falhou: relatório sai sem mensagens, com aviso | Relatório |
| Relatório | Sempre | - | - | Arquivo no vault | Vault inacessível: grava em `./saida/` e avisa | Funil |
| Funil | Relatório gravado | Chave nome+cidade | - | N linhas novas | Já existe: não duplica | Fim |

## Estados vazios e bloqueados
- **Nada encontrado:** bloco "sem presença online encontrada". É um gancho válido, mas "conferir manualmente" antes de afirmar.
- **Sem telefone:** mostra só o @ ou o Facebook.
- **Sem internet:** encerra no início com aviso.

## Primeiro uso
README com o formato da lista e um exemplo fictício.
