
"use client";

import * as React from "react";
import Image from "next/image";
import { Upload, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

interface GlobalFrame {
  id: number;
  name: string;
  url: string;
}

export default function AdminPage() {
  const { toast } = useToast();
  const [frames, setFrames] = React.useState<GlobalFrame[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [isUploading, setIsUploading] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const fetchFrames = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("global_frames")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setFrames(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los marcos globales. " + error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchFrames();
  }, []);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      const fileName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
      const filePath = `global-frames/${Date.now()}_${fileName}`;

      // 1. Upload to storage
      const { error: uploadError } = await supabase.storage
        .from("assets")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // 2. Get public URL
      const { data: publicUrlData } = supabase.storage
        .from("assets")
        .getPublicUrl(filePath);
        
      const url = publicUrlData.publicUrl;

      // 3. Insert into DB
      const { error: dbError } = await supabase
        .from("global_frames")
        .insert({ name: fileName, url: url });
      
      if (dbError) throw dbError;

      toast({ title: "Éxito", description: "Marco subido y registrado correctamente." });
      await fetchFrames(); // Refresh frame list

    } catch (error: any) {
      toast({ title: "Error al subir", description: error.message, variant: "destructive" });
    } finally {
      setIsUploading(false);
      if(fileInputRef.current) fileInputRef.current.value = "";
    }
  };
  
  const handleDeleteFrame = async (frame: GlobalFrame) => {
    try {
        // Extract file path from URL
        const urlParts = frame.url.split('/');
        const filePath = `global-frames/${urlParts[urlParts.length - 1]}`;

        // 1. Delete from DB
        const { error: dbError } = await supabase
            .from('global_frames')
            .delete()
            .eq('id', frame.id);
        if (dbError) throw dbError;

        // 2. Delete from Storage
        const { error: storageError } = await supabase.storage
            .from('assets')
            .remove([filePath]);
        if (storageError) throw storageError;

        toast({ title: 'Eliminado', description: 'El marco ha sido eliminado.' });
        setFrames(frames.filter(f => f.id !== frame.id));

    } catch (error: any) {
        toast({ title: "Error al eliminar", description: error.message, variant: "destructive" });
    }
  };

  return (
    <div className="container mx-auto py-8">
        <Card>
        <CardHeader>
            <div className="flex justify-between items-start">
                <div>
                    <CardTitle>Administrar Marcos Globales</CardTitle>
                    <CardDescription>
                    Sube, visualiza y elimina los marcos disponibles para todos los usuarios.
                    </CardDescription>
                </div>
                <Button onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
                    <Upload className="mr-2 h-4 w-4"/>
                    {isUploading ? 'Subiendo...' : 'Subir Nuevo Marco'}
                </Button>
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/png, image/jpeg"
                />
            </div>
        </CardHeader>
        <CardContent>
            {loading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => <Skeleton key={i} className="aspect-[1/1.414] w-full" />)}
                </div>
            ) : frames.length === 0 ? (
                <div className="text-center py-16 border-2 border-dashed rounded-lg">
                    <p className="text-muted-foreground">No hay marcos globales.</p>
                    <p className="text-sm text-muted-foreground mt-2">Haz clic en "Subir Nuevo Marco" para agregar el primero.</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {frames.map((frame) => (
                <div
                    key={frame.id}
                    className="relative border rounded-lg group overflow-hidden"
                >
                    <Image
                    src={frame.url}
                    alt={frame.name}
                    width={200}
                    height={282}
                    className="object-cover w-full h-full"
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white p-2 text-xs truncate transition-opacity duration-300 opacity-0 group-hover:opacity-100">
                        {frame.name}
                    </div>
                     <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="icon" className="absolute top-2 right-2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta acción no se puede deshacer. Esto eliminará permanentemente el marco de la base de datos y del almacenamiento.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteFrame(frame)}>Eliminar</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
                ))}
            </div>
            )}
        </CardContent>
        <CardFooter>
            <p className="text-xs text-muted-foreground">
                Total de marcos: {frames.length}
            </p>
        </CardFooter>
        </Card>
    </div>
  );
}
