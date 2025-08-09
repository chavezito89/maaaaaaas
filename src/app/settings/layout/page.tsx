

"use client";

import * as React from "react";
import Image from "next/image";
import { CheckCircle, XCircle, Palette, Check, Droplet, Percent } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useColorizeImage } from "@/hooks/use-colorize-image";
import { BASE_FRAME_COLOR } from "@/lib/constants";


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
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";

interface LayoutAsset {
  id: number;
  name: string;
  preview_url: string;
  background_url?: string | null;
  watermark_url?: string | null;
}

interface WatermarkAsset {
  name: string;
  url: string;
}

interface Settings {
  id: number;
  layout_id?: number | null;
  frame_color?: string | null;
  frame_opacity?: number | null;
  watermark_opacity?: number | null;
}

const PREDEFINED_COLORS = [
  "#0da9f7", // Default Blue
  "#1abc9c", // Teal
  "#2ecc71", // Green
  "#9b59b6", // Purple
  "#e74c3c", // Red
  "#f39c12", // Orange
  "#e91e63", // Pink
  "#7f8c8d", // Gray
  "#3f51b5", // Indigo
  "#f1c40f", // Yellow
];


export default function LayoutEditorPage() {
  const { toast } = useToast();
  const [layouts, setLayouts] = React.useState<LayoutAsset[]>([]);
  const [watermarks, setWatermarks] = React.useState<WatermarkAsset[]>([]);
  const [settings, setSettings] = React.useState<Settings | null>(null);
  
  const [selectedLayoutId, setSelectedLayoutId] = React.useState<number | null>(null);
  const [selectedFrameColor, setSelectedFrameColor] = React.useState<string>(PREDEFINED_COLORS[0]);
  const [selectedWatermarkUrl, setSelectedWatermarkUrl] = React.useState<string | null>(null);
  const [frameOpacity, setFrameOpacity] = React.useState(1);
  const [watermarkOpacity, setWatermarkOpacity] = React.useState(0.1);
  
  const [loading, setLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);

  const colorFilter = useColorizeImage(selectedFrameColor, BASE_FRAME_COLOR);
  const debounceTimer = React.useRef<NodeJS.Timeout | null>(null);
  
  const fetchStorageAssets = async (folder: 'generic_watermarks') => {
      const { data: fileList, error } = await supabase.storage.from('generic_assets').list(folder, {
          limit: 100,
      });

      if (error) {
          console.error(`Error fetching ${folder}:`, error);
          return [];
      }
      
      const { data: { publicUrl } } = supabase.storage.from('generic_assets').getPublicUrl('');
      
      const validFiles = fileList.filter(file => !file.name.startsWith('.'));
      
      const assets = validFiles.map(file => ({
          name: file.name,
          url: `${publicUrl}/${folder}/${file.name}`
      }));
      
      return assets;
  };


  const fetchAssetsAndSettings = async () => {
    setLoading(true);
    try {
      const layoutsPromise = supabase.from("layouts").select("id, name, preview_url, background_url, watermark_url");
      const watermarksPromise = fetchStorageAssets("generic_watermarks");
      const settingsPromise = supabase.from("settings").select("id, layout_id, frame_color, frame_opacity, watermark_opacity").eq("id", 1).maybeSingle();

      const [{ data: layoutsData, error: layoutsError }, watermarksData, { data: settingsData, error: settingsError }] = await Promise.all([
          layoutsPromise,
          watermarksPromise,
          settingsPromise
      ]);

      if (layoutsError) throw layoutsError;
      setLayouts(layoutsData || []);

      if (settingsError) throw settingsError;
      
      setWatermarks(watermarksData || []);

      if (settingsData) {
        setSettings(settingsData);
        setSelectedLayoutId(settingsData.layout_id);
        if (settingsData.frame_color) setSelectedFrameColor(settingsData.frame_color);
        if (settingsData.frame_opacity !== null) setFrameOpacity(settingsData.frame_opacity);
        if (settingsData.watermark_opacity !== null) setWatermarkOpacity(settingsData.watermark_opacity);
      } else {
        setSettings({ id: 1 });
      }

       if (settingsData && settingsData.layout_id) {
            const currentLayout = layoutsData?.find(l => l.id === settingsData.layout_id);
            if(currentLayout) {
                setSelectedWatermarkUrl(currentLayout.watermark_url);
            }
        }


    } catch (error: any) {
      toast({
        title: "Error de Carga",
        description: `No se pudieron cargar los datos: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchAssetsAndSettings();
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  const handleSaveSettings = React.useCallback(async (updates: Partial<Settings>) => {
      if (isSaving) return;
      setIsSaving(true);
      
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }

      debounceTimer.current = setTimeout(async () => {
        try {
            const { data, error } = await supabase
                .from('settings')
                .upsert({ id: 1, ...(settings || {}), ...updates }, { onConflict: 'id' })
                .select()
                .single();

            if (error) throw error;
            setSettings(data);
            toast({ title: "Guardado", description: "Tu selección se ha actualizado." });
        } catch (error: any) {
            toast({ title: "Error al guardar", description: `No se pudo guardar: ${error.message}`, variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    }, 500); // Debounce time
  }, [isSaving, settings, toast]);

  const handleSaveLayout = async (layoutId: number, updates: Partial<LayoutAsset>) => {
    if(isSaving) return;
    setIsSaving(true);
    try {
        const { error } = await supabase.from('layouts').update(updates).eq('id', layoutId);
        if (error) throw error;
        // Also update local state to reflect change
        setLayouts(prev => prev.map(l => l.id === layoutId ? {...l, ...updates} : l));
        toast({ title: "Guardado", description: "La marca de agua se ha actualizado." });
    } catch(error: any) {
        toast({ title: "Error al guardar", description: `No se pudo guardar: ${error.message}`, variant: "destructive" });
    } finally {
        setIsSaving(false);
    }
  }


  const onSelectLayout = (layout: LayoutAsset | null) => {
    const layoutId = layout ? layout.id : null;
    setSelectedLayoutId(layoutId);
    
    const newWatermarkUrl = layout ? layout.watermark_url : null;
    setSelectedWatermarkUrl(newWatermarkUrl);

    handleSaveSettings({ layout_id: layoutId, frame_color: layoutId ? selectedFrameColor : null });
  };

  const onSelectWatermark = (watermark: WatermarkAsset | null) => {
    if (!selectedLayoutId) {
        toast({ title: "Atención", description: "Primero debe seleccionar una plantilla.", variant: "destructive"});
        return;
    };
    const watermarkUrl = watermark ? watermark.url : null;
    setSelectedWatermarkUrl(watermarkUrl);
    handleSaveLayout(selectedLayoutId, { watermark_url: watermarkUrl });
  };
  
  const handleColorChange = (newColor: string) => {
    setSelectedFrameColor(newColor);
    if(selectedLayoutId){
        handleSaveSettings({ frame_color: newColor });
    }
  };
  
  const handleFrameOpacityChange = (value: number[]) => {
      const newOpacity = value[0];
      setFrameOpacity(newOpacity);
      handleSaveSettings({ frame_opacity: newOpacity });
  };
  
  const handleWatermarkOpacityChange = (value: number[]) => {
      const newOpacity = value[0];
      setWatermarkOpacity(newOpacity);
      handleSaveSettings({ watermark_opacity: newOpacity });
  };

  const renderLayoutGrid = () => {
    return (
        <Card>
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
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {[...Array(5)].map((_, i) => <Skeleton key={i} className="aspect-[1/1.29] w-full" />)}
                    </div>
                ) : layouts.length === 0 ? (
                    <div className="text-center py-12 border-2 border-dashed rounded-lg">
                        <p className="text-muted-foreground">No hay plantillas disponibles.</p>
                        <p className="text-sm text-muted-foreground mt-2">Un administrador necesita crear plantillas desde la página de Admin.</p>
                    </div>
                ) : (
                    <div className="grid gap-4 grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
                        {layouts.map((layout) => {
                            const isSelected = selectedLayoutId === layout.id;
                            const hasFrame = !!layout.background_url;
                            const imageUrl = layout.preview_url || 'https://placehold.co/400x520.png';
                            
                            return (
                                <div key={layout.id} className="flex flex-col gap-2">
                                    <div
                                        className={cn(
                                            "relative border-4 rounded-lg cursor-pointer transition-all duration-200 group overflow-hidden",
                                            'aspect-[1/1.29]',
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
                                            style={(isSelected && hasFrame) ? { filter: colorFilter, opacity: frameOpacity } : {}}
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
                                    {isSelected && hasFrame && (
                                      <div className="p-2 border rounded-md bg-muted/50 space-y-3">
                                          <div>
                                              <div className="flex items-center gap-2 mb-2">
                                                  <Palette className="h-4 w-4 text-muted-foreground" />
                                                  <Label className="text-sm">Color del Marco</Label>
                                              </div>
                                              <div className="grid grid-cols-5 gap-2">
                                                  {PREDEFINED_COLORS.map(color => {
                                                      const isColorSelected = selectedFrameColor === color;
                                                      return (
                                                          <button
                                                              key={color}
                                                              type="button"
                                                              aria-label={`Color ${color}`}
                                                              className={cn(
                                                                  "w-full aspect-square rounded-md border-2 transition-all flex items-center justify-center",
                                                                  isColorSelected ? "border-primary ring-2 ring-primary/50" : "border-gray-200"
                                                              )}
                                                              style={{ backgroundColor: color }}
                                                              onClick={() => handleColorChange(color)}
                                                          >
                                                              {isColorSelected && <Check className="h-4 w-4 text-white mix-blend-difference" />}
                                                          </button>
                                                      )
                                                  })}
                                              </div>
                                          </div>
                                          <div>
                                                <div className="flex items-center justify-between gap-2 mb-2">
                                                    <div className="flex items-center gap-2">
                                                        <Percent className="h-4 w-4 text-muted-foreground" />
                                                        <Label htmlFor="frame-opacity-slider" className="text-sm">Opacidad del Marco</Label>
                                                    </div>
                                                    <span className="text-xs font-mono text-muted-foreground">{(frameOpacity * 100).toFixed(0)}%</span>
                                                </div>
                                                <Slider
                                                  id="frame-opacity-slider"
                                                  min={0}
                                                  max={1}
                                                  step={0.05}
                                                  value={[frameOpacity]}
                                                  onValueChange={handleFrameOpacityChange}
                                                />
                                          </div>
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

  const renderWatermarkGrid = () => {
    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>Marcas de Agua</CardTitle>
                        <CardDescription>Elige una marca de agua para la plantilla seleccionada. Se mostrará con opacidad.</CardDescription>
                    </div>
                     {selectedWatermarkUrl && (
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => onSelectWatermark(null)}
                            disabled={isSaving || !selectedLayoutId}
                        >
                            <XCircle className="mr-2 h-4 w-4"/>
                            Quitar Selección
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {[...Array(5)].map((_, i) => <Skeleton key={i} className="aspect-video w-full" />)}
                    </div>
                ) : watermarks.length === 0 ? (
                    <div className="text-center py-12 border-2 border-dashed rounded-lg">
                        <p className="text-muted-foreground">No hay marcas de agua disponibles.</p>
                        <p className="text-sm text-muted-foreground mt-2">Un administrador puede subir marcas de agua desde la página de Admin.</p>
                    </div>
                ) : (
                    <div className="grid gap-4 grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
                        {watermarks.map((watermark) => {
                            const isSelected = selectedWatermarkUrl === watermark.url;
                            
                            return (
                                <div key={watermark.url} className="flex flex-col gap-2">
                                    <div
                                        className={cn(
                                            "relative border-4 rounded-lg cursor-pointer transition-all duration-200 group overflow-hidden bg-slate-100",
                                            'aspect-video',
                                            isSelected ? "border-primary shadow-lg" : "border-transparent hover:border-primary/50",
                                            !selectedLayoutId && "opacity-50 cursor-not-allowed"
                                        )}
                                        onClick={() => onSelectWatermark(watermark)}
                                    >
                                        <Image
                                            src={watermark.url}
                                            alt={watermark.name}
                                            width={200}
                                            height={112}
                                            className="object-contain w-full h-full p-2"
                                            unoptimized
                                            style={ isSelected ? { opacity: watermarkOpacity, filter: colorFilter } : {}}
                                        />
                                        {isSelected && (
                                            <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                                                <Droplet className="h-10 w-10 text-white drop-shadow-lg" />
                                            </div>
                                        )}
                                        <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs font-bold p-1 text-center truncate">
                                            {watermark.name}
                                        </div>
                                    </div>
                                    {isSelected && selectedLayoutId && (
                                        <div className="p-2 border rounded-md bg-muted/50 space-y-3">
                                            <div>
                                                <div className="flex items-center justify-between gap-2 mb-2">
                                                    <div className="flex items-center gap-2">
                                                        <Percent className="h-4 w-4 text-muted-foreground" />
                                                        <Label htmlFor="watermark-opacity-slider" className="text-sm">Opacidad Marca de Agua</Label>
                                                    </div>
                                                    <span className="text-xs font-mono text-muted-foreground">{(watermarkOpacity * 100).toFixed(0)}%</span>
                                                </div>
                                                <Slider
                                                  id="watermark-opacity-slider"
                                                  min={0}
                                                  max={1}
                                                  step={0.05}
                                                  value={[watermarkOpacity]}
                                                  onValueChange={handleWatermarkOpacityChange}
                                                />
                                          </div>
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
    <div className="grid grid-cols-1 gap-8">
      {renderLayoutGrid()}
      <Separator />
      {renderWatermarkGrid()}
    </div>
  );
}
