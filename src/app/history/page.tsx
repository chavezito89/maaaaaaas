"use client";

import * as React from "react";
import { ListFilter, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

const mockPrescriptions = [
  { id: "RX7281", patient: "Juan Pérez", date: "2023-10-26", medications: 2 },
  { id: "RX7282", patient: "Ana Gómez", date: "2023-10-25", medications: 1 },
  { id: "RX7283", patient: "Carlos Sánchez", date: "2023-10-24", medications: 3 },
  { id: "RX7284", patient: "Laura Torres", date: "2023-10-23", medications: 1 },
  { id: "RX7285", patient: "Juan Pérez", date: "2023-09-15", medications: 4 },
];

export default function HistoryPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Historial de Recetas</CardTitle>
        <CardDescription>
          Busque y gestione las recetas emitidas anteriormente.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Buscar por paciente..."
              className="pl-8 sm:w-[300px] md:w-[200px] lg:w-[300px]"
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1">
                <ListFilter className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                  Filtrar
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Filtrar por</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem checked>
                Paciente
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem>Fecha</DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Folio</TableHead>
              <TableHead>Paciente</TableHead>
              <TableHead className="hidden md:table-cell">
                Medicamentos
              </TableHead>
              <TableHead>Fecha de Emisión</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mockPrescriptions.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.id}</TableCell>
                <TableCell>{p.patient}</TableCell>
                <TableCell className="hidden md:table-cell">
                  <Badge variant="outline">{p.medications}</Badge>
                </TableCell>
                <TableCell>{p.date}</TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" size="sm">
                    Ver / Imprimir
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
