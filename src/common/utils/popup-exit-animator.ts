/**
 * Hiệu ứng đóng dùng chung cho mọi popup, lớp nổi và menu của web.
 *
 * Các popup render có điều kiện (`{open && …}`) nên React gỡ khỏi DOM ngay khi đóng, không kịp chạy
 * hiệu ứng. Lớp này theo dõi DOM: khi một phần tử khớp `selector` bị gỡ, nó gắn lại một bản sao tĩnh
 * (không tương tác, ẩn với trình đọc màn hình) đúng vị trí cũ với class `is-leaving`, đợi hiệu ứng
 * đóng trong CSS chạy xong rồi gỡ bản sao. Không cần sửa từng popup.
 */
export class PopupExitAnimator {
  private static instance: PopupExitAnimator | null = null

  private readonly observer: MutationObserver
  /** Bản sao do chính lớp này gắn vào: bỏ qua khi chúng bị gỡ. */
  private readonly ghosts = new WeakSet<Node>()

  private readonly selector: string
  private readonly maxDurationMs: number

  private constructor(selector: string, maxDurationMs: number) {
    this.selector = selector
    this.maxDurationMs = maxDurationMs
    this.observer = new MutationObserver((records) => this.handle(records))
  }

  /** Cài một lần cho toàn ứng dụng (gọi lại không tạo thêm observer). */
  static install(selector: string, maxDurationMs = 400) {
    if (PopupExitAnimator.instance || typeof MutationObserver === 'undefined') return
    const animator = new PopupExitAnimator(selector, maxDurationMs)
    animator.observer.observe(document.body, { childList: true, subtree: true })
    PopupExitAnimator.instance = animator
  }

  private get motionDisabled() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  private handle(records: MutationRecord[]) {
    if (this.motionDisabled) return
    for (const record of records) {
      // Cha cũng đã bị gỡ (rời trang) thì không còn chỗ để chạy hiệu ứng.
      if (!record.target.isConnected) continue
      record.removedNodes.forEach((node) => {
        if (node instanceof HTMLElement && !this.ghosts.has(node) && node.matches(this.selector)) {
          this.animateOut(node, record)
        }
      })
    }
  }

  private animateOut(element: HTMLElement, record: MutationRecord) {
    const ghost = element.cloneNode(true) as HTMLElement
    this.ghosts.add(ghost)
    ghost.classList.add('is-leaving')
    ghost.setAttribute('aria-hidden', 'true')
    ghost.inert = true
    ghost.removeAttribute('id')
    ghost.querySelectorAll('[id]').forEach((child) => child.removeAttribute('id'))
    // Lớp nổi định vị bằng style inline nên bản sao giữ nguyên chỗ hiển thị.
    const next = record.nextSibling?.parentNode === record.target ? record.nextSibling : null
    record.target.insertBefore(ghost, next)

    let removed = false
    const remove = () => {
      if (removed) return
      removed = true
      ghost.remove()
    }
    const animations = ghost.getAnimations({ subtree: true })
    if (animations.length === 0) {
      remove()
      return
    }
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(remove)
    window.setTimeout(remove, this.maxDurationMs)
  }
}
