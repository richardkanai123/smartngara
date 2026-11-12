'use client'
import Image from 'next/image'
import Link from 'next/link'
import { ModeToggle } from '../theme-toggle'
import LogoutBtn from '../auth/logout-btn'
import { usePathname } from 'next/navigation'

const Header = () => {

    // get current path
    const pathname = usePathname()

    if (pathname?.startsWith('/admin')) {
        return null
    }

    return (
        <header className="w-full h-16 bg-background text-foreground px-4 py-2 flex items-center justify-between align-middle">
            <div className="w-full h-full flex items-center justify-between">
                <Link href="/">
                    <Image src="/rounded.png" alt="logo" width={30} height={30} />
                </Link>
            </div>
            <div className="w-fit px-2 h-full flex  gap-2 items-center justify-end">
                <LogoutBtn />
                <ModeToggle />
            </div>
        </header>



    )
}

export default Header