// lib/ai/services/generateItinerary.ts

import { generateText } from 'ai';
import { model } from '../client';
import { buildItineraryPrompt, type ItineraryInput } from '../prompts/itinerary';
import { parseAIResponse } from '../utils/parseJSON';
import { retryAICall, withTimeout } from '../utils/retry';
import { checkAIRateLimit } from '../utils/rateLimit';
import { AIServiceError } from '@/lib/utils/errors';
import { z } from 'zod';

// 응답 스키마 정의
const dailyPlanSchema = z.object({
  date: z.string(),
  dayNumber: z.number(),
  theme: z.string(),
  activities: z.array(z.object({
    time: z.string(),
    duration: z.number(),
    activity: z.string(),
    location: z.string(),
    estimatedCost: z.number(),
    priority: z.enum(['high', 'medium', 'low']),
    notes: z.string().optional(),
  })),
});

const itineraryResponseSchema = z.object({
  dailyPlans: z.array(dailyPlanSchema),
  budgetBreakdown: z.object({
    transport: z.number(),
    accommodation: z.number(),
    food: z.number(),
    activities: z.number(),
    shopping: z.number().optional(),
    emergency: z.number().optional(),
  }),
  tips: z.array(z.string()),
});

export type DailyPlan = z.infer<typeof dailyPlanSchema>;
export type ItineraryResponse = z.infer<typeof itineraryResponseSchema>;

/**
 * AI를 사용하여 여행 일정을 자동 생성합니다.
 *
 * @param input - 여행 정보
 * @returns 생성된 일정
 */
export async function generateItinerary(input: ItineraryInput): Promise<ItineraryResponse> {
  try {
    // Rate limit 체크
    checkAIRateLimit();

    // 프롬프트 생성
    const prompt = buildItineraryPrompt(input);

    // AI 호출 (재시도 + 타임아웃)
    const result = await retryAICall(async () => {
      return await withTimeout(async () => {
        const response = await generateText({
          model,
          prompt,
          temperature: 0.7,
        });
        return response;
      }, 45000); // Increased timeout to 45 seconds for longer responses
    }, 3, 2000); // Increased retry delay to 2 seconds

    // JSON 파싱
    const parsed = parseAIResponse<ItineraryResponse>(result.text);

    // 스키마 검증
    const validated = itineraryResponseSchema.parse(parsed);

    return validated;
  } catch (error) {
    console.error('generateItinerary error:', error);

    if (error instanceof z.ZodError) {
      throw new AIServiceError('AI 응답 형식이 올바르지 않습니다');
    }

    if (error instanceof AIServiceError) {
      throw error;
    }

    throw new AIServiceError('일정 생성 중 오류가 발생했습니다');
  }
}
