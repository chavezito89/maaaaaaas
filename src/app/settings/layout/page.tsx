
"use client";

import * as React from "react";
import Image from "next/image";
import { CheckCircle, XCircle, Palette } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useColorizeImage } from "@/hooks/use-colorize-image";


import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

interface LayoutAsset {
  id: number;
  name: string;
  preview_url: string;
}

interface Settings {
  id: number;
  layout_id?: number | null;
  frame_color?: string | null;
}

export default function LayoutEditorPage() {
  const { toast } = useToast();
  const [layouts, setLayouts] = React.useState<LayoutAsset[]>([]);
  const [settings, setSettings] = React.useState<Settings | null>(null);
  
  const [selectedLayoutId, setSelectedLayoutId] = React.useState<number | null>(null);
  const [selectedFrameColor, setSelectedFrameColor] = React.useState<string>("#5DADE2");
  
  const [loading, setLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);

  // Hook para colorear la imagen
  const selectedLayout = layouts.find(l => l.id === selectedLayoutId);
  const colorizedPreviewUrl = useColorizeImage(selectedLayout?.preview_url || null, selectedFrameColor);

  const fetchAssetsAndSettings = async () => {
    setLoading(true);
    try {
      const { data: layoutsData, error: layoutsError } = await supabase
        .from("layouts")
        .select("id, name, preview_url");

      if (layoutsError) throw layoutsError;
      setLayouts(layoutsData || []);

      const { data: settingsData, error: settingsError } = await supabase
        .from("settings")
        .select("id, layout_id, frame_color") 
        .eq("id", 1)
        .maybeSingle();

      if (settingsError) throw settingsError;
      
      if (settingsData) {
        setSettings(settingsData);
        setSelectedLayoutId(settingsData.layout_id);
        if (settingsData.frame_color) {
            setSelectedFrameColor(settingsData.frame_color);
        }
      } else {
        // Si no hay settings, inicializamos un objeto vacío
        setSettings({ id: 1 });
      }

    } catch (error: any) {
      console.error("Error fetching data:", error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los datos. " + error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchAssetsAndSettings();
  }, []);
  
  const handleSaveSetting = async (updates: Partial<Settings>) => {
      if (isSaving) return;
      setIsSaving(true);
      
      try {
        const { error } = await supabase
            .from('settings')
            .upsert({ id: 1, ...updates }, { onConflict: 'id' });
        
        if (error) {
             throw error;
        } 
        
        toast({ title: "Guardado", description: "Tu selección se ha actualizado." });

      } catch (error: any) {
         toast({ title: "Error al guardar", description: `No se pudo guardar: ${error.message}`, variant: "destructive" });
         // Re-fetch to revert optimistic UI updates on error
         await fetchAssetsAndSettings();
      } finally {
        setIsSaving(false);
      }
  };

  const onSelectLayout = (layout: LayoutAsset | null) => {
    const layoutId = layout ? layout.id : null;
    setSelectedLayoutId(layoutId);
    handleSaveSetting({ layout_id: layoutId, frame_color: layoutId ? selectedFrameColor : null });
  };
  
  const handleColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newColor = e.target.value;
    setSelectedFrameColor(newColor);
    if(selectedLayoutId){
        handleSaveSetting({ frame_color: newColor });
    }
  };
  
  const renderLayoutGrid = () => {
    return (
        <Card className="mb-8">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>Plantillas de Receta</CardTitle>
                        <CardDescription>Elige una plantilla. Si tiene un marco, podrás personalizar su color.</CardDescription>
                    </div>
                     {selectedLayoutId && (
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => onSelectLayout(null)}
                            disabled={isSaving}
                        >
                            <XCircle className="mr-2 h-4 w-4"/>
                            Quitar Selección
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[...Array(4)].map((_, i) => <Skeleton key={i} className="aspect-[1/1.29] w-full" />)}
                    </div>
                ) : layouts.length === 0 ? (
                    <div className="text-center py-12 border-2 border-dashed rounded-lg">
                        <p className="text-muted-foreground">No hay plantillas disponibles.</p>
                        <p className="text-sm text-muted-foreground mt-2">Un administrador necesita crear plantillas desde la página de Admin.</p>
                    </div>
                ) : (
                    <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
                        {layouts.map((layout) => {
                            const isSelected = selectedLayoutId === layout.id;
                            const imageUrl = isSelected ? colorizedPreviewUrl : (layout.preview_url || 'https://placehold.co/400x520.png');
                            return (
                                <div key={layout.id} className="flex flex-col gap-2">
                                    <div
                                        className={cn(
                                            "relative border-4 rounded-lg cursor-pointer transition-all duration-200 group overflow-hidden",
                                            'aspect-[1/1.29]', // Aspect ratio for letter size
                                            isSelected ? "border-primary shadow-lg" : "border-transparent hover:border-primary/50"
                                        )}
                                        onClick={() => onSelectLayout(layout)}
                                    >
                                        <Image
                                            src={imageUrl}
                                            alt={layout.name}
                                            width={200}
                                            height={258}
                                            className="object-cover w-full h-full"
                                            unoptimized
                                        />
                                        {isSelected && (
                                            <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                                                <CheckCircle className="h-10 w-10 text-white drop-shadow-lg" />
                                            </div>
                                        )}
                                        <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs font-bold p-2 text-center truncate">
                                            {layout.name}
                                        </div>
                                    </div>
                                    {isSelected && layout.preview_url?.includes('supabase') && (
                                        <div className="relative flex items-center gap-2 justify-center p-2 border rounded-md bg-muted/50">
                                            <Palette className="h-4 w-4 text-muted-foreground" />
                                            <Label htmlFor="color-picker" className="text-sm">Color del Marco</Label>
                                            <Input 
                                                id="color-picker"
                                                type="color" 
                                                value={selectedFrameColor}
                                                onChange={handleColorChange}
                                                className="h-8 w-10 p-1"
                                            />
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    )
  }

  return (
    <div className="grid grid-cols-1">
        <div className="space-y-8">
            {renderLayoutGrid()}
        </div>
    </div>
  );
}
