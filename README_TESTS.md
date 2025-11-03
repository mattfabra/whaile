# 🧪 Como Rodar os Testes

## Quick Start

```bash
# Instalar dependências (se ainda não instalou)
npm install

# Rodar todos os testes
npm test

# Rodar em modo watch (recomendado para desenvolvimento)
npm run test:watch

# Rodar com interface UI
npm run test:ui

# Gerar relatório de coverage
npm run test:coverage
```

## 📁 Estrutura

```
src/test/
├── setup.ts                          # Configuração global
├── mocks/
│   └── supabase.ts                   # Mock do Supabase
├── services/
│   ├── advancedAnalytics.test.ts     # ✅ Testes do analytics
│   └── swapService.test.ts           # ✅ Testes do DEX
├── utils/
│   └── portfolioFormatters.test.ts   # ✅ Testes de formatação
├── components/
│   └── AdvancedMetricsCard.test.tsx  # ✅ Testes de componente
├── hooks/
│   └── usePortfolioAnalytics.test.ts # ✅ Testes de hook
├── integration/
│   └── wallet.test.tsx               # ✅ Testes de integração
└── e2e/
    └── navigation.test.tsx           # ✅ Testes E2E básicos
```

## 🎯 Comandos Disponíveis

| Comando | Descrição |
|---------|-----------|
| `npm test` | Roda todos os testes uma vez |
| `npm run test:watch` | Roda testes em modo watch |
| `npm run test:ui` | Abre interface UI do Vitest |
| `npm run test:coverage` | Gera relatório de coverage |
| `npm run type-check` | Verifica tipos TypeScript |

## 📊 Ver Coverage

Após rodar `npm run test:coverage`, abra:
```
coverage/index.html
```

## 🎓 Exemplos

### Rodar Teste Específico
```bash
npm test src/test/services/advancedAnalytics.test.ts
```

### Rodar com Filtro
```bash
npm test -- --grep "should calculate"
```

### Debug Mode
```bash
npm test -- --inspect-brk
```

## 🐛 Problemas?

Veja o [TESTING_GUIDE.md](./TESTING_GUIDE.md) para:
- Troubleshooting
- Como escrever testes
- Boas práticas
- Exemplos avançados

## 🚀 CI/CD

Os testes rodam automaticamente no GitHub Actions em:
- ✅ Push para main/develop
- ✅ Pull Requests
- ✅ Tags de release

## 📈 Metas de Coverage

- Statements: **> 80%**
- Branches: **> 75%**
- Functions: **> 80%**
- Lines: **> 80%**

## 🔗 Links Úteis

- [Vitest Docs](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)
- [PHASE_TESTS_README.md](./PHASE_TESTS_README.md) - Documentação completa

---

**Qualquer dúvida, consulte o [TESTING_GUIDE.md](./TESTING_GUIDE.md)** 🎉
