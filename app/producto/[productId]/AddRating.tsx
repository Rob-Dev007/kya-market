'use client';

import Heading from "@/app/components/Heading";
import Button from "@/app/components/button";
import Input from "@/app/components/inputs/Input";
import { Rating } from "@mui/material";
import { createReview } from "@/features/reviews/actions";
import { useState } from "react";
import { FieldValues, SubmitHandler, useForm } from "react-hook-form";
import { toast } from "react-hot-toast";

interface AddRatingProps{
    productId: string
}

/** Solo se renderiza si el servidor ya verificó que el usuario puede calificar. */
const AddRating = ({ productId }: AddRatingProps)=>{

    const [ isLoading, setIsLoading ] = useState(false);

    const { register, handleSubmit, setValue, reset, formState: { errors }} = useForm<FieldValues>({
        defaultValues:{
            comment: '',
            rating: 0
        }
    });

    const setCustomValue = <T extends keyof FieldValues>(id: T, value: FieldValues[T]) =>{
        setValue(id, value, {
            shouldTouch: true,
            shouldDirty: true,
            shouldValidate: true
        })
    }

    const onSubmit: SubmitHandler<FieldValues> = async(data)=>{
        setIsLoading(true);
        if(data.rating === 0){
            setIsLoading(false);
            return toast.error('No hay calificación seleccionada');
        }

        // El usuario sale de la sesión en el servidor; solo se envía lo que el usuario escribió.
        const result = await createReview({ productId, rating: data.rating, comment: data.comment });
        setIsLoading(false);

        if (result.ok) {
            toast.success('Calificación enviada con éxito');
            reset();
        } else {
            toast.error(result.error);
        }

    }

    return(
        <div className="flex flex-col gap-2 max-w-[500px]">
            <Heading title="Califica este producto" center/>
            <Rating onChange={(event, newValue)=>{
                setCustomValue('rating', newValue);
            }}/>
            <Input 
            id="comment"
            label="Comentarios"
            disabled={ isLoading }
            register={ register }
            errors={ errors }
            required
            />
            <Button label={`${isLoading ? 'Cargando' : 'Calificar'}`} onclick={ handleSubmit(onSubmit) } />
        </div>
    )

}

export default AddRating;