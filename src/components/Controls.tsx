import {
  useId,
  useState,
  useRef,
  useLayoutEffect,
  type ReactNode,
  type KeyboardEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import './Controls.css'

type Option = { value: string; label: string; disabled?: boolean }
type Props = {
  label: string
  options: Option[]
  value: string
  onChange: (next: string) => void
  name?: string
  icon?: ReactNode
}
export function Choice({ label, options, value, onChange, name, icon }: Props) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [active, activate] = useState(-1)
  const search = useRef({ prefix: '', time: 0 })
  const selected = options.findIndex((o) => o.value === value)
  const open = active >= 0
  const [host, setHost] = useState<HTMLElement>(document.body)
  function findHost() {
    setHost(trigger.current?.closest('dialog') ?? document.body)
  }
  function close() {
    activate(-1)
    search.current = { prefix: '', time: 0 }
  }
  function choose(i: number) {
    if (!options[i] || options[i].disabled) return
    close()
    trigger.current?.focus({ preventScroll: true })
    onChange(options[i].value)
  }
  useLayoutEffect(() => {
    if (!open) return
    const button = trigger.current!,
      menu = list.current!
    const position = () => {
      const rect = button.getBoundingClientRect()
      const bound =
        host === document.body
          ? { top: 0, left: 0, right: innerWidth, bottom: innerHeight }
          : host.getBoundingClientRect()
      const top = Math.max(0, bound.top) + 8,
        bottom = Math.min(innerHeight, bound.bottom) - 8
      const width = Math.min(
        Math.max(rect.width, 145),
        bound.right - bound.left - 16,
      )
      const below = bottom - rect.bottom - 5,
        above = rect.top - top - 5
      const flip = below < 220 && above > below
      menu.style.width = width + 'px'
      menu.style.maxHeight =
        Math.min(320, Math.max(70, flip ? above : below)) + 'px'
      menu.style.left =
        Math.max(bound.left + 8, Math.min(rect.left, bound.right - width - 8)) +
        'px'
      menu.style.top =
        (flip ? rect.top - menu.offsetHeight - 5 : rect.bottom + 5) + 'px'
    }
    const outside = (e: Event) => {
      const t = e.target as Node
      if (!button.contains(t) && !menu.contains(t)) close()
    }
    position()
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside, true)
    return () => {
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside, true)
    }
  }, [open, host])
  useLayoutEffect(() => {
    if (open)
      list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])
  function toggle() {
    findHost()
    activate(
      open
        ? -1
        : selected >= 0
          ? selected
          : options.findIndex((o) => !o.disabled),
    )
  }
  function key(e: KeyboardEvent<HTMLButtonElement>) {
    findHost()
    if (e.key === 'Tab') {
      close()
      return
    }
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      e.stopPropagation()
      close()
      return
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (open) choose(active)
      else toggle()
      return
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
      e.preventDefault()
      const step = e.key === 'ArrowUp' || e.key === 'End' ? -1 : 1
      let index =
        e.key === 'Home'
          ? -1
          : e.key === 'End'
            ? options.length
            : open
              ? active
              : selected
      do {
        index += step
      } while (options[index]?.disabled)
      if (options[index]) activate(index)
      else if (!open) toggle()
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      const time = Date.now()
      const prefix =
        (time - search.current.time < 800 ? search.current.prefix : '') +
        e.key.toLowerCase()
      search.current = { time, prefix }
      const index = options.findIndex(
        (o) => !o.disabled && o.label.toLowerCase().startsWith(prefix),
      )
      if (index >= 0) activate(index)
    }
  }
  return (
    <div className="choice">
      {name && <input type="hidden" name={name} value={value} />}
      <button
        type="button"
        ref={trigger}
        className="choice-trigger"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? id + '-' + active : undefined}
        onClick={toggle}
        onKeyDown={key}
      >
        {icon}
        <span>{options[selected]?.label ?? label}</span>
        <ChevronDown size={16} />
      </button>
      {open &&
        createPortal(
          <div
            id={id}
            ref={list}
            className="choice-menu"
            role="listbox"
            aria-label={label}
          >
            {options.map((o, i) => (
              <div
                key={o.value}
                id={id + '-' + i}
                role="option"
                aria-selected={selected === i}
                aria-disabled={o.disabled}
                data-active={active === i}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
              >
                {o.label}
                {selected === i && <Check size={16} />}
              </div>
            ))}
          </div>,
          host,
        )}
    </div>
  )
}

export function SearchField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (text: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="search-field">
      <Search size={18} />
      <input
        ref={input}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        placeholder={label}
      />
      {value && (
        <button
          className="clear-search"
          type="button"
          aria-label="Clear search"
          onClick={() => {
            onChange('')
            input.current?.focus()
          }}
        >
          <X size={16} />
        </button>
      )}
    </div>
  )
}
