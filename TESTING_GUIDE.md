# 🧪 WhAiLe Testing Guide

## 📋 Índice
1. [Configuração Inicial](#configuração-inicial)
2. [Rodando Testes](#rodando-testes)
3. [Escrevendo Testes](#escrevendo-testes)
4. [Boas Práticas](#boas-práticas)
5. [Troubleshooting](#troubleshooting)

## 🚀 Configuração Inicial

### Pré-requisitos
```bash
# Instalar dependências
npm install

# Verificar se tudo está configurado
npm run type-check
```

### Estrutura de Arquivos
```
src/
├── test/
│   ├── setup.ts              # Setup global
│   ├── mocks/                # Mocks reutilizáveis
│   ├── services/             # Testes de services
│   ├── components/           # Testes de componentes
│   ├── hooks/                # Testes de hooks
│   ├── utils/                # Testes de utilidades
│   ├── integration/          # Testes de integração
│   └── e2e/                  # Testes end-to-end
```

## 🧪 Rodando Testes

### Comandos Básicos

#### Rodar Todos os Testes
```bash
npm test
```

#### Modo Watch (Desenvolvimento)
```bash
npm run test:watch
```

#### Interface UI Interativa
```bash
npm run test:ui
```

#### Gerar Relatório de Coverage
```bash
npm run test:coverage
```

#### Rodar Teste Específico
```bash
npm test src/test/services/advancedAnalytics.test.ts
```

#### Filtrar por Nome
```bash
npm test -- --grep "should calculate metrics"
```

### Shortcuts no Modo Watch
- `a` - Rodar todos os testes
- `f` - Rodar apenas testes que falharam
- `u` - Atualizar snapshots
- `q` - Sair do modo watch

## ✍️ Escrevendo Testes

### Template Básico

```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('Feature Name', () => {
  beforeEach(() => {
    // Setup antes de cada teste
  });

  afterEach(() => {
    // Cleanup após cada teste
  });

  it('should do something', () => {
    // Arrange
    const input = 'test';
    
    // Act
    const result = myFunction(input);
    
    // Assert
    expect(result).toBe('expected');
  });
});
```

### Testes de Componentes

```typescript
import { render } from '@testing-library/react';
import { MyComponent } from '@/components/MyComponent';

describe('MyComponent', () => {
  it('should render with props', () => {
    const { getByText } = render(
      <MyComponent title="Test" />
    );
    
    expect(getByText('Test')).toBeDefined();
  });

  it('should handle clicks', async () => {
    const handleClick = vi.fn();
    const { getByRole } = render(
      <MyComponent onClick={handleClick} />
    );
    
    const button = getByRole('button');
    button.click();
    
    expect(handleClick).toHaveBeenCalledOnce();
  });
});
```

### Testes de Hooks

```typescript
import { renderHook } from '@testing-library/react';
import { useMyHook } from '@/hooks/useMyHook';

describe('useMyHook', () => {
  it('should return initial value', () => {
    const { result } = renderHook(() => useMyHook());
    
    expect(result.current.value).toBe(0);
  });

  it('should update value', () => {
    const { result } = renderHook(() => useMyHook());
    
    act(() => {
      result.current.setValue(10);
    });
    
    expect(result.current.value).toBe(10);
  });
});
```

### Testes Assíncronos

```typescript
it('should fetch data', async () => {
  const data = await fetchData();
  expect(data).toBeDefined();
});

it('should handle async operations', async () => {
  const promise = asyncOperation();
  await expect(promise).resolves.toBe('success');
});

it('should reject on error', async () => {
  const promise = failingOperation();
  await expect(promise).rejects.toThrow('Error message');
});
```

### Mocking

#### Mock de Função
```typescript
const mockFn = vi.fn();
mockFn.mockReturnValue('mocked');
mockFn.mockResolvedValue('async mocked');

expect(mockFn).toHaveBeenCalled();
expect(mockFn).toHaveBeenCalledWith('arg');
```

#### Mock de Módulo
```typescript
vi.mock('@/services/api', () => ({
  fetchData: vi.fn().mockResolvedValue({ data: 'mocked' })
}));
```

#### Mock do Supabase
```typescript
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockResolvedValue({ data: [], error: null }),
  },
}));
```

## 🎯 Boas Práticas

### 1. Organize por Feature
```
test/
├── analytics/
│   ├── services.test.ts
│   ├── components.test.tsx
│   └── hooks.test.ts
```

### 2. Use Nomes Descritivos
```typescript
// ❌ Ruim
it('test 1', () => {});

// ✅ Bom
it('should calculate total value when user has multiple assets', () => {});
```

### 3. Teste Comportamento, Não Implementação
```typescript
// ❌ Ruim - testa implementação
expect(component.state.count).toBe(1);

// ✅ Bom - testa comportamento
expect(getByText('Count: 1')).toBeDefined();
```

### 4. Use AAA Pattern
```typescript
it('should add numbers', () => {
  // Arrange (preparar)
  const a = 2;
  const b = 3;
  
  // Act (executar)
  const result = add(a, b);
  
  // Assert (verificar)
  expect(result).toBe(5);
});
```

### 5. Cleanup Adequado
```typescript
afterEach(() => {
  cleanup(); // Limpa DOM
  vi.clearAllMocks(); // Limpa mocks
  localStorage.clear(); // Limpa storage
});
```

### 6. Evite Testes Frágeis
```typescript
// ❌ Ruim - depende de ordem
it('test 1', () => { counter = 1; });
it('test 2', () => { expect(counter).toBe(1); });

// ✅ Bom - independente
it('test 1', () => { 
  let counter = 0;
  counter = 1;
  expect(counter).toBe(1);
});
```

## 🔍 Coverage

### Visualizar Coverage
```bash
npm run test:coverage
```

Abre em: `coverage/index.html`

### Metas de Coverage
- **Statements**: > 80%
- **Branches**: > 75%
- **Functions**: > 80%
- **Lines**: > 80%

### Ignorar Código no Coverage
```typescript
/* istanbul ignore next */
function debugFunction() {
  console.log('debug');
}
```

## 🐛 Troubleshooting

### Testes Lentos
```bash
# Rodar em paralelo
npm test -- --pool=threads --poolOptions.threads.maxThreads=4

# Desabilitar coverage
npm test -- --coverage=false
```

### Problemas de Import
```typescript
// Adicionar ao vitest.config.ts
resolve: {
  alias: {
    '@': path.resolve(__dirname, './src'),
  },
}
```

### Memory Leaks
```typescript
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.clearAllTimers();
});
```

### Testes Flaky (Instáveis)
```typescript
// Use retry
it.retry(3)('flaky test', () => {
  // test code
});

// Ou aumente timeout
it('slow test', { timeout: 10000 }, () => {
  // test code
});
```

## 📊 CI/CD

### GitHub Actions
Os testes rodam automaticamente em:
- Push para `main` ou `develop`
- Pull Requests
- Tags de versão

### Ver Resultados
1. Acesse Actions no GitHub
2. Selecione o workflow "Run Tests"
3. Veja logs e coverage

### Coverage Badge
```markdown
[![Coverage](https://codecov.io/gh/user/repo/branch/main/graph/badge.svg)](https://codecov.io/gh/user/repo)
```

## 📚 Recursos

### Documentação
- [Vitest](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)
- [Jest DOM Matchers](https://github.com/testing-library/jest-dom)

### Exemplos
```bash
# Ver exemplos de testes
ls -la src/test/

# Rodar exemplos
npm test src/test/services/
```

## 🎓 Dicas Avançadas

### Snapshot Testing
```typescript
it('should match snapshot', () => {
  const { container } = render(<MyComponent />);
  expect(container).toMatchSnapshot();
});
```

### Testing Timers
```typescript
it('should wait for timeout', () => {
  vi.useFakeTimers();
  
  const callback = vi.fn();
  setTimeout(callback, 1000);
  
  vi.advanceTimersByTime(1000);
  expect(callback).toHaveBeenCalled();
  
  vi.useRealTimers();
});
```

### Custom Matchers
```typescript
expect.extend({
  toBeWithinRange(received, floor, ceiling) {
    const pass = received >= floor && received <= ceiling;
    return {
      pass,
      message: () => `expected ${received} to be within ${floor}-${ceiling}`,
    };
  },
});
```

## 🚀 Próximos Passos

1. **Expandir Coverage**: Adicionar mais testes
2. **E2E Tests**: Implementar Playwright
3. **Visual Tests**: Adicionar Chromatic
4. **Performance Tests**: Lighthouse CI
5. **Mutation Testing**: Stryker

## 💡 Ajuda

### Problemas Comuns
- Erro de timeout? Aumente com `{ timeout: 10000 }`
- Mock não funciona? Verifique o caminho do import
- Teste flaky? Use `vi.useFakeTimers()`

### Suporte
- Documentação: `/PHASE_TESTS_README.md`
- Issues: GitHub Issues
- Discussões: GitHub Discussions

---

**Bons testes! 🎉**
