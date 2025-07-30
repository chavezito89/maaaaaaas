
"use client";

import * as React from "react";
import Image from "next/image";
import { CheckCircle, Palette, XCircle } from "lucide-react";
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

interface GlobalAsset {
  id: number;
  name: string;
  url: string;
  category: "frame_full" | "frame_half" | "other";
}

interface FrameColorTransform {
    filter: string;
}

type SettingKey = 'frame_url' | 'watermark_url' | 'frame_color_transform';

export default function LayoutEditorPage() {
  const { toast } = useToast();
  const [assets, setAssets] = React.useState<GlobalAsset[]>([]);
  const [selectedFrameUrl, setSelectedFrameUrl] = React.useState<string | null>(null);
  const [selectedWatermarkUrl, setSelectedWatermarkUrl] = React.useState<string | null>(null);
  const [colorTransform, setColorTransform] = React.useState<FrameColorTransform | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);

  const fetchAssetsAndSettings = async () => {
    setLoading(true);
    try {
      const { data: assetsData, error: assetsError } = await supabase
        .from("global_assets")
        .select("*")
        .in("category", ["frame_full", "frame_half", "other"]);

      if (assetsError) throw assetsError;
      setAssets(assetsData || []);

      const { data: settings, error: settingsError } = await supabase
        .from("settings")
        .select("*") 
        .eq("id", 1)
        .single();

      if (settingsError && settingsError.code !== 'PGRST116') throw settingsError;
      
      if (settings) {
        if ('frame_url' in settings) {
          setSelectedFrameUrl(settings.frame_url);
        }
        if ('watermark_url' in settings) {
          setSelectedWatermarkUrl(settings.watermark_url);
        }
        if ('frame_color_transform' in settings) {
          setColorTransform(settings.frame_color_transform as FrameColorTransform);
        }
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
  
  const handleSaveSetting = async (key: SettingKey, value: any) => {
      if (isSaving) return;
      setIsSaving(true);
      
      // First, update the local state for immediate feedback
      if (key === 'frame_url') {
          setSelectedFrameUrl(value);
      } else if (key === 'watermark_url') {
          setSelectedWatermarkUrl(value);
      } else if (key === 'frame_color_transform') {
          setColorTransform(value);
      }

      try {
        const { error } = await supabase
            .from('settings')
            .upsert({ id: 1, [key]: value }, { onConflict: 'id' });
        
        if (error) {
            // Revert state on error
            if (key === 'frame_url') setSelectedFrameUrl(selectedFrameUrl);
            if (key === 'watermark_url') setSelectedWatermarkUrl(selectedWatermarkUrl);
            if (key === 'frame_color_transform') setColorTransform(colorTransform);
            throw error;
        }
        
        toast({ title: "Guardado", description: "Tu selección se ha actualizado." });

      } catch (error: any) {
         toast({ title: "Error al guardar", description: `No se pudo guardar: ${error.message}`, variant: "destructive" });
      } finally {
        setIsSaving(false);
      }
  };

  const renderAssetGrid = (
      category: GlobalAsset['category'] | Array<GlobalAsset['category']>, 
      title: string, 
      description: string,
      selectionKey: 'frame' | 'watermark'
  ) => {
    const categories = Array.isArray(category) ? category : [category];
    const filteredAssets = assets.filter(asset => categories.includes(asset.category));
    const isFrameSection = selectionKey === 'frame';
    const selectedUrl = isFrameSection ? selectedFrameUrl : selectedWatermarkUrl;
    const saveKey = isFrameSection ? 'frame_url' : 'watermark_url';

    return (
        <Card className="mb-8">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>{title}</CardTitle>
                        <CardDescription>{description}</CardDescription>
                    </div>
                     {selectedUrl && (
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleSaveSetting(saveKey, null)}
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
                ) : filteredAssets.length === 0 ? (
                    <div className="text-center py-12 border-2 border-dashed rounded-lg">
                        <p className="text-muted-foreground">No hay recursos en esta categoría.</p>
                        <p className="text-sm text-muted-foreground mt-2">Un administrador necesita subir recursos desde la página de Admin.</p>
                    </div>
                ) : (
                    <div className={cn("grid gap-4", selectionKey === 'watermark' ? 'grid-cols-4 md:grid-cols-6' : 'grid-cols-2 md:grid-cols-4')}>
                        {filteredAssets.map((asset) => (
                            <div
                                key={asset.id}
                                className={cn(
                                    "relative border-4 rounded-lg cursor-pointer transition-all duration-200 group overflow-hidden",
                                    selectionKey === 'watermark' ? 'aspect-square' : 'aspect-[1/1.414]',
                                    selectedUrl === asset.url ? "border-primary shadow-lg" : "border-transparent hover:border-primary/50"
                                )}
                                onClick={() => handleSaveSetting(saveKey, asset.url)}
                            >
                                <Image
                                    src={asset.url}
                                    alt={asset.name}
                                    width={200}
                                    height={selectionKey === 'watermark' ? 200 : 282}
                                    className="object-cover w-full h-full"
                                    unoptimized
                                    style={{ filter: (isFrameSection && selectedUrl === asset.url) ? (colorTransform?.filter || 'none') : 'none' }}
                                />
                                {selectedUrl === asset.url && (
                                    <div className="absolute inset-0 bg-primary/40 flex items-center justify-center">
                                        <CheckCircle className="h-10 w-10 text-white drop-shadow-lg" />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
            {renderAssetGrid(['frame_full', 'frame_half'], 'Marcos de Receta', 'Elige un marco para tu receta.', 'frame')}
            {renderAssetGrid('other', 'Marcas de Agua', 'Elige una imagen para usar como marca de agua.', 'watermark')}
        </div>
        <div className="lg:col-span-1">
            <Card className="sticky top-6">
                 <CardHeader>
                    <div className="flex items-center gap-3">
                        <Palette className="h-6 w-6 text-muted-foreground" />
                        <div>
                            <CardTitle>Personalizar Color del Marco</CardTitle>
                            <CardDescription>
                            Aplica un tinte a tu marco seleccionado.
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-4">
                        {Object.entries({
                            "hsl(var(--primary))": "hue-rotate(0deg) saturate(1.5)", 
                            "hsl(var(--accent))": "hue-rotate(-40deg) saturate(1.5)",
                            "hsl(260 85% 65%)": "hue-rotate(45deg) saturate(1.5)",
                            "hsl(340 85% 65%)": "hue-rotate(120deg) saturate(1.5)",
                            "hsl(25 95% 53%)": "hue-rotate(-185deg) saturate(1.8) brightness(1.1)",
                            "hsl(0 85% 60%)": "hue-rotate(-220deg) saturate(1.8)",
                            "hsl(0 0% 50%)": "saturate(0) brightness(1.2)",
                            "hsl(45 100% 51%)": "hue-rotate(-160deg) saturate(2) brightness(1.2)",
                            "hsl(145 63% 49%)": "hue-rotate(-90deg) saturate(1.2) brightness(1.1)",
                            "hsl(30 40% 30%)": "hue-rotate(-190deg) saturate(0.5) brightness(0.8)",
                        }).map(([color, filterValue]) => {
                             const isSelected = colorTransform?.filter === filterValue;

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
                    </div>
                     <Button 
                        variant="ghost" 
                        size="sm" 
                        className="mt-4"
                        onClick={() => handleSaveSetting('frame_color_transform', null)}
                        disabled={!colorTransform || !selectedFrameUrl}
                    >
                        <XCircle className="mr-2 h-4 w-4"/>
                        Quitar Tinte
                    </Button>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}

    