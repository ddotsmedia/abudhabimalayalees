export interface OCRResult {
  success: boolean;
  extractedText: string;
}

export function validateFile(file: File) {
  return { valid: true };
}

export async function extractDocumentData(file: File): Promise<OCRResult> {
  return { success: true, extractedText: '' };
}
