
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

// Simple palette. Key is the display color, value is the CSS filter.
const COLOR_PALETTE: Record<string, string> = {
    "hsl(var(--primary))": "hue-rotate(0deg) saturate(1.5)", 
    "hsl(var(--accent))": "hue-rotate(-40deg) saturate(1.5)",
    "hsl(260 85% 65%)": "hue-rotate(45deg) saturate(1.5)", // Purple
    "hsl(340 85% 65%)": "hue-rotate(120deg) saturate(1.5)", // Pink
    "hsl(25 95% 53%)": "hue-rotate(-185deg) saturate(1.8) brightness(1.1)", // Orange
    "hsl(0 85% 60%)": "hue-rotate(-220deg) saturate(1.8)", // Red
    "hsl(0 0% 50%)": "saturate(0) brightness(1.2)", // Grayscale
    "hsl(45 100% 51%)": "hue-rotate(-160deg) saturate(2) brightness(1.2)", // Gold
    "hsl(145 63% 49%)": "hue-rotate(-90deg) saturate(1.2) brightness(1.1)", // Emerald Green
    "hsl(30 40% 30%)": "hue-rotate(-190deg) saturate(0.5) brightness(0.8)", // Earth Brown
};

type AssetCategory = 'frame_full' | 'frame_half' | 'other';
type SettingKey = 'frame_url' | 'frame_half_url' | 'watermark_url';


export default function LayoutEditorPage() {
  const { toast } = useToast();
  const [assets, setAssets] = React.useState<GlobalAsset[]>([]);
  const [selectedUrls, setSelectedUrls] = React.useState<Record<SettingKey, string | null>>({
      frame_url: null,
      frame_half_url: null,
      watermark_url: null
  });
  const [colorTransform, setColorTransform] = React.useState<FrameColorTransform | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState<Record<string, boolean>>({});

  const categoryToSettingKey: Record<AssetCategory, SettingKey> = {
    frame_full: 'frame_url',
    frame_half: 'frame_half_url',
    other: 'watermark_url'
  }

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
        .select("frame_url, frame_half_url, watermark_url, frame_color_transform")
        .eq("id", 1)
        .single();

      if (settingsError && settingsError.code !== 'PGRST116') throw settingsError;
      
      if (settings) {
        setSelectedUrls({
          frame_url: settings.frame_url,
          frame_half_url: settings.frame_half_url,
          watermark_url: settings.watermark_url
        });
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
    fetchAssetsAndSettings();
  }, []);
  
  const handleSaveSetting = async (key: SettingKey | 'frame_color_transform', value: any) => {
      if (isSaving[key]) return;
      setIsSaving(prev => ({ ...prev, [key]: true }));
      
      try {
        const { error } = await supabase
            .from('settings')
            .upsert({ id: 1, [key]: value }, { onConflict: 'id' });
        
        if (error) throw error;
        
        if (key.includes('_url')) {
            setSelectedUrls(prev => ({...prev, [key]: value}));
        } else if (key === 'frame_color_transform') {
            setColorTransform(value);
        }
        
        toast({ title: "Guardado", description: "Tu selección se ha actualizado." });

      } catch (error: any) {
         toast({ title: "Error al guardar", description: `No se pudo guardar: ${error.message}`, variant: "destructive" });
      } finally {
        setIsSaving(prev => ({ ...prev, [key]: false }));
      }
  };

  const renderAssetGrid = (category: AssetCategory, title: string, description: string) => {
    const filteredAssets = assets.filter(asset => asset.category === category);
    const settingKey = categoryToSettingKey[category];
    const selectedUrl = selectedUrls[settingKey];
    
    return (
        <Card className="mb-8">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>{title}</CardTitle>
                        <CardDescription>{description}</CardDescription>
                    </div>
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleSaveSetting(settingKey, null)}
                        disabled={!selectedUrl || isSaving[settingKey]}
                    >
                        <XCircle className="mr-2 h-4 w-4"/>
                        Quitar Selección
                    </Button>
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
                    <div className={cn("grid gap-4", category === 'other' ? 'grid-cols-4 md:grid-cols-6' : 'grid-cols-2 md:grid-cols-4')}>
                        {filteredAssets.map((asset) => (
                            <div
                                key={asset.id}
                                className={cn(
                                    "relative border-4 rounded-lg cursor-pointer transition-all duration-200 group overflow-hidden",
                                    category === 'other' ? 'aspect-square' : 'aspect-[1/1.414]',
                                    selectedUrl === asset.url ? "border-primary shadow-lg" : "border-transparent hover:border-primary/50"
                                )}
                                onClick={() => handleSaveSetting(settingKey, asset.url)}
                            >
                                <Image
                                    src={asset.url}
                                    alt={asset.name}
                                    width={200}
                                    height={category === 'other' ? 200 : 282}
                                    className="object-cover w-full h-full"
                                    unoptimized
                                    style={{ filter: (category.includes('frame') && selectedUrl === asset.url) ? (colorTransform?.filter || 'none') : 'none' }}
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
            {renderAssetGrid('frame_full', 'Marcos de Página Completa', 'Elige un marco que ocupe toda la página.')}
            {renderAssetGrid('frame_half', 'Marcos de Media Página', 'Elige un marco decorativo para la parte superior o inferior.')}
            {renderAssetGrid('other', 'Marcas de Agua', 'Elige una imagen para usar como marca de agua en el fondo de la receta.')}
        </div>
        <div className="lg:col-span-1">
            <Card className="sticky top-6">
                 <CardHeader>
                    <div className="flex items-center gap-3">
                        <Palette className="h-6 w-6 text-muted-foreground" />
                        <div>
                            <CardTitle>Personalizar Color del Marco</CardTitle>
                            <CardDescription>
                            Aplica un tinte a tu marco de página completa seleccionado.
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-4">
                        {Object.entries(COLOR_PALETTE).map(([color, filterValue]) => {
                             const isSelected = colorTransform?.filter === filterValue;

                            return (
                                <button
                                    key={color}
                                    title={`Color ${color}`}
                                    disabled={!selectedUrls.frame_url}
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
                        disabled={!colorTransform || !selectedUrls.frame_url}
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

    