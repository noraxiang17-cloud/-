import type { Sentiment, Topic, Risk } from './types'
import type { Platform } from './types'

const SENTIMENTS: Sentiment[] = ['正面', '负面', '中性']
const TOPICS: Topic[] = ['Bug', '玩法', '本地化', '商业化', '口碑趋势', '社区热点']
const RISKS: Risk[] = ['低', '中', '高']

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

/** 从内容中提取可用于摘要的简短引用或关键词 */
function extractContentHints(content: string): { quote: string; keywords: string[] } {
  const trimmed = content.trim()
  const words = trimmed.split(/\s+/).filter(Boolean)
  const quote = words.length > 15 ? words.slice(0, 12).join(' ') + '...' : trimmed.slice(0, 80)
  const keywords = words.filter(w => w.length > 3).slice(0, 5)
  return { quote, keywords: keywords.length > 0 ? keywords : ['相关内容'] }
}

/** 根据话题与情绪生成符合参考风格的摘要 */
function generateSummary(
  content: string,
  platform: Platform,
  sentiment: Sentiment,
  topic: Topic
): string {
  const { keywords } = extractContentHints(content)
  const platformLabel = platform === 'Reddit' ? 'Reddit/英文社区' : platform === 'Twitter/X' ? '推特/X' : `${platform}平台`
  const isLong = content.length > 200

  // 标题模板：玩家对XXX感到YYY / XXX引发YYY讨论（情绪）
  const titleTemplates: Record<Topic, Record<Sentiment, string[]>> = {
    Bug: {
      正面: ['相关修复获玩家认可', '问题修复效果受好评'],
      负面: ['玩家对Bug修复进度感到失望', '技术问题引发玩家不满'],
      中性: ['Bug相关问题引发社区讨论', '技术问题反馈引发关注']
    },
    玩法: {
      正面: ['玩法设计获玩家高度评价', '新玩法体验受社区好评'],
      负面: ['玩法机制引发社区广泛争议', '玩家对玩法设计表达强烈不满'],
      中性: ['玩法相关问题引发集中讨论', '机制设计引发社区讨论']
    },
    本地化: {
      正面: ['本地化质量获玩家赞赏', '翻译与本地化受好评'],
      负面: ['玩家对本地化质量表达不满', '翻译问题引发吐槽'],
      中性: ['本地化相关内容引发讨论', '翻译与本地化话题受关注']
    },
    商业化: {
      正面: ['商业化设计获部分玩家认可', '活动奖励获好评'],
      负面: ['玩家对活动奖励感到失望', '商业化设计引发强烈不满'],
      中性: ['商业化相关内容引发讨论', '付费与奖励机制受关注']
    },
    口碑趋势: {
      正面: ['社区对相关内容高度评价', '玩家对整体表现表示认可'],
      负面: ['负面口碑在社区持续发酵', '玩家对当前状态表达担忧'],
      中性: ['口碑与舆论引发社区关注', '相关话题讨论热度较高']
    },
    社区热点: {
      正面: ['社区热门话题获玩家好评', '相关内容引发正面讨论'],
      负面: ['社区热点话题引发负面情绪', '高赞吐槽帖引发关注'],
      中性: ['社区热点引发广泛讨论', '相关话题成近期讨论焦点']
    }
  }

  const titles = titleTemplates[topic][sentiment]
  const title = titles[Math.floor(Math.random() * titles.length)]

  // 正文段落模板
  const introTemplates: Record<Sentiment, string[]> = {
    正面: [
      `${platformLabel}出现高互动正面讨论，玩家对相关内容表达认可与赞赏。`,
      `社区对相关内容高度评价，不少玩家表示满意与期待。`,
      `${platformLabel}相关帖文获得较多正面反馈，玩家普遍表示肯定。`
    ],
    负面: [
      `${platformLabel}出现高赞吐槽帖，玩家对相关内容表达强烈不满。`,
      `社区围绕相关话题展开大量负面讨论，玩家普遍表示失望。`,
      `${platformLabel}相关反馈引发关注，玩家对当前设计表达担忧。`
    ],
    中性: [
      `${platformLabel}围绕相关话题出现较高强度讨论，观点分化明显。`,
      `社区对相关内容展开讨论，既有肯定也有质疑。`,
      `${platformLabel}相关帖文引发关注，玩家观点各异。`
    ]
  }

  const detailTemplates: Record<Sentiment, string[]> = {
    正面: [
      `玩家认为设计用心、细节丰富，体现出开发团队的诚意与追求。`,
      `不少玩家表示此类内容值得赞赏，希望后续能延续类似水准。`,
      `社区普遍认可其品质，对角色/玩法/活动等均表示满意。`
    ],
    负面: [
      `玩家指出投入与回报不成正比，缺乏应有价值与仪式感，引发负面情绪。`,
      `大量玩家认为当前设计存在失衡风险，可能影响游戏体验与付费意愿。`,
      `社区主要意见呼吁调整与优化，部分玩家表示若维持现状将影响后续参与。`
    ],
    中性: [
      `部分玩家持肯定态度，也有玩家对设计预期表示担忧，讨论仍在持续。`,
      `观点分化明显：一派认为可接受，另一派则认为存在优化空间。`,
      `整体来看，该话题已成为近期讨论焦点之一，后续走向值得关注。`
    ]
  }

  const intro = pick(introTemplates[sentiment])
  const detail = pick(detailTemplates[sentiment])

  // 若内容较长，可补充一句"具体反馈包括..."
  const contentRef = keywords.length >= 2
    ? `具体反馈涉及「${keywords.slice(0, 3).join('」「')}」等方面。`
    : ''

  const closing = isLong
    ? '整体来看，该话题已成为近期社区讨论焦点之一，后续走向值得关注。'
    : ''

  return `${title}（${sentiment}）\n${intro}${contentRef}${detail}${closing ? '\n' + closing : ''}`
}

/** 模拟 AI 分析：情绪、分类、摘要、风险 */
export async function mockAnalyze(
  content: string,
  platform?: Platform
): Promise<{ sentiment: Sentiment; topic: Topic; summary: string; risk: Risk }> {
  await new Promise(r => setTimeout(r, 800 + Math.random() * 1200))

  const sentiment = pick(SENTIMENTS)
  const topic = pick(TOPICS)
  const risk = pick(RISKS)
  const p = platform || 'Reddit'

  const summary = generateSummary(content, p, sentiment, topic)

  return { sentiment, topic, summary, risk }
}
