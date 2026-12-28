'use client';

import Heading from "@/app/components/Heading";
import Button from "@/app/components/button";
import CategoryInput from "@/app/components/inputs/CategoryInput";
import Input from "@/app/components/inputs/Input";
import SelectColor from "@/app/components/inputs/SelectColor";
import TextArea from "@/app/components/inputs/TextArea";
import { categories } from "@/utils/Categories";
import { colors } from "@/utils/Colors";
import React from "react";
import { useState, useEffect, useCallback } from "react";
import { FieldValues, SubmitHandler, useForm } from "react-hook-form";
import { toast } from "react-hot-toast";
import { createProduct } from "@/features/catalog/actions";

export type ImageType = {
    color: string,
    colorCode: string,
    image: File | null
}

/** Color elegido en el formulario: imagen por subir y stock inicial. */
export type VariantDraft = ImageType & { stock: number }

type UploadedVariant = {
    color: string,
    colorCode: string,
    image: string,
    stock: number
}

async function uploadImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch('/api/upload', { method: "POST", body: formData });
    const body: { url?: string; error?: string } = await res.json().catch(() => ({}));

    if(!res.ok || !body.url){
        throw new Error(body.error ?? 'No se pudo guardar la imagen en el servidor');
    }
    return body.url;
}

const AddProductsForm = ()=>{

    const [ isLoading, setIsLoading ] = useState(false);
    const [ images, setImages ] = useState<VariantDraft[] | null>();
    const [ isProductCreated, setIsProductCreated ] = useState(false);
    const { register, handleSubmit, setValue, watch, reset, formState:{ errors } } = useForm<FieldValues>({
        defaultValues:{
            name: '',
            description: '',
            brand: '',
            category: '',
            images: [],
            price: '',

        }
    });

    const setCustomValue = useCallback((
        id: keyof FieldValues, 
        value: FieldValues[keyof FieldValues])=>{
        setValue(id, value, {
            shouldValidate: true,
            shouldDirty: true,
            shouldTouch: true
        })
    }, [setValue]);

    useEffect(()=>{
        setCustomValue('images', images)
    },[images, setCustomValue]);

    useEffect(()=>{
        if(!isProductCreated) return;

            reset();
            setImages(null);
            setIsProductCreated(false);
        
    },[isProductCreated, reset])

    const onSubmit: SubmitHandler<FieldValues> = async(data) =>{
        if(!data.category){
            return toast.error('Categoria no esta seleccionada');
        }

        if(!data.images || data.images.length === 0){
            return toast.error('Imagen no esta seleccionada');
        }

        setIsLoading(true);
        toast('Creando producto, por favor espera...');

        // Se sube cada imagen a Cloudinary. Si alguna falla se aborta todo:
        // antes el producto se creaba igual, solo con las imágenes que sí subieron.
        let uploadedVariants: UploadedVariant[];
        try{
            uploadedVariants = await Promise.all(
                (data.images as VariantDraft[])
                    .filter((item) => item.image)
                    .map(async (item) => ({
                        color: item.color,
                        colorCode: item.colorCode,
                        image: await uploadImage(item.image as File),
                        stock: item.stock,
                    }))
            );
        }catch(error){
            setIsLoading(false);
            return toast.error(error instanceof Error ? error.message : 'Error al subir la imagen');
        }

        const result = await createProduct({
            name: data.name,
            description: data.description,
            price: data.price,
            brand: data.brand,
            category: data.category,
            variants: uploadedVariants,
        });
        setIsLoading(false);

        if (result.ok) {
            toast.success('Producto creado');
            setIsProductCreated(true);
        } else {
            toast.error(result.error);
        }
    }

    const category = watch('category');

    // Inserta o reemplaza el color: también se llama al cambiar el stock de un color ya elegido.
    const addImageToState = useCallback((value: VariantDraft)=>{
        setImages((prev)=>{
            if(!prev){
                return [value]
            }

            return [...prev.filter((item)=> item.color !== value.color), value];
        })
    },[])
    
    const removeImageFromState = useCallback((value: ImageType)=>{
        setImages((prev)=>{
            if(prev){
                const filteredImages = prev.filter((item) => item.color !== value.color);
                return filteredImages;
            }
            return prev;
        })
    },[])

    return(
        <>
            <Heading title="Agrega un producto" center/>
            <Input id="name" label="Nombre" disabled={ isLoading } register={ register } errors={ errors } required/>
            <Input id="price" label="Precio" disabled={ isLoading } register={ register } errors={ errors } type="number" required/>
            <Input id="brand" label="Marca" disabled={ isLoading } register={ register } errors={ errors } type="checkout" required/>
            <TextArea id="description" label="Descripción" disabled={ isLoading } register={ register } errors={ errors } required/>
            <div className="w-full font-medium">
                <div className="mb-2">Selecciona una categoria</div>
                <div className="grid grid-cols-2 md:grid-cols-3 max-h-[50vh] overflow-y-auto gap-3">
                    {categories.map((item)=> {
                        if(item.label === "Todas"){
                            return null;
                        }
                            return (
                        <div key={ item.label } className="col-span">
                            <CategoryInput 
                            onClick={(category)=> setCustomValue('category', category)}
                            selected={ category === item.label }
                            label={ item.label }
                            icon={ item.icon }
                            />
                        </div>
                        )
                    })}
                </div>
            </div>
            <div className="w-full flex flex-col flex-wrap gap-4">
                <div>
                    <div className="font-bold">Selecciona los colores disponibles del producto, sube las imagenes e indica el stock de cada color.</div>
                    <div>Selecciona un color para subir una imagen con el color seleccionado, de lo contrario los productos no tendran colores disponibles al momento de estar publicados</div>
                </div>
                <div className="grid md:grid-cols-2 gap-3">
                    { colors.map((item, index)=>{
                        return <SelectColor key={ index } item={ item } addImageToState={ addImageToState } removeImageFromState={ removeImageFromState } isProductCreated={ isProductCreated }/>
                    })
                    } 
                </div>
            </div>
            <Button label={isLoading ? 'Cargando...' : 'Agregar producto'} onclick={ handleSubmit(onSubmit) }/>
        </>
    )

}

export default AddProductsForm;