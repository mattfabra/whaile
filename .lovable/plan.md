

# Atualizar Endereco do WhaileFactory (Sepolia)

## O que sera feito

Substituir o endereco antigo do WhaileFactory pelo novo em **3 arquivos**:

| Arquivo | Linha |
|---------|-------|
| `src/config/contractAddresses.ts` | 41 |
| `src/services/contracts/contractConfig.ts` | 21 |
| `src/components/staking/config.ts` | 59 |

## Alteracao

```
Antigo: 0xB8EC493f762b214fB4d2f9c2Ccd34a26B46cb96a
Novo:   0x34dB1424505d8f5aeB2EC1373E1f61cd17C5F04A
```

## Secao Tecnica

Todos os 3 arquivos contem o endereco do Factory para a rede Sepolia (chainId 11155111). A substituicao e direta, sem alteracao de logica.

**Nota importante:** Como o Factory mudou, o Router antigo (`0x22D82bE7D99Fad3E8BAfD3a06b8b6ea34a4d053c`) foi deployado apontando para o Factory antigo. Sera necessario fazer um novo deploy do WhaileRouter apontando para o novo Factory (`0x34dB1424505d8f5aeB2EC1373E1f61cd17C5F04A`) para que a criacao de pares e swaps funcionem corretamente.

