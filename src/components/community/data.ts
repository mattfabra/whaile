
import { Post, User, Mission, Tier } from "./types";

// Mock users for leaderboard
export const leaderboardUsers: User[] = [
  {
    id: 1,
    name: "Paulo Mendes",
    avatar: "",
    points: 3820,
    contributions: 87,
    tier: "core_whale",
    verified: true,
    rankingChange: 0
  },
  {
    id: 2,
    name: "Ana Luiza",
    avatar: "",
    points: 3462,
    contributions: 73,
    tier: "oracle",
    verified: true,
    rankingChange: 2
  },
  {
    id: 3,
    name: "Ricardo Gomes",
    avatar: "",
    points: 2955,
    contributions: 64,
    tier: "oracle",
    verified: false,
    rankingChange: -1
  },
  {
    id: 4,
    name: "Carlos Almeida",
    avatar: "",
    points: 2840,
    contributions: 59,
    tier: "oracle",
    verified: true,
    rankingChange: 1
  },
  {
    id: 5,
    name: "Mariana Silva",
    avatar: "",
    points: 2310,
    contributions: 48,
    tier: "expert",
    verified: false,
    rankingChange: -2
  }
];

// Mock current user data
export const currentUser: User = {
  id: 99,
  name: "Você",
  avatar: "",
  points: 126,
  contributions: 7,
  tier: "expert",
  rank: 42,
  rankingChange: 3
};

// Mock posts for the feed
export const communityPosts: Post[] = [
  {
    id: 1,
    author: {
      id: 1,
      name: "Carlos Almeida",
      avatar: "",
      points: 2840,
      contributions: 59,
      tier: "oracle",
      verified: true
    },
    content: "Compartilho minha análise sobre o impacto do último halving no preço do Bitcoin e as projeções para os próximos meses. Historicamente, vemos um ciclo de alta 12-18 meses após cada halving...",
    date: "2023-04-05T14:35:00Z",
    likes: 42,
    comments: [
      {
        id: 1,
        author: {
          id: 2,
          name: "Ana Luiza",
          avatar: "",
          points: 3462,
          contributions: 73,
          tier: "oracle"
        },
        content: "Ótima análise! Você considera que os ETFs de Bitcoin podem mudar esse ciclo?",
        date: "2023-04-05T15:10:00Z",
        likes: 8,
        replies: [
          {
            id: 1,
            author: {
              id: 1,
              name: "Carlos Almeida",
              avatar: "",
              points: 2840,
              contributions: 59,
              tier: "oracle"
            },
            content: "Sim, acredito que os ETFs podem acelerar o ciclo este ano, trazendo mais capital institucional.",
            date: "2023-04-05T15:20:00Z"
          }
        ]
      },
      {
        id: 2,
        author: {
          id: 3,
          name: "Ricardo Gomes",
          avatar: "",
          points: 2955,
          contributions: 64,
          tier: "oracle"
        },
        content: "Você acha que a resistência dos $70k vai ser quebrada esse ano?",
        date: "2023-04-05T16:05:00Z",
        likes: 5
      }
    ],
    tags: ["Bitcoin", "Halving", "Análise"]
  },
  {
    id: 2,
    author: {
      id: 5,
      name: "Mariana Silva",
      avatar: "",
      points: 2310,
      contributions: 48,
      tier: "expert",
      verified: false
    },
    content: "Preparei um passo a passo completo para configurar sua wallet Solana, incluindo dicas de segurança que aprendi nos últimos 3 anos trabalhando com cripto. Não esqueçam de ativar a autenticação de dois fatores!",
    date: "2023-04-04T18:22:00Z",
    likes: 38,
    comments: [
      {
        id: 3,
        author: {
          id: 99,
          name: "Você",
          avatar: "",
          points: 126,
          contributions: 7,
          tier: "expert"
        },
        content: "Muito útil! Queria saber se você recomenda alguma hardware wallet específica para iniciantes?",
        date: "2023-04-04T19:15:00Z",
        likes: 2
      }
    ],
    tags: ["Tutorial", "Metamask", "Segurança"]
  },
  {
    id: 3,
    author: {
      id: 2,
      name: "Paulo Mendes",
      avatar: "",
      points: 3820,
      contributions: 87,
      tier: "core_whale",
      verified: true
    },
    content: "Depois de testar vários protocolos DeFi recentes, selecionei 5 que se destacam pela inovação e que podem trazer boas oportunidades. Compartilho análise de riscos e potencial de cada um.",
    date: "2023-04-03T10:45:00Z",
    likes: 76,
    comments: [
      {
        id: 4,
        author: {
          id: 4,
          name: "Carlos Almeida",
          avatar: "",
          points: 2840,
          contributions: 59,
          tier: "oracle"
        },
        content: "Pode falar mais sobre o risco de impermanent loss nesses protocolos?",
        date: "2023-04-03T11:30:00Z",
        likes: 10,
        replies: [
          {
            id: 2,
            author: {
              id: 2,
              name: "Paulo Mendes",
              avatar: "",
              points: 3820,
              contributions: 87,
              tier: "core_whale"
            },
            content: "Claro! O protocolo 3 tem mecanismos de hedge que minimizam bastante o IL, enquanto o 1 e 5 são mais suscetíveis.",
            date: "2023-04-03T12:15:00Z"
          }
        ]
      }
    ],
    tags: ["DeFi", "Yield Farming", "Novidades"]
  }
];

