export interface Speaker {
  id: string;
  name: string;
  voice: string;
  defaultStyle?: string;
}

export interface ScriptLine {
  id: number;
  speakerId: string;
  text: string;
  style?: string;
  expression?: string;
  duration?: number;
}

export interface VoiceOption {
  id: string;
  name: string;
  category: string;
  description: string;
  pitch: string;
  gender: 'male' | 'female';
}
