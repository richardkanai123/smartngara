import { CreateUserForm } from '@/components/auth/create-user-form'
import React from 'react'

const RegisterPage = () => {
    return (
        <div className='w-full mx-auto flex flex-col items-center justify-center h-screen bg-background text-foreground'>
            <CreateUserForm />
        </div>
    )
}

export default RegisterPage