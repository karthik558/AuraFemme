// Native dialog semantics keep keyboard focus above an already-open editor.
export function confirmAction(
  message: string,
  action: string,
): Promise<boolean> {
  const dialog = document.createElement('dialog')
  dialog.className = 'action-dialog'
  dialog.setAttribute('aria-label', action)
  const description = document.createElement('p')
  description.textContent = message
  const buttons = document.createElement('div')
  buttons.className = 'actions'
  const cancel = document.createElement('button')
  cancel.className = 'btn btn-outline'
  cancel.textContent = 'Cancel'
  cancel.onclick = () => dialog.close()
  const accept = document.createElement('button')
  accept.className = 'btn btn-primary'
  accept.textContent = action
  accept.onclick = () => dialog.close('accepted')
  buttons.append(cancel, accept)
  dialog.append(description, buttons)
  document.body.append(dialog)
  return new Promise((resolve) => {
    dialog.onclose = () => {
      dialog.remove()
      resolve(dialog.returnValue === 'accepted')
    }
    dialog.showModal()
  })
}
