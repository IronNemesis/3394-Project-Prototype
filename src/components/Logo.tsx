import { Waves } from 'lucide-react'

export default function Logo({ small }: { small?: boolean }) {
  return (
    <span className={`logo ${small ? 'sm' : ''}`} aria-hidden="true">
      <Waves size={small ? 16 : 19} strokeWidth={2.2} />
    </span>
  )
}

