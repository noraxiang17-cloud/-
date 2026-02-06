import { useState, useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useStore } from '../store'
import type { Platform, Sentiment, Topic, Risk } from '../types'

const PLATFORMS: Platform[] = ['Reddit', 'Twitter/X', 'Steam', 'YouTube', 'TikTok', 'Facebook', '论坛']
const SENTIMENTS: Sentiment[] = ['正面', '负面', '中性']
const TOPICS: Topic[] = ['Bug', '玩法', '本地化', '商业化', '口碑趋势', '社区热点']
const sentimentColor: Record<Sentiment, string> = { 正面: 'text-emerald-600', 负面: 'text-red-500', 中性: 'text-zinc-500' }
const riskColor: Record<Risk, string> = { 低: 'text-emerald-600', 中: 'text-amber-600', 高: 'text-red-500' }

/** 将 AI 摘要文本解析为分点数组，便于列表展示 */
function summaryToPoints(summary: string): string[] {
  if (!summary?.trim()) return []
  const points: string[] = []
  const lines = summary.split(/\r?\n/).map(s => s.trim()).filter(Boolean)
  for (const line of lines) {
    const numberedParts = line.split(/\d+[.)）、]\s*/).map(s => s.trim()).filter(Boolean)
    if (numberedParts.length > 1) {
      points.push(...numberedParts)
      continue
    }
    const byPunct = line.split(/[。；;]\s*/).map(s => s.trim()).filter(Boolean)
    if (byPunct.length > 1) {
      points.push(...byPunct)
    } else {
      points.push(line)
    }
  }
  return points
}

const inputSelect =
  'rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20'
const btnPrimary =
  'rounded-lg bg-[var(--color-primary)] px-5 py-2.5 text-sm font-medium text-[var(--color-primary-foreground)] shadow-sm transition-colors hover:bg-[var(--color-primary-hover)]'
const btnGhost =
  'rounded-lg px-5 py-2.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900'

