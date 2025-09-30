export type UserProfileType = 'iniciante' | 'intermediario' | 'experiente';

export interface OnboardingQuestion {
  id: number;
  question: string;
  options: {
    text: string;
    value: string;
    points: number;
  }[];
}

export interface OnboardingState {
  currentQuestion: number;
  answers: Record<number, string>;
  isComplete: boolean;
  userProfile: UserProfileType | null;
}

export interface OnboardingAnswer {
  questionId: number;
  value: string;
  points: number;
}
