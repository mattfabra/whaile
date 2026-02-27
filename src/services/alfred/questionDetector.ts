/**
 * Shared helper to detect if text is a question vs a command.
 * Used by AlfredChat and useInsuranceIntentParser.
 */
export function isQuestion(text: string): boolean {
  const lowerText = text.toLowerCase().trim();

  const strongQuestionWords = [
    'como', 'o que', 'quando', 'por que', 'por quê', 'qual', 'onde',
    'what', 'how', 'when', 'why', 'where', 'which',
  ];
  const hasStrongQuestionWord = strongQuestionWords.some(word => lowerText.includes(word));

  const questionPatterns = [
    'como funciona', 'o que é', 'o que significa', 'serve para',
    'explica', 'explicar', 'pode explicar', 'me explica',
    'queria saber', 'me diga', 'me fala',
  ];
  const hasQuestionPattern = questionPatterns.some(pattern => lowerText.includes(pattern));

  const hasQuestionMark = text.includes('?');

  return hasStrongQuestionWord || hasQuestionPattern || hasQuestionMark;
}
