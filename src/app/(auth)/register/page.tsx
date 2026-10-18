import { CreateUserForm } from '@/components/auth/create-user-form'

const RegisterPage = () => {
    return (
        <div className="mx-auto flex w-full max-w-4xl items-center justify-center overflow-x-hidden px-4 py-6 sm:py-10">
            <CreateUserForm />
        </div>
    )
}

export default RegisterPage