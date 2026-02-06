export type Platform = 'Reddit' | 'Twitter/X' | 'Steam' | 'YouTube' | 'TikTok' | 'Facebook' | '论坛'
export type Sentiment = '正面' | '负面' | '中性'
export type Topic = 'Bug' | '玩法' | '本地化' | '商业化' | '口碑趋势' | '社区热点'
export type Risk = '低' | '中' | '高'
export type ReportType = '数据型' | '总结型' | '综合'

export interface Project {
  project_id: string
  project_name: string
  description: string
  created_at: string
}

export interface Version {
  version_id: string
  project_id: string
  version_name: string
  release_date: string
  description: string
  created_at: string
}

export interface Material {
  material_id: string
  version_id: string
  url?: string
  platform: Platform
  author?: string
  content: string
  /** 评论/跟帖内容（可选） */
  comments?: string
  translated_content?: string
  sentiment: Sentiment
  topic: Topic
  summary: string
  hotness?: number
  risk: Risk
  imported_at: string
  published_at?: string
  remarks?: string
  /** 截图/梗图 URL（可选），用于社区周报附图 */
  screenshot_url?: string
}

/** 代表性帖子链接项，用于周报链接汇总 */
export interface ReportLink {
  title: string
  url: string
  topic: Topic
  platform: Platform
}

/** 截图项，用于周报附图（正文相关靠上，趣闻/梗图靠下） */
export interface ReportImage {
  url: string
  topic: Topic
  /** 权重：main=正文核心内容, secondary=次要, meme=社区梗图 */
  weight: 'main' | 'secondary' | 'meme'
}

/** 结构化社区周报内容 */
export interface ReportStructured {
  body: string
  links: ReportLink[]
  images: ReportImage[]
}

export interface Report {
  report_id: string
  version_id: string
  report_type: ReportType
  /** 旧版纯文本，或 JSON 序列化的 ReportStructured */
  content: string
  created_at: string
}
