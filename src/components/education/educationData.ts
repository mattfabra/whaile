
// Função para definir a classe do badge baseado no nível de experiência
export const getLevelBadgeClass = (level: string) => {
  switch (level) {
    case 'beginner':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    case 'intermediate':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
    case 'advanced':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
  }
};

// Rótulos dos níveis de experiência
export const experienceLevelLabels: Record<string, string> = {
  all: 'Todos os níveis',
  beginner: 'Iniciante',
  intermediate: 'Intermediário',
  advanced: 'Avançado'
};

// Dados simulados com níveis de experiência adicionados
export const courses = [
  {
    id: 1,
    title: "Blockchain para Iniciantes",
    duration: "2 horas",
    description: "Aprenda os conceitos básicos de blockchain, criptomoedas e tecnologia descentralizada.",
    link: "https://example.com/course1",
    level: "beginner"
  },
  {
    id: 2,
    title: "DeFi: Finanças Descentralizadas",
    duration: "3 horas",
    description: "Entenda como funcionam os protocolos DeFi e as oportunidades no ecossistema financeiro descentralizado.",
    link: "https://example.com/course2",
    level: "intermediate"
  },
  {
    id: 3,
    title: "Segurança em Criptomoedas",
    duration: "1.5 horas",
    description: "Proteja seus ativos digitais com as melhores práticas de segurança para carteiras e transações.",
    link: "https://example.com/course3",
    level: "intermediate"
  },
  {
    id: 4,
    title: "NFTs: Arte e Colecionáveis Digitais",
    duration: "2.5 horas",
    description: "Descubra o universo dos tokens não-fungíveis e seu impacto no mercado de arte digital.",
    link: "https://example.com/course4",
    level: "beginner"
  },
  {
    id: 5,
    title: "Trading Avançado de Criptomoedas",
    duration: "4 horas",
    description: "Estratégias avançadas de trading, análise técnica e gerenciamento de riscos para traders experientes.",
    link: "https://example.com/course5",
    level: "advanced"
  },
  {
    id: 6,
    title: "Governança em DAOs",
    duration: "2 horas",
    description: "Entenda o funcionamento de Organizações Autônomas Descentralizadas e mecanismos de governança on-chain.",
    link: "https://example.com/course6",
    level: "advanced"
  },
  {
    id: 7,
    title: "Criptoeconomia e Tokenomics",
    duration: "3 horas",
    description: "Aprenda sobre design econômico de tokens, modelos de incentivo e sustentabilidade de projetos blockchain.",
    link: "https://example.com/course7",
    level: "intermediate"
  },
  {
    id: 8,
    title: "Primeiros Passos com Carteiras Cripto",
    duration: "1 hora",
    description: "Um guia completo para iniciantes sobre como criar e usar carteiras de criptomoedas de forma segura.",
    link: "https://example.com/course8",
    level: "beginner"
  }
];

export const articles = [
  {
    id: 1,
    title: "Como escolher a melhor carteira para suas criptomoedas",
    excerpt: "Um guia completo sobre os diferentes tipos de carteiras e suas características de segurança.",
    link: "https://example.com/article1",
    level: "beginner"
  },
  {
    id: 2,
    title: "Análise Técnica para Trading de Criptomoedas",
    excerpt: "Aprenda a identificar padrões e utilizar indicadores técnicos para tomar melhores decisões de trading.",
    link: "https://example.com/article2",
    level: "intermediate"
  },
  {
    id: 3,
    title: "Estratégias de Staking para Maximizar Rendimentos",
    excerpt: "Descubra como selecionar os melhores protocolos e tokens para staking com base no risco e recompensa.",
    link: "https://example.com/article3",
    level: "intermediate"
  },
  {
    id: 4,
    title: "Impactos Fiscais de Investimentos em Criptomoedas",
    excerpt: "Entenda as implicações tributárias e como declarar corretamente seus ativos digitais.",
    link: "https://example.com/article4",
    level: "intermediate"
  },
  {
    id: 5,
    title: "Layer 2: Soluções de Escalabilidade para Ethereum",
    excerpt: "Um panorama das principais soluções Layer 2 e seu papel na redução de taxas e aumento de throughput.",
    link: "https://example.com/article5",
    level: "advanced"
  },
  {
    id: 6,
    title: "O que são Criptomoedas? Guia para Completos Iniciantes",
    excerpt: "Explicação simples e direta sobre o que são criptomoedas, como funcionam e por que são importantes.",
    link: "https://example.com/article6",
    level: "beginner"
  },
  {
    id: 7,
    title: "Entendendo os Smart Contracts e suas Aplicações",
    excerpt: "Como os contratos inteligentes estão revolucionando diversos setores e criando novas possibilidades.",
    link: "https://example.com/article7",
    level: "beginner"
  },
  {
    id: 8,
    title: "Programação em Solidity: Criando DApps no Ethereum",
    excerpt: "Um guia técnico para desenvolvedores interessados em criar aplicações descentralizadas no Ethereum.",
    link: "https://example.com/article8",
    level: "advanced"
  }
];

export const videos = [
  {
    id: 1,
    title: "Tutorial: Como criar sua primeira carteira",
    duration: "12 min",
    description: "Aprenda passo a passo como configurar uma carteira segura para suas criptomoedas.",
    link: "https://example.com/video1",
    level: "beginner"
  },
  {
    id: 2,
    title: "Análise de Mercado: Tendências Atuais",
    duration: "18 min",
    description: "Uma análise detalhada das principais tendências no mercado de criptomoedas atual.",
    link: "https://example.com/video2",
    level: "intermediate"
  },
  {
    id: 3,
    title: "DeFi: Empréstimos e Borrowing",
    duration: "15 min",
    description: "Como utilizar protocolos de empréstimo descentralizados para otimizar seus investimentos.",
    link: "https://example.com/video3",
    level: "intermediate"
  },
  {
    id: 4,
    title: "NFTs: Como criar e vender sua arte digital",
    duration: "20 min",
    description: "Tutorial completo sobre como transformar sua arte em NFTs e vendê-los em marketplaces.",
    link: "https://example.com/video4",
    level: "beginner"
  },
  {
    id: 5,
    title: "Bitcoin: A História da Primeira Criptomoeda",
    duration: "22 min",
    description: "Conheça a origem do Bitcoin, o paper de Satoshi Nakamoto e o impacto dessa invenção no mundo.",
    link: "https://example.com/video5",
    level: "beginner"
  },
  {
    id: 6,
    title: "Contratos de Derivativos em DeFi",
    duration: "25 min",
    description: "Exploração aprofundada de contratos futuros, opções e swaps em plataformas DeFi.",
    link: "https://example.com/video6",
    level: "advanced"
  },
  {
    id: 7,
    title: "Segurança em DeFi: Protegendo seus Investimentos",
    duration: "17 min",
    description: "Aprenda a identificar riscos e se proteger de exploits e vulnerabilidades em protocolos DeFi.",
    link: "https://example.com/video7",
    level: "intermediate"
  },
  {
    id: 8,
    title: "ZK-Rollups Explicados: O Futuro da Escalabilidade",
    duration: "30 min",
    description: "Uma explicação técnica sobre Zero-Knowledge Rollups e seu papel na escalabilidade de blockchains.",
    link: "https://example.com/video8",
    level: "advanced"
  }
];
