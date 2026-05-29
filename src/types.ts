export interface Correction {
  original: string;
  corrected: string;
  explanation: string;
  type: 'spelling' | 'grammar' | 'punctuation' | 'tone' | 'structure' | string;
}

export interface ProofreadResult {
  ocrText: string;
  revisedText: string;
  corrections: Correction[];
  readabilityScore: number;
  keyTakeaways: string[];
  language: string;
}

export interface HistoryItem {
  id: string;
  timestamp: string;
  title: string;
  docType: string;
  focusArea: string;
  result: ProofreadResult;
}
