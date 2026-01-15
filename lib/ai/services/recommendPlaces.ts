// lib/ai/services/recommendPlaces.ts

import { generateText } from 'ai';
import { model } from '../client';
import { buildPlacesPrompt, type PlacesInput } from '../prompts/places';
import { parseAIResponse } from '../utils/parseJSON';
import { retryAICall, withTimeout } from '../utils/retry';
import { checkAIRateLimit } from '../utils/rateLimit';
import { AIServiceError } from '@/lib/utils/errors';
import { z } from 'zod';

const placeSchema = z.object({
  name: z.string(),
  category: z.enum(['attraction', 'restaurant', 'accommodation', 'shopping', 'activity']),
  description: z.string(),
  address: z.string(),
  averageCost: z.number(),
  recommendedDuration: z.number(),
  openingHours: z.string().optional(),
  rating: z.number().optional(),
  tips: z.array(z.string()).optional(),
  nearbyTransport: z.string().optional(),
  bestTime: z.string().optional(),
});

const placesResponseSchema = z.object({
  places: z.array(placeSchema),
  summary: z.string(),
});

export type Place = z.infer<typeof placeSchema>;
export type PlacesResponse = z.infer<typeof placesResponseSchema>;

/**
 * AI를 사용하여 장소를 추천합니다.
 *
 * @param input - 추천 요청 정보
 * @returns 추천 장소 목록
 */
export async function recommendPlaces(input: PlacesInput): Promise<PlacesResponse> {
  try {
    checkAIRateLimit();

    const prompt = buildPlacesPrompt(input);

    const result = await retryAICall(async () => {
      return await withTimeout(async () => {
        return await generateText({
          model,
          prompt,
          temperature: 0.7,
          maxOutputTokens: 3000,
        });
      }, 30000);
    }, 3, 1000);

    const parsed = parseAIResponse<PlacesResponse>(result.text);
    const validated = placesResponseSchema.parse(parsed);

    return validated;
  } catch (error) {
    console.error('recommendPlaces error:', error);

    if (error instanceof z.ZodError) {
      throw new AIServiceError('AI 응답 형식이 올바르지 않습니다');
    }

    if (error instanceof AIServiceError) {
      throw error;
    }

    throw new AIServiceError('장소 추천 중 오류가 발생했습니다');
  }
}
