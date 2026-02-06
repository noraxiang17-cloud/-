import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../store'
import { analyzeMaterial, isAIConfigured } from '../analyze'
import type { Platform, Material } from '../types'

const PLATFORMS: Platform[] = ['Reddit', 'Twitter/X', 'Steam', 'YouTube', 'TikTok', 'Facebook', '论坛']

const inputBase =
  'w-full rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20'
const label = 'mb-2 block text-sm font-medium text-zinc-700'
const btnPrimary =
  'rounded-lg bg-[var(--color-primary)] px-6 py-2.5 text-sm font-medium text-[var(--color-primary-foreground)] shadow-sm transition-colors hover:bg-[var(--color-primary-hover)] disabled:opacity-50'
const btnToggle =
  'rounded-lg px-4 py-2.5 text-sm font-medium transition-colors'

export default function MaterialImport() {
  const { projectId } = useParams<{ projectId: string }>()
  const { state, dispatch } = useStore()
  const [versionId, setVersionId] = useState('')
  const [content, setContent] = useState('')
  const [platform, setPlatform] = useState<Platform>('Reddit')
  const [url, setUrl] = useState('')
  const [screenshotUrl, setScreenshotUrl] = useState('')
  const [author, setAuthor] = useState('')
  const [publishedAt, setPublishedAt] = useState('')
  const [batchMode, setBatchMode] = useState(false)
  const [batchText, setBatchText] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(0)

  const project = state.projects.find(p => p.project_id === projectId)
  const versions = state.versions.filter(v => v.project_id === projectId)

  const importOne = async (text: string, opt?: { url?: string; screenshot_url?: string; author?: string; publishedAt?: string }) => {
    if (!text.trim() || !platform) {
      alert(batchMode ? '请选择平台并确保每条内容非空' : '请输入内容并选择平台')
      return
    }
    if (!versionId) {
      alert('请先选择版本')
      return
    }
    setLoading(true)
    try {
      const { sentiment, topic, summary, risk } = await analyzeMaterial(text, platform)
      const material: Material = {
        material_id: crypto.randomUUID(),
        version_id: versionId,
        url: opt?.url || undefined,
        screenshot_url: opt?.screenshot_url || undefined,
        platform,
        author: opt?.author || undefined,
        content: text.trim(),
        sentiment,
        topic,
        summary,
        risk,
        imported_at: new Date().toISOString(),
        published_at: opt?.publishedAt || undefined
      }
      dispatch({ type: 'ADD_MATERIAL', payload: material })
      setSuccess(s => s + 1)
    } catch (e) {
      alert(e instanceof Error ? e.message : 'AI 分析失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (batchMode) {
      const lines = batchText.split(/\n+/).map(s => s.trim()).filter(Boolean)
      for (const line of lines) {
        await importOne(line, { url: url || undefined, screenshot_url: screenshotUrl || undefined, author: author || undefined, publishedAt: publishedAt || undefined })
      }
      setBatchText('')
      setBatchMode(false)
      setScreenshotUrl('')
    } else {
      await importOne(content, { url: url || undefined, screenshot_url: screenshotUrl || undefined, author: author || undefined, publishedAt: publishedAt || undefined })
      setContent('')
      setUrl('')
      setScreenshotUrl('')
      setAuthor('')
      setPublishedAt('')
    }
  }

  if (!project) return <div className="text-zinc-500">项目不存在</div>

  return (
    <div>
      <div className="mb-10 flex items-center gap-4">
        <Link to={`/project/${projectId}/versions`} className="text-sm text-zinc-500 transition-colors hover:text-zinc-700">
          ← 版本
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">导入舆情素材</h1>
      </div>

      <div className="mb-8">
        <label className={label}>选择版本 *</label>
        <select
          value={versionId}
          onChange={e => setVersionId(e.target.value)}
          className={inputBase}
        >
          <option value="">请选择版本</option>
          {versions.map(v => (
            <option key={v.version_id} value={v.version_id}>{v.version_name}</option>
          ))}
        </select>
      </div>

      <div className="mb-6 flex gap-2">
        <button
          onClick={() => setBatchMode(false)}
          className={`${btnToggle} ${!batchMode ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}
        >
          单条导入
        </button>
        <button
          onClick={() => setBatchMode(true)}
          className={`${btnToggle} ${batchMode ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}
        >
          批量导入
        </button>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-[var(--shadow-card)]">
        {!isAIConfigured() && (
          <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            提示：未配置 DeepSeek API Key，当前使用本地模拟分析。请在项目根目录创建 .env.local，添加 VITE_DEEPSEEK_API_KEY=你的API密钥
          </div>
        )}
        <div className="mb-6">
          <label className={label}>来源平台 *</label>
          <select
            value={platform}
            onChange={e => setPlatform(e.target.value as Platform)}
            className={inputBase}
          >
            {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        {batchMode ? (
          <div>
            <label className={label}>批量文本（每段一条，用空行分隔）</label>
            <textarea
              value={batchText}
              onChange={e => setBatchText(e.target.value)}
              placeholder="粘贴第一条&#10;粘贴第二条&#10;..."
              rows={10}
              className={inputBase + ' resize-none'}
            />
          </div>
        ) : (
          <>
            <div className="mb-6">
              <label className={label}>原文内容 *</label>
              <textarea
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder="粘贴帖子正文或评论内容..."
                rows={6}
                className={inputBase + ' resize-none'}
              />
            </div>
            <div className="grid gap-5 sm:grid-cols-3">
              <div>
                <label className={label}>原帖链接（可选）</label>
                <input
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  placeholder="https://..."
                  className={inputBase}
                />
              </div>
              <div>
                <label className={label}>截图/梗图链接（可选）</label>
                <input
                  value={screenshotUrl}
                  onChange={e => setScreenshotUrl(e.target.value)}
                  placeholder="https://...（周报附图用）"
                  className={inputBase}
                />
              </div>
              <div>
                <label className={label}>作者/昵称（可选）</label>
                <input
                  value={author}
                  onChange={e => setAuthor(e.target.value)}
                  placeholder="用户名"
                  className={inputBase}
                />
              </div>
              <div>
                <label className={label}>发布时间（可选）</label>
                <input
                  type="date"
                  value={publishedAt}
                  onChange={e => setPublishedAt(e.target.value)}
                  className={inputBase}
                />
              </div>
            </div>
          </>
        )}

        <div className="mt-8 flex items-center gap-4">
          <button
            onClick={handleSubmit}
            disabled={loading}
            className={btnPrimary}
          >
            {loading ? '分析中...' : '导入并分析'}
          </button>
          {success > 0 && <span className="text-sm text-emerald-600">已导入 {success} 条</span>}
        </div>
      </div>

      <div className="mt-8">
        <Link to={`/project/${projectId}/materials`} className="text-sm font-medium text-[var(--color-primary)] hover:underline">
          查看素材库 →
        </Link>
      </div>
    </div>
  )
}
