// lib/ai/services/analyzeTravelInsights.ts

import { generateText } from 'ai';
import { model } from '../client';
import { buildInsightsPrompt, type InsightsInput } from '../prompts/insights';
import { parseAIResponse } from '../utils/parseJSON';
import { retryAICall, withTimeout } from '../utils/retry';
import { checkAIRateLimit } from '../utils/rateLimit';
import { AIServiceError } from '@/lib/utils/errors';
import { z } from 'zod';

const savingsOpportunitySchema = z.object({
  category: z.string(),
  potentialSavings: z.number(),
  suggestion: z.string(),
});

const budgetInsightsSchema = z.object({
  efficiency: z.enum(['good', 'average', 'poor']),
  comparison: z.string(),
  savingsOpportunities: z.array(savingsOpportunitySchema),
});

const travelStyleSchema = z.object({
  pace: z.enum(['fast', 'moderate', 'slow']),
  preferences: z.array(z.string()),
  budgetLevel: z.enum(['budget', 'mid-range', 'luxury']),
});

const recommendationItemSchema = z.object({
  category: z.string(),
  priority: z.enum(['high', 'medium', 'low']),
  suggestion: z.string(),
  expectedBenefit: z.string(),
});

const nextTripSuggestionsSchema = z.object({
  similarDestinations: z.array(z.string()),
  budgetEstimate: z.number(),
  bestTimeToVisit: z.string(),
  tips: z.array(z.string()),
});

const insightsResponseSchema = z.object({
  overallScore: z.number().min(0).max(100),
  highlights: z.array(z.string()),
  concerns: z.array(z.string()),
  budgetInsights: budgetInsightsSchema,
  travelStyle: travelStyleSchema,
  recommendations: z.array(recommendationItemSchema),
  nextTripSuggestions: nextTripSuggestionsSchema,
  summary: z.string(),
});

export type SavingsOpportunity = z.infer<typeof savingsOpportunitySchema>;
export type BudgetInsights = z.infer<typeof budgetInsightsSchema>;
export type TravelStyle = z.infer<typeof travelStyleSchema>;
export type RecommendationItem = z.infer<typeof recommendationItemSchema>;
export type NextTripSuggestions = z.infer<typeof nextTripSuggestionsSchema>;
export type InsightsResponse = z.infer<typeof insightsResponseSchema>;

/**
 * AI를 사용하여 여행 인사이트를 분석합니다.
 *
 * @param input - 여행 정보
 * @returns 여행 인사이트 분석
 */
export async function analyzeTravelInsights(input: InsightsInput): Promise<InsightsResponse> {
  try {
    checkAIRateLimit();

    const prompt = buildInsightsPrompt(input);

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

    const parsed = parseAIResponse<InsightsResponse>(result.text);
    const validated = insightsResponseSchema.parse(parsed);

    return validated;
  } catch (error) {
    console.error('analyzeTravelInsights error:', error);

    if (error instanceof z.ZodError) {
      throw new AIServiceError('AI 응답 형식이 올바르지 않습니다');
    }

    if (error instanceof AIServiceError) {
      throw error;
    }

    throw new AIServiceError('여행 인사이트 분석 중 오류가 발생했습니다');
  }
}
