
export type GameState = 'idle' | 'loading' | 'listening' | 'answering' | 'results';

export interface SpeakerProfile {
  name: string;
  voice: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
}

export interface ConversationLine {
  speaker: string;
  line: string;
}

export interface Question {
  questionText: string;
  options: string[];
  correctAnswerIndex: number;
}
