// lib/ai/services/optimizeBudget.ts

import { generateText } from 'ai';
import { model } from '../client';
import { buildBudgetPrompt, type BudgetInput } from '../prompts/budget';
import { parseAIResponse } from '../utils/parseJSON';
import { retryAICall, withTimeout } from '../utils/retry';
import { checkAIRateLimit } from '../utils/rateLimit';
import { AIServiceError } from '@/lib/utils/errors';
import { z } from 'zod';

const categoryAnalysisSchema = z.object({
  category: z.string(),
  spent: z.number(),
  budgeted: z.number(),
  remaining: z.number(),
  status: z.enum(['on_track', 'over_budget', 'under_budget']),
  recommendation: z.string(),
});

const recommendationSchema = z.object({
  priority: z.enum(['high', 'medium', 'low']),
  category: z.string(),
  action: z.string(),
  expectedSavings: z.number(),
  difficulty: z.enum(['easy', 'medium', 'hard']),
});

const budgetResponseSchema = z.object({
  analysis: z.object({
    overallStatus: z.enum(['on_track', 'over_budget', 'under_budget']),
    spendingRate: z.number(),
    projectedTotal: z.number(),
    riskLevel: z.enum(['low', 'medium', 'high']),
  }),
  categoryAnalysis: z.array(categoryAnalysisSchema),
  recommendations: z.array(recommendationSchema),
  optimizedBudget: z.object({
    transport: z.number(),
    accommodation: z.number(),
    food: z.number(),
    activities: z.number(),
    shopping: z.number().optional(),
    emergency: z.number().optional(),
  }),
  tips: z.array(z.string()),
});

export type CategoryAnalysis = z.infer<typeof categoryAnalysisSchema>;
export type BudgetRecommendation = z.infer<typeof recommendationSchema>;
export type BudgetResponse = z.infer<typeof budgetResponseSchema>;

/**
 * AI를 사용하여 예산을 최적화합니다.
 *
 * @param input - 예산 정보
 * @returns 최적화된 예산 분석
 */
export async function optimizeBudget(input: BudgetInput): Promise<BudgetResponse> {
  try {
    checkAIRateLimit();

    const prompt = buildBudgetPrompt(input);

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

    const parsed = parseAIResponse<BudgetResponse>(result.text);
    const validated = budgetResponseSchema.parse(parsed);

    return validated;
  } catch (error) {
    console.error('optimizeBudget error:', error);

    if (error instanceof z.ZodError) {
      throw new AIServiceError('AI 응답 형식이 올바르지 않습니다');
    }

    if (error instanceof AIServiceError) {
      throw error;
    }

    throw new AIServiceError('예산 최적화 중 오류가 발생했습니다');
  }
}
