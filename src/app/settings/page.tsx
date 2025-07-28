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
}

export default function SettingsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = React.useState<Settings>({});
  const [signatureFile, setSignatureFile] = React.useState<File | null>(null);
  const [logoFile, setLogoFile] = React.useState<File | null>(null);
  const [loading, setLoading] = React.useState(true);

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
  
  const handleSignatureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSignatureFile(e.target.files[0]);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
     if (e.target.files) {
      setLogoFile(e.target.files[0]);
    }
  };

  const uploadFile = async (file: File, folder: string) => {
    const fileName = `${Date.now()}_${file.name}`;
    const { data, error } = await supabase.storage
      .from("assets")
      .upload(`${folder}/${fileName}`, file, {
        cacheControl: "3600",
        upsert: false,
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
    try {
      let signature_url = settings.signature_url;
      let logo_url = settings.logo_url;

      if (signatureFile) {
        signature_url = await uploadFile(signatureFile, 'signatures');
      }
       if (logoFile) {
        logo_url = await uploadFile(logoFile, 'logos');
      }

      const updatedSettings = {
        ...settings,
        id: 1, // Always upsert the same row
        signature_url,
        logo_url,
      };
      
      const { error } = await supabase.from("settings").upsert(updatedSettings);

      if (error) throw error;
      
      setSettings(updatedSettings);
      setSignatureFile(null);
      setLogoFile(null);
      toast({ title: "Éxito", description: "Configuración guardada correctamente." });

    } catch (error: any) {
      console.error("Error saving settings:", error);
      toast({
        title: "Error",
        description: "No se pudo guardar la configuración. " + error.message,
        variant: "destructive",
      });
    }
  };


  if (loading) {
    return <div>Cargando configuración...</div>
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
              <Input id="signature" type="file" onChange={handleSignatureChange} accept="image/png"/>
              <p className="text-xs text-muted-foreground">
                Suba una imagen de su firma con fondo transparente (.png).
              </p>
               {settings.signature_url && (
                <div className="mt-2">
                    <p className="text-xs font-medium">Firma actual:</p>
                    <Image src={settings.signature_url} alt="Firma" width={150} height={75} className="bg-slate-200 rounded"/>
                </div>
               )}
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
                    <p className="text-xs font-medium">Logo actual:</p>
                    <Image src={settings.logo_url} alt="Logo" width={100} height={100} className="bg-slate-200 rounded"/>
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
          <form className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="layout">Diseño de Página</Label>
              <Select defaultValue="half">
                <SelectTrigger id="layout">
                  <SelectValue placeholder="Seleccione un diseño" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="half">Media Página</SelectItem>
                  <SelectItem value="full">Página Completa</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave}>Guardar Cambios</Button>
      </div>
    </div>
  );
}
