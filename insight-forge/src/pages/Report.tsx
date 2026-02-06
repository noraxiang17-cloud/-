import { useState, useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useStore } from '../store'
import type { Material, ReportStructured, ReportLink, ReportImage } from '../types'
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts'

const PRIMARY = 'hsl(243 75% 59%)' // 与 --color-primary 一致
const COLORS = [PRIMARY, '#10b981', '#ef4444', '#6366f1', '#ec4899', '#14b8a6', '#f97316']
const sentimentColor: Record<string, string> = { 正面: '#10b981', 负面: '#ef4444', 中性: '#94a3b8' }

/** 从摘要首行提取链接标题，简练且可带幽默感 */
function getLinkTitle(m: Material): string {
  const firstLine = m.summary.split(/\r?\n/)[0]?.trim() || ''
  if (firstLine) return firstLine
  return m.content.slice(0, 40) + (m.content.length > 40 ? '…' : '')
}

/** 截图权重：正文核心靠上，次要居中，梗图靠下 */
function getImageWeight(topic: Material['topic']): ReportImage['weight'] {
  if (topic === '社区热点') return 'meme'
  if (topic === '口碑趋势') return 'secondary'
  return 'main'
}

const btnPrimary =
  'rounded-lg bg-[var(--color-primary)] px-5 py-2.5 text-sm font-medium text-[var(--color-primary-foreground)] shadow-sm transition-colors hover:bg-[var(--color-primary-hover)] disabled:opacity-50'
const btnSecondary =
  'rounded-lg border border-zinc-200 bg-white px-5 py-2.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900'
const select =
  'rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20'

