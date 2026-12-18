/**
 * Ask a yes/no question in the page itself. The browser's confirm() is blocked
 * in some places the app runs (such as an embedded frame), so this is used instead.
 */
export function ask(message: string, yes = 'Yes', no = 'Cancel'): Promise<boolean> {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = 'ask';
    const p = document.createElement('p');
    p.textContent = message;
    const row = document.createElement('div');
    row.className = 'row';
    const b1 = document.createElement('button');
    b1.type = 'button';
    b1.textContent = yes;
    const b2 = document.createElement('button');
    b2.type = 'button';
    b2.className = 'ghost';
    b2.textContent = no;
    row.append(b1, b2);
    d.append(p, row);
    const done = (v: boolean) => {
      d.close();
      d.remove();
      resolve(v);
    };
    b1.onclick = () => done(true);
    b2.onclick = () => done(false);
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      done(false);
    });
    document.body.append(d);
    d.showModal();
    b2.focus();
  });
}

/** True when the app runs inside another page's frame, where downloads are blocked. */
export const framed = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();
