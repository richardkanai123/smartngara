import Image from 'next/image'
import Link from 'next/link'
import { ModeToggle } from '../theme-toggle'

const Header = () => {
    return (
        <header className="w-full h-16 bg-background text-foreground px-4 py-2 flex items-center justify-between align-middle">
            <div className="w-full h-full flex items-center justify-between">
                <Link href="/">
                    <Image src="/rounded.png" alt="logo" width={30} height={30} />
                </Link>
            </div>



            <div className="w-full h-full flex items-center justify-end">
                <ModeToggle />
            </div>
        </header>



    )
}

export default Header