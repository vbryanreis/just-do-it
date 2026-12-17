import { dayOfYear } from './date';

export const PHRASES = [
  'Menos pensamento, mais ação.',
  'Não pense no dia inteiro. Pense no primeiro passo.',
  'Não preciso estar motivado para começar.',
  'Não preciso terminar para começar.',
  'Feito é melhor que perfeito.',
  'Planejar não substitui executar.',
  'Consistência acima da intensidade.',
  'Um dia ruim não invalida uma semana boa.',
  'Você não precisa fazer tudo. Apenas comece.',
  'O concurso é o projeto. A saúde é a base. Os hobbies são o prazer da caminhada.',
];

/** Uma frase por dia — muda devagar, sem insistir. */
export function phraseOfDay(dateKey: string): string {
  return PHRASES[dayOfYear(dateKey) % PHRASES.length];
}
