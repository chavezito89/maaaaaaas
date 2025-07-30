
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
} from "@/components/ui/alert-dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

interface GlobalAsset {
  id: number;
  name: string;
  url: string;
  category: string;
}

type AssetCategory = 'frame_full' | 'frame_half' | 'other';


export default function AdminPage() {
  const { toast } = useToast();
  const [assets, setAssets] = React.useState<GlobalAsset[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [isUploading, setIsUploading] = React.useState<boolean>(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [currentCategory, setCurrentCategory] = React.useState<AssetCategory>('frame_full');

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("global_assets")
        .select("*")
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

  const handleUploadClick = () => {
      fileInputRef.current?.click();
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    
    if (!currentCategory) {
        toast({ title: "Error", description: "No se ha seleccionado una categoría.", variant: "destructive" });
        return;
    }

    try {
      setIsUploading(true);
      const fileName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
      const filePath = `global/${currentCategory}/${Date.now()}_${fileName}`;
      
      const { error: uploadError } = await supabase.storage
        .from("assets")
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      const { data: publicUrlData } = supabase.storage
        .from("assets")
        .getPublicUrl(filePath);
        
      const url = publicUrlData.publicUrl;

      // This is the fix: get user and include user_id in the insert
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("No se pudo obtener el usuario. Por favor, inicie sesión de nuevo.");

      const assetToInsert = { 
        name: fileName, 
        url: url, 
        category: currentCategory,
        user_id: user.id, // Add the user_id
      };
      
      const { error: dbError } = await supabase
        .from("global_assets")
        .insert(assetToInsert);
      
      if (dbError) {
        throw dbError;
      }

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
        const url = new URL(asset.url);
        const pathSegments = url.pathname.split('/');
        const assetsBucketIndex = pathSegments.findIndex(segment => segment === 'assets');
        if (assetsBucketIndex === -1 || assetsBucketIndex + 1 >= pathSegments.length) {
            throw new Error("No se pudo extraer la ruta del archivo de la URL.");
        }
        const filePath = pathSegments.slice(assetsBucketIndex + 1).join('/');

        const { error: storageError } = await supabase.storage
            .from('assets')
            .remove([decodeURIComponent(filePath)]);
        
        if (storageError && storageError.message !== 'The resource was not found') {
            throw storageError;
        }

        const { error: dbError } = await supabase
            .from('global_assets')
            .delete()
            .eq('id', asset.id);

        if (dbError) {
          throw dbError;
        }

        toast({ title: 'Eliminado', description: 'El recurso ha sido eliminado.' });
        setAssets(assets.filter(a => a.id !== asset.id));

    } catch (error: any) {
        toast({ title: "Error al eliminar", description: error.message, variant: "destructive" });
    }
  };

  const renderAssetGrid = (category: AssetCategory) => {
    const filteredAssets = assets.filter(asset => asset.category === category);
    
    return (
        <div className="mt-6">
            <div className="flex justify-between items-center mb-4">
                <div className="text-muted-foreground">
                    {filteredAssets.length} recurso(s)
                </div>
                <Button onClick={handleUploadClick} disabled={isUploading}>
                    <Upload className="mr-2 h-4 w-4"/>
                    {isUploading ? 'Subiendo...' : `Subir a ${category.replace('_', ' ')}`}
                </Button>
            </div>
             {loading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => <Skeleton key={i} className="aspect-[1/1.414] w-full" />)}
                </div>
            ) : filteredAssets.length === 0 ? (
                <div className="text-center py-16 border-2 border-dashed rounded-lg">
                    <p className="text-muted-foreground">No hay recursos en esta categoría.</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {filteredAssets.map((asset) => (
                        <div key={asset.id} className="relative border rounded-lg group overflow-hidden">
                            <Image
                                src={asset.url}
                                alt={asset.name}
                                width={200}
                                height={282}
                                className="object-cover w-full h-full aspect-[1/1.414]"
                                unoptimized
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
                                            Esta acción no se puede deshacer. Esto eliminará permanentemente el recurso.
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
        </div>
    );
  };


  return (
    <div className="container mx-auto py-8">
        <Card>
            <CardHeader>
                <CardTitle>Administrar Recursos Globales</CardTitle>
                <CardDescription>
                Sube, visualiza y elimina los recursos disponibles para todos los usuarios, organizados por categoría.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="frame_full" onValueChange={(value) => setCurrentCategory(value as AssetCategory)}>
                    <TabsList>
                        <TabsTrigger value="frame_full">Marcos de Página Completa</TabsTrigger>
                        <TabsTrigger value="frame_half">Marcos de Media Página</TabsTrigger>
                        <TabsTrigger value="other">Otros Recursos</TabsTrigger>
                    </TabsList>
                    <TabsContent value="frame_full">
                        {renderAssetGrid('frame_full')}
                    </TabsContent>
                    <TabsContent value="frame_half">
                        {renderAssetGrid('frame_half')}
                    </TabsContent>
                    <TabsContent value="other">
                        {renderAssetGrid('other')}
                    </TabsContent>
                </Tabs>
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/png, image/jpeg, image/svg+xml"
                />
            </CardContent>
            <CardFooter>
                 <p className="text-xs text-muted-foreground">
                    Total de recursos en todas las categorías: {assets.length}
                </p>
            </CardFooter>
        </Card>
    </div>
  );
}
