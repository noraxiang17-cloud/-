import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../store'

const btnPrimary =
  'rounded-lg bg-[var(--color-primary)] px-5 py-2.5 text-sm font-medium text-[var(--color-primary-foreground)] shadow-sm transition-colors hover:bg-[var(--color-primary-hover)]'
const btnGhost =
  'rounded-lg px-5 py-2.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900'
const btnDanger =
  'rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-700'
const input =
  'w-full rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20'
const label = 'mb-2 block text-sm font-medium text-zinc-700'

export default function VersionList() {
  const { projectId } = useParams<{ projectId: string }>()
  const { state, dispatch } = useStore()
  const [showCreate, setShowCreate] = useState(false)
  const [versionName, setVersionName] = useState('')
  const [releaseDate, setReleaseDate] = useState('')
  const [desc, setDesc] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const project = state.projects.find(p => p.project_id === projectId)
  const versions = state.versions.filter(v => v.project_id === projectId)

  const handleCreate = () => {
    if (!projectId || !versionName.trim()) {
      alert('请输入版本号')
      return
    }
    const id = crypto.randomUUID()
    dispatch({
      type: 'ADD_VERSION',
      payload: {
        version_id: id,
        project_id: projectId,
        version_name: versionName.trim(),
        release_date: releaseDate || new Date().toISOString().slice(0, 10),
        description: desc.trim(),
        created_at: new Date().toISOString()
      }
    })
    setVersionName('')
    setReleaseDate('')
    setDesc('')
    setShowCreate(false)
  }

  const handleDelete = (id: string) => {
    dispatch({ type: 'DELETE_VERSION', payload: id })
    setDeleteId(null)
  }

  const materialCount = (vid: string) => state.materials.filter(m => m.version_id === vid).length
  const hasReport = (vid: string) => state.reports.some(r => r.version_id === vid)

  if (!project) return <div className="text-zinc-500">项目不存在</div>

  return (
    <div>
      <div className="mb-10 flex items-center gap-4">
        <Link to="/" className="text-sm text-zinc-500 transition-colors hover:text-zinc-700">
          ← 项目
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          {project.project_name} · 版本管理
        </h1>
      </div>
      <div className="mb-10 flex justify-end">
        <button onClick={() => setShowCreate(true)} className={btnPrimary}>
          新建版本
        </button>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-6 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-[var(--shadow-lg)]">
            <h2 className="mb-6 text-lg font-semibold text-zinc-900">新建版本</h2>
            <div className="space-y-6">
              <div>
                <label className={label}>版本号 *</label>
                <input
                  value={versionName}
                  onChange={e => setVersionName(e.target.value)}
                  placeholder="例如：v1.2.0"
                  className={input}
                />
              </div>
              <div>
                <label className={label}>发布日期</label>
                <input
                  type="date"
                  value={releaseDate}
                  onChange={e => setReleaseDate(e.target.value)}
                  className={input}
                />
              </div>
              <div>
                <label className={label}>描述</label>
                <textarea
                  value={desc}
                  onChange={e => setDesc(e.target.value)}
                  placeholder="版本说明"
                  rows={2}
                  className={input + ' resize-none'}
                />
              </div>
            </div>
            <div className="mt-8 flex justify-end gap-3">
              <button onClick={() => setShowCreate(false)} className={btnGhost}>取消</button>
              <button onClick={handleCreate} className={btnPrimary}>创建</button>
            </div>
          </div>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-6 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-[var(--shadow-lg)]">
            <p className="text-zinc-500">确定删除该版本及其素材和报告吗？</p>
            <div className="mt-8 flex justify-end gap-3">
              <button onClick={() => setDeleteId(null)} className={btnGhost}>取消</button>
              <button onClick={() => handleDelete(deleteId)} className={btnDanger}>删除</button>
            </div>
          </div>
        </div>
      )}

      {versions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-24 text-center shadow-[var(--shadow-card)]">
          <p className="text-zinc-500">暂无版本，点击「新建版本」开始</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-[var(--shadow-card)]">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/80">
                <th className="px-6 py-4 text-left text-sm font-medium text-zinc-500">版本号</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-zinc-500">创建时间</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-zinc-500">舆情数量</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-zinc-500">报告状态</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody>
              {versions.map(v => (
                <tr key={v.version_id} className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50/50">
                  <td className="px-6 py-4">
                    <Link
                      to={`/project/${projectId}/materials?version=${v.version_id}`}
                      className="font-medium text-[var(--color-primary)] transition-colors hover:underline"
                    >
                      {v.version_name}
                    </Link>
                  </td>
                  <td className="px-6 py-4 text-sm text-zinc-500">
                    {new Date(v.created_at).toLocaleDateString('zh-CN')}
                  </td>
                  <td className="px-6 py-4 text-sm text-zinc-500">{materialCount(v.version_id)}</td>
                  <td className="px-6 py-4">
                    {hasReport(v.version_id) ? (
                      <span className="text-sm text-emerald-600">已生成</span>
                    ) : (
                      <span className="text-sm text-zinc-400">未生成</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <Link
                      to={`/project/${projectId}/report?version=${v.version_id}`}
                      className="mr-4 text-sm font-medium text-[var(--color-primary)] transition-colors hover:underline"
                    >
                      报告
                    </Link>
                    <button
                      onClick={() => setDeleteId(v.version_id)}
                      className="text-sm text-zinc-400 transition-colors hover:text-red-600"
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
