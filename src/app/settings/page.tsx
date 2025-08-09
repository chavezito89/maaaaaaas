

"use client";

import * as React from "react";
import Link from 'next/link';
import Image from "next/image";
import SignatureCanvas from 'react-signature-canvas';
import { LayoutTemplate, ChevronRight, CheckCircle, Save, XCircle } from "lucide-react";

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


interface SettingsData {
  id: number;
  doctor_name?: string;
  professional_id?: string;
  specialty?: string;
  doctor_gender?: 'male' | 'female' | 'other';
  clinic_name?: string;
  address?: string;
  phone?: string;
  email?: string;
  logo_url?: string;
  signature_url?: string;
  layout_id?: number;
  frame_opacity?: number;
  watermark_opacity?: number;
}


type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';


export default function SettingsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = React.useState<Partial<SettingsData>>({});
  const [initialSettings, setInitialSettings] = React.useState<Partial<SettingsData>>({});
  const [loading, setLoading] = React.useState(true);
  const [saveStatus, setSaveStatus] = React.useState<SaveStatus>('idle');
  const [isInitialLoad, setIsInitialLoad] = React.useState(true);
  
  const sigCanvas = React.useRef<SignatureCanvas>(null);
  const logoInputRef = React.useRef<HTMLInputElement>(null);
  const debounceTimer = React.useRef<NodeJS.Timeout | null>(null);
  
  const fetchAllSettings = React.useCallback(async () => {
    setLoading(true);
    try {
        const { data: settingsData, error: settingsError } = await supabase
            .from("settings")
            .select("id, layout_id, frame_color, signature_url, logo_url, frame_opacity, watermark_opacity")
            .eq("id", 1)
            .maybeSingle();
        if (settingsError) throw new Error(`Error en settings: ${settingsError.message}`);

        const { data: doctorData, error: doctorError } = await supabase
            .from("doctor_info")
            .select("doctor_name, professional_id, specialty, doctor_gender")
            .eq("id", 1)
            .maybeSingle();
        if (doctorError) throw new Error(`Error en doctor_info: ${doctorError.message}`);

        const { data: clinicData, error: clinicError } = await supabase
            .from("clinic_info")
            .select("clinic_name, address, phone, email")
            .eq("id", 1)
            .maybeSingle();
        if (clinicError) throw new Error(`Error en clinic_info: ${clinicError.message}`);

        const combinedData: Partial<SettingsData> = {
            id: 1, // Always assume ID 1
            ...(settingsData || {}),
            ...(doctorData || {}),
            ...(clinicData || {}),
        };

      setSettings(combinedData);
      setInitialSettings(combinedData);

    } catch (error: any) {
       console.error("Error fetching settings", error);
       toast({ title: "Error", description: "No se pudo cargar la configuración: " + error.message, variant: 'destructive' });
    } finally {
        setLoading(false);
        setTimeout(() => setIsInitialLoad(false), 500);
    }
  }, [toast]);

  React.useEffect(() => {
    fetchAllSettings();
  }, [fetchAllSettings]);
  
  const handleSave = React.useCallback(async (updatedFields: Partial<SettingsData>) => {
    setSaveStatus('saving');
    
    const doctorFields: Partial<SettingsData> = {};
    const clinicFields: Partial<SettingsData> = {};
    const settingsFields: Partial<SettingsData> = {};

    Object.keys(updatedFields).forEach(key => {
        const fieldKey = key as keyof SettingsData;
        if(['doctor_name', 'professional_id', 'specialty', 'doctor_gender'].includes(fieldKey)) {
            (doctorFields as any)[fieldKey] = updatedFields[fieldKey];
        } else if (['clinic_name', 'address', 'phone', 'email'].includes(fieldKey)) {
             (clinicFields as any)[fieldKey] = updatedFields[fieldKey];
        } else if (key !== 'id') { // Don't try to save 'id' to settingsFields directly
             (settingsFields as any)[fieldKey] = updatedFields[fieldKey];
        }
    });

    try {
        if(Object.keys(doctorFields).length > 0) {
            const { error } = await supabase.from('doctor_info').upsert({ id: 1, ...doctorFields }, { onConflict: 'id' });
            if (error) throw new Error(`Error en doctor_info: ${error.message}`);
        }
        if(Object.keys(clinicFields).length > 0) {
            const { error } = await supabase.from('clinic_info').upsert({ id: 1, ...clinicFields }, { onConflict: 'id' });
            if (error) throw new Error(`Error en clinic_info: ${error.message}`);
        }
        if(Object.keys(settingsFields).length > 0) {
            const { error } = await supabase.from('settings').upsert({ id: 1, ...settingsFields }, { onConflict: 'id' });
            if (error) throw new Error(`Error en settings: ${error.message}`);
        }

      const newFullSettings = {...settings, ...updatedFields};
      setSettings(newFullSettings);
      setInitialSettings(newFullSettings);
      setSaveStatus('saved');
      
    } catch (error: any) {
      console.error("Error saving settings:", error);
      setSaveStatus('error');
      toast({
        title: "Error al guardar",
        description: "No se pudo guardar la configuración. " + error.message,
        variant: "destructive",
      });
    } finally {
        setTimeout(() => setSaveStatus('idle'), 2000); 
    }
  }, [toast, settings]);
  
   const getChangedFields = (current: Partial<SettingsData>, initial: Partial<SettingsData>): Partial<SettingsData> => {
        const changes: Partial<SettingsData> = {};
        const allKeys = new Set([...Object.keys(current), ...Object.keys(initial)]);
        
        allKeys.forEach(key => {
            const fieldKey = key as keyof SettingsData;
            if (current[fieldKey] !== initial[fieldKey]) {
                changes[fieldKey] = current[fieldKey];
            }
        });
        return changes;
    };


  React.useEffect(() => {
    if (isInitialLoad || JSON.stringify(settings) === JSON.stringify(initialSettings)) {
      return;
    }
    
    if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
    }
    
    setSaveStatus('saving');
    const changedFields = getChangedFields(settings, initialSettings);
    if(Object.keys(changedFields).length === 0) {
        setSaveStatus('idle');
        return;
    }

    debounceTimer.current = setTimeout(() => {
        handleSave(changedFields);
    }, 1000); 

    return () => {
        if(debounceTimer.current) clearTimeout(debounceTimer.current);
    }
  }, [settings, isInitialLoad, handleSave, initialSettings]);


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

  const uploadFile = async (file: File, folder: string): Promise<string> => {
    const fileName = file.name.replace(/[^a-zA-Z0-9.\\-_]/g, '_');
    const filePath = `${folder}/${Date.now()}_${fileName}`;
    const bucketName = 'private_assets';
    
    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: true,
      });
    
    if (uploadError) {
      throw new Error(`Error subiendo archivo: ${uploadError.message}`);
    }

    const { data } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath);
    
    if (!data.publicUrl) {
      throw new Error("No se pudo obtener la URL pública del archivo.");
    }
    
    return data.publicUrl;
  };
  
 const handleSignatureSave = async () => {
    if (sigCanvas.current && !sigCanvas.current.isEmpty()) {
        const signatureImage = sigCanvas.current.getTrimmedCanvas().toDataURL('image/png');
        const response = await fetch(signatureImage);
        const blob = await response.blob();
        const file = new File([blob], 'signature.png', { type: 'image/png' });
        try {
            const signature_url = await uploadFile(file, 'signatures');
            await handleSave({ signature_url });
            sigCanvas.current.clear();
            toast({ title: "Éxito", description: "Firma guardada correctamente."});
        } catch(e: any) {
             toast({ title: "Error", description: e.message, variant: 'destructive'});
        }
    } else {
        toast({ title: "Atención", description: "El recuadro de la firma está vacío.", variant: 'destructive'});
    }
  }

  const handleLogoSave = async () => {
    if (logoInputRef.current?.files?.[0]) {
        const logoFile = logoInputRef.current.files[0];
        try {
            const logo_url = await uploadFile(logoFile, 'logos');
            await handleSave({ logo_url });
            if(logoInputRef.current) logoInputRef.current.value = '';
            toast({ title: "Éxito", description: "Logo guardado correctamente."});
        } catch (e: any) {
            toast({ title: "Error", description: e.message, variant: 'destructive'});
        }
    } else {
        toast({ title: "Atención", description: "No se ha seleccionado ningún archivo para el logo.", variant: 'destructive'});
    }
  }


  if (loading) {
    return <div className="flex justify-center items-center h-full">Cargando configuración...</div>
  }
  
  const getSaveStatusIndicator = () => {
      switch (saveStatus) {
          case 'saving':
              return <div className="flex items-center gap-2 text-sm text-muted-foreground"><Save className="h-4 w-4 animate-spin"/><span>Guardando...</span></div>;
          case 'saved':
              return <div className="flex items-center gap-2 text-sm text-green-600"><CheckCircle className="h-4 w-4"/><span>Guardado</span></div>;
          case 'error':
              return <div className="flex items-center gap-2 text-sm text-red-600"><XCircle className="h-4 w-4"/><span>Error al guardar</span></div>;
          default:
              return <div className="h-6"></div>; 
      }
  };


  return (
    <div className="grid gap-8">
      <div className="flex justify-between items-center">
        <div>
            <h1 className="text-2xl font-bold">Configuración</h1>
            <p className="text-muted-foreground">Gestiona la información de tu perfil y la apariencia de las recetas.</p>
        </div>
        <div className="min-w-[150px] text-right">
            {getSaveStatusIndicator()}
        </div>
      </div>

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
                  <Label htmlFor="doctor_gender">Trato</Label>
                   <Select onValueChange={handleSelectChange} value={settings.doctor_gender || 'other'}>
                      <SelectTrigger id="doctor_gender">
                        <SelectValue placeholder="Seleccione el trato" />
                      </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Dr.</SelectItem>
                      <SelectItem value="female">Dra.</SelectItem>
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
            Personalice el aspecto de sus recetas con logos, firmas y plantillas.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                 <div className="grid gap-4">
                    <Label className="text-base font-semibold">Firma Digital</Label>
                    <div className="w-full aspect-video border rounded-md bg-slate-100">
                        <SignatureCanvas 
                        ref={sigCanvas}
                        penColor='black'
                        canvasProps={{className: 'w-full h-full'}} 
                        />
                    </div>
                    <div className="flex justify-between items-start gap-4">
                        <div className="flex gap-2">
                           <Button variant="outline" size="sm" onClick={clearSignature}>Limpiar</Button>
                           <Button size="sm" onClick={handleSignatureSave} disabled={saveStatus==='saving'}>Guardar Firma</Button>
                        </div>
                        {settings.signature_url && (
                            <div className="text-right">
                                <p className="text-xs font-medium text-muted-foreground">Firma actual:</p>
                                <Image src={settings.signature_url} alt="Firma Guardada" width={80} height={40} className="bg-slate-200 rounded p-1" unoptimized/>
                            </div>
                        )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Dibuje en el recuadro y presione 'Guardar Firma' para actualizar.
                    </p>
                </div>

                <div className="grid gap-6">
                    <div className="grid gap-4">
                        <Label className="text-base font-semibold">Logotipo</Label>
                        <div className="flex items-center gap-2">
                            <Input id="logo" type="file" accept="image/png, image/jpeg" ref={logoInputRef} className="flex-1"/>
                             <Button size="sm" onClick={handleLogoSave} disabled={saveStatus==='saving'}>Guardar Logo</Button>
                        </div>

                        {settings.logo_url && (
                            <div className="mt-2">
                                <p className="text-xs font-medium text-muted-foreground">Logo actual:</p>
                                <Image src={settings.logo_url} alt="Logo actual" width={68} height={68} className="bg-slate-200 rounded p-1" unoptimized/>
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
                                    Seleccione la plantilla para sus recetas.
                                </p>
                            </div>
                        </div>
                        <ChevronRight className="h-6 w-6 text-muted-foreground" />
                    </CardHeader>
                </Card>
            </Link>
        </CardContent>
      </Card>
    </div>
  );
}
