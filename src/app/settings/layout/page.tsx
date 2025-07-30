
"use client";

import * as React from "react";
import Image from "next/image";
import { CheckCircle, Palette, Droplet } from "lucide-react";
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
import { Separator } from "@/components/ui/separator";

interface GlobalAsset {
  id: number;
  name: string;
  url: string;
}

interface FrameColorTransform {
    filter: string;
}

// Simple palette. Key is the display color, value is the hue-rotate degree.
const COLOR_PALETTE: Record<string, number> = {
    "hsl(var(--primary))": 0, // Default app blue
    "hsl(var(--accent))": -40, // App accent green
    "hsl(260 85% 65%)": 45, // Purple
    "hsl(340 85% 65%)": 120, // Pink
    "hsl(20 85% 60%)": -160, // Orange
    "hsl(0 85% 60%)": 180, // Red
    "hsl(0 0% 50%)": 0, // Grayscale (by desaturating)
};


export default function LayoutEditorPage() {
  const { toast } = useToast();
  const [frames, setFrames] = React.useState<GlobalAsset[]>([]);
  const [selectedFrameUrl, setSelectedFrameUrl] = React.useState<string | null>(null);
  const [colorTransform, setColorTransform] = React.useState<FrameColorTransform | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);

  const fetchFramesAndSettings = async () => {
    setLoading(true);
    try {
      const { data: framesData, error: framesError } = await supabase
        .from("global_assets")
        .select("*")
        .eq("category", "frame_full");

      if (framesError) throw framesError;
      setFrames(framesData || []);

      const { data: settings, error: settingsError } = await supabase
        .from("settings")
        .select("frame_url, frame_color_transform")
        .eq("id", 1)
        .single();

      if (settingsError && settingsError.code !== 'PGRST116') throw settingsError;
      if (settings) {
        setSelectedFrameUrl(settings.frame_url);
        setColorTransform(settings.frame_color_transform as FrameColorTransform);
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
    fetchFramesAndSettings();
  }, []);
  
  const handleSaveSetting = async (key: 'frame_url' | 'frame_color_transform', value: any) => {
      if (isSaving) return;
      setIsSaving(true);
      
      try {
        const updateData = { id: 1, [key]: value };
        
        const { error } = await supabase
            .from('settings')
            .upsert(updateData, { onConflict: 'id' });
        
        if (error) {
            console.error("Supabase error:", error);
            throw error;
        }
        
        if (key === 'frame_url') {
            setSelectedFrameUrl(value);
        }
        if (key === 'frame_color_transform') {
            setColorTransform(value);
        }
        
        toast({ title: "Guardado", description: "Tu selección se ha actualizado." });

      } catch (error: any) {
         toast({ title: "Error al guardar", description: `No se pudo guardar: ${error.message}`, variant: "destructive" });
      } finally {
        setIsSaving(false);
      }
  };

  const currentFilter = colorTransform?.filter || 'none';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
            <Card>
            <CardHeader>
                <CardTitle>Seleccionar Plantilla de Receta</CardTitle>
                <CardDescription>
                Elige un marco de la librería global para aplicar a tus recetas.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {[...Array(4)].map((_, i) => <Skeleton key={i} className="aspect-[1/1.414] w-full" />)}
                    </div>
                ) : frames.length === 0 ? (
                    <div className="text-center py-16 border-2 border-dashed rounded-lg">
                        <p className="text-muted-foreground">No hay marcos disponibles en la librería global.</p>
                        <p className="text-sm text-muted-foreground mt-2">Un administrador necesita agregar marcos desde la página de Administración.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {frames.map((frame) => (
                    <div
                        key={frame.id}
                        className={cn(
                            "relative border-4 rounded-lg cursor-pointer transition-all duration-200 group overflow-hidden aspect-[1/1.414]",
                            selectedFrameUrl === frame.url ? "border-primary shadow-lg" : "border-transparent hover:border-primary/50"
                        )}
                        onClick={() => handleSaveSetting('frame_url', frame.url)}
                    >
                        <Image
                        src={frame.url}
                        alt={frame.name}
                        width={200}
                        height={282}
                        className="object-cover w-full h-full"
                        style={{ filter: selectedFrameUrl === frame.url ? currentFilter : 'none' }}
                        />
                        {selectedFrameUrl === frame.url && (
                            <div className="absolute inset-0 bg-primary/40 flex items-center justify-center">
                                <CheckCircle className="h-12 w-12 text-white drop-shadow-lg" />
                            </div>
                        )}
                    </div>
                    ))}
                </div>
                )}
            </CardContent>
            </Card>
        </div>
        <div className="lg:col-span-1">
            <Card className="sticky top-6">
                 <CardHeader>
                    <div className="flex items-center gap-3">
                        <Palette className="h-6 w-6 text-muted-foreground" />
                        <div>
                            <CardTitle>Personalizar Color</CardTitle>
                            <CardDescription>
                            Aplica un tinte a tu marco seleccionado.
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-4">
                        {Object.entries(COLOR_PALETTE).map(([color, hue]) => {
                             const isGrayscale = color.includes('0%');
                             const filterValue = isGrayscale ? `saturate(0) brightness(1.2)` : `hue-rotate(${hue}deg) saturate(1.5)`;
                             const isSelected = currentFilter === filterValue;

                            return (
                                <button
                                    key={color}
                                    title={`Color ${color}`}
                                    disabled={!selectedFrameUrl}
                                    onClick={() => handleSaveSetting('frame_color_transform', { filter: filterValue })}
                                    className={cn(
                                        "w-10 h-10 rounded-full border-2 transition-transform duration-200 disabled:opacity-50 disabled:cursor-not-allowed",
                                        isSelected ? 'border-primary scale-110' : 'border-muted/50 hover:scale-110'
                                    )}
                                    style={{ backgroundColor: color }}
                                >
                                     {isSelected && <CheckCircle className="w-4 h-4 text-white m-auto"/>}
                                </button>
                            );
                        })}
                         <button
                            disabled={!selectedFrameUrl}
                            onClick={() => handleSaveSetting('frame_color_transform', { filter: 'none' })}
                            className={cn(
                                "w-10 h-10 rounded-full border-2 transition-transform duration-200 flex items-center justify-center bg-background",
                                currentFilter === 'none' ? 'border-primary scale-110' : 'border-muted/50 hover:scale-110'
                            )}
                            title="Original"
                        >
                            <Droplet className="w-5 h-5 text-muted-foreground"/>
                        </button>
                    </div>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}
