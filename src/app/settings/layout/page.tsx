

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
    color?: string;
}

interface Settings {
  id: number;
  page_layout?: string;
  frame_url?: string | null;
  frame_color_transform?: StyleProperties | null;
  watermark_url?: string | null;
  watermark_style?: StyleProperties | null;
}

export default function LayoutEditorPage() {
  const { toast } = useToast();
  const [assets, setAssets] = React.useState<GlobalAsset[]>([]);
  const [settings, setSettings] = React.useState<Settings | null>(null);
  
  const [selectedFrameUrl, setSelectedFrameUrl] = React.useState<string | null>(null);
  const [frameStyle, setFrameStyle] = React.useState<StyleProperties>({ opacity: 1 });
  const [selectedLayoutId, setSelectedLayoutId] = React.useState<string | null>('1');

  const [selectedWatermarkUrl, setSelectedWatermarkUrl] = React.useState<string | null>(null);
  const [watermarkStyle, setWatermarkStyle] = React.useState<StyleProperties>({ opacity: 0.2 });
  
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

      const { data: settingsData, error: settingsError } = await supabase
        .from("settings")
        .select("*") 
        .eq("id", 1)
        .single();

      if (settingsError && settingsError.code !== 'PGRST116') throw settingsError;
      
      if (settingsData) {
        setSettings(settingsData);
        setSelectedFrameUrl(settingsData.frame_url);
        setSelectedLayoutId(settingsData.page_layout || '1');
        if (settingsData.frame_color_transform) {
          setFrameStyle(settingsData.frame_color_transform);
        }
        if (settingsData.watermark_url) {
            setSelectedWatermarkUrl(settingsData.watermark_url);
        }
        if (settingsData.watermark_style) {
            setWatermarkStyle(settingsData.watermark_style);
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
         // Re-fetch to revert optimistic UI updates
         await fetchAssetsAndSettings();
      } finally {
        setIsSaving(false);
      }
  };

  const onSelectFrame = (asset: GlobalAsset | null) => {
    const url = asset?.url || null;
    const layoutId = asset ? asset.id.toString() : '1';

    setSelectedFrameUrl(url);
    setSelectedLayoutId(layoutId);
    
    handleSaveSetting({ frame_url: url, page_layout: layoutId });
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

    const onSelect = (asset: GlobalAsset | null) => {
        if (isFrame) {
            onSelectFrame(asset);
        } else {
            const url = asset?.url || null;
            setSelectedWatermarkUrl(url);
            handleSaveSetting({ watermark_url: url });
        }
    };
    
    const imageStyle: React.CSSProperties = {
        filter: style?.filter || 'none',
        opacity: style?.opacity ?? 1,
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
                            const isSelected = isFrame ? selectedLayoutId === asset.id.toString() : selectedUrl === asset.url;
                            const layoutId = isFrame ? asset.id.toString() : null;
                            return (
                                <div
                                    key={asset.id}
                                    className={cn(
                                        "relative border-4 rounded-lg cursor-pointer transition-all duration-200 group overflow-hidden",
                                        !isFrame ? 'aspect-square' : 'aspect-[1/1.414]',
                                        isSelected ? "border-primary shadow-lg" : "border-transparent hover:border-primary/50"
                                    )}
                                    onClick={() => onSelect(asset)}
                                >
                                    <Image
                                        src={asset.url}
                                        alt={asset.name}
                                        width={200}
                                        height={!isFrame ? 200 : 282}
                                        className="object-cover w-full h-full"
                                        style={isFrame && isSelected ? imageStyle : {}}
                                        unoptimized
                                    />
                                    {isSelected && (
                                        <div className="absolute inset-0 bg-primary/40 flex items-center justify-center">
                                            <CheckCircle className="h-10 w-10 text-white drop-shadow-lg" />
                                        </div>
                                    )}
                                    {layoutId && (
                                        <div className="absolute top-1 right-1 bg-black/50 text-white text-xs font-mono px-1.5 py-0.5 rounded-md">
                                            Layout: {layoutId}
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
    const style = isFrame ? frameStyle : watermarkStyle;
    const setStyle = isFrame ? setFrameStyle : setWatermarkStyle;
    const dbKey = isFrame ? 'frame_color_transform' : 'watermark_style';

    const handleStyleChange = (newStyle: Partial<StyleProperties>) => {
        const updatedStyle = { ...(style || {}), ...newStyle };
        setStyle(updatedStyle);
        handleSaveSetting({ [dbKey]: updatedStyle });
    }
    
    const COLOR_FILTERS: Record<string, { filter: string | null, color: string | null }> = {
        'Original': { filter: null, color: null },
        'Azul Primario': { filter: 'sepia(1) saturate(3) hue-rotate(180deg)', color: '#5DADE2' },
        'Verde Azulado': { filter: 'sepia(1) saturate(4) hue-rotate(140deg)', color: '#45B39D' },
        'Púrpura': { filter: 'sepia(1) saturate(5) hue-rotate(240deg)', color: '#AF7AC5' },
        'Amarillo': { filter: 'sepia(1) saturate(5) hue-rotate(10deg)', color: '#F4D03F' },
        'Rojo': { filter: 'sepia(1) saturate(6) hue-rotate(320deg)', color: '#E74C3C' },
        'Gris Oscuro': { filter: 'grayscale(1) brightness(0.8)', color: '#34495E' },
        'Gris Claro': { filter: 'grayscale(1) contrast(0.8) brightness(1.2)', color: '#BDC3C7' },
    };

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
                    <div className="flex flex-wrap gap-2">
                         {Object.entries(COLOR_FILTERS).map(([name, { filter, color }]) => {
                             const isSelectedColor = style?.filter === filter;
                            return (
                                <button
                                    key={name}
                                    title={name}
                                    onClick={() => handleStyleChange({ filter: filter || undefined, color: color || undefined })}
                                    className={cn(
                                        "w-8 h-8 rounded-full border-2 transition-transform duration-200",
                                        isSelectedColor ? 'border-primary scale-110' : 'border-muted/50 hover:scale-110'
                                    )}
                                    style={{ backgroundColor: color || '#ffffff' }}
                                >
                                     {isSelectedColor && <CheckCircle className="w-4 h-4 text-white m-auto"/>}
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
                    value={[style?.opacity ?? (isFrame ? 1 : 0.2)]}
                    onValueChange={(value) => handleStyleChange({ opacity: value[0] })}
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
