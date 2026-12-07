// useSwipeSelect.ts
import { ref } from 'vue';

export function useSwipeSelect(instance : any, selectorStr : string, onSelectDone : (start : number, end : number) => void) {
  // 1. 定义必须的响应式状态（报错就是这里没定义或没返回）
  const selecting = ref(false);
  const selStart = ref(-1);
  const selEnd = ref(-1);
  let itemRects : UniBoundingClientRect[] = [];

  // 2. 测量坐标
  const measure = () => {
    const proxy = instance?.proxy;
    if (proxy == null) return;
    uni
      .createSelectorQuery()
      .in(proxy)
      .selectAll(selectorStr)
      .boundingClientRect((rects : UniBoundingClientRect[]) => {
        itemRects = rects;
      })
      .exec();
  };

  // 3. 命中测试
  const hitTest = (x : number, y : number) : number => {
    if (!itemRects || itemRects.length === 0) return -1;
    for (let i = 0; i < itemRects.length; i++) {
      const r = itemRects[i];
      if (x >= r.left && x <= r.right && y >= r.top - 10 && y <= r.bottom + 10) {
        return i;
      }
    }
    return -1;
  };

  // 4. 暴露给外部的方法
  const isSelected = (idx : number) : boolean => {
    if (!selecting.value) return false;
    const s = Math.min(selStart.value, selEnd.value);
    const e = Math.max(selStart.value, selEnd.value);
    return idx >= s && idx <= e;
  };

  const handleLongPress = (idx : number) => {
    selecting.value = true;
    selStart.value = idx;
    selEnd.value = idx;
  };

  const onTouchStart = () => {
    measure();
  };

  const onTouchMove = (e : TouchEvent) => {
    if (!selecting.value) return;
    if (e.preventDefault) e.preventDefault();

    let clientX = 0,
      clientY = 0;
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if (e.changedTouches && e.changedTouches.length > 0) {
      clientX = e.changedTouches[0].clientX;
      clientY = e.changedTouches[0].clientY;
    } else {
      return;
    }

    const idx = hitTest(clientX, clientY);
    if (idx >= 0) {
      selEnd.value = idx;
    }
  };

  // 松手时直接触发外部回调，把 start 和 end 传出去
  const onTouchEnd = () => {
    if (!selecting.value) return;
    const s = Math.min(selStart.value, selEnd.value);
    const e = Math.max(selStart.value, selEnd.value);
    if (s >= 0) {
      onSelectDone(s, e);
    }
  };

  const onTouchCancel = () => {
    if (selecting.value) clearSelection();
  };

  const clearSelection = () => {
    selecting.value = false;
    selStart.value = -1;
    selEnd.value = -1;
  };

  // 5. 将所有状态和方法 return 出去
  return {
    selecting,
    isSelected,
    handleLongPress,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onTouchCancel,
    clearSelection
  };
}