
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

interface GlobalAsset {
  id: number;
  name: string;
  url: string;
  category: "frame_full" | "frame_half" | "other";
}

interface StyleProperties {
    filter?: string;
    opacity?: number;
}

export default function LayoutEditorPage() {
  const { toast } = useToast();
  const [assets, setAssets] = React.useState<GlobalAsset[]>([]);
  
  const [selectedFrameUrl, setSelectedFrameUrl] = React.useState<string | null>(null);
  const [frameStyle, setFrameStyle] = React.useState<StyleProperties>({ opacity: 1 });

  const [selectedWatermarkUrl, setSelectedWatermarkUrl] = React.useState<string | null>(null);
  const [watermarkStyle, setWatermarkStyle] = React.useState<StyleProperties>({ opacity: 1 });
  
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
        setSelectedFrameUrl(settings.frame_url);
        // Use frame_color_transform as it was the previous column for styles
        setFrameStyle(settings.frame_color_transform || { opacity: 1 });
        setSelectedWatermarkUrl(settings.watermark_url);
        // This will be handled client side if column doesn't exist.
        if (settings.watermark_style) {
          setWatermarkStyle(settings.watermark_style);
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
  
  const handleSaveSetting = async (key: string, value: any) => {
      if (isSaving) return;
      setIsSaving(true);
      
      try {
        const { error } = await supabase
            .from('settings')
            .upsert({ id: 1, [key]: value }, { onConflict: 'id' });
        
        if (error) {
            // Check if the error is because the column doesn't exist
            if (error.message.includes('column') && error.message.includes('does not exist')) {
                 toast({ title: "Funcionalidad limitada", description: `La columna '${key}' no existe. Los cambios visuales se aplicarán, pero no se guardarán.`, variant: "default" });
            } else {
                throw error;
            }
        } else {
            toast({ title: "Guardado", description: "Tu selección se ha actualizado." });
        }

      } catch (error: any) {
         toast({ title: "Error al guardar", description: `No se pudo guardar: ${error.message}`, variant: "destructive" });
         // Re-fetch to revert optimistic updates on error
         await fetchAssetsAndSettings();
      } finally {
        setIsSaving(false);
      }
  };

  const renderAssetGrid = (
      categories: Array<GlobalAsset['category']>, 
      title: string, 
      description: string,
      selectionKey: 'frame' | 'watermark'
  ) => {
    const filteredAssets = assets.filter(asset => categories.includes(asset.category));
    
    const isFrame = selectionKey === 'frame';
    const selectedUrl = isFrame ? selectedFrameUrl : selectedWatermarkUrl;
    const style = isFrame ? frameStyle : watermarkStyle;

    const onSelect = (url: string | null) => {
        const dbKey = isFrame ? 'frame_url' : 'watermark_url';
        if (isFrame) {
            setSelectedFrameUrl(url);
        } else {
            setSelectedWatermarkUrl(url);
        }
        handleSaveSetting(dbKey, url);
    };
    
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
                            onClick={() => onSelect(null)}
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
                    <div className={cn("grid gap-4", !isFrame ? 'grid-cols-4 md:grid-cols-6' : 'grid-cols-2 md:grid-cols-4')}>
                        {filteredAssets.map((asset) => {
                            const isSelected = selectedUrl === asset.url;
                            
                            const imageStyle: React.CSSProperties = {};
                            if (isSelected) {
                                imageStyle.filter = style?.filter || 'none';
                                imageStyle.opacity = style?.opacity ?? 1;
                            }

                            return (
                                <div
                                    key={asset.id}
                                    className={cn(
                                        "relative border-4 rounded-lg cursor-pointer transition-all duration-200 group overflow-hidden",
                                        !isFrame ? 'aspect-square' : 'aspect-[1/1.414]',
                                        isSelected ? "border-primary shadow-lg" : "border-transparent hover:border-primary/50"
                                    )}
                                    onClick={() => onSelect(asset.url)}
                                >
                                    <Image
                                        src={asset.url}
                                        alt={asset.name}
                                        width={200}
                                        height={!isFrame ? 200 : 282}
                                        className="object-cover w-full h-full"
                                        style={imageStyle}
                                        unoptimized
                                    />
                                    {isSelected && (
                                        <div className="absolute inset-0 bg-primary/40 flex items-center justify-center">
                                            <CheckCircle className="h-10 w-10 text-white drop-shadow-lg" />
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

  const renderStyleEditor = (
    title: string, 
    Icon: React.ElementType, 
    selectionKey: 'frame' | 'watermark'
  ) => {
    const isFrame = selectionKey === 'frame';
    const selectedUrl = isFrame ? selectedFrameUrl : selectedWatermarkUrl;
    const style = isFrame ? frameStyle : watermarkStyle;
    const setStyle = isFrame ? setFrameStyle : setWatermarkStyle;
    // For now, only frames can save color transforms because of DB schema
    const dbKey = isFrame ? 'frame_color_transform' : 'watermark_style';

    const handleStyleChange = (newStyle: Partial<StyleProperties>) => {
        const updatedStyle = { ...(style || {}), ...newStyle };
        setStyle(updatedStyle);
        handleSaveSetting(dbKey, updatedStyle);
    }
    const isSelected = !!selectedUrl;

    return (
        <Card className="sticky top-6">
            <CardHeader>
                <div className="flex items-center gap-3">
                    <Icon className="h-6 w-6 text-muted-foreground" />
                    <div>
                        <CardTitle>{title}</CardTitle>
                        <CardDescription>
                            Aplica un tinte y opacidad a tu selección.
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-6">
                 <div>
                    <Label htmlFor={`color-${selectionKey}`} className="mb-2 block">Tono de Color</Label>
                    <div className="flex flex-wrap gap-4">
                        {Object.entries({
                            "Original": null,
                            "hsl(var(--primary))": "hue-rotate(0deg) saturate(1.5)",
                            "hsl(var(--accent))": "hue-rotate(-40deg) saturate(1.5)",
                            "hsl(260 85% 65%)": "hue-rotate(45deg) saturate(1.5)",
                            "hsl(340 85% 65%)": "hue-rotate(120deg) saturate(1.5)",
                            "hsl(25 95% 53%)": "hue-rotate(-185deg) saturate(1.8) brightness(1.1)",
                            "hsl(0 0% 50%)": "saturate(0) brightness(1.2)",
                            "hsl(145 63% 49%)": "hue-rotate(-90deg) saturate(1.2) brightness(1.1)",
                        }).map(([color, filterValue]) => {
                             const isSelectedColor = style?.filter === filterValue;
                            return (
                                <button
                                    key={color}
                                    title={`Color ${color}`}
                                    disabled={!isSelected}
                                    onClick={() => handleStyleChange({ filter: filterValue || undefined })}
                                    className={cn(
                                        "w-10 h-10 rounded-full border-2 transition-transform duration-200 disabled:opacity-50 disabled:cursor-not-allowed",
                                        isSelectedColor ? 'border-primary scale-110' : 'border-muted/50 hover:scale-110',
                                        color === 'Original' && 'bg-white text-xs flex items-center justify-center text-center leading-tight'
                                    )}
                                    style={{ backgroundColor: color !== 'Original' ? color : undefined }}
                                >
                                     {isSelectedColor && <CheckCircle className="w-4 h-4 text-white m-auto"/>}
                                     {color === 'Original' && !style?.filter && <span>Original</span>}
                                </button>
                            );
                        })}
                    </div>
                </div>
                <div>
                  <Label htmlFor={`opacity-${selectionKey}`} className="mb-2 block">Opacidad</Label>
                  <Slider
                    id={`opacity-${selectionKey}`}
                    min={0}
                    max={1}
                    step={0.05}
                    value={[style?.opacity ?? 1]}
                    onValueChange={(value) => handleStyleChange({ opacity: value[0] })}
                    disabled={!isSelected}
                  />
                </div>
            </CardContent>
        </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
            {renderAssetGrid(['frame_full', 'frame_half'], 'Marcos de Receta', 'Elige un marco para tu receta.', 'frame')}
            {renderAssetGrid(['other'], 'Marcas de Agua', 'Elige una imagen para usar como marca de agua.', 'watermark')}
        </div>
        <div className="lg:col-span-1 space-y-8">
            {renderStyleEditor("Personalizar Marco", ImageIcon, "frame")}
            {renderStyleEditor("Personalizar Marca de Agua", Droplets, "watermark")}
        </div>
    </div>
  );
}
