
"use client";

import * as React from "react";
import { ListFilter, Search } from "lucide-react";
import { format } from 'date-fns';
import Link from 'next/link';
import { useRouter } from 'next/navigation';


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
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";

interface Prescription {
  id: number;
  created_at: string;
  patient_details: { name: string };
  prescription_items: { medication_details: any }[];
}

export default function HistoryPage() {
  const [prescriptions, setPrescriptions] = React.useState<Prescription[]>([]);
  const [loading, setLoading] = React.useState(true);
  const { toast } = useToast();
  const router = useRouter();

  const fetchHistory = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("prescriptions")
      .select(`
        id,
        created_at,
        patient_details,
        prescription_items (
          medication_details
        )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Error fetching history:", error);
      toast({ title: "Error", description: "No se pudo cargar el historial.", variant: 'destructive' });
    } else {
      setPrescriptions(data as any);
    }
    setLoading(false);
  };

  React.useEffect(() => {
    fetchHistory();
  }, []);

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
              disabled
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
            {loading ? (
                <TableRow>
                    <TableCell colSpan={5} className="text-center">Cargando...</TableCell>
                </TableRow>
            ) : prescriptions.length === 0 ? (
                 <TableRow>
                    <TableCell colSpan={5} className="text-center">No se encontraron recetas.</TableCell>
                </TableRow>
            ) : (
                prescriptions.map((p) => (
                <TableRow key={p.id}>
                    <TableCell className="font-medium">RX-{p.id}</TableCell>
                    <TableCell>{p.patient_details.name}</TableCell>
                    <TableCell className="hidden md:table-cell">
                    <Badge variant="outline">{p.prescription_items.length}</Badge>
                    </TableCell>
                    <TableCell>{format(new Date(p.created_at), 'dd/MM/yyyy')}</TableCell>
                    <TableCell className="text-right">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/print/${p.id}`}>Ver / Imprimir</Link>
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
