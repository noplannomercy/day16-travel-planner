// lib/ai/services/optimizeItinerary.ts

import { generateText } from 'ai';
import { model } from '../client';
import { buildOptimizationPrompt, type OptimizationInput } from '../prompts/optimization';
import { parseAIResponse } from '../utils/parseJSON';
import { retryAICall, withTimeout } from '../utils/retry';
import { checkAIRateLimit } from '../utils/rateLimit';
import { AIServiceError } from '@/lib/utils/errors';
import { z } from 'zod';

const conflictSchema = z.object({
  itineraryIds: z.array(z.string()),
  issue: z.string(),
  severity: z.enum(['high', 'medium', 'low']),
});

const inefficiencySchema = z.object({
  date: z.string(),
  issue: z.string(),
  impact: z.string(),
});

const suggestionSchema = z.object({
  priority: z.enum(['high', 'medium', 'low']),
  type: z.string(),
  reason: z.string(),
  expectedImprovement: z.string(),
});

const optimizedScheduleSchema = z.object({
  itineraryId: z.string(),
  suggestedDate: z.string(),
  suggestedStartTime: z.string(),
  suggestedEndTime: z.string(),
  reason: z.string(),
});

const newSuggestionSchema = z.object({
  date: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  activity: z.string(),
  location: z.string(),
  reason: z.string(),
  estimatedCost: z.number(),
  priority: z.enum(['high', 'medium', 'low']),
});

const optimizationResponseSchema = z.object({
  analysis: z.object({
    conflicts: z.array(conflictSchema),
    inefficiencies: z.array(inefficiencySchema),
    suggestions: z.array(suggestionSchema),
  }),
  optimizedSchedule: z.array(optimizedScheduleSchema),
  newSuggestions: z.array(newSuggestionSchema),
  summary: z.string(),
});

export type Conflict = z.infer<typeof conflictSchema>;
export type Inefficiency = z.infer<typeof inefficiencySchema>;
export type Suggestion = z.infer<typeof suggestionSchema>;
export type OptimizedScheduleItem = z.infer<typeof optimizedScheduleSchema>;
export type NewSuggestion = z.infer<typeof newSuggestionSchema>;
export type OptimizationResponse = z.infer<typeof optimizationResponseSchema>;

/**
 * AI를 사용하여 일정을 최적화합니다.
 *
 * @param input - 일정 정보
 * @returns 최적화된 일정 분석
 */
export async function optimizeItinerary(input: OptimizationInput): Promise<OptimizationResponse> {
  try {
    checkAIRateLimit();

    const prompt = buildOptimizationPrompt(input);

    const result = await retryAICall(async () => {
      return await withTimeout(async () => {
        return await generateText({
          model,
          prompt,
          temperature: 0.7,
          maxOutputTokens: 3500,
        });
      }, 30000);
    }, 3, 1000);

    const parsed = parseAIResponse<OptimizationResponse>(result.text);
    const validated = optimizationResponseSchema.parse(parsed);

    return validated;
  } catch (error) {
    console.error('optimizeItinerary error:', error);

    if (error instanceof z.ZodError) {
      throw new AIServiceError('AI 응답 형식이 올바르지 않습니다');
    }

    if (error instanceof AIServiceError) {
      throw error;
    }

    throw new AIServiceError('일정 최적화 중 오류가 발생했습니다');
  }
}
