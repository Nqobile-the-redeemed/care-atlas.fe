import Image from 'next/image'

type CareAtlasLogoProps = {
  variant?: 'light' | 'dark'
  compact?: boolean
  className?: string
}

export function CareAtlasLogo({ variant = 'light', compact = false, className = '' }: CareAtlasLogoProps) {
  const isDark = variant === 'dark'
  const titleColor = isDark ? 'text-white' : 'text-slate-950'

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className='flex h-10 w-10 shrink-0 items-center justify-center'>
        <Image
          src='/images/logo/care-atlas-figma-logo.svg'
          alt={compact ? 'Care Atlas' : ''}
          aria-hidden={compact ? undefined : true}
          width={40}
          height={40}
          className='h-full w-full object-contain'
          unoptimized
        />
      </span>
      {!compact && (
        <span className={`text-xl font-medium tracking-[-0.03em] sm:text-2xl ${titleColor}`}>Care Atlas</span>
      )}
    </span>
  )
}
