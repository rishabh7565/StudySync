/**
 * Binary Max-Heap Priority Queue implementation.
 *
 * Used by the StudySync Smart Scheduler to always extract the
 * highest-priority study task in O(log n) time.
 *
 * Default comparator treats items as objects with numeric `priority`
 * where larger values come out first.
 */
export class PriorityQueue {
  constructor(compareFn = (a, b) => a.priority - b.priority) {
    this.heap = [];
    this.compare = compareFn;
  }

  size() {
    return this.heap.length;
  }

  isEmpty() {
    return this.heap.length === 0;
  }

  peek() {
    return this.heap.length > 0 ? this.heap[0] : null;
  }

  push(item) {
    this.heap.push(item);
    this._siftUp(this.heap.length - 1);
  }

  pop() {
    if (this.heap.length === 0) return null;
    if (this.heap.length === 1) return this.heap.pop();

    const top = this.heap[0];
    this.heap[0] = this.heap.pop();
    this._siftDown(0);
    return top;
  }

  toArray() {
    return [...this.heap];
  }

  _parentIndex(i) {
    return Math.floor((i - 1) / 2);
  }

  _leftChildIndex(i) {
    return 2 * i + 1;
  }

  _rightChildIndex(i) {
    return 2 * i + 2;
  }

  _swap(i, j) {
    const temp = this.heap[i];
    this.heap[i] = this.heap[j];
    this.heap[j] = temp;
  }

  _siftUp(index) {
    let current = index;
    while (current > 0) {
      const parent = this._parentIndex(current);
      if (this.compare(this.heap[current], this.heap[parent]) > 0) {
        this._swap(current, parent);
        current = parent;
      } else {
        break;
      }
    }
  }

  _siftDown(index) {
    let current = index;
    const length = this.heap.length;

    while (true) {
      const left = this._leftChildIndex(current);
      const right = this._rightChildIndex(current);
      let highest = current;

      if (left < length && this.compare(this.heap[left], this.heap[highest]) > 0) {
        highest = left;
      }
      if (right < length && this.compare(this.heap[right], this.heap[highest]) > 0) {
        highest = right;
      }

      if (highest !== current) {
        this._swap(current, highest);
        current = highest;
      } else {
        break;
      }
    }
  }
}