export default function Report() {
  const { projectId } = useParams<{ projectId: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const versionId = searchParams.get('version') || ''
  const { state, dispatch } = useStore()
  const [generating, setGenerating] = useState(false)
  const [reportContent, setReportContent] = useState('')

  const project = state.projects.find(p => p.project_id === projectId)
  const versions = state.versions.filter(v => v.project_id === projectId)
  const version = versions.find(v => v.version_id === versionId)
  const materials = state.materials.filter(m => m.version_id === versionId)
  const existingReport = state.reports.find(r => r.version_id === versionId)

  const chartData = useMemo(() => {
    const sentimentCount: Record<string, number> = {}
    const topicCount: Record<string, number> = {}
    const platformCount: Record<string, number> = {}
    materials.forEach(m => {
      sentimentCount[m.sentiment] = (sentimentCount[m.sentiment] || 0) + 1
      topicCount[m.topic] = (topicCount[m.topic] || 0) + 1
      platformCount[m.platform] = (platformCount[m.platform] || 0) + 1
    })
    return {
      sentiment: Object.entries(sentimentCount).map(([name, value]) => ({ name, value })),
      topic: Object.entries(topicCount).map(([name, value]) => ({ name, value })),
      platform: Object.entries(platformCount).map(([name, value]) => ({ name, value }))
    }
  }, [materials])

  const generateReport = async () => {
    if (!versionId || materials.length === 0) {
      alert('请选择版本且确保该版本有素材')
      return
    }
    setGenerating(true)
    try {
      await new Promise(r => setTimeout(r, 2000))
      const neg = materials.filter(m => m.sentiment === '负面')
      const body = `【整体评价】本期共收集 ${materials.length} 条舆情，情绪分布：正面 ${chartData.sentiment.find(s => s.name === '正面')?.value || 0}，负面 ${chartData.sentiment.find(s => s.name === '负面')?.value || 0}，中性 ${chartData.sentiment.find(s => s.name === '中性')?.value || 0}。\n\n【玩家关注点】主要集中在：${chartData.topic.map(t => t.name).join('、')}。\n\n【负面反馈摘要】${neg.length ? neg.slice(0, 3).map(m => m.summary).join('\n') : '暂无显著负面反馈'}。\n\n【优化建议】建议重点关注${chartData.topic[0]?.name || '玩法'}相关反馈，持续优化用户体验。`

      const links: ReportLink[] = materials
        .filter(m => m.url)
        .slice(0, 20)
        .map(m => ({ title: getLinkTitle(m), url: m.url!, topic: m.topic, platform: m.platform }))

      const images: ReportImage[] = materials
        .filter(m => m.screenshot_url)
        .map(m => ({ url: m.screenshot_url!, topic: m.topic, weight: getImageWeight(m.topic) }))
        .sort((a, b) => {
          const order = { main: 0, secondary: 1, meme: 2 }
          return order[a.weight] - order[b.weight]
        })

      const structured: ReportStructured = { body, links, images }
      const contentJson = JSON.stringify(structured)
      setReportContent(contentJson)
      const reportId = crypto.randomUUID()
      dispatch({
        type: 'ADD_REPORT',
        payload: {
          report_id: reportId,
          version_id: versionId,
          report_type: '综合',
          content: contentJson,
          created_at: new Date().toISOString()
        }
      })
    } catch {
      alert('报告生成失败，请重试')
    } finally {
      setGenerating(false)
    }
  }

  const parseReportContent = (raw: string): ReportStructured | null => {
    try {
      if (raw.startsWith('{')) {
        const parsed = JSON.parse(raw) as ReportStructured
        if (parsed.body && Array.isArray(parsed.links) && Array.isArray(parsed.images)) return parsed
      }
    } catch {}
    return null
  }

  const displayContent = reportContent || existingReport?.content || ''
  const structuredReport = parseReportContent(displayContent)

  const exportPDF = () => {
    const content = reportContent || existingReport?.content || ''
    if (!content) {
      alert('请先生成报告')
      return
    }
    const struct = parseReportContent(content)
    const w = window.open('', '_blank')
    if (!w) return

    const esc = (s: string) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    const linksHtml = struct?.links?.length
      ? `<h2 style="margin-top:32px;">🔗 代表性帖子链接汇总</h2><ul style="line-height:2;">${struct.links.map(l => `<li><a href="${esc(l.url)}" target="_blank">${esc(l.title)}</a> <span style="color:#888;font-size:12px;">[${l.topic} · ${l.platform}]</span></li>`).join('')}</ul>`
      : ''
    const imagesHtml = struct?.images?.length
      ? `<h2 style="margin-top:32px;">📷 相关截图与梗图</h2><div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:12px;">${struct.images.map(img => `<div style="flex:1;min-width:200px;max-width:400px;"><img src="${esc(img.url)}" alt="" style="max-width:100%;border:1px solid #ddd;border-radius:8px;" onerror="this.style.display='none'"/><p style="font-size:12px;color:#888;margin-top:4px;">${esc(img.topic)} · ${img.weight === 'meme' ? '梗图' : img.weight === 'main' ? '核心内容' : '次要'}</p></div>`).join('')}</div>`
      : ''

    const bodyHtml = struct ? esc(struct.body).replace(/\n/g, '<br>') : esc(content).replace(/\n/g, '<br>')
    w.document.write(`
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"><title>社区周报 - ${version?.version_name || '未命名'}</title></head>
        <body style="font-family: 'Microsoft YaHei', sans-serif; padding: 40px; line-height: 1.8; color: #333;">
          <h1>InsightForge 社区周报</h1>
          <p>版本：${version?.version_name || '-'} | 生成时间：${new Date().toLocaleString('zh-CN')}</p>
          <hr>
          <h2>📄 正文</h2>
          <div style="white-space: pre-wrap;">${bodyHtml}</div>
          ${linksHtml}
          ${imagesHtml}
        </body>
      </html>
    `)
    w.document.close()
    w.print()
    w.close()
  }

  if (!project) return <div className="text-zinc-500">项目不存在</div>

  const tooltipStyle = {
    backgroundColor: '#fff',
    border: '1px solid var(--color-border, #e4e4e7)',
    borderRadius: '0.75rem',
    padding: '0.5rem 0.75rem',
    boxShadow: 'var(--shadow-md)'
  }

  return (
    <div>
      <div className="mb-10 flex items-center gap-4">
        <Link to={`/project/${projectId}/versions`} className="text-sm text-zinc-500 transition-colors hover:text-zinc-700">
          ← 版本
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">舆情报告</h1>
      </div>

      <div className="mb-10 flex flex-wrap items-center gap-4">
        <label className="text-sm font-medium text-zinc-600">选择版本：</label>
        <select value={versionId} onChange={e => setSearchParams(e.target.value ? { version: e.target.value } : {})} className={select}>
          <option value="">请选择</option>
          {versions.map(v => (
            <option key={v.version_id} value={v.version_id}>{v.version_name}</option>
          ))}
        </select>
        <button
          onClick={generateReport}
          disabled={generating || !versionId || materials.length === 0}
          className={btnPrimary}
        >
          {generating ? '生成中...' : '生成报告'}
        </button>
        <button onClick={exportPDF} className={btnSecondary}>
          导出 PDF
        </button>
      </div>

      {(reportContent || existingReport) && (
        <div className="mb-12 space-y-10">
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-[var(--shadow-card)]">
            <h2 className="mb-4 text-lg font-semibold text-zinc-900">📄 正文</h2>
            <pre className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-600">
              {structuredReport ? structuredReport.body : displayContent}
            </pre>
          </div>

          {structuredReport && structuredReport.links.length > 0 && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-[var(--shadow-card)]">
              <h2 className="mb-4 text-lg font-semibold text-zinc-900">🔗 代表性帖子链接汇总</h2>
              <p className="mb-5 text-sm text-zinc-500">标题简练，可快速浏览各主题代表性讨论</p>
              <ul className="space-y-3">
                {structuredReport.links.map((l, i) => (
                  <li key={i} className="flex flex-wrap items-baseline gap-2 text-sm">
                    <a href={l.url} target="_blank" rel="noreferrer" className="font-medium text-[var(--color-primary)] hover:underline">
                      {l.title}
                    </a>
                    <span className="text-xs text-zinc-400">[{l.topic} · {l.platform}]</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {structuredReport && structuredReport.images.length > 0 && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-[var(--shadow-card)]">
              <h2 className="mb-4 text-lg font-semibold text-zinc-900">📷 相关截图与梗图</h2>
              <p className="mb-5 text-sm text-zinc-500">正文相关内容靠上，次要及趣闻靠下，社区梗图在最后</p>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {structuredReport.images.map((img, i) => (
                  <div key={i} className="overflow-hidden rounded-xl border border-zinc-200 shadow-[var(--shadow-sm)]">
                    <a href={img.url} target="_blank" rel="noreferrer" className="block">
                      <img src={img.url} alt="" className="w-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
                    </a>
                    <p className="px-4 py-3 text-xs text-zinc-500">{img.topic} · {img.weight === 'meme' ? '梗图' : img.weight === 'main' ? '核心内容' : '次要'}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {versionId && materials.length > 0 && (
        <div className="space-y-10">
          <h2 className="text-lg font-semibold text-zinc-900">数据图表</h2>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-[var(--shadow-card)]">
              <h3 className="mb-5 text-sm font-medium text-zinc-500">情绪分布</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={chartData.sentiment} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name} ${value}`}>
                      {chartData.sentiment.map((_, i) => (
                        <Cell key={i} fill={sentimentColor[chartData.sentiment[i].name] || COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-[var(--shadow-card)]">
              <h3 className="mb-5 text-sm font-medium text-zinc-500">话题占比</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={chartData.topic} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name} ${value}`}>
                      {chartData.topic.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-[var(--shadow-card)]">
            <h3 className="mb-5 text-sm font-medium text-zinc-500">平台分布</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData.platform} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                  <XAxis dataKey="name" stroke="#71717a" />
                  <YAxis stroke="#71717a" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="value" fill={PRIMARY} name="数量" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-[var(--shadow-card)]">
            <h3 className="mb-5 text-sm font-medium text-zinc-500">关键舆情案例</h3>
            <div className="space-y-4">
              {materials.filter(m => m.sentiment === '负面' || m.risk === '高').slice(0, 5).map(m => (
                <div key={m.material_id} className="rounded-xl border-l-2 border-[var(--color-primary)] bg-zinc-50/80 p-5">
                  <p className="text-sm text-zinc-700">{m.content.slice(0, 150)}...</p>
                  <div className="mt-2 max-h-32 overflow-y-auto">
                    <p className="whitespace-pre-wrap text-sm text-zinc-600">{m.summary}</p>
                  </div>
                  <p className="mt-2 text-xs text-zinc-400">{m.platform} · {m.topic} · 风险{m.risk}</p>
                </div>
              ))}
              {materials.filter(m => m.sentiment === '负面' || m.risk === '高').length === 0 && (
                <p className="text-zinc-500">暂无高风险或负面舆情案例</p>
              )}
            </div>
          </div>
        </div>
      )}

      {versionId && materials.length === 0 && (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-24 text-center shadow-[var(--shadow-card)]">
          <p className="text-zinc-500">该版本暂无舆情素材，请先导入素材</p>
        </div>
      )}
    </div>
  )
}
