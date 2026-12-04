# Schema · Máquina de Abordagem Fria (v1)
> Documento 5 de 6. A v1 não tem banco: só arquivos locais. Aprovado em 2026-11-18.

## Entidades (tipos em `src/core/tipos.ts`)
| Entidade | Campos |
|---|---|
| Clinica | nome, cidade (da lista) |
| Achado | tipo (site, instagram, facebook, telefone, whatsapp), valor, fonte (URL) |
| Observacao | chave (sem_site, site_nao_abre, sem_viewport, sem_whatsapp, sem_agendamento, sem_https), fonte, medida (ms, quando houver) |
| Resultado | clinica, achados[], observacoes[], status (pronta, conferir_manualmente), motivo, mensagem? |

## Dono e acesso
| Dado | Ler | Criar | Editar | Apagar |
|---|---|---|---|---|
| Lista de entrada | Pedro | Pedro | Pedro | Pedro |
| Relatório no vault | Pedro | máquina | Pedro | Pedro |
| Funil (`prospeccao.md`) | Pedro | máquina (só acrescenta) | Pedro (status) | Pedro |

Ninguém além do Pedro. Nada sai da máquina dele, exceto as buscas e a chamada ao Claude. Os dados das clínicas são públicos, de buscador e de site.

## Validação
- A mensagem só cita observações do JSON (barreira).
- O funil não duplica.

## Retenção
Os relatórios ficam no vault. Clínica que pedir para não ser contatada: anotar "não contatar" no funil (a máquina pula na próxima vez).

## v2
Sem persistência no começo. Se tiver login, revisar este documento antes.
