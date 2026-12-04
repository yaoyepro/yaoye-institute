function openLinkedMethod() {
  if (!/^#method-\d+$/.test(location.hash)) return;
  const method = document.getElementById(location.hash.slice(1));
  if (method instanceof HTMLDetailsElement) method.open = true;
}
openLinkedMethod();
window.addEventListener('hashchange', openLinkedMethod);

document.addEventListener('click', async event => {
  const button = event.target.closest('button[data-copy-pattern]');
  if (!button) return;
  const text = button.dataset.copyText;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = '已复制';
  } catch {
    const field = button.parentElement.querySelector('textarea') || document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    field.setAttribute('aria-label', '可复制的完整配方');
    button.after(field);
    field.select();
    if (document.execCommand('copy')) {
      field.remove();
      button.focus({ preventScroll: true });
      button.textContent = '已复制';
    } else {
      button.textContent = '已选中，请复制';
    }
  }
  setTimeout(() => { button.textContent = '复制配方'; }, 2200);
});