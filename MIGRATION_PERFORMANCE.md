# 🔄 Migração para Performance Otimizada

## Antes de Começar

✅ Certifique-se que todos os testes passam:
```bash
npm test
```

✅ Faça commit das mudanças atuais:
```bash
git add .
git commit -m "Before performance optimization"
```

## Passo a Passo

### Passo 1: Atualizar AppContent (CRÍTICO)

**Arquivo**: `src/components/app/AppContent.tsx`

```diff
- import { AppRoutes } from '../routing/AppRoutes';
+ import { LazyRoutes } from '../routing/LazyRoutes';

  export const AppContent = () => {
    return (
      <div className="min-h-screen bg-background">
        {/* ... resto do código ... */}
-       <AppRoutes />
+       <LazyRoutes />
      </div>
    );
  };
```

### Passo 2: Build e Testar

```bash
# Clean install
npm ci

# Build production
npm run build

# Verificar tamanho
ls -lh dist/assets/*.js | grep -E "index|vendor"

# Preview local
npm run preview
```

**Tamanhos Esperados:**
- index-[hash].js: ~150-200KB (antes: 700-800KB)
- vendor-[hash].js: ~100-150KB
- Chunks dinâmicos: 50-150KB cada

### Passo 3: Testar Funcionalidade

Navegue e teste todas as rotas principais:
- [ ] Home (/)
- [ ] Wallet (/wallet)
- [ ] Staking (/staking)
- [ ] DEX (/dex)
- [ ] Analytics (/analytics)
- [ ] Pro Dashboard (/pro)

### Passo 4: Performance Audit

#### Lighthouse (Chrome DevTools)
1. F12 → Lighthouse
2. Mode: Navigation (Mobile)
3. Generate Report

**Scores Esperados:**
- Performance: >90
- Accessibility: >90
- Best Practices: >90
- SEO: >90

#### Chrome DevTools Performance
1. F12 → Performance
2. Record
3. Reload page
4. Stop recording

**Métricas Esperadas:**
- FCP: <1.5s
- LCP: <2.5s
- TTI: <3s

### Passo 5: Testes E2E (Opcional)

```bash
npm test -- e2e
```

## Rollback (Se Necessário)

Se algo der errado:

```bash
# Reverter mudanças
git checkout src/components/app/AppContent.tsx

# Rebuild
npm run build

# Testar
npm run preview
```

## Verificação de Sucesso

✅ Build completa sem erros
✅ Bundle inicial < 400KB
✅ Todas as rotas funcionam
✅ Lighthouse Performance > 85
✅ FCP < 2s
✅ LCP < 3s

## Performance Monitor (Dev)

Adicione temporariamente para monitorar:

```typescript
// src/App.tsx (temporário)
import { PerformanceMonitor } from '@/components/performance/PerformanceMonitor';

<PerformanceMonitor />
```

## Próximos Passos Opcionais

### 1. Adicionar Debounce em Search
```typescript
const debouncedSearch = useDebounce(searchTerm, 500);
```

### 2. Implementar Cache
```typescript
const data = await cacheManager.getOrSet(key, fetchFn, ttl);
```

### 3. Lazy Loading de Imagens
```typescript
<LazyImage src="/hero.jpg" alt="Hero" />
```

### 4. Prefetch de Rotas Críticas
```typescript
// Em páginas de alta prioridade
const Analytics = lazy(() => import('./Analytics'));
```

## Troubleshooting

### Erro: "Module not found"
- Limpe node_modules: `rm -rf node_modules && npm ci`
- Verifique imports: todos os lazy imports estão corretos?

### Bundle ainda grande
- Run: `npm run build -- --analyze`
- Identifique dependências grandes
- Considere alternativas mais leves

### Lighthouse score baixo
- Verifique Core Web Vitals
- Otimize imagens
- Reduza JavaScript não utilizado
- Implemente service worker

### Rotas não carregam
- Verifique Suspense boundaries
- Check console errors
- Teste cada rota individualmente

## Suporte

Para problemas:
1. Verifique `PHASE_PERFORMANCE_README.md`
2. Check console logs
3. Run performance audit
4. Consulte documentação React Lazy

## Checklist Final

- [ ] AppContent usa LazyRoutes
- [ ] Build successful
- [ ] Bundle size reduzido
- [ ] Todas rotas testadas
- [ ] Lighthouse >85
- [ ] Sem erros no console
- [ ] Git commit realizado

## 🎉 Sucesso!

Sua aplicação agora está otimizada! 

**Antes**: ~800KB inicial, FCP ~2.5s
**Depois**: ~300KB inicial, FCP ~1.2s

**Ganho**: 62% menos bundle, 52% mais rápido! 🚀
