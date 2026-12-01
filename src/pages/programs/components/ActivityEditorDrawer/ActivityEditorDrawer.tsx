import { useRef, useState } from 'react'
import SideDrawer from '@/components/SideDrawer/SideDrawer'
import { DrawerSlotsContext } from '../../../your-courses/components/ContentDrawer/DrawerSlots'
import AssessmentModal, { type AssessmentData } from '../../../your-courses/components/AssessmentModal/AssessmentModal'
import SituationalTestDrawerContent, {
  type SituationalTestData,
} from '../../../your-courses/components/SituationalTestDrawer/SituationalTestDrawer'
import '../../../your-courses/components/ContentDrawer/ContentDrawer.css'
import { ACTIVITY_LABEL, type ActivityStep, type ActivityType } from '../../programStore'

/** What the drawer is open on: a new activity of a type, or an existing step. */
export type ActivityTarget = { mode: 'new'; type: ActivityType } | { mode: 'edit'; step: ActivityStep }

interface Props {
  target: ActivityTarget | null
  onClose: () => void
  /** Create (no `stepId`) or update an activity. Returns the step's id. */
  onSave: (
    activity: { assessmentType: ActivityType; title: string; data: SituationalTestData | AssessmentData },
    stepId?: string,
  ) => string
}

/**
 * DES-374: the program builder's host for the existing assessment editors. The
 * course builder's ContentDrawer can't be reused (it is wired to the course), so
 * this is the same SideDrawer shell around the same two forms: the situational
 * test editor, and the assessment form for Exercise and Short Text.
 */
function ActivityEditorDrawer({ target, onClose, onSave }: Props) {
  // Keep the last target through the exit slide.
  const last = useRef<ActivityTarget | null>(target)
  if (target) last.current = target
  const rendered = last.current

  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null)
  const [footerSlot, setFooterSlot] = useState<HTMLElement | null>(null)
  // A new situational test is added after its brief (step 1), then updated on save.
  const createdId = useRef<string | undefined>(undefined)

  if (!rendered) return null

  const type = rendered.mode === 'edit' ? rendered.step.assessmentType : rendered.type
  const editing = rendered.mode === 'edit' ? rendered.step : null
  const situational = type === 'situational-test'
  const key = editing?.id ?? `new-${type}`

  return (
    <SideDrawer
      open={target !== null}
      onClose={onClose}
      belowPageHeader
      ariaLabel={`${editing ? 'Edit' : 'Add'} activity: ${ACTIVITY_LABEL[type]}`}
      className={`content-drawer ${situational ? 'situational-test-drawer-shell' : 'assessment-drawer-shell'}`}
      bodyClassName="content-drawer__body"
      header={<div ref={setHeaderSlot} className="content-drawer__header-slot" />}
      footer={situational ? <div ref={setFooterSlot} className="content-drawer__footer-slot" /> : undefined}
    >
      <DrawerSlotsContext.Provider value={{ header: headerSlot, footer: situational ? footerSlot : null }}>
        {situational ? (
          <SituationalTestDrawerContent
            key={key}
            initial={editing ? (editing.data as SituationalTestData) : null}
            onCreate={(title, brief, media) => {
              createdId.current = onSave({
                assessmentType: 'situational-test',
                title,
                data: { id: Date.now(), title, brief, questions: [], media },
              })
            }}
            onSave={(title, brief, questions, media) => {
              const prev = editing ? (editing.data as SituationalTestData) : null
              onSave(
                {
                  assessmentType: 'situational-test',
                  title,
                  data: { id: prev?.id ?? Date.now(), title, brief, questions, media },
                },
                editing?.id ?? createdId.current,
              )
              createdId.current = undefined
              onClose()
            }}
          />
        ) : (
          <AssessmentModal
            key={key}
            variant="drawer"
            type={type}
            initial={editing ? (editing.data as AssessmentData) : null}
            onClose={onClose}
            onAdd={(data) => {
              onSave({ assessmentType: type, title: data.question, data }, editing?.id)
              onClose()
            }}
          />
        )}
      </DrawerSlotsContext.Provider>
    </SideDrawer>
  )
}

export default ActivityEditorDrawer
