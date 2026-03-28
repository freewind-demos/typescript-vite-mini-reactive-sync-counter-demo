import './style.css';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app missing');

app.innerHTML = `
  <h1>同步响应式计数器</h1>
  <p class="value" id="value">0</p>
  <p class="meta">订阅回调执行次数：<span id="runs">0</span></p>
  <div class="actions">
    <button type="button" id="btn-one">+1</button>
    <button type="button" id="btn-double">同一事件里连续 set 两次（+2）</button>
  </div>
  <p class="hint">每次 <code>set</code> 都会立刻通知所有订阅者；连续两次 <code>set</code> 会让订阅回调执行两次。</p>
`;

const elValue = document.querySelector<HTMLElement>('#value')!;
const elRuns = document.querySelector<HTMLElement>('#runs')!;

/** 最小「信号」：改值时同步调用所有订阅者 */
function createSignal<T>(initial: T) {
  let value = initial;
  const subs = new Set<() => void>();

  return {
    get: (): T => value,
    set: (next: T | ((prev: T) => T)): void => {
      const v =
        typeof next === 'function' ? (next as (prev: T) => T)(value) : next;
      if (Object.is(v, value)) return;
      value = v as T;
      subs.forEach((fn) => {
        fn();
      });
    },
    subscribe: (fn: () => void): (() => void) => {
      subs.add(fn);
      fn();
      return () => {
        subs.delete(fn);
      };
    },
  };
}

const count = createSignal(0);
let subscribeRunCount = 0;

count.subscribe(() => {
  subscribeRunCount += 1;
  elRuns.textContent = String(subscribeRunCount);
  elValue.textContent = String(count.get());
});

document.querySelector('#btn-one')!.addEventListener('click', () => {
  count.set((c) => c + 1);
});

document.querySelector('#btn-double')!.addEventListener('click', () => {
  count.set((c) => c + 1);
  count.set((c) => c + 1);
});
