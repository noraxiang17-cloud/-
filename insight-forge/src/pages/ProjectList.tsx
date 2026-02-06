import { useState } from 'react'
import { Link } from 'react-router-dom'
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

export default function ProjectList() {
  const { state, dispatch } = useStore()
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const handleCreate = () => {
    if (!name.trim()) {
      alert('请输入项目名称')
      return
    }
    const id = crypto.randomUUID()
    dispatch({
      type: 'ADD_PROJECT',
      payload: {
        project_id: id,
        project_name: name.trim(),
        description: desc.trim(),
        created_at: new Date().toISOString()
      }
    })
    setName('')
    setDesc('')
    setShowCreate(false)
  }

  const handleDelete = (id: string) => {
    dispatch({ type: 'DELETE_PROJECT', payload: id })
    setDeleteId(null)
  }

  const versionCount = (pid: string) =>
    state.versions.filter(v => v.project_id === pid).length

  const lastUpdate = (pid: string) => {
    const vers = state.versions.filter(v => v.project_id === pid)
    if (vers.length === 0) return '-'
    const latest = vers.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0]
    return new Date(latest.created_at).toLocaleDateString('zh-CN')
  }

  return (
    <div>
      <div className="mb-12 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          项目列表
        </h1>
        <button onClick={() => setShowCreate(true)} className={btnPrimary}>
          新建项目
        </button>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-6 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-[var(--shadow-lg)]">
            <h2 className="mb-6 text-lg font-semibold text-zinc-900">新建项目</h2>
            <div className="space-y-6">
              <div>
                <label className={label}>项目名称 *</label>
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="例如：某游戏本地化"
                  className={input}
                />
              </div>
              <div>
                <label className={label}>描述</label>
                <textarea
                  value={desc}
                  onChange={e => setDesc(e.target.value)}
                  placeholder="项目简介"
                  rows={3}
                  className={input + ' resize-none'}
                />
              </div>
            </div>
            <div className="mt-8 flex justify-end gap-3">
              <button onClick={() => setShowCreate(false)} className={btnGhost}>
                取消
              </button>
              <button onClick={handleCreate} className={btnPrimary}>创建</button>
            </div>
          </div>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-6 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-[var(--shadow-lg)]">
            <p className="text-zinc-500">确定删除该项目及其所有版本、素材和报告吗？</p>
            <div className="mt-8 flex justify-end gap-3">
              <button onClick={() => setDeleteId(null)} className={btnGhost}>取消</button>
              <button onClick={() => handleDelete(deleteId)} className={btnDanger}>删除</button>
            </div>
          </div>
        </div>
      )}

      {state.projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-24 text-center shadow-[var(--shadow-card)]">
          <p className="text-zinc-500">暂无项目，点击「新建项目」开始</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {state.projects.map(p => (
            <div
              key={p.project_id}
              className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-md)]"
            >
              <Link to={`/project/${p.project_id}/versions`} className="block">
                <h3 className="font-semibold text-zinc-900">{p.project_name}</h3>
                {p.description && (
                  <p className="mt-2 text-sm text-zinc-500 line-clamp-2">{p.description}</p>
                )}
                <div className="mt-5 flex gap-5 text-xs text-zinc-400">
                  <span>版本数：{versionCount(p.project_id)}</span>
                  <span>最近更新：{lastUpdate(p.project_id)}</span>
                </div>
              </Link>
              <button
                onClick={e => { e.preventDefault(); setDeleteId(p.project_id) }}
                className="mt-4 text-xs text-zinc-400 transition-colors hover:text-red-600"
              >
                删除
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