// Mock questions for the questions tab
export const communityQuestions: Post[] = [
  {
    id: 1,
    author: {
      id: 10,
      name: "Rafael Costa",
      avatar: "",
      points: 105,
      contributions: 8,
      tier: "expert" as Tier
    },
    title: "Como funciona o staking em proof-of-stake?",
    content: "Sou novo no mundo das criptomoedas e gostaria de entender melhor como funciona o staking em blockchains que usam proof-of-stake. Qual a diferença para mineração? Existe algum risco?",
    date: "2023-04-02T09:25:00Z",
    likes: 18,
    tags: ["Staking", "PoS", "Dúvida"],
    comments: [
      {
        id: 5,
        author: {
          id: 2,
          name: "Ana Luiza",
          avatar: "",
          points: 3462,
          contributions: 73,
          tier: "oracle" as Tier
        },
        content: "O staking em PoS é diferente da mineração porque você não precisa de hardware especializado. Basicamente você bloqueia seus tokens como garantia para ajudar a validar transações. Os riscos incluem slashing (perda de parte dos tokens se o validador violar regras) e período de desbloqueio (não poder acessar os tokens por um tempo). Recomendo começar com pequenas quantias em exchanges confiáveis.",
        date: "2023-04-02T10:10:00Z",
        likes: 12
      }
    ]
  },
  {
    id: 2,
    author: {
      id: 11,
      name: "Júlia Martins",
      avatar: "",
      points: 78,
      contributions: 5,
      tier: "contributor" as Tier
    },
    title: "Imposto de renda sobre staking - como declarar?",
    content: "Alguém sabe como declarar no imposto de renda os ganhos de staking? São considerados rendimentos? Devo declarar mensalmente ou só quando sacar?",
    date: "2023-03-29T14:40:00Z",
    likes: 32,
    tags: ["Impostos", "Staking", "Declaração"],
    comments: [
      {
        id: 6,
        author: {
          id: 3,
          name: "Ricardo Gomes",
          avatar: "",
          points: 2955,
          contributions: 64,
          tier: "oracle" as Tier
        },
        content: "No Brasil, os rendimentos de staking são considerados rendimentos de capital e devem ser declarados. Você deve declarar os tokens recebidos como rendimento no mês em que foram creditados, usando o valor em reais na data do recebimento. Importante consultar um contador especializado para detalhes específicos do seu caso.",
        date: "2023-03-29T15:30:00Z",
        likes: 15
      }
    ]
  }
];

// Mock missions for the missions card
export const weeklyMissions: Mission[] = [
  {
    id: 1,
    title: "Iniciando na Comunidade",
    description: "Faça 3 posts esta semana",
    required: 3,
    current: 1,
    completed: false,
    claimed: false,
    points: 10
  },
  {
    id: 2,
    title: "Comentarista Ativo",
    description: "Comente em 5 discussões diferentes",
    required: 5,
    current: 3,
    completed: false,
    claimed: false,
    points: 10
  },
  {
    id: 3,
    title: "Conteúdo de Qualidade",
    description: "Receba 10 curtidas em seus posts",
    required: 10,
    current: 10,
    completed: true,
    claimed: false,
    points: 10
  },
  {
    id: 4,
    title: "Network Builder",
    description: "Responda a 3 perguntas de outros usuários",
    required: 3,
    current: 3,
    completed: true,
    claimed: true,
    points: 10
  }
];

// Tier point thresholds
export const tierThresholds: { [key in Tier]: number } = {
  contributor: 10,
  expert: 50,
  oracle: 1000,  // Top 10
  core_whale: 3000  // Top 1
};

// Function to determine user tier based on points
export const getUserTier = (points: number): Tier => {
  if (points >= tierThresholds.core_whale) return 'core_whale';
  if (points >= tierThresholds.oracle) return 'oracle';
  if (points >= tierThresholds.expert) return 'expert';
  if (points >= tierThresholds.contributor) return 'contributor';
  return 'contributor';
};

// Function to get next tier and points needed
export const getNextTierInfo = (currentPoints: number): { tier: Tier | null, points: number | null } => {
  const currentTier = getUserTier(currentPoints);
  
  switch (currentTier) {
    case 'contributor':
      return { tier: 'expert', points: tierThresholds.expert };
    case 'expert':
      return { tier: 'oracle', points: tierThresholds.oracle };
    case 'oracle':
      return { tier: 'core_whale', points: tierThresholds.core_whale };
    case 'core_whale':
      return { tier: null, points: null };
    default:
      return { tier: 'contributor', points: tierThresholds.contributor };
  }
};