export default function MaterialList() {
  const { projectId } = useParams<{ projectId: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const versionFilter = searchParams.get('version') || ''
  const { state, dispatch } = useStore()
  const [platform, setPlatform] = useState('')
  const [sentiment, setSentiment] = useState('')
  const [topic, setTopic] = useState('')
  const [keyword, setKeyword] = useState('')
  const [viewingId, setViewingId] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [editRemarks, setEditRemarks] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const project = state.projects.find(p => p.project_id === projectId)
  const versions = state.versions.filter(v => v.project_id === projectId)

  const filtered = useMemo(() => {
    let list = state.materials.filter(m => {
      const v = state.versions.find(x => x.version_id === m.version_id)
      return v?.project_id === projectId
    })
    if (versionFilter) list = list.filter(m => m.version_id === versionFilter)
    if (platform) list = list.filter(m => m.platform === platform)
    if (sentiment) list = list.filter(m => m.sentiment === sentiment)
    if (topic) list = list.filter(m => m.topic === topic)
    if (keyword.trim()) {
      const k = keyword.toLowerCase()
      list = list.filter(m =>
        m.content.toLowerCase().includes(k) ||
        m.summary.toLowerCase().includes(k) ||
        m.author?.toLowerCase().includes(k)
      )
    }
    return list
  }, [state.materials, state.versions, projectId, versionFilter, platform, sentiment, topic, keyword])

  const handleDelete = (id: string) => {
    dispatch({ type: 'DELETE_MATERIAL', payload: id })
    setDeleteId(null)
  }

  const handleEdit = (m: typeof state.materials[0]) => {
    setEditing(m.material_id)
    setEditRemarks(m.remarks || '')
  }

  const saveEdit = () => {
    const m = state.materials.find(x => x.material_id === editing)
    if (m) {
      dispatch({ type: 'UPDATE_MATERIAL', payload: { ...m, remarks: editRemarks } })
    }
    setEditing(null)
    setEditRemarks('')
  }

  const versionName = (vid: string) => versions.find(v => v.version_id === vid)?.version_name || vid
  const viewingMaterial = viewingId ? state.materials.find(m => m.material_id === viewingId) : null

  if (!project) return <div className="text-zinc-500">项目不存在</div>

  return (
    <div>
      <div className="mb-10 flex items-center gap-4">
        <Link to={`/project/${projectId}/versions`} className="text-sm text-zinc-500 transition-colors hover:text-zinc-700">
          ← 版本
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">素材库</h1>
        <Link
          to={`/project/${projectId}/materials/import`}
          className={btnPrimary}
        >
          导入素材
        </Link>
      </div>

      <div className="mb-8 flex flex-wrap gap-3">
        <select
          value={versionFilter}
          onChange={e => setSearchParams(e.target.value ? { version: e.target.value } : {})}
          className={inputSelect}
        >
          <option value="">全部版本</option>
          {versions.map(v => <option key={v.version_id} value={v.version_id}>{v.version_name}</option>)}
        </select>
        <select value={platform} onChange={e => setPlatform(e.target.value)} className={inputSelect}>
          <option value="">全部平台</option>
          {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={sentiment} onChange={e => setSentiment(e.target.value)} className={inputSelect}>
          <option value="">全部情绪</option>
          {SENTIMENTS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={topic} onChange={e => setTopic(e.target.value)} className={inputSelect}>
          <option value="">全部分类</option>
          {TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <input
          value={keyword}
          onChange={e => setKeyword(e.target.value)}
          placeholder="关键词搜索"
          className="rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
        />
      </div>

      {viewingMaterial && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-900/40 p-6 backdrop-blur-sm"
          onClick={() => setViewingId(null)}
        >
          <div
            className="my-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-8 shadow-[var(--shadow-lg)]"
            onClick={e => e.stopPropagation()}
          >
            <div className="mb-6 flex items-start justify-between">
              <h3 className="text-lg font-semibold text-zinc-900">素材详情</h3>
              <button onClick={() => setViewingId(null)} className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700">✕</button>
            </div>
            <div className="mb-6 flex flex-wrap gap-2">
              <span className="rounded-md bg-zinc-100 px-2.5 py-1 text-xs text-zinc-500">{viewingMaterial.platform}</span>
              <span className="rounded-md bg-zinc-100 px-2.5 py-1 text-xs text-zinc-500">{versionName(viewingMaterial.version_id)}</span>
              <span className={`rounded-md px-2.5 py-1 text-xs ${sentimentColor[viewingMaterial.sentiment]}`}>{viewingMaterial.sentiment}</span>
              <span className="rounded-md bg-amber-50 px-2.5 py-1 text-xs text-amber-700">{viewingMaterial.topic}</span>
              <span className={`rounded-md px-2.5 py-1 text-xs ${riskColor[viewingMaterial.risk]}`}>风险 {viewingMaterial.risk}</span>
            </div>
            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-500">原文内容</label>
                <div className="max-h-48 overflow-y-auto rounded-lg border border-zinc-200 bg-zinc-50/50 p-4 text-sm text-zinc-700 whitespace-pre-wrap">{viewingMaterial.content}</div>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-500">AI 摘要</label>
                <div className="max-h-80 overflow-y-auto rounded-lg border border-zinc-200 bg-zinc-50/50 p-4">
                  {(() => {
                    const points = summaryToPoints(viewingMaterial.summary)
                    if (points.length === 0) {
                      return <p className="whitespace-pre-wrap text-sm text-zinc-600">{viewingMaterial.summary}</p>
                    }
                    return (
                      <ul className="list-disc space-y-1.5 pl-5 text-sm text-zinc-600">
                        {points.map((point, i) => (
                          <li key={i} className="whitespace-pre-wrap">{point}</li>
                        ))}
                      </ul>
                    )
                  })()}
                </div>
              </div>
              {(viewingMaterial.author || viewingMaterial.url || viewingMaterial.screenshot_url || viewingMaterial.remarks) && (
                <div className="space-y-1 text-sm text-zinc-500">
                  {viewingMaterial.author && <p>作者：{viewingMaterial.author}</p>}
                  {viewingMaterial.url && <p>原帖：<a href={viewingMaterial.url} target="_blank" rel="noreferrer" className="text-[var(--color-primary)] hover:underline">打开链接</a></p>}
                  {viewingMaterial.screenshot_url && <p>截图：<a href={viewingMaterial.screenshot_url} target="_blank" rel="noreferrer" className="text-[var(--color-primary)] hover:underline">查看</a></p>}
                  {viewingMaterial.remarks && <p>备注：{viewingMaterial.remarks}</p>}
                </div>
              )}
              <p className="text-xs text-zinc-400">导入时间：{new Date(viewingMaterial.imported_at).toLocaleString('zh-CN')}</p>
            </div>
            <div className="mt-8 flex justify-end gap-3">
              <button onClick={() => { setViewingId(null); handleEdit(viewingMaterial) }} className={btnGhost}>编辑备注</button>
              <button onClick={() => setViewingId(null)} className={btnPrimary}>关闭</button>
            </div>
          </div>
        </div>
      )}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-6 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-[var(--shadow-lg)]">
            <h3 className="mb-4 text-lg font-semibold text-zinc-900">编辑备注</h3>
            <textarea
              value={editRemarks}
              onChange={e => setEditRemarks(e.target.value)}
              rows={3}
              placeholder="添加备注..."
              className="w-full rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
            />
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => { setEditing(null); setEditRemarks('') }} className={btnGhost}>取消</button>
              <button onClick={saveEdit} className={btnPrimary}>保存</button>
            </div>
          </div>
        </div>
      )}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-6 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-[var(--shadow-lg)]">
            <p className="text-zinc-500">确定删除该素材吗？</p>
            <div className="mt-8 flex justify-end gap-3">
              <button onClick={() => setDeleteId(null)} className={btnGhost}>取消</button>
              <button onClick={() => handleDelete(deleteId)} className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700">删除</button>
            </div>
          </div>
        </div>
      )}

      <p className="mb-6 text-sm text-zinc-500">共 {filtered.length} 条</p>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-24 text-center shadow-[var(--shadow-card)]">
          <p className="text-zinc-500">暂无素材，去导入一些吧</p>
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map(m => (
            <div
              key={m.material_id}
              onClick={() => setViewingId(m.material_id)}
              className="cursor-pointer rounded-2xl border border-zinc-200 bg-white p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-md)]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="mb-3 flex flex-wrap gap-2">
                    <span className="rounded-md bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-500">{m.platform}</span>
                    <span className="rounded-md bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-500">{versionName(m.version_id)}</span>
                    <span className={`rounded-md px-2.5 py-0.5 text-xs ${sentimentColor[m.sentiment]}`}>{m.sentiment}</span>
                    <span className="rounded-md bg-amber-50 px-2.5 py-0.5 text-xs text-amber-700">{m.topic}</span>
                    <span className={`rounded-md px-2.5 py-0.5 text-xs ${riskColor[m.risk]}`}>{m.risk}</span>
                  </div>
                  <p className="text-sm text-zinc-700 line-clamp-2">{m.content}</p>
                  <p className="mt-1 text-xs text-zinc-400">点击查看详情</p>
                  {(() => {
                    const points = summaryToPoints(m.summary)
                    if (points.length === 0) {
                      return (
                        <div className="mt-2 max-h-28 overflow-y-auto">
                          <p className="text-sm text-zinc-500 whitespace-pre-wrap line-clamp-4">{m.summary}</p>
                        </div>
                      )
                    }
                    return (
                      <ul className="mt-2 max-h-28 overflow-y-auto list-disc space-y-0.5 pl-4 text-sm text-zinc-500">
                        {points.map((point, i) => (
                          <li key={i} className="line-clamp-2">{point}</li>
                        ))}
                      </ul>
                    )
                  })()}
                  {m.remarks && <p className="mt-2 text-xs text-amber-700">备注：{m.remarks}</p>}
                  {(m.author || m.url) && (
                    <p className="mt-1 text-xs text-zinc-400">
                      {m.author && `作者: ${m.author}`}
                      {m.author && m.url && ' · '}
                      {m.url && <a href={m.url} target="_blank" rel="noreferrer" className="text-[var(--color-primary)] hover:underline" onClick={e => e.stopPropagation()}>链接</a>}
                    </p>
                  )}
                </div>
                <div className="flex gap-3" onClick={e => e.stopPropagation()}>
                  <button onClick={() => handleEdit(m)} className="text-sm text-zinc-500 hover:text-zinc-700">编辑</button>
                  <button onClick={() => setDeleteId(m.material_id)} className="text-sm text-zinc-500 hover:text-red-600">删除</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
