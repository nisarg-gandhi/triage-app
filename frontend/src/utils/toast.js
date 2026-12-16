/**
 * Show a notification in the corner. Toast.jsx listens for this event.
 * @param {string} message
 * @param {'error'|'info'|'success'} type
 */
export function showToast(message, type) {
  window.dispatchEvent(new CustomEvent('toast:show', { detail: { message, type } }));
}
