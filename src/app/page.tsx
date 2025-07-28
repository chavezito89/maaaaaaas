"use client";
import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { PlusCircle, Bot, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { medicationInteractionReview } from "@/ai/flows/medication-interaction-review";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

const prescriptionFormSchema = z.object({
  patient: z.object({
    name: z.string().min(1, "El nombre es requerido."),
    age: z.coerce.number().min(0, "La edad no puede ser negativa."),
    weight: z.coerce.number().min(0, "El peso no puede ser negativo."),
    sex: z.enum(["Masculino", "Femenino", "Otro"]),
  }),
  medications: z
    .array(
      z.object({
        name: z.string().min(1, "El nombre del medicamento es requerido."),
        commercialName: z.string().optional(),
        dosage: z.string().min(1, "La dosis es requerida."),
        route: z.string().min(1, "La vía de administración es requerida."),
        frequency: z.string().min(1, "La frecuencia es requerida."),
        duration: z.string().min(1, "La duración es requerida."),
        indications: z.string().optional(),
      })
    )
    .min(1, "Debe recetar al menos un medicamento."),
});

type PrescriptionFormValues = z.infer<typeof prescriptionFormSchema>;

export default function Home() {
  const { toast } = useToast();
  const [isReviewing, setIsReviewing] = React.useState(false);
  const [reviewResult, setReviewResult] = React.useState<string | null>(null);
  const [isReviewDialogOpen, setIsReviewDialogOpen] = React.useState(false);
  
  const form = useForm<PrescriptionFormValues>({
    resolver: zodResolver(prescriptionFormSchema),
    defaultValues: {
      patient: {
        name: "",
        age: 0,
        weight: 0,
        sex: "Masculino",
      },
      medications: [
        {
          name: "",
          commercialName: "",
          dosage: "",
          route: "",
          frequency: "",
          duration: "",
          indications: "",
        },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "medications",
  });

  const onSubmit = (data: PrescriptionFormValues) => {
    console.log(data);
    toast({
      title: "Receta Generada",
      description: `La receta para ${data.patient.name} ha sido creada exitosamente.`,
    });
    // Here you would handle PDF generation and saving
  };
  
  const handleInteractionReview = async () => {
    const medications = form.getValues("medications");
    if (medications.some(med => !med.name)) {
        toast({
            variant: "destructive",
            title: "Error",
            description: "Por favor, ingrese el nombre de todos los medicamentos antes de revisar.",
        });
        return;
    }
    const medicationList = medications.map((med) => med.name).join(", ");
    setIsReviewing(true);
    setIsReviewDialogOpen(true);
    try {
      const result = await medicationInteractionReview({ medicationList });
      setReviewResult(result.reviewResult);
    } catch (error) {
      console.error(error);
      setReviewResult("Ocurrió un error al revisar las interacciones. Por favor, intente de nuevo.");
       toast({
        variant: "destructive",
        title: "Error de IA",
        description: "No se pudo completar la revisión de interacciones.",
      });
    } finally {
      setIsReviewing(false);
    }
  };


  return (
    <div className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8 lg:grid-cols-3 xl:grid-cols-3">
      <div className="grid auto-rows-max items-start gap-4 md:gap-8 lg:col-span-2">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Información del Paciente</CardTitle>
                <CardDescription>
                  Ingrese los datos del paciente. Puede autocompletar buscando en su librería.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="patient.name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre Completo</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej. Juan Pérez" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                     <FormField
                      control={form.control}
                      name="patient.age"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Edad</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="Ej. 35" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name="patient.weight"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Peso (kg)</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="Ej. 70" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="patient.sex"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Sexo</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Seleccione el sexo" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Masculino">Masculino</SelectItem>
                            <SelectItem value="Femenino">Femenino</SelectItem>
                            <SelectItem value="Otro">Otro</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Medicamentos Recetados</CardTitle>
                <CardDescription>
                  Agregue los medicamentos para esta receta.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {fields.map((field, index) => (
                    <div key={field.id} className="p-4 border rounded-lg relative space-y-4">
                      {fields.length > 1 && (
                         <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute top-2 right-2 h-6 w-6"
                          onClick={() => remove(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                      <div className="grid gap-4 md:grid-cols-2">
                        <FormField
                          control={form.control}
                          name={`medications.${index}.name`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Nombre Genérico</FormLabel>
                              <FormControl>
                                <Input placeholder="Ej. Paracetamol" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`medications.${index}.commercialName`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Nombre Comercial (Opcional)</FormLabel>
                              <FormControl>
                                <Input placeholder="Ej. Tylenol" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="grid gap-4 md:grid-cols-3">
                         <FormField
                          control={form.control}
                          name={`medications.${index}.dosage`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Dosis</FormLabel>
                              <FormControl>
                                <Input placeholder="Ej. 500 mg" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                         <FormField
                          control={form.control}
                          name={`medications.${index}.route`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Vía de Admin.</FormLabel>
                              <FormControl>
                                <Input placeholder="Ej. Oral" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                         <FormField
                          control={form.control}
                          name={`medications.${index}.frequency`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Frecuencia</FormLabel>
                              <FormControl>
                                <Input placeholder="Ej. Cada 8 horas" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                       <FormField
                        control={form.control}
                        name={`medications.${index}.duration`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Duración del Tratamiento</FormLabel>
                            <FormControl>
                              <Input placeholder="Ej. Por 5 días" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                       <FormField
                        control={form.control}
                        name={`medications.${index}.indications`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Indicaciones Adicionales</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Ej. Tomar con alimentos."
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
              <CardFooter className="justify-start border-t p-6">
                 <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    append({
                      name: "",
                      commercialName: "",
                      dosage: "",
                      route: "",
                      frequency: "",
                      duration: "",
                      indications: "",
                    })
                  }
                >
                  <PlusCircle className="h-4 w-4 mr-2" />
                  Agregar Medicamento
                </Button>
              </CardFooter>
            </Card>

            <div className="flex items-center justify-end gap-2">
               <Button type="button" variant="outline" onClick={handleInteractionReview}>
                 <Bot className="h-4 w-4 mr-2" />
                 Revisar Interacciones (IA)
               </Button>
               <Button type="submit">Generar Receta</Button>
            </div>
          </form>
        </Form>
      </div>
      <div className="hidden lg:block">
        <Card className="overflow-hidden sticky top-6">
          <CardHeader>
            <CardTitle>Vista Previa de la Receta</CardTitle>
          </CardHeader>
          <CardContent>
            <PreviewWatcher form={form} />
          </CardContent>
        </Card>
      </div>

       <AlertDialog open={isReviewDialogOpen} onOpenChange={setIsReviewDialogOpen}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>Revisión de Interacciones por IA</AlertDialogTitle>
                  <AlertDialogDescription>
                      Esta es una revisión automatizada. La decisión final siempre debe ser del profesional de la salud.
                  </AlertDialogDescription>
              </AlertDialogHeader>
              {isReviewing ? (
                  <div className="flex items-center justify-center p-8">
                      <Bot className="h-8 w-8 animate-spin" />
                  </div>
              ) : (
                  <ScrollArea className="max-h-[40vh] whitespace-pre-wrap rounded-md border p-4">
                      {reviewResult}
                  </ScrollArea>
              )}
              <AlertDialogFooter>
                  <AlertDialogAction onClick={() => setIsReviewDialogOpen(false)}>Cerrar</AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}


function PreviewWatcher({ form }: { form: any }) {
  const values = form.watch();

  return (
    <ScrollArea className="h-[60vh] p-4 bg-muted/30 rounded-lg">
      <div className="space-y-4 text-sm">
        <div className="text-center">
            <h3 className="font-bold text-lg">Dr. Nombre Completo</h3>
            <p className="text-xs text-muted-foreground">Cédula Prof. 123456 | Especialidad</p>
            <p className="text-xs text-muted-foreground">Dirección del Consultorio, Tel: 555-5555</p>
        </div>
        <Separator />
        <div className="grid grid-cols-2 gap-2">
            <p><strong>Paciente:</strong> {values.patient?.name || "..."}</p>
            <p><strong>Fecha:</strong> {new Date().toLocaleDateString()}</p>
            <p><strong>Edad:</strong> {values.patient?.age || "..."}</p>
            <p><strong>Peso:</strong> {values.patient?.weight ? `${values.patient.weight} kg` : "..."}</p>
            <p><strong>Sexo:</strong> {values.patient?.sex || "..."}</p>
        </div>
        <Separator />
        <div className="space-y-4">
            <h4 className="font-bold">Rx.</h4>
            {values.medications?.map((med: any, index: number) => (
                <div key={index} className="border-b pb-2">
                    <p className="font-semibold">{index + 1}. {med.name} {med.commercialName && `(${med.commercialName})`} - {med.dosage}</p>
                    <p className="text-muted-foreground pl-4">Vía: {med.route}</p>
                    <p className="text-muted-foreground pl-4">Frecuencia: {med.frequency}</p>
                    <p className="text-muted-foreground pl-4">Duración: {med.duration}</p>
                    {med.indications && <p className="text-muted-foreground pl-4">Indicaciones: {med.indications}</p>}
                </div>
            ))}
        </div>
        <div className="pt-16 text-center">
            <div className="inline-block border-t-2 w-1/2 mt-4 pt-2">
                <p>Firma del Médico</p>
            </div>
        </div>
      </div>
    </ScrollArea>
  );
}

