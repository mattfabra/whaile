## Problema

Existe uma linha antiga em `farming_deposits` com `pool = 'USDT/USDC'` e `auto_compound = true` — criada por uma versão anterior do modal de Liquidez que persistia com esse formato. Hoje ela aparece em Earn → Posições como um card "Auto-reinveste" fantasma, indistinguível (no DB) de um depósito real de Farming/Cofre, pois:

- Liquidez e Farming compartilham a mesma tabela e as mesmas chaves de pool (`USDT/USDC`, `SOL/USDC`, ...).
- Real Farming também grava `auto_compound = true` sem prefixo — então não dá pra separar por schema.

Além disso, clicar em "Resgatar tudo" no card fantasma emite "Função de assinatura indisponível" e mesmo se funcionasse, o `removeLiquidity` on-chain devolveria `Nenhuma posição encontrada` (a posição já foi resgatada), sem limpar o DB.

## Solução

Auto-limpar linhas órfãs: quando o resgate on-chain reporta que não existe posição, o registro no DB é stale por definição — apagar. Adicionalmente, dar ao usuário uma saída manual imediata.

### 1. `src/hooks/useMeteoraFarming.ts` — auto-cleanup no `withdraw`

No `withdraw`, quando `removeLiquidity` retorna `error` contendo "Nenhuma posição encontrada":
- Ao invés de mostrar toast de erro, deletar as linhas do usuário para aquele `pool` em `farming_deposits`.
- Chamar `loadUserDeposits()` e mostrar `toast.success('Posição já resgatada anteriormente — card removido')`.
- Retornar `true` para o card sumir imediatamente.

Isso limpa este caso e qualquer futuro registro stale, sem depender de assinatura.

### 2. `src/hooks/useMeteoraFarming.ts` — cleanup também na carga inicial (defensivo)

Após `loadUserDeposits`, para cada pool com depósitos, consultar `getUserPositionValue` (já existe no service). Se retornar zerado E o card não é auto-compound recém criado (ex.: linha com mais de 5 minutos), apagar do DB. Isso limpa cards fantasmas sem exigir clique do usuário.

Alternativa mais conservadora (recomendada): rodar essa verificação apenas 1x na montagem do hook, com flag em `sessionStorage` para não repetir na mesma sessão.

### 3. `src/components/earn/Posicoes.tsx` — botão "Remover card" no farming item

Adicionar, ao lado de "Resgatar tudo", um botão discreto `Remover card` (ícone/link "×") que:
- Abre um `AlertDialog` de confirmação: "Este card não corresponde a uma posição ativa? Podemos removê-lo."
- Chama `supabase.from('farming_deposits').delete().eq('wallet_address', address).eq('pool', poolKey)` seguido de `farming.refreshData()`.

Serve como fallback manual caso o auto-cleanup do passo 1 falhe por qualquer motivo (ex.: RPC caiu).

## Resultado

- Clicando em "Resgatar tudo" no card fantasma, ele some sozinho com toast informativo (sem exigir assinatura).
- Na próxima abertura da aba Posições, o card fantasma é detectado e removido automaticamente.
- Se algo escapar, o usuário tem um botão "Remover card" para forçar a limpeza.
- Farming real (Cofres com posição on-chain de verdade) continua funcionando normalmente — só linhas sem contraparte on-chain são apagadas.
