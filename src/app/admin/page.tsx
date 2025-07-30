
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

interface GlobalAsset {
  id: number;
  name: string;
  url: string;
  category: string;
}

export default function AdminPage() {
  const { toast } = useToast();
  const [assets, setAssets] = React.useState<GlobalAsset[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [isUploading, setIsUploading] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const fetchAssets = async () => {
    setLoading(true);
    try {
      // For now, we only fetch full frames on the admin page
      const { data, error } = await supabase
        .from("global_assets")
        .select("*")
        .eq('category', 'frame_full')
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAssets(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los recursos. " + error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchAssets();
  }, []);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      const fileName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
      const filePath = `global/frames/${Date.now()}_${fileName}`;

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

      // 3. Insert into DB into the new table
      const { error: dbError } = await supabase
        .from("global_assets")
        .insert({ name: fileName, url: url, category: 'frame_full' });
      
      if (dbError) throw dbError;

      toast({ title: "Éxito", description: "Recurso subido y registrado correctamente." });
      await fetchAssets(); // Refresh asset list

    } catch (error: any) {
      toast({ title: "Error al subir", description: error.message, variant: "destructive" });
    } finally {
      setIsUploading(false);
      if(fileInputRef.current) fileInputRef.current.value = "";
    }
  };
  
  const handleDeleteAsset = async (asset: GlobalAsset) => {
    try {
        // Extract file path from URL more robustly
        const url = new URL(asset.url);
        // The path in storage is the part of the URL after `/object/public/assets/`
        const filePath = url.pathname.split('/assets/')[1];

        if (!filePath) {
            throw new Error("No se pudo extraer la ruta del archivo de la URL.");
        }

        // 1. Delete from Storage first
        const { error: storageError } = await supabase.storage
            .from('assets')
            .remove([filePath]);
        
        // If file doesn't exist in storage, log it but proceed to delete from DB
        if (storageError && storageError.message !== 'The resource was not found') {
            throw storageError;
        }

        // 2. Delete from DB
        const { error: dbError } = await supabase
            .from('global_assets')
            .delete()
            .eq('id', asset.id);

        if (dbError) throw dbError;


        toast({ title: 'Eliminado', description: 'El recurso ha sido eliminado.' });
        setAssets(assets.filter(a => a.id !== asset.id));

    } catch (error: any) {
        console.error("Error deleting asset:", error);
        toast({ title: "Error al eliminar", description: error.message, variant: "destructive" });
    }
  };

  return (
    <div className="container mx-auto py-8">
        <Card>
        <CardHeader>
            <div className="flex justify-between items-start">
                <div>
                    <CardTitle>Administrar Marcos de Página Completa</CardTitle>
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
            ) : assets.length === 0 ? (
                <div className="text-center py-16 border-2 border-dashed rounded-lg">
                    <p className="text-muted-foreground">No hay marcos globales.</p>
                    <p className="text-sm text-muted-foreground mt-2">Haz clic en "Subir Nuevo Marco" para agregar el primero.</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {assets.map((asset) => (
                <div
                    key={asset.id}
                    className="relative border rounded-lg group overflow-hidden"
                >
                    <Image
                    src={asset.url}
                    alt={asset.name}
                    width={200}
                    height={282}
                    className="object-cover w-full h-full"
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white p-2 text-xs truncate transition-opacity duration-300 opacity-0 group-hover:opacity-100">
                        {asset.name}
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
                                Esta acción no se puede deshacer. Esto eliminará permanentemente el recurso de la base de datos y del almacenamiento.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteAsset(asset)}>Eliminar</AlertDialogAction>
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
                Total de marcos: {assets.length}
            </p>
        </CardFooter>
        </Card>
    </div>
  );
}
