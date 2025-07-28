"use client";

import { PlusCircle } from "lucide-react";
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
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";


interface Medication {
    id: number;
    generic_name: string;
    commercial_name: string;
    administration_route: string;
}

export default function MedicationsPage() {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchMedications = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("medications").select("*").order('generic_name');
    if (error) {
      console.error("Error fetching medications:", error);
      toast({ title: "Error", description: "No se pudieron cargar los medicamentos.", variant: 'destructive' });
    } else {
      setMedications(data as Medication[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMedications();
  }, []);
  
  const handleAddMedication = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const generic_name = formData.get('generic') as string;
    const commercial_name = formData.get('commercial') as string;
    const administration_route = formData.get('route') as string;

    const { error } = await supabase.from('medications').insert({ generic_name, commercial_name, administration_route });
    if (error) {
       toast({ title: "Error", description: "No se pudo agregar el medicamento. " + error.message, variant: 'destructive' });
    } else {
       toast({ title: "Éxito", description: "Medicamento agregado correctamente." });
       fetchMedications(); // Refresh list
       // Here you would typically close the dialog
    }
  };


  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Librería de Medicamentos</CardTitle>
            <CardDescription>
              Gestione su lista personal de medicamentos.
            </CardDescription>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1">
                <PlusCircle className="h-4 w-4" />
                Agregar Medicamento
              </Button>
            </DialogTrigger>
            <DialogContent>
              <form onSubmit={handleAddMedication}>
                <DialogHeader>
                  <DialogTitle>Agregar Nuevo Medicamento</DialogTitle>
                  <DialogDescription>
                    Complete el formulario para agregar un nuevo medicamento a su librería.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="generic" className="text-right">Nombre Genérico</Label>
                    <Input id="generic" name="generic" placeholder="Paracetamol" className="col-span-3" required/>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="commercial" className="text-right">Nombre Comercial</Label>
                    <Input id="commercial" name="commercial" placeholder="Tylenol" className="col-span-3" />
                  </div>
                   <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="route" className="text-right">Vía de Admin.</Label>
                    <Input id="route" name="route" placeholder="Oral" className="col-span-3" required/>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit">Guardar</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre Genérico</TableHead>
              <TableHead>Nombre Comercial</TableHead>
              <TableHead>Vía de Administración</TableHead>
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
            ) : medications.length === 0 ? (
                 <TableRow>
                    <TableCell colSpan={4} className="text-center">No se encontraron medicamentos.</TableCell>
                </TableRow>
            ) : (
                medications.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{m.generic_name}</TableCell>
                    <TableCell>{m.commercial_name}</TableCell>
                    <TableCell>{m.administration_route}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" disabled>
                        Editar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
