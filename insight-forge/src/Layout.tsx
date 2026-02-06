import { Link, Outlet, useMatch } from 'react-router-dom'

export default function Layout() {
  const match = useMatch('/project/:projectId/*')
  const projectId = match?.params?.projectId
  const inProject = !!projectId

  const navLink =
    'text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-900 rounded-md px-3 py-2'

  return (
    <div className="min-h-screen bg-zinc-50/80">
      <header className="sticky top-0 z-40 border-b border-zinc-200/90 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90 shadow-[var(--shadow-sm)]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-8">
          <Link
            to="/"
            className="text-xl font-semibold tracking-tight text-zinc-900"
          >
            InsightForge
          </Link>
          <nav className="flex items-center gap-1">
            <Link to="/" className={navLink}>
              项目
            </Link>
            {inProject && (
              <>
                <Link
                  to={`/project/${projectId}/versions`}
                  className={navLink}
                >
                  版本
                </Link>
                <Link
                  to={`/project/${projectId}/materials`}
                  className={navLink}
                >
                  素材
                </Link>
                <Link
                  to={`/project/${projectId}/report`}
                  className={navLink}
                >
                  报告
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-8 py-12">
        <Outlet />
      </main>
    </div>
  )
}
