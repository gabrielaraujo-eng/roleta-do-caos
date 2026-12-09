// Dados padrão e constantes visuais da Roleta do Caos.

export const STORAGE_KEY = 'roleta-do-caos:v1';
export const APP_VERSION = '1.0.0';

export const MODE_ORDER = ['nomes', 'funcoes', 'desafios'];

export const MODES = {
  nomes: {
    id: 'nomes',
    label: 'Participantes',
    wheelLabel: 'Roleta de participantes',
    field: 'nome',
    eyebrow: 'Sorteado',
    hint: 'Quem vai encarar o caos agora?',
    help: 'Um nome por linha. Estes são exemplos: troque pelos da sua turma.',
    placeholder: 'Ana\nBruno\nCarla\nDiego',
    defaults: [
      'Ana',
      'Bruno',
      'Carla',
      'Diego',
      'Elisa',
      'Felipe',
      'Gabriela',
      'Hugo',
      'Íris',
      'João',
      'Lara',
      'Murilo',
    ],
  },
  funcoes: {
    id: 'funcoes',
    label: 'Funções',
    wheelLabel: 'Roleta de funções',
    field: 'função',
    eyebrow: 'Função sorteada',
    hint: 'Qual papel entra em cena?',
    help: 'Uma função por linha, como “Cronometrista” ou “Relator(a)”.',
    placeholder: 'Apresentador(a)\nCronometrista\nRelator(a)',
    defaults: [
      'Apresentador(a)',
      'Cronometrista',
      'Relator(a)',
      'Porta-voz',
      'Fiscal do silêncio',
      'Apoio técnico',
      'Organizador(a)',
      'Mediador(a)',
      'Coletor(a)',
      'Mestre de cerimônias',
    ],
  },
  desafios: {
    id: 'desafios',
    label: 'Desafios',
    wheelLabel: 'Roleta de desafios',
    field: 'desafio',
    eyebrow: 'Desafio sorteado',
    hint: 'O que a sala vai ter que encarar?',
    help: 'Um desafio por linha. Frases curtas funcionam melhor na roleta.',
    placeholder: 'Explique o tema em 30 segundos\nDê um exemplo do dia a dia',
    defaults: [
      'Explique o tema em 30s',
      'Faça uma pergunta inédita',
      'Resuma a aula em 1 frase',
      'Dê um exemplo do dia a dia',
      'Desenhe o conceito no quadro',
      'Ensine para um colega',
      'Improvise um rap de 2 linhas',
      'Responda de costas',
      'Preveja a próxima aula',
      'Diga 3 palavras-chave',
      'Conte uma curiosidade',
      'Comande um quiz relâmpago',
    ],
  },
};

// Cores dos segmentos: roxo, azul elétrico e laranja, em variações escuras.
export const SEGMENT_COLORS = [
  '#7c3aed',
  '#1d4ed8',
  '#ea580c',
  '#5b21b6',
  '#1e40af',
  '#c2410c',
  '#6d28d9',
  '#2563eb',
  '#f97316',
];

export const CONFETTI_COLORS = ['#a78bfa', '#60a5fa', '#fb923c', '#f8fafc', '#c4b5fd', '#38bdf8'];

export const SPIN_DURATION = {
  nomes: 4200,
  funcoes: 3500,
  desafios: 3400,
};

export const HISTORY_LIMIT = 40;
export const MAX_ITEMS = 80;
export const MAX_ITEM_LENGTH = 60;
