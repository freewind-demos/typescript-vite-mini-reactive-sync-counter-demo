# 同步响应式计数器（迷你实现）

## 简介

用几十行 TypeScript 写一个「改数据 → 自动更新界面」的最小例子：一个可订阅的信号 `createSignal`，每次 `set` 都**同步**通知订阅者。页面上有计数器和「订阅回调执行次数」，用来观察「一次点击里连续两次 `set`」时，视图逻辑会跑几次。

## 快速开始

### 环境要求

Node.js 能跑 npm 即可。

### 运行

```bash
cd typescript-vite-mini-reactive-sync-counter-demo
npm install
npm run dev
```

浏览器打开终端里提示的本地地址，点击 **+1** 或 **同一事件里连续 set 两次**。

### 构建

```bash
npm run build
```

## 概念讲解

### 第一部分：信号与订阅

核心就是一个值 + 一组回调：`set` 时更新值，然后立刻对每个回调 `fn()` 执行一次。

```ts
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
      fn(); // 立即跑一次，让界面与初始值一致
      return () => {
        subs.delete(fn);
      };
    },
  };
}
```

含义很直白：数据变了，所有关心这份数据的地方马上得到通知。这就是「联动」的最小模型。

### 第二部分：和第二个 Demo 的对比

同一个按钮「同一事件里连续 set 两次」在本 Demo 里会让 **订阅回调执行次数 +2**，因为两次 `set` 各触发一轮 `forEach`。另一个 Demo 用 `queueMicrotask` 把同一轮里的多次 `set` 合并成一次通知，那里次数只会 +1。对比两个页面就清楚「同步」和「微任务批量」的差别。

## 完整示例

可运行代码在仓库 `src/main.ts` 里，结构是：

1. 插入简单 HTML（数字、按钮、说明）。
2. `createSignal(0)` 得到 `count`。
3. `count.subscribe(() => { ... 写 DOM ... })` 建立联动。
4. 按钮里调用 `count.set((c) => c + 1)`。

没有虚拟 DOM、没有调度器，只有「值 + 订阅列表 + 同步广播」。

## 注意事项

若你在 `subscribe` 里再次 `set` 同一个信号，可能形成递归或重复通知；真实框架会做更多约束。本 Demo 只演示最短的因果链。

## 完整讲解（中文）

这个 Demo 想说明的事情只有一件：**「响应式」可以简单到——数据存一个变量，谁要看这份数据就注册一个函数，数据一改就把这些函数挨个调一遍。** 不需要 `requestAnimationFrame`，也不需要 `setTimeout`。

页面上「订阅回调执行次数」不是浏览器魔法，就是我们在 `subscribe` 里每执行一次回调就让计数器加一。你点一次「+1」，数字加一，次数也加一，说明**一次 `set` 对应一次完整的订阅执行**。

再点「同一事件里连续 set 两次」：在一次点击的处理函数里，我们连续调了两次 `count.set`，每次 `set` 都会改内存里的值，并且**立刻**对 `subs` 里所有函数执行一遍。所以你会看到计数最终 +2，而「订阅回调执行次数」也是 **+2**。这说明在**同步模型**里，没有「把两次更新合成一次」这一说——除非你像另一个 Demo 那样，故意把「通知」推迟到微任务里。

和 React 相比，这里没有组件树、没有 diff，但「状态驱动界面」的抽象是相通的：界面不是自己去轮询状态，而是状态变了**推**你一把。同步版本的代价是：一次事件里如果 `set` 很多次，你的更新函数也会跑很多次；若里面操作 DOM 很重，就可能需要批量策略——那就是下一个 Demo 用 `queueMicrotask` 做的事情。

把本仓库和 `typescript-vite-mini-reactive-microtask-batch-counter-demo` 对照阅读，你会对「最小联动」和「批量刷新」有一个很具体的手感。
