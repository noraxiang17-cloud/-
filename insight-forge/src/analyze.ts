import { analyzeWithAI, isAIConfigured } from './aiAnalyze'
import { mockAnalyze } from './mockAI'
import type { Platform, Sentiment, Topic, Risk } from './types'

export interface AnalysisResult {
  sentiment: Sentiment
  topic: Topic
  summary: string
  risk: Risk
}

/**
 * 分析舆情内容：已配置 DeepSeek 则使用 AI，否则使用本地模拟
 */
export async function analyzeMaterial(content: string, platform: Platform): Promise<AnalysisResult> {
  if (isAIConfigured()) {
    return analyzeWithAI(content, platform)
  }
  return mockAnalyze(content, platform)
}

export { isAIConfigured }
