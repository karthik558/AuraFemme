import { useLayoutEffect, useRef, type ReactNode } from 'react'

export function Sidebar({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const sidebar = ref.current!
    // Tall sidebars pin once the last control is visible, without a nested scrollbar.
    const observer = new ResizeObserver(([entry]) => {
      sidebar.style.setProperty('--sidebar-height', entry.contentRect.height + 'px')
    })
    observer.observe(sidebar)
    return () => observer.disconnect()
  }, [])

  return (
    <aside ref={ref} className={'sidebar ' + className}>
      {children}
    </aside>
  )
}
