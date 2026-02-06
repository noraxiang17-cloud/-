import React, { createContext, useContext, useReducer, useEffect } from 'react'
import type { ReactNode } from 'react'
import type { Project, Version, Material, Report } from './types'

interface AppState {
  projects: Project[]
  versions: Version[]
  materials: Material[]
  reports: Report[]
}

type Action =
  | { type: 'SET_PROJECTS'; payload: Project[] }
  | { type: 'ADD_PROJECT'; payload: Project }
  | { type: 'DELETE_PROJECT'; payload: string }
  | { type: 'SET_VERSIONS'; payload: Version[] }
  | { type: 'ADD_VERSION'; payload: Version }
  | { type: 'DELETE_VERSION'; payload: string }
  | { type: 'SET_MATERIALS'; payload: Material[] }
  | { type: 'ADD_MATERIAL'; payload: Material }
  | { type: 'UPDATE_MATERIAL'; payload: Material }
  | { type: 'DELETE_MATERIAL'; payload: string }
  | { type: 'DELETE_MATERIALS_BY_VERSION'; payload: string }
  | { type: 'SET_REPORTS'; payload: Report[] }
  | { type: 'ADD_REPORT'; payload: Report }
  | { type: 'DELETE_REPORTS_BY_VERSION'; payload: string }

const STORAGE_KEY = 'insight-forge-data'

const initialState: AppState = {
  projects: [],
  versions: [],
  materials: [],
  reports: []
}

function loadState(): AppState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      return { ...initialState, ...JSON.parse(saved) }
    }
  } catch (_) {}
  return initialState
}

function saveState(state: AppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (_) {}
}

function reducer(state: AppState, action: Action): AppState {
  let next: AppState
  switch (action.type) {
    case 'SET_PROJECTS':
      next = { ...state, projects: action.payload }
      break
    case 'ADD_PROJECT':
      next = { ...state, projects: [...state.projects, action.payload] }
      break
    case 'DELETE_PROJECT':
      next = {
        ...state,
        projects: state.projects.filter(p => p.project_id !== action.payload),
        versions: state.versions.filter(v => v.project_id !== action.payload),
        materials: state.materials.filter(m => {
          const v = state.versions.find(x => x.version_id === m.version_id)
          return !v || v.project_id !== action.payload
        }),
        reports: state.reports.filter(r => {
          const v = state.versions.find(x => x.version_id === r.version_id)
          return !v || v.project_id !== action.payload
        })
      }
      break
    case 'SET_VERSIONS':
      next = { ...state, versions: action.payload }
      break
    case 'ADD_VERSION':
      next = { ...state, versions: [...state.versions, action.payload] }
      break
    case 'DELETE_VERSION':
      next = {
        ...state,
        versions: state.versions.filter(v => v.version_id !== action.payload),
        materials: state.materials.filter(m => m.version_id !== action.payload),
        reports: state.reports.filter(r => r.version_id !== action.payload)
      }
      break
    case 'SET_MATERIALS':
      next = { ...state, materials: action.payload }
      break
    case 'ADD_MATERIAL':
      next = { ...state, materials: [...state.materials, action.payload] }
      break
    case 'UPDATE_MATERIAL':
      next = {
        ...state,
        materials: state.materials.map(m => m.material_id === action.payload.material_id ? action.payload : m)
      }
      break
    case 'DELETE_MATERIAL':
      next = { ...state, materials: state.materials.filter(m => m.material_id !== action.payload) }
      break
    case 'DELETE_MATERIALS_BY_VERSION':
      next = { ...state, materials: state.materials.filter(m => m.version_id !== action.payload) }
      break
    case 'SET_REPORTS':
      next = { ...state, reports: action.payload }
      break
    case 'ADD_REPORT':
      next = { ...state, reports: [...state.reports, action.payload] }
      break
    case 'DELETE_REPORTS_BY_VERSION':
      next = { ...state, reports: state.reports.filter(r => r.version_id !== action.payload) }
      break
    default:
      return state
  }
  saveState(next)
  return next
}

const StoreContext = createContext<{ state: AppState; dispatch: React.Dispatch<Action> } | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState, loadState)
  useEffect(() => saveState(state), [state])
  return <StoreContext.Provider value={{ state, dispatch }}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}
