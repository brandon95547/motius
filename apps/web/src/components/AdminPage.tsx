import * as React from 'react'
import { lazyExport } from '@/ui/OnDemand'
import { SegmentedControl } from '@/ui/Controls'

const LessonSettingsPanel = lazyExport(
  () => import('@/features/areas/LessonSettingsPanel'),
  'LessonSettingsPanel',
)
const VoicesPanel = lazyExport(() => import('@/features/voices/VoicesPanel'), 'VoicesPanel')

const TABS = [
  { value: 'lessons', label: 'Lesson settings' },
  { value: 'voices', label: 'Voices' },
] as const
type Tab = (typeof TABS)[number]['value']

/**
 * The admin's page, from Admin in the account menu: how each lesson opens,
 * and every recording the app plays. Only an admin is shown it, and the server
 * takes a change from an admin only.
 */
export function AdminPage() {
  const [tab, setTab] = React.useState<Tab>('lessons')
  return (
    <main className="dashboard" aria-label="Admin">
      <div className="dashboard__inner admin-page">
        <header className="admin-page__header">
          <h1 className="admin-page__title">Admin</h1>
          <SegmentedControl<Tab> label="Admin" value={tab} options={TABS} onChange={setTab} />
        </header>
        <React.Suspense fallback={null}>
          {tab === 'lessons' ? <LessonSettingsPanel /> : <VoicesPanel />}
        </React.Suspense>
      </div>
    </main>
  )
}
