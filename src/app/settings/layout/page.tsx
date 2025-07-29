
"use client";

import * as React from "react";
import Image from "next/image";
import { CheckCircle } from "lucide-react";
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

interface GlobalAsset {
  id: number;
  name: string;
  url: string;
}

export default function LayoutEditorPage() {
  const { toast } = useToast();
  const [frames, setFrames] = React.useState<GlobalAsset[]>([]);
  const [selectedFrameUrl, setSelectedFrameUrl] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);

  const fetchFramesAndSettings = async () => {
    setLoading(true);
    try {
      // Fetch global frames from the new table, filtering by category
      const { data: framesData, error: framesError } = await supabase
        .from("global_assets")
        .select("*")
        .eq("category", "frame_full");

      if (framesError) throw framesError;
      setFrames(framesData || []);

      // Fetch current user setting
      const { data: settings, error: settingsError } = await supabase
        .from("settings")
        .select("frame_url")
        .eq("id", 1) // Assuming user settings are on ID 1 for now
        .single();

      if (settingsError && settingsError.code !== 'PGRST116') throw settingsError;
      if (settings) {
        setSelectedFrameUrl(settings.frame_url);
      }

    } catch (error: any) {
      console.error("Error fetching data:", error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los marcos. " + error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchFramesAndSettings();
  }, []);
  
  const handleSelectFrame = async (url: string) => {
      if (isSaving) return;
      setIsSaving(true);
      try {
        const newUrl = url === selectedFrameUrl ? null : url; // Allow deselecting by clicking the selected item
        
        const { error } = await supabase
            .from('settings')
            .upsert({ id: 1, frame_url: newUrl }, { onConflict: 'id' });
        
        if (error) throw error;
        
        setSelectedFrameUrl(newUrl);
        toast({ title: "Guardado", description: "La selección de marco se ha actualizado." });

      } catch (error: any) {
         toast({ title: "Error al guardar", description: error.message, variant: "destructive" });
      } finally {
        setIsSaving(false);
      }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Seleccionar Plantilla de Receta</CardTitle>
        <CardDescription>
        Elige un marco de la librería global para aplicar a tus recetas impresas. La selección se guardará automáticamente.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
             <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {[...Array(8)].map((_, i) => <Skeleton key={i} className="aspect-[1/1.414] w-full" />)}
            </div>
        ) : frames.length === 0 ? (
            <div className="text-center py-16 border-2 border-dashed rounded-lg">
                <p className="text-muted-foreground">No hay marcos disponibles en la librería global.</p>
                <p className="text-sm text-muted-foreground mt-2">Un administrador necesita agregar marcos desde la página de Administración.</p>
            </div>
        ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {frames.map((frame) => (
              <div
                key={frame.id}
                className={cn(
                    "relative border-2 rounded-lg cursor-pointer transition-all duration-200 group overflow-hidden aspect-[1/1.414]",
                    selectedFrameUrl === frame.url ? "border-primary shadow-lg" : "border-transparent hover:border-primary/50"
                )}
                onClick={() => handleSelectFrame(frame.url)}
              >
                <Image
                  src={frame.url}
                  alt={frame.name}
                  width={200}
                  height={282}
                  className="object-cover w-full h-full"
                />
                 {selectedFrameUrl === frame.url && (
                    <div className="absolute inset-0 bg-primary/70 flex items-center justify-center">
                        <CheckCircle className="h-12 w-12 text-white" />
                    </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

    