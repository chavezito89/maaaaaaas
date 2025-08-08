

"use client";
import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { PlusCircle, UserSearch, X, Search, Phone, Mail } from "lucide-react";
import Image from "next/image";
import { useRouter } from 'next/navigation';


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
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/lib/supabase";
import { Combobox } from "@/components/ui/combobox";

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

interface SettingsData {
  id?: number;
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
}

interface Patient {
  id: number;
  name: string;
  age: number;
  weight: number;
  sex: string;
}

interface Medication {
    id: number;
    generic_name: string;
    commercial_name: string;
    administration_route: string;
}

export default function Home() {
  const { toast } = useToast();
  const router = useRouter();
  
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

  const onSubmit = async (data: PrescriptionFormValues) => {
    try {
      // 1. Upsert patient
      const { data: patientData, error: patientError } = await supabase
        .from('patients')
        .upsert({ 
          name: data.patient.name,
          age: data.patient.age,
          weight: data.patient.weight,
          sex: data.patient.sex,
         }, { onConflict: 'name' })
        .select()
        .single();

      if (patientError) throw patientError;

      // 2. Insert prescription
      const { data: prescriptionData, error: prescriptionError } = await supabase
        .from('prescriptions')
        .insert({
          patient_id: patientData.id,
          patient_details: data.patient,
        })
        .select()
        .single();
      
      if (prescriptionError) throw prescriptionError;

      // 3. Upsert medications and insert prescription items
       const medicationUpserts = data.medications.map(med => 
        supabase.from('medications').upsert({
          generic_name: med.name,
          commercial_name: med.commercialName,
          administration_route: med.route
        }, { onConflict: 'generic_name' })
      );

      await Promise.all(medicationUpserts);


      const prescriptionItems = data.medications.map(med => ({
        prescription_id: prescriptionData.id,
        medication_details: med,
      }));

      const { error: itemsError } = await supabase
        .from('prescription_items')
        .insert(prescriptionItems);

      if (itemsError) throw itemsError;

      toast({
        title: "Receta Guardada",
        description: `La receta para ${data.patient.name} ha sido guardada. Redirigiendo a vista de impresión...`,
      });

      // 4. Redirect to print page
      router.push(`/print/${prescriptionData.id}`);

    } catch (error: any) {
      console.error("Error saving prescription:", error);
      toast({
        title: "Error",
        description: "Hubo un problema al guardar la receta. " + error.message,
        variant: "destructive",
      });
    }
  };
  
  const [patients, setPatients] = React.useState<Patient[]>([]);
  const [medications, setMedications] = React.useState<Medication[]>([]);

  React.useEffect(() => {
    const fetchLibraries = async () => {
      const { data: patientsData } = await supabase.from("patients").select("*");
      if (patientsData) setPatients(patientsData);
      const { data: medicationsData } = await supabase.from("medications").select("*");
      if (medicationsData) setMedications(medicationsData);
    };
    fetchLibraries();
  }, []);

  const handlePatientSelect = (patient: Patient) => {
    form.setValue("patient.name", patient.name);
    form.setValue("patient.age", patient.age);
    form.setValue("patient.weight", patient.weight);
    form.setValue("patient.sex", patient.sex as "Masculino" | "Femenino" | "Otro");
  };

  const handleMedicationSelect = (medication: Medication, index: number) => {
    form.setValue(`medications.${index}.name`, medication.generic_name);
    form.setValue(`medications.${index}.commercialName`, medication.commercial_name);
    form.setValue(`medications.${index}.route`, medication.administration_route);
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
                          <div className="flex gap-2">
                            <FormControl>
                              <Input placeholder="Ej. Juan Pérez" {...field} />
                            </FormControl>
                             <Combobox
                                items={patients.map(p => ({ value: p.id.toString(), label: p.name }))}
                                onSelect={(value) => {
                                  const selectedPatient = patients.find(p => p.id.toString() === value);
                                  if (selectedPatient) handlePatientSelect(selectedPatient);
                                }}
                                trigger={<Button type="button" variant="outline" size="icon"><UserSearch className="h-4 w-4" /></Button>}
                                searchPlaceholder="Buscar paciente..."
                                notFoundMessage="No se encontró el paciente."
                              />
                          </div>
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
                                <div className="flex gap-2">
                                  <FormControl>
                                    <Input placeholder="Ej. Paracetamol" {...field} />
                                  </FormControl>
                                  <Combobox
                                    items={medications.map(m => ({ value: m.id.toString(), label: m.generic_name }))}
                                    onSelect={(value) => {
                                      const selectedMed = medications.find(m => m.id.toString() === value);
                                      if (selectedMed) handleMedicationSelect(selectedMed, index);
                                    }}
                                    trigger={<Button type="button" variant="outline" size="icon"><Search className="h-4 w-4" /></Button>}
                                    searchPlaceholder="Buscar medicamento..."
                                    notFoundMessage="No se encontró el medicamento."
                                  />
                                </div>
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
               <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Guardando...' : 'Finalizar y Previsualizar'}
               </Button>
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
    </div>
  );
}


