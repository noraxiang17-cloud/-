import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { StoreProvider } from './store'
import Layout from './Layout'
import ProjectList from './pages/ProjectList'
import VersionList from './pages/VersionList'
import MaterialImport from './pages/MaterialImport'
import MaterialList from './pages/MaterialList'
import Report from './pages/Report'

function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<ProjectList />} />
            <Route path="project/:projectId/versions" element={<VersionList />} />
            <Route path="project/:projectId/materials" element={<MaterialList />} />
            <Route path="project/:projectId/materials/import" element={<MaterialImport />} />
            <Route path="project/:projectId/report" element={<Report />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  )
}

export default App
