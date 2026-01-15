// lib/ai/utils/parseJSON.ts

/**
 * AI 응답에서 JSON을 안전하게 파싱합니다.
 * - 마크다운 코드 블록 제거 (```json ... ```)
 * - 후행 쉼표 제거
 * - 주석 제거
 */
export function parseAIResponse<T>(text: string): T {
  let cleaned = text.trim();

  // 마크다운 코드 블록 제거
  if (cleaned.startsWith('```')) {
    // ```json\n{...}\n``` 또는 ```\n{...}\n``` 형식
    const match = cleaned.match(/```(?:json)?\s*\n([\s\S]*?)\n```/);
    if (match) {
      cleaned = match[1].trim();
    } else {
      // 닫는 ``` 만 찾아서 제거
      cleaned = cleaned.replace(/^```(?:json)?\s*\n/, '').replace(/\n```$/, '');
    }
  }

  // 후행 쉼표 제거 (JSON에서 허용되지 않음)
  // { "key": "value", } -> { "key": "value" }
  // [ "item", ] -> [ "item" ]
  cleaned = cleaned.replace(/,(\s*[}\]])/g, '$1');

  // 주석 제거 (// 또는 /* */ 형식)
  cleaned = cleaned.replace(/\/\/.*$/gm, ''); // 한 줄 주석
  cleaned = cleaned.replace(/\/\*[\s\S]*?\*\//g, ''); // 여러 줄 주석

  try {
    return JSON.parse(cleaned) as T;
  } catch (error) {
    console.error('JSON 파싱 실패:', error);
    console.error('원본 텍스트:', text);
    console.error('정리된 텍스트:', cleaned);
    throw new Error(`AI 응답을 JSON으로 파싱할 수 없습니다: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * AI 응답이 유효한 JSON인지 확인합니다.
 */
export function isValidJSON(text: string): boolean {
  try {
    parseAIResponse(text);
    return true;
  } catch {
    return false;
  }
}
