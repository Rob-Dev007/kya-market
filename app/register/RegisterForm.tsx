'use client';

import Heading from "../components/Heading";
import Input from "../components/inputs/Input";
import { useState, useEffect } from "react";
import { FieldValues, SubmitHandler, useForm } from "react-hook-form";
import Button from "../components/button";
import Link from "next/link";
import { AiOutlineGoogle } from "react-icons/ai";
import { registerUser } from "@/features/users/actions";
import { toast } from "react-hot-toast";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { SafeUser } from "@/types";

interface RegisterFormProps{
    currentUser : SafeUser | null
}

const RegisterForm = ({ currentUser }: RegisterFormProps)=>{

    const [ isLoading, setIsLoading ] = useState(false);
    const { register, handleSubmit, formState: {errors} } = useForm<FieldValues>({
        defaultValues:{
            name: '',
            email: '',
            password: ''
        }
    });

    const router = useRouter();

    useEffect(()=>{
        if(currentUser){
            router.push('/login')
            router.refresh();
        }
    }, [currentUser, router])

    const onSubmit: SubmitHandler<FieldValues> = async (data)=>{
        setIsLoading(true);

        const result = await registerUser({
            name: data.name,
            email: data.email,
            password: data.password,
        });

        if (!result.ok) {
            setIsLoading(false);
            const firstFieldError = result.fieldErrors && Object.values(result.fieldErrors)[0]?.[0];
            return toast.error(firstFieldError ? `${result.error}: ${firstFieldError}` : result.error);
        }

        toast.success('Cuenta creada con éxito');

        const callback = await signIn('credentials', {
            email: data.email,
            password: data.password,
            redirect: false
        });
        setIsLoading(false);

        if (callback?.ok) {
            router.push('/cart');
            router.refresh();
            toast.success('Iniciando sesión');
        } else if (callback?.error) {
            toast.error(callback.error);
        }
    };

    if(currentUser){
        return <p className="text-center">Iniciando sesión...Redirigiendo</p>
    }

    return(
        <>
            <Heading title="Registrate y realiza compras online"/>
            <Button outline label="Registrate con tu cuenta Google" icon={ AiOutlineGoogle } onclick={()=>{ signIn('google') }}/>
            <hr className="bg-slate w-full h-px" />
            <Input 
                id="name"
                label="Nombres"
                type="text"
                disabled={ isLoading }
                register={ register }
                errors={ errors }
                required
            />
            <Input 
                id="email"
                label="Email"
                type="email"
                disabled={ isLoading }
                register={ register }
                errors={ errors }
                required
            />
            <Input 
                id="password"
                label="Password"
                type="password"
                disabled={ isLoading }
                register={ register }
                errors={ errors }
                required
            />
           
            <Button label={isLoading ? 'Cargando' : 'Registrate'} onclick={ handleSubmit(onSubmit) } disabled={ isLoading }/>
            <p className="text-sm">¿Ya tienes una cuenta? <Link className="font-bold" href='/login'>Inicia sesión</Link> </p>
        </>
    )
};

export default RegisterForm; 