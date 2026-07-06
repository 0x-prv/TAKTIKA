import Link from "next/link"

type PrimaryButtonProps = {
  children: React.ReactNode
  onClick?: () => void
  href?: string
  disabled?: boolean
  className?: string
  type?: "button" | "submit"
}

/**
 * Canonical primary button, based on Homepage Hero's CTA
 * ("View Match →"). Replaces 5 different hand-rolled button
 * implementations that had inconsistent radius and hover behavior
 * (Hero, MatchReplay, Auth page, WalletBadge, Not-Found).
 */
export default function PrimaryButton({
  children,
  onClick,
  href,
  disabled = false,
  className = "",
  type = "button",
}: PrimaryButtonProps) {
  const classes = `rounded-xl px-6 py-4 text-sm font-bold text-black transition ${
    disabled
      ? "bg-zinc-700 text-zinc-400 cursor-not-allowed"
      : "bg-amber-500 hover:scale-105 hover:bg-amber-400"
  } ${className}`

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    )
  }

  return (
    <button type={type} onClick={onClick} disabled={disabled} className={classes}>
      {children}
    </button>
  )
}