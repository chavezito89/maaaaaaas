
"use client";

import * as React from "react";
import Link from 'next/link';
import Image from "next/image";
import SignatureCanvas from 'react-signature-canvas';
import { LayoutTemplate, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";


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
  frame_url?: string; // This will now be set from the layout editor
  doctor_gender?: 'male' | 'female' | 'other';
}

export default function SettingsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = React.useState<Settings>({});
  const [loading, setLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const sigCanvas = React.useRef<SignatureCanvas>(null);
  const logoInputRef = React.useRef<HTMLInputElement>(null);
  
  React.useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("settings")
        .select("*")
        .eq("id", 1) // Assuming settings are stored with id=1 for the current user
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

  const handleSelectChange = (value: 'male' | 'female' | 'other') => {
    setSettings((prev) => ({ ...prev, doctor_gender: value }));
  };
  
  const clearSignature = () => {
    sigCanvas.current?.clear();
  }

  const uploadFile = async (file: File, folder: string) => {
    const fileName = file.name;
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.\\-_]/g, '_');
    const filePath = `${folder}/${Date.now()}_${sanitizedFileName}`;
    
    const { error } = await supabase.storage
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
      .getPublicUrl(filePath);

    return publicUrlData.publicUrl;
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      let updatedSettingsData = { ...settings };

      // Handle Signature Upload
      if (sigCanvas.current && !sigCanvas.current.isEmpty()) {
        const signatureImage = sigCanvas.current.getTrimmedCanvas().toDataURL('image/png');
        const response = await fetch(signatureImage);
        const blob = await response.blob();
        const file = new File([blob], 'signature.png', { type: 'image/png' });
        const signature_url = await uploadFile(file, 'signatures');
        updatedSettingsData.signature_url = signature_url;
      }
      
      // Handle Logo Upload
      if (logoInputRef.current?.files?.[0]) {
        const logoFile = logoInputRef.current.files[0];
        const logo_url = await uploadFile(logoFile, 'logos');
        updatedSettingsData.logo_url = logo_url;
      }
      
      const finalSettings = {
        ...updatedSettingsData,
        id: 1, 
      };
      
      const { data, error } = await supabase
        .from("settings")
        .upsert(finalSettings, { onConflict: 'id' })
        .select()
        .single();
    
      if (error) throw error;

      setSettings(data as Settings);
      if (sigCanvas.current) {
        sigCanvas.current.clear();
      }
      if(logoInputRef.current) logoInputRef.current.value = '';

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
    <div className="grid gap-8">
      <Card>
        <CardHeader>
          <CardTitle>Datos del Médico</CardTitle>
          <CardDescription>
            Información que aparecerá en la cabecera de la receta.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="doctor_name">Nombre Completo</Label>
                  <Input id="doctor_name" placeholder="Dr. Juan Pérez" value={settings.doctor_name || ''} onChange={handleInputChange}/>
                </div>
                 <div className="grid gap-2">
                  <Label htmlFor="doctor_gender">Género</Label>
                   <Select onValueChange={handleSelectChange} value={settings.doctor_gender || 'other'}>
                      <SelectTrigger id="doctor_gender">
                        <SelectValue placeholder="Seleccione el género" />
                      </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Masculino</SelectItem>
                      <SelectItem value="female">Femenino</SelectItem>
                      <SelectItem value="other">No especificar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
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
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="clinic_name">Nombre de la Clínica/Hospital</Label>
                    <Input id="clinic_name" placeholder="Clínica del Sol" value={settings.clinic_name || ''} onChange={handleInputChange}/>
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="address">Domicilio del Consultorio</Label>
                    <Input id="address" placeholder="Av. Siempre Viva 742" value={settings.address || ''} onChange={handleInputChange}/>
                </div>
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
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Personalización de Receta</CardTitle>
          <CardDescription>
            Personalice el aspecto de sus recetas con logos y firmas. La selección del marco se gestiona desde el Editor de Plantillas.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                 <div className="grid gap-2">
                    <Label>Firma Digital</Label>
                    <div className="w-full h-40 border rounded-md bg-slate-100">
                        <SignatureCanvas 
                        ref={sigCanvas}
                        penColor='black'
                        canvasProps={{className: 'w-full h-full'}} 
                        />
                    </div>
                    <div className="flex justify-between items-start">
                        <Button variant="outline" size="sm" onClick={clearSignature} className="w-fit">Limpiar</Button>
                        {settings.signature_url && (
                            <div className="text-right">
                                <p className="text-xs font-medium text-muted-foreground">Firma actual:</p>
                                <Image src={settings.signature_url} alt="Firma Guardada" width={80} height={40} className="bg-slate-200 rounded p-1"/>
                            </div>
                        )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Dibuje en el recuadro para crear o actualizar su firma.
                    </p>
                </div>

                <div className="grid gap-6">
                    <div className="grid gap-2">
                        <Label htmlFor="logo">Logotipo</Label>
                        <Input id="logo" type="file" accept="image/png, image/jpeg" ref={logoInputRef} />
                        {settings.logo_url && (
                            <div className="mt-2">
                                <p className="text-xs font-medium text-muted-foreground">Logo actual:</p>
                                <Image src={settings.logo_url} alt="Logo actual" width={80} height={80} className="bg-slate-200 rounded p-1"/>
                            </div>
                        )}
                         <p className="text-xs text-muted-foreground">
                            Suba una imagen PNG con transparencias para obtener mejores resultados.
                        </p>
                    </div>
                </div>
            </div>
             <Separator className="my-2"/>
             <Link href="/settings/layout" className="block">
                <Card className="bg-muted/40 hover:bg-muted/80 transition-colors">
                    <CardHeader className="flex flex-row items-center justify-between p-4">
                        <div className="flex items-center gap-4">
                             <div className="p-3 bg-primary/10 rounded-full">
                                <LayoutTemplate className="h-6 w-6 text-primary" />
                             </div>
                             <div>
                                <h4 className="font-semibold text-base">Editor de Plantillas de Receta</h4>
                                <p className="text-sm text-muted-foreground">
                                    Seleccione el marco de su receta de la librería global.
                                </p>
                            </div>
                        </div>
                        <ChevronRight className="h-6 w-6 text-muted-foreground" />
                    </CardHeader>
                </Card>
            </Link>
        </CardContent>
        <CardFooter className="border-t px-6 py-4">
            <div className="flex w-full justify-end">
                <Button onClick={handleSave} disabled={isSaving}>
                    {isSaving ? 'Guardando...' : 'Guardar Información y Personalización'}
                </Button>
            </div>
        </CardFooter>
      </Card>
    </div>
  );
}

    