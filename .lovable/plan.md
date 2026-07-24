Plano para corrigir o problema do Alfred em swaps e saldos

1. Impedir “sucesso falso” no chat
- Ajustar as instruções do Alfred para que ele nunca diga que uma operação foi enviada, concluída ou que o saldo mudou apenas por conversa.
- Mensagens como “swap concluído”, “transação enviada” e “você não tem mais BTC” só poderão aparecer quando vierem do executor real da operação ou de uma verificação on-chain pós-transação.
- Se o usuário disser “sim/confirmar” e não existir uma operação pendente válida no app, Alfred deve responder que precisa abrir a confirmação primeiro, não simular execução.

2. Separar confirmação conversacional de execução real
- Reforçar no fluxo de `useAlfredChat.ts` que JSON de `confirmation_required` apenas abre modal; não representa execução.
- Garantir que `confirmOperation` não gere comprovante de sucesso quando não receber um `executionResult` real.
- Remover/fechar o fallback atual que cria extrato de sucesso sem resultado de execução, porque esse é um ponto perigoso para experiência financeira.

3. Tratar confirmação pendente com segurança
- Hoje existe um caminho em `useAlfredModalExecution.ts` que, após timeout de confirmação, mostra “transação enviada, pode ter sido concluída”. Vamos manter esse estado como “pendente”, mas impedir que uma mensagem seguinte do usuário faça Alfred transformar isso em “concluído” sem consultar a rede.
- Para swaps, se houver assinatura, a resposta final deve depender do status on-chain da assinatura; se não houver assinatura, não pode existir mensagem de envio/conclusão.

4. Verificação on-chain antes de responder sobre carteira
- Antes de Alfred responder “você não tem BTC” ou listar ativos depois de uma operação, forçar refresh de saldo on-chain quando a pergunta envolver saldos, “tenho sim”, “olha direito”, “meus ativos” ou continuação logo após swap.
- Usar os dados reais de `UnifiedWalletContext`/RPC como fonte de verdade, não inferir saldo a partir de mensagens anteriores da conversa.

5. Enriquecer snapshot de ativos com valores reais
- Melhorar o snapshot enviado ao edge function `alfred-chat` para carregar preço USD/BRL de cada SPL relevante, incluindo BTC wrapped, LSTs, RWA e xStocks quando houver preço disponível.
- Se uma cotação estiver indisponível, Alfred deve mostrar o saldo exato e dizer que a cotação está indisponível, nunca `$0.00` como se fosse valor real.

6. Proteger “swap de tudo” contra dust e saldo stale
- Revalidar o saldo do token de origem imediatamente antes de montar/executar swap de “tudo”.
- Para SPL tokens como BTC, usar o saldo on-chain bruto atual no momento da execução, não o número arredondado do LLM.
- Depois de execução confirmada, disparar refresh e só afirmar saldo atualizado depois da nova leitura.

7. Validar UX do modal
- Garantir que todo swap vindo do Alfred abra obrigatoriamente o modal de confirmação antes de qualquer execução.
- O botão do modal só executa uma vez, exige assinatura, e a conversa só recebe “concluído” depois do resultado real.

Arquivos principais envolvidos
- `src/hooks/useAlfredChat.ts`
- `src/hooks/useAlfredModalExecution.ts`
- `src/hooks/useAlfredOperationExecutor.ts`
- `src/contexts/UnifiedWalletContext.tsx`
- `supabase/functions/alfred-chat/index.ts`

Resultado esperado
- Alfred não vai mais dizer que executou algo sem modal/assinatura/resultado real.
- Alfred não vai negar um saldo existente usando contexto antigo.
- “Swap de tudo” usará o saldo on-chain atual e não deixará dust evitável.
- Valores em reais/dólares serão exibidos com precisão ou marcados como cotação indisponível.