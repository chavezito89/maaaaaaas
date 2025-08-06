
"use client";

import { PlusCircle, Upload, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import Image from "next/image";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";


interface Layout {
    id: number;
    name: string;
    description: string;
    preview_url: string;
    background_url?: string;
    content: any;
}

export default function AdminPage() {
  const [layouts, setLayouts] = useState<Layout[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isFrameUploadDialogOpen, setIsFrameUploadDialogOpen] = useState(false);
  const [isWatermarkUploadDialogOpen, setIsWatermarkUploadDialogOpen] = useState(false);

  const addFormRef = useRef<HTMLFormElement>(null);
  const frameFormRef = useRef<HTMLFormElement>(null);
  const watermarkFormRef = useRef<HTMLFormElement>(null);
  const frameInputRef = useRef<HTMLInputElement>(null);
  const watermarkInputRef = useRef<HTMLInputElement>(null);

  const [selectedLayoutForBg, setSelectedLayoutForBg] = useState<string | undefined>(undefined);


  const fetchLayouts = async () => {
    setLoading(true);
    console.log("Accediendo a Supabase: LECTURA de la tabla 'layouts'");
    const { data, error } = await supabase.from("layouts").select("*").order('name');
    if (error) {
      console.error("Error fetching layouts:", error);
      toast({ title: "Error", description: "No se pudieron cargar las plantillas.", variant: 'destructive' });
    } else {
      setLayouts(data as Layout[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchLayouts();
  }, []);
  
  const handleAddLayout = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;
    const content = formData.get('content') as string;
    const preview_url = formData.get('preview_url') as string;

    let background_url = undefined;
    if (selectedLayoutForBg) {
        const selectedLayout = layouts.find(l => l.id.toString() === selectedLayoutForBg);
        if(selectedLayout) {
            background_url = selectedLayout.background_url;
        }
    }

    let parsedContent;
    try {
        parsedContent = JSON.parse(content);
    } catch(e) {
        toast({ title: "Error de Formato", description: "El contenido del JSON no es válido.", variant: 'destructive' });
        return;
    }

    console.log("Accediendo a Supabase: INSERCIÓN en la tabla 'layouts'");
    const { error } = await supabase.from('layouts').insert({ name, description, content: parsedContent, preview_url, background_url });
    if (error) {
       toast({ title: "Error", description: "No se pudo agregar la plantilla. " + error.message, variant: 'destructive' });
    } else {
       toast({ title: "Éxito", description: "Plantilla agregada correctamente." });
       fetchLayouts();
       addFormRef.current?.reset();
       setSelectedLayoutForBg(undefined);
       setIsAddDialogOpen(false);
    }
  };
  
  const handleDeleteLayout = async (layoutId: number) => {
    if (!window.confirm("¿Estás seguro de que quieres eliminar esta plantilla? Esta acción no se puede deshacer.")) {
        return;
    }
    console.log(`Accediendo a Supabase: ELIMINACIÓN en la tabla 'layouts' (id: ${layoutId})`);
    const { error } = await supabase.from('layouts').delete().eq('id', layoutId);
    if (error) {
        toast({ title: "Error", description: "No se pudo eliminar la plantilla. " + error.message, variant: 'destructive' });
    } else {
        toast({ title: "Éxito", description: "Plantilla eliminada correctamente." });
        fetchLayouts();
    }
  };
  
  const handleFileUpload = async (event: React.FormEvent<HTMLFormElement>, folder: 'generic_frames' | 'generic_watermarks') => {
      event.preventDefault();
      const inputRef = folder === 'generic_frames' ? frameInputRef : watermarkInputRef;
      const file = inputRef.current?.files?.[0];

      if (!file) {
          toast({ title: "Error", description: "Por favor, selecciona un archivo.", variant: 'destructive' });
          return;
      }

      const fileName = file.name.replace(/[^a-zA-Z0-9.\\-_]/g, '_');
      const filePath = `${folder}/${Date.now()}_${fileName}`;

      try {
          const { error: uploadError } = await supabase.storage
              .from('generic_assets')
              .upload(filePath, file);

          if (uploadError) throw uploadError;

          toast({ title: "Éxito", description: `Archivo subido correctamente a ${folder}.` });
          if(folder === 'generic_frames') setIsFrameUploadDialogOpen(false);
          else setIsWatermarkUploadDialogOpen(false);

      } catch (error: any) {
          toast({ title: "Error al subir", description: error.message, variant: 'destructive' });
      }
  };


  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Panel de Administración</CardTitle>
              <CardDescription>
                Gestión de plantillas, marcos y marcas de agua genéricas.
              </CardDescription>
            </div>
            <div className="flex gap-2">
                {/* Botón para subir Marcos */}
                <Dialog open={isFrameUploadDialogOpen} onOpenChange={setIsFrameUploadDialogOpen}>
                    <DialogTrigger asChild>
                        <Button size="sm" variant="outline" className="gap-1">
                            <Upload className="h-4 w-4" />
                            Subir Marco
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <form onSubmit={(e) => handleFileUpload(e, 'generic_frames')} ref={frameFormRef}>
                            <DialogHeader>
                                <DialogTitle>Subir Nuevo Marco</DialogTitle>
                                <DialogDescription>
                                    El archivo se guardará en la carpeta `generic_frames` de la cubeta pública.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="frame-file" className="text-right">Archivo</Label>
                                    <Input id="frame-file" name="frame-file" type="file" accept="image/png, image/jpeg, image/svg+xml" className="col-span-3" ref={frameInputRef} required/>
                                </div>
                            </div>
                            <DialogFooter>
                                <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
                                <Button type="submit">Subir</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>

                {/* Botón para subir Marcas de Agua */}
                 <Dialog open={isWatermarkUploadDialogOpen} onOpenChange={setIsWatermarkUploadDialogOpen}>
                    <DialogTrigger asChild>
                        <Button size="sm" variant="outline" className="gap-1">
                            <Upload className="h-4 w-4" />
                            Subir Marca de Agua
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <form onSubmit={(e) => handleFileUpload(e, 'generic_watermarks')} ref={watermarkFormRef}>
                            <DialogHeader>
                                <DialogTitle>Subir Nueva Marca de Agua</DialogTitle>
                                <DialogDescription>
                                     El archivo se guardará en la carpeta `generic_watermarks` de la cubeta pública.
                                </DialogDescription>
                            </DialogHeader>
                             <div className="grid gap-4 py-4">
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="watermark-file" className="text-right">Archivo</Label>
                                    <Input id="watermark-file" name="watermark-file" type="file" accept="image/png, image/svg+xml" className="col-span-3" ref={watermarkInputRef} required/>
                                </div>
                            </div>
                            <DialogFooter>
                                <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
                                <Button type="submit">Subir</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>

                {/* Botón para agregar Plantilla */}
                <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                    <DialogTrigger asChild>
                        <Button size="sm" className="gap-1">
                            <PlusCircle className="h-4 w-4" />
                            Agregar Plantilla
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[625px]">
                        <form onSubmit={handleAddLayout} ref={addFormRef}>
                            <DialogHeader>
                                <DialogTitle>Agregar Nueva Plantilla de Receta</DialogTitle>
                                <DialogDescription>
                                Define una nueva plantilla usando un formato JSON.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="name" className="text-right">Nombre</Label>
                                <Input id="name" name="name" placeholder="Ej. Plantilla Pediátrica" className="col-span-3" required/>
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="description" className="text-right">Descripción</Label>
                                <Input id="description" name="description" placeholder="Plantilla para uso en pacientes pediátricos." className="col-span-3" />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="preview_url" className="text-right">URL de Previa</Label>
                                <Input id="preview_url" name="preview_url" placeholder="https://placehold.co/400x520.png" className="col-span-3" />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="background_url_select" className="text-right">Usar Fondo de</Label>
                                    <Select onValueChange={setSelectedLayoutForBg} value={selectedLayoutForBg}>
                                        <SelectTrigger className="col-span-3" id="background_url_select">
                                            <SelectValue placeholder="Seleccionar plantilla para reutilizar su fondo..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {layouts.map(l => (
                                                <SelectItem key={l.id} value={l.id.toString()}>
                                                    {l.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="grid grid-cols-4 items-start gap-4">
                                <Label htmlFor="content" className="text-right pt-2">Contenido JSON</Label>
                                <Textarea id="content" name="content" placeholder='{ "version": 1, "elements": [] }' className="col-span-3 font-mono" rows={15} required/>
                                </div>
                            </div>
                            <DialogFooter>
                                <DialogClose asChild>
                                <Button type="button" variant="outline">Cancelar</Button>
                                </DialogClose>
                                <Button type="submit">Guardar</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead>Previsualización</TableHead>
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center">Cargando...</TableCell>
                </TableRow>
              ) : layouts.length === 0 ? (
                  <TableRow>
                      <TableCell colSpan={4} className="text-center">No se encontraron plantillas.</TableCell>
                  </TableRow>
              ) : (
                  layouts.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="font-medium">{l.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{l.description}</TableCell>
                       <TableCell>
                         <Image src={l.preview_url || 'https://placehold.co/100x130.png'} alt={l.name} width={50} height={65} className="rounded-sm border" />
                       </TableCell>
                      <TableCell className="text-right">
                        <Button variant="destructive" size="sm" onClick={() => handleDeleteLayout(l.id)}>
                          <Trash2 className="h-4 w-4 mr-2"/>
                          Eliminar
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
