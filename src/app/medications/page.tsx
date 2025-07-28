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


const mockMedications = [
  { id: 1, generic: "Paracetamol", commercial: "Tylenol", route: "Oral" },
  { id: 2, generic: "Ibuprofeno", commercial: "Advil", route: "Oral" },
  { id: 3, generic: "Amoxicilina", commercial: "Amoxil", route: "Oral" },
  { id: 4, generic: "Loratadina", commercial: "Clarityne", route: "Oral" },
];

export default function MedicationsPage() {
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
              <DialogHeader>
                <DialogTitle>Agregar Nuevo Medicamento</DialogTitle>
                <DialogDescription>
                  Complete el formulario para agregar un nuevo medicamento a su librería.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="generic" className="text-right">Nombre Genérico</Label>
                  <Input id="generic" placeholder="Paracetamol" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="commercial" className="text-right">Nombre Comercial</Label>
                  <Input id="commercial" placeholder="Tylenol" className="col-span-3" />
                </div>
                 <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="route" className="text-right">Vía de Admin.</Label>
                  <Input id="route" placeholder="Oral" className="col-span-3" />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">Guardar</Button>
              </DialogFooter>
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
            {mockMedications.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="font-medium">{m.generic}</TableCell>
                <TableCell>{m.commercial}</TableCell>
                <TableCell>{m.route}</TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" size="sm">
                    Editar
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