function PreviewWatcher({ form }: { form: any }) {
  const values = form.watch();
  const [currentDate, setCurrentDate] = React.useState("");
  const [settings, setSettings] = React.useState<SettingsData | null>(null);

  React.useEffect(() => {
    const fetchSettings = async () => {
      // Fetch from all three tables
      const { data: settingsData } = await supabase.from("settings").select("*").eq("id", 1).maybeSingle();
      const { data: doctorData } = await supabase.from("doctor_info").select("*").eq("id", 1).maybeSingle();
      const { data: clinicData } = await supabase.from("clinic_info").select("*").eq("id", 1).maybeSingle();
      
      // Combine the data, ensuring that an empty object is used if a table returns null
      const combinedSettings = {
        ...(settingsData || {}),
        ...(doctorData || {}),
        ...(clinicData || {}),
      };
      
      // Only set the state if there's actually some data
      if (Object.keys(combinedSettings).length > 0) {
        setSettings(combinedSettings);
      }
    };
    fetchSettings();
  }, []);

  React.useEffect(() => {
    setCurrentDate(new Date().toLocaleDateString('es-MX'));
  }, []);
  
  const getDoctorTitle = () => {
    if (!settings) return '';
    switch (settings.doctor_gender) {
        case 'male': return 'Dr. ';
        case 'female': return 'Dra. ';
        default: return '';
    }
  };


  return (
    <ScrollArea className="h-[60vh] p-4 bg-muted/30 rounded-lg">
      <div className="space-y-4 text-sm">
        <div className="text-center">
            {settings?.logo_url && <Image src={settings.logo_url} alt="Logo" width={68} height={68} className="mx-auto mb-2"/>}
            <h3 className="font-bold text-lg">{getDoctorTitle()}{settings?.doctor_name || "Nombre del Médico"}</h3>
            <p className="text-xs text-muted-foreground">
              {settings?.specialty ? `${settings.specialty} | ` : ''}
              Céd. Prof. {settings?.professional_id || "123456"}
            </p>
             <p className="text-xs text-muted-foreground">
                {settings?.clinic_name ? `${settings.clinic_name} | ` : ''}
                {settings?.address || "Dirección del Consultorio"}
            </p>
            <div className="flex justify-center items-center gap-2 text-xs text-muted-foreground">
              {settings?.phone && <><Phone className="w-3 h-3"/><span>{settings.phone}</span></>}
              {settings?.phone && settings?.email && <span>|</span>}
              {settings?.email && <><Mail className="w-3 h-3"/><span>{settings.email}</span></>}
            </div>
        </div>
        <Separator />
        <div className="grid grid-cols-2 gap-2">
            <p><strong>Paciente:</strong> {values.patient?.name || "..."}</p>
            <p><strong>Fecha:</strong> {currentDate}</p>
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
            {settings?.signature_url ? (
                <Image src={settings.signature_url} alt="Firma" width={150} height={75} className="mx-auto" unoptimized/>
            ) : (
                <div className="inline-block border-t-2 w-1/2 pt-2">
                    <p>Firma del Médico</p>
                </div>
            )}
        </div>
      </div>
    </ScrollArea>
  );
}

    

    

    
