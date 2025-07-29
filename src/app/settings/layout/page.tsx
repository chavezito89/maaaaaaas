
"use client";

import * as React from "react";
import Image from "next/image";
import { CheckCircle, Upload } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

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

interface Frame {
  name: string;
  url: string;
}

export default function LayoutEditorPage() {
  const { toast } = useToast();
  const [frames, setFrames] = React.useState<Frame[]>([]);
  const [selectedFrameUrl, setSelectedFrameUrl] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);


  const fetchFramesAndSettings = async () => {
    setLoading(true);
    try {
      // Fetch frames from storage
      const { data: files, error: listError } = await supabase.storage
        .from("assets")
        .list("frames", {
          limit: 100,
          offset: 0,
          sortBy: { column: "created_at", order: "desc" },
        });

      if (listError) throw listError;
      
      const framePromises = files.map(file => {
          const { data } = supabase.storage.from('assets').getPublicUrl(`frames/${file.name}`);
          return { name: file.name, url: data.publicUrl };
      });
      setFrames(framePromises);

      // Fetch current setting
      const { data: settings, error: settingsError } = await supabase
        .from("settings")
        .select("frame_url")
        .eq("id", 1)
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
  
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
        setIsSaving(true);
        const fileName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
        const filePath = `frames/${Date.now()}_${fileName}`;
        
        const { error: uploadError } = await supabase.storage
          .from("assets")
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        toast({ title: "Éxito", description: "Marco subido correctamente." });
        await fetchFramesAndSettings(); // Refresh frame list

    } catch (error: any) {
        toast({ title: "Error al subir", description: error.message, variant: "destructive" });
    } finally {
        setIsSaving(false);
        // Reset file input
        if(fileInputRef.current) fileInputRef.current.value = "";
    }
  };
  
  const handleSelectFrame = async (url: string) => {
      setIsSaving(true);
      try {
        const newUrl = url === selectedFrameUrl ? null : url; // Allow deselecting
        const { error } = await supabase
            .from('settings')
            .upsert({ id: 1, frame_url: newUrl }, { onConflict: 'id' });
        
        if (error) throw error;
        
        setSelectedFrameUrl(newUrl);
        toast({ title: "Guardado", description: "La selección de marco se ha guardado." });

      } catch (error: any) {
         toast({ title: "Error al guardar", description: error.message, variant: "destructive" });
      } finally {
        setIsSaving(false);
      }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>Editor de Plantillas</CardTitle>
                <CardDescription>
                Seleccione un marco para sus recetas o suba uno nuevo.
                </CardDescription>
            </div>
            <Button onClick={() => fileInputRef.current?.click()} disabled={isSaving}>
                <Upload className="mr-2 h-4 w-4"/>
                {isSaving ? 'Subiendo...' : 'Subir Marco'}
            </Button>
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange}
                className="hidden"
                accept="image/png, image/jpeg"
            />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
             <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="aspect-[1/1.414] w-full" />)}
            </div>
        ) : frames.length === 0 ? (
            <div className="text-center py-16 border-2 border-dashed rounded-lg">
                <p className="text-muted-foreground">No se encontraron marcos.</p>
                <p className="text-sm text-muted-foreground mt-2">Haga clic en "Subir Marco" para agregar el primero.</p>
            </div>
        ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {frames.map((frame) => (
              <div
                key={frame.name}
                className={cn(
                    "relative border-2 rounded-lg cursor-pointer transition-all duration-200 group overflow-hidden",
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
                 <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white p-2 text-xs truncate transition-opacity duration-300 opacity-0 group-hover:opacity-100">
                    {frame.name}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
       <CardFooter>
        <p className="text-xs text-muted-foreground">
            {isSaving ? 'Guardando selección...' : 'Los cambios se guardan automáticamente al seleccionar un marco.'}
        </p>
      </CardFooter>
    </Card>
  );
}
