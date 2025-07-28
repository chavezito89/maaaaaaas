"use client";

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
import { Separator } from "@/components/ui/separator";

export default function SettingsPage() {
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
          <form className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="doctor-name">Nombre Completo</Label>
              <Input id="doctor-name" placeholder="Dr. Juan Pérez" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="professional-id">Cédula Profesional</Label>
                <Input id="professional-id" placeholder="12345678" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="specialty">Especialidad Médica</Label>
                <Input id="specialty" placeholder="Cardiología" />
              </div>
            </div>
            <div className="grid gap-2">
                <Label htmlFor="address">Domicilio del Consultorio</Label>
                <Input id="address" placeholder="Av. Siempre Viva 742" />
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="phone">Número de Teléfono</Label>
                <Input id="phone" type="tel" placeholder="55 1234 5678" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Correo Electrónico</Label>
                <Input id="email" type="email" placeholder="dr.juan@mediscript.pro" />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="signature">Firma Digital</Label>
              <Input id="signature" type="file" />
               <p className="text-xs text-muted-foreground">
                Suba una imagen de su firma con fondo transparente (.png).
              </p>
            </div>
          </form>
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
          <form className="grid gap-4">
             <div className="grid gap-2">
              <Label htmlFor="clinic-name">Nombre de la Clínica/Hospital</Label>
              <Input id="clinic-name" placeholder="Clínica del Sol" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="logo">Logotipo Oficial</Label>
              <Input id="logo" type="file" />
               <p className="text-xs text-muted-foreground">
                Se recomienda un archivo .png con fondo transparente.
              </p>
            </div>
          </form>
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
        <Button>Guardar Cambios</Button>
      </div>
    </div>
  );
}
