import type { Expedition } from './expedition.ts'
import { feedbackText } from './feedback.ts'
import { build } from './playtest.ts'
import { practice } from './session.ts'
import { icon } from './ui.ts'
import './runDetails.css'

export function showFeedback(run: Expedition) {
  const dialog = document.createElement('dialog')
  dialog.className = 'run-details feedback'
  dialog.setAttribute('aria-labelledby', 'feedback-heading')
  dialog.innerHTML = `<h2 id="feedback-heading">Export feedback</h2>
    <p>Nothing is sent. Copy or download the text below to share it yourself.</p>
    <label for="feedback-note">Comment (optional)</label>
    <textarea id="feedback-note" rows="3" maxlength="1000" autocomplete="off" placeholder="Leave out personal details."></textarea>
    <strong>Preview</strong>
    <pre tabindex="0"></pre>
    <div role="status"></div>
    <footer><button data-cancel autofocus>Cancel</button>
      <button data-download>${icon('download')} Download</button>
      <button data-copy>Copy</button></footer>`
  const input = dialog.querySelector('textarea')!
  const preview = dialog.querySelector('pre')!
  const status = dialog.querySelector<HTMLElement>('[role=status]')!
  function update() {
    preview.textContent = feedbackText(run, build, !!practice, input.value)
    status.textContent = ''
  }
  input.oninput = update
  update()

  const copy = dialog.querySelector<HTMLButtonElement>('[data-copy]')!
  copy.onclick = async () => {
    const text = preview.textContent
    copy.disabled = true
    try {
      await navigator.clipboard.writeText(text)
      if (text === preview.textContent) {
        status.textContent = 'Copied to clipboard.'
      }
    } catch {
      status.textContent = 'Couldn’t copy. Download the file or select the preview to copy manually.'
    } finally {
      copy.disabled = false
    }
  }
  dialog.querySelector<HTMLButtonElement>('[data-download]')!.onclick = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([preview.textContent], { type: 'text/plain;charset=utf-8' }))
    link.download = 'reefkeeper-feedback.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  dialog.querySelector<HTMLButtonElement>('[data-cancel]')!.onclick = () => dialog.close()
  dialog.onkeydown = event => event.stopPropagation()
  dialog.onclose = () => dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
}
