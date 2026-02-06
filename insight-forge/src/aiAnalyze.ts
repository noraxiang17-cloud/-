import type { Platform, Sentiment, Topic, Risk } from './types'

const SENTIMENTS: Sentiment[] = ['正面', '负面', '中性']
const TOPICS: Topic[] = ['Bug', '玩法', '本地化', '商业化', '口碑趋势', '社区热点']
const RISKS: Risk[] = ['低', '中', '高']

function isValid<T extends string>(arr: readonly T[], val: string): val is T {
  return arr.includes(val as T)
}

interface AnalysisResult {
  sentiment: Sentiment
  topic: Topic
  summary: string
  risk: Risk
}

const SYSTEM_PROMPT = `你是游戏舆情分析助手，专门分析海外玩家在社媒上的反馈内容。你的摘要有趣好读，既专业又有梗。

请对用户提供的帖子/评论进行结构化分析，输出 JSON，格式必须严格为：
{
  "sentiment": "正面" | "负面" | "中性",
  "topic": "Bug" | "玩法" | "本地化" | "商业化" | "口碑趋势" | "社区热点",
  "summary": "摘要文本",
  "risk": "低" | "中" | "高"
}

【摘要撰写规范——核心要求】
1. 第一行：标题（情绪）。例如："玩家对活动奖励感到失望（负面）" 或 "卡俄斯人气梗图引发实装讨论（正面）"

2. 正文长度与结构：
   - 观点统一的话题：用一小段文本（3–5句）总结玩家的整体反应、讨论方向与主要论据，可穿插玩家原文金句
   - 观点分化的话题：分小点展开各派代表性观点，每点简明扼要，最后用1–2句总结分歧本质与后续走向

3. 风格要求：
   - 兼顾严肃性与娱乐性，用专业但不枯燥的语言
   - 适当使用网络用语（如"整活""锐评""真香""破防""吃瓜"等）提升可读性
   - 引用玩家原文时用引号标出，可加简短点评
   - 若讨论中出现英文俚语/社区黑话（如 copium、based、ratio、skill issue、whale、F2P 等），可顺带解释含义，方便读者理解

4. 必须写明来源平台（如 Reddit/英文社区、推特/X）

【示例——观点统一】
玩家对圣诞H5活动奖励感到失望（负面）
Reddit/英文社区出现高赞吐槽帖，玩家对圣诞H5活动奖励表达强烈不满。连续完成每日任务后仅获得50–100常规材料，且此类资源全年可通过日常活动获取，缺乏节日价值与仪式感。有玩家锐评"投入与回报不成正比"，引发大量附和。整体讨论方向集中在"节日活动应有独特奖励"的诉求上。

【示例——观点分化】
罗塞塔·破甲型定位与QTE机制引发社区广泛争议（负面）
Reddit社区围绕罗塞塔测试服表现展开激烈讨论，观点明显分化：
1）主流意见呼吁削弱破甲型机制，认为SS0与SS3强度落差过大，强化了"氪度即强度"的趋势，F2P（免费玩家）体验被边缘化。有玩家吐槽"QTE spam meta"（无脑按QTE的玩法）让操作变得重复乏味。
2）部分高投入玩家表示当前设计"操作负担过高且缺乏乐趣"，可能影响后续付费意愿。
3）也有玩家认为问题根源并非单一角色，而是破甲型职业、6件套达芬奇意识等叠加造成的系统性失衡。
整体来看，这一话题已成近期英文服最集中的系统设计争议点，社区期待官方回应。`

function buildUserPrompt(content: string, platform: Platform): string {
  const platformLabel = platform === 'Reddit' ? 'Reddit/英文社区' : platform === 'Twitter/X' ? '推特/X' : `${platform}平台`
  return `【来源平台】${platformLabel}

【待分析内容】
${content.slice(0, 6000)}

请分析上述内容，按规范输出 JSON（只返回 JSON，不要其他文字）。`
}

/** 调用 DeepSeek API 进行分析，失败时重试 */
async function callDeepSeek(
  content: string,
  platform: Platform,
  apiKey: string,
  retries = 3
): Promise<AnalysisResult> {
  let lastError: Error | null = null
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: buildUserPrompt(content, platform) }
          ],
          temperature: 0.4
        })
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error?.message || `API 错误 ${res.status}`)
      }
      const data = await res.json()
      const text = data.choices?.[0]?.message?.content
      if (!text) throw new Error('API 返回内容为空')
      const parsed = JSON.parse(text) as Record<string, string>
      const sentiment = isValid(SENTIMENTS, parsed.sentiment) ? parsed.sentiment : '中性'
      const topic = isValid(TOPICS, parsed.topic) ? parsed.topic : '社区热点'
      const risk = isValid(RISKS, parsed.risk) ? parsed.risk : '中'
      const summary = typeof parsed.summary === 'string' ? parsed.summary.trim() : ''
      if (!summary) throw new Error('摘要为空')
      return { sentiment, topic, summary, risk }
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e))
      if (i < retries - 1) await new Promise(r => setTimeout(r, 1000 * (i + 1)))
    }
  }
  throw lastError || new Error('分析失败')
}

/**
 * 使用 DeepSeek 分析舆情内容。
 * 需在项目根目录 .env.local 中配置 VITE_DEEPSEEK_API_KEY
 */
export async function analyzeWithAI(
  content: string,
  platform: Platform
): Promise<AnalysisResult> {
  const apiKey = import.meta.env.VITE_DEEPSEEK_API_KEY?.trim()
  if (!apiKey) {
    throw new Error('未配置 DeepSeek API Key，请在 .env.local 中添加 VITE_DEEPSEEK_API_KEY')
  }
  return callDeepSeek(content, platform, apiKey)
}

/** 检查是否已配置 AI（DeepSeek） */
export function isAIConfigured(): boolean {
  return !!import.meta.env.VITE_DEEPSEEK_API_KEY?.trim()
}
