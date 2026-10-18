import type { ReactNode } from "react"
import Image from "next/image"

export const AuthSplit = ({
    children,
    description,
}: {
    children: ReactNode
    description: string
}) => {
    return (
        <div className="w-full max-w-4xl">
            <div
                className="grid overflow-hidden bg-card text-card-foreground ring-1 ring-foreground/10 md:grid-cols-[17.5rem_minmax(0,1fr)]"
            >
                <aside
                    className="relative isolate min-w-0 overflow-hidden bg-[color-mix(in_oklch,var(--primary)_12%,var(--muted))] px-5 py-6 sm:px-6 md:flex md:min-h-[28rem] md:flex-col md:justify-between md:py-8"
                >

                    <div className="relative z-10 md:hidden">
                        <Image
                            src="/logo.png"
                            alt="Smart Ngara"
                            width={200}
                            height={80}
                            className="h-12 w-auto max-w-full object-contain object-left"
                            priority
                        />
                    </div>
                    <div className="relative z-10 hidden flex-1 items-center justify-center py-2 md:flex">
                        <Image
                            src="/logo.png"
                            alt="Smart Ngara"
                            width={240}
                            height={240}
                            className="h-auto w-full max-w-[12.5rem] object-contain"
                            priority
                        />
                    </div>
                    <div className="relative z-10 mt-4 min-w-0 md:mt-0">
                        <h2 className="font-heading text-2xl tracking-tight text-foreground">Welcome</h2>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
                    </div>
                </aside>
                <div className="min-w-0 px-5 py-6 sm:px-8 md:px-10 md:py-10">{children}</div>
            </div>
        </div>
    )
}
