'use client'

import { toast } from 'sonner'

type InAppToastParams = {
  workflowName: string
  message: string
}

export function showInAppToast({ workflowName, message }: InAppToastParams) {
  toast.custom(
    (id) => (
      <section className="spexs-in-app-toast" aria-label="In-app workflow notification">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '1rem',
            alignItems: 'flex-start',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <p className="spexs-in-app-toast-eyebrow">In-app notification</p>
            <h3 className="spexs-in-app-toast-title">{workflowName}</h3>
          </div>

          <button
            type="button"
            onClick={() => toast.dismiss(id)}
            className="spexs-in-app-toast-close"
            aria-label="Dismiss in-app notification"
          >
            ×
          </button>
        </div>

        <p className="spexs-in-app-toast-message">{message}</p>
      </section>
    ),
    {
      toasterId: 'in-app',
      duration: 6000,
      unstyled: true,
    },
  )
}
