

"use client";

import * as React from "react";
import Image from "next/image";
import { CheckCircle, Palette, XCircle, Image as ImageIcon, Droplets } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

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
import { Slider } from "@/components/ui/slider";

interface LayoutAsset {
  id: number;
  name: string;
  preview_url: string;
}

interface Settings {
  id: number;
  layout_id?: number | null;
}

export default function LayoutEditorPage() {
  const { toast } = useToast();
  const [layouts, setLayouts] = React.useState<LayoutAsset[]>([]);
  const [settings, setSettings] = React.useState<Settings | null>(null);
  
  const [selectedLayoutId, setSelectedLayoutId] = React.useState<number | null>(null);
  
  const [loading, setLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);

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
        .select("id, layout_id") 
        .eq("id", 1)
        .single();

      if (settingsError && settingsError.code !== 'PGRST116') throw settingsError;
      
      if (settingsData) {
        setSettings(settingsData);
        setSelectedLayoutId(settingsData.layout_id);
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
         await fetchAssetsAndSettings();
      } finally {
        setIsSaving(false);
      }
  };

  const onSelectLayout = (layout: LayoutAsset | null) => {
    const layoutId = layout ? layout.id : null;
    setSelectedLayoutId(layoutId);
    handleSaveSetting({ layout_id: layoutId });
  };
  
  const renderLayoutGrid = () => {
    return (
        <Card className="mb-8">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>Plantillas de Receta</CardTitle>
                        <CardDescription>Elige una plantilla para tu receta. Se gestionan desde el panel de Admin.</CardDescription>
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
                        {[...Array(4)].map((_, i) => <Skeleton key={i} className="aspect-square w-full" />)}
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
                            return (
                                <div
                                    key={layout.id}
                                    className={cn(
                                        "relative border-4 rounded-lg cursor-pointer transition-all duration-200 group overflow-hidden",
                                        'aspect-[1/1.29]', // Aspect ratio for letter size
                                        isSelected ? "border-primary shadow-lg" : "border-transparent hover:border-primary/50"
                                    )}
                                    onClick={() => onSelectLayout(layout)}
                                >
                                    <Image
                                        src={layout.preview_url || 'https://placehold.co/400x520.png'}
                                        alt={layout.name}
                                        width={200}
                                        height={258}
                                        className="object-cover w-full h-full"
                                        unoptimized
                                    />
                                    {isSelected && (
                                        <div className="absolute inset-0 bg-primary/40 flex items-center justify-center">
                                            <CheckCircle className="h-10 w-10 text-white drop-shadow-lg" />
                                        </div>
                                    )}
                                    <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs font-bold p-2 text-center">
                                        {layout.name}
                                    </div>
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
