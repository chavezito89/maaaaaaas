
"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
import Image from "next/image";
import SignatureCanvas from 'react-signature-canvas';

interface Settings {
  id?: number;
  doctor_name?: string;
  professional_id?: string;
  specialty?: string;
  address?: string;
  phone?: string;
  email?: string;
  clinic_name?: string;
  signature_url?: string;
  logo_url?: string;
  page_layout?: string;
  frame_url?: string;
}

export default function SettingsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = React.useState<Settings>({});
  const [logoFile, setLogoFile] = React.useState<File | null>(null);
  const [frameFile, setFrameFile] = React.useState<File | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const sigCanvas = React.useRef<SignatureCanvas>(null);

  React.useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("settings")
        .select("*")
        .eq("id", 1)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116: "exact-one" violation (row not found)
        console.error("Error fetching settings", error);
        toast({ title: "Error", description: "No se pudo cargar la configuración." });
      } else if (data) {
        setSettings(data);
      }
      setLoading(false);
    };
    fetchSettings();
  }, [toast]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setSettings((prev) => ({ ...prev, [id]: value }));
  };

  const handleSelectChange = (value: string) => {
    setSettings((prev) => ({ ...prev, page_layout: value }));
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
     if (e.target.files) {
      setLogoFile(e.target.files[0]);
    }
  };

  const handleFrameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFrameFile(e.target.files[0]);
    }
  };
  
  const clearSignature = () => {
    sigCanvas.current?.clear();
  }

  const uploadFile = async (file: File | Blob, folder: string, fileName: string) => {
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const filePath = `${folder}/${Date.now()}_${sanitizedFileName}`;
    
    const { data, error } = await supabase.storage
      .from("assets")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: true,
      });
    
    if (error) {
      throw new Error(`Error subiendo archivo: ${error.message}`);
    }

    const { data: publicUrlData } = supabase.storage
      .from("assets")
      .getPublicUrl(data.path);

    return publicUrlData.publicUrl;
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      let updatedSettingsData = { ...settings };

      if (sigCanvas.current && !sigCanvas.current.isEmpty()) {
        const signatureImage = sigCanvas.current.getTrimmedCanvas().toDataURL('image/png');
        const response = await fetch(signatureImage);
        const blob = await response.blob();
        const signature_url = await uploadFile(blob, 'signatures', 'signature.png');
        updatedSettingsData.signature_url = signature_url;
      }

      if (logoFile) {
        const logo_url = await uploadFile(logoFile, 'logos', logoFile.name);
        updatedSettingsData.logo_url = logo_url;
      }
      
      if (frameFile) {
        const frame_url = await uploadFile(frameFile, 'frames', frameFile.name);
        updatedSettingsData.frame_url = frame_url;
      }

      const finalSettings = {
        ...updatedSettingsData,
        id: 1, 
      };
      
      const { data, error } = await supabase
        .from("settings")
        .update(finalSettings)
        .eq("id", 1)
        .select()
        .single();
    
      if (error && error.code !== 'PGRST116') { // Ignore 'PGRST116' (row not found)
        throw error;
      }
      
      if (!data) {
          const { error: insertError } = await supabase.from('settings').insert(finalSettings);
          if (insertError) throw insertError;
      }

      setSettings(finalSettings);
      setLogoFile(null);
      setFrameFile(null);
      if (sigCanvas.current) {
        sigCanvas.current.clear();
      }
      toast({ title: "Éxito", description: "Configuración guardada correctamente." });

    } catch (error: any) {
      console.error("Error saving settings:", error);
      toast({
        title: "Error",
        description: "No se pudo guardar la configuración. " + error.message,
        variant: "destructive",
      });
    } finally {
        setIsSaving(false);
    }
  };


  if (loading) {
    return <div className="flex justify-center items-center h-full">Cargando configuración...</div>
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Datos del Médico</CardTitle>
          <CardDescription>
            Información que aparecerá en la cabecera de la receta.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="doctor_name">Nombre Completo</Label>
              <Input id="doctor_name" placeholder="Dr. Juan Pérez" value={settings.doctor_name || ''} onChange={handleInputChange}/>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="professional_id">Cédula Profesional</Label>
                <Input id="professional_id" placeholder="12345678" value={settings.professional_id || ''} onChange={handleInputChange}/>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="specialty">Especialidad Médica</Label>
                <Input id="specialty" placeholder="Cardiología" value={settings.specialty || ''} onChange={handleInputChange}/>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="address">Domicilio del Consultorio</Label>
              <Input id="address" placeholder="Av. Siempre Viva 742" value={settings.address || ''} onChange={handleInputChange}/>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="phone">Número de Teléfono</Label>
                <Input id="phone" type="tel" placeholder="55 1234 5678" value={settings.phone || ''} onChange={handleInputChange}/>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Correo Electrónico</Label>
                <Input id="email" type="email" placeholder="dr.juan@mediscript.pro" value={settings.email || ''} onChange={handleInputChange}/>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="signature">Firma Digital</Label>
              <div className="w-full h-48 border rounded-md bg-slate-100">
                <SignatureCanvas 
                  ref={sigCanvas}
                  penColor='black'
                  canvasProps={{className: 'w-full h-full'}} 
                />
              </div>
               <div className="flex justify-between items-start">
                 <Button variant="outline" size="sm" onClick={clearSignature} className="w-fit">Limpiar Firma</Button>
                 {settings.signature_url && (
                    <div className="mt-2 text-right">
                        <p className="text-xs font-medium text-muted-foreground">Firma actual:</p>
                        <Image src={settings.signature_url} alt="Firma Guardada" width={100} height={50} className="bg-slate-200 rounded p-1"/>
                    </div>
                  )}
               </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Datos Institucionales</CardTitle>
          <CardDescription>
            Información opcional de la clínica u hospital.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="clinic_name">Nombre de la Clínica/Hospital</Label>
              <Input id="clinic_name" placeholder="Clínica del Sol" value={settings.clinic_name || ''} onChange={handleInputChange}/>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="logo">Logotipo Oficial</Label>
              <Input id="logo" type="file" onChange={handleLogoChange} accept="image/*" />
              <p className="text-xs text-muted-foreground">
                Se recomienda un archivo .png con fondo transparente.
              </p>
              {settings.logo_url && (
                <div className="mt-2">
                    <p className="text-xs font-medium text-muted-foreground">Logo actual:</p>
                    <Image src={settings.logo_url} alt="Logo actual" width={100} height={100} className="bg-slate-200 rounded p-1"/>
                </div>
               )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Configuración de Impresión</CardTitle>
          <CardDescription>
            Ajuste el formato de las recetas impresas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="layout">Diseño de Página</Label>
              <Select onValueChange={handleSelectChange} value={settings.page_layout || 'full'}>
                <SelectTrigger id="layout">
                  <SelectValue placeholder="Seleccione un diseño" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="half">Media Página</SelectItem>
                  <SelectItem value="full">Página Completa</SelectItem>
                  <SelectItem value="custom">Personalizado (Próximamente)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="frame">Imagen de Marco para PDF</Label>
              <Input id="frame" type="file" onChange={handleFrameChange} accept="image/png, image/jpeg" />
              <p className="text-xs text-muted-foreground">
                Se recomienda una imagen PNG con transparencias del tamaño de una hoja carta (aprox. 816x1056 px).
              </p>
              {settings.frame_url && (
                <div className="mt-2">
                    <p className="text-xs font-medium text-muted-foreground">Marco actual:</p>
                    <Image src={settings.frame_url} alt="Marco actual" width={100} height={129} className="bg-slate-200 rounded p-1 border"/>
                </div>
               )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Guardando...' : 'Guardar Cambios'}
        </Button>
      </div>
    </div>
  );
}
