
'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import jsPDF from 'jspdf';
import { toPng } from 'html-to-image';


import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Printer } from 'lucide-react';

// Define types for our data
interface Settings {
  doctor_name?: string;
  professional_id?: string;
  specialty?: string;
  address?: string;
  phone?: string;
  email?: string;
  clinic_name?: string;
  logo_url?: string;
  signature_url?: string;
  page_layout?: string;
  frame_url?: string;
}

interface Prescription {
  id: number;
  created_at: string;
  patient_details: {
    name: string;
    age: number;
    weight: number;
    sex: string;
  };
  prescription_items: {
    medication_details: {
      name: string;
      commercialName?: string;
      dosage: string;
      route: string;
      frequency: string;
      duration: string;
      indications?: string;
    };
  }[];
}

interface FullPrescriptionData {
  prescription: Prescription;
  settings: Settings;
}

export default function PrintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = React.useState<FullPrescriptionData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const printRef = React.useRef<HTMLDivElement>(null);


  React.useEffect(() => {
    if (!id) return;

    const fetchPrescriptionData = async () => {
      try {
        setLoading(true);

        const { data: prescriptionData, error: prescriptionError } = await supabase
          .from('prescriptions')
          .select(
            `
            id,
            created_at,
            patient_details,
            prescription_items (
              medication_details
            )
          `
          )
          .eq('id', id)
          .single();

        if (prescriptionError) throw new Error(`Error al buscar la receta: ${prescriptionError.message}`);
        
        const { data: settingsData, error: settingsError } = await supabase
          .from('settings')
          .select('*')
          .eq('id', 1)
          .single();
        
        if (settingsError && settingsError.code !== 'PGRST116') { // Allow not found error
             throw new Error(`Error al buscar la configuración: ${settingsError.message}`);
        }

        setData({
          prescription: prescriptionData as Prescription,
          settings: (settingsData || {}) as Settings,
        });

      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchPrescriptionData();
  }, [id]);

  const generatePdf = async () => {
    if (!printRef.current) {
        console.error("El elemento a imprimir no está disponible.");
        return;
    }
    setLoading(true);
    try {
        const dataUrl = await toPng(printRef.current, { cacheBust: true, pixelRatio: 2 });
        
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        
        pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`receta-${data?.prescription.patient_details.name.replace(/\s/g, '_')}-${data?.prescription.id}.pdf`);
    } catch (err) {
        console.error('oops, something went wrong!', err);
        setError('No se pudo generar el PDF. ' + err);
    } finally {
        setLoading(false);
    }
  };


  if (loading && !data) {
    return <div className="flex h-screen items-center justify-center">Cargando receta...</div>;
  }

  if (error) {
    return <div className="flex h-screen items-center justify-center text-red-500">Error: {error}</div>;
  }

  if (!data) {
    return <div className="flex h-screen items-center justify-center">No se encontró la receta.</div>;
  }
  
  const { prescription, settings } = data;
  
  const printableAreaStyle: React.CSSProperties = {
    backgroundImage: settings.frame_url ? `url(${settings.frame_url})` : 'none',
    backgroundSize: '100% 100%',
    backgroundRepeat: 'no-repeat',
  };

  return (
    <div className="bg-gray-100 min-h-screen p-4 sm:p-8">
       <div className="max-w-4xl mx-auto mb-4 flex justify-end items-center gap-4 print:hidden">
          <Button onClick={generatePdf} disabled={loading}>
            {loading ? 'Generando...' : <><Printer className="mr-2 h-4 w-4" />Descargar PDF</>}
          </Button>
        </div>
        <div id="pdf-container" className="max-w-4xl mx-auto shadow-lg">
            <div 
                ref={printRef}
                style={printableAreaStyle}
                className="w-full aspect-[1/1.414] bg-white p-12 font-sans flex flex-col" // A4 aspect ratio
            >
                <header className="flex justify-between items-start">
                    <div className="text-left w-1/2">
                        {settings.logo_url && (
                        <Image src={settings.logo_url} alt="Logo" width={80} height={80} className="mb-2" />
                        )}
                        <h2 className="font-bold text-lg">{settings.clinic_name || ''}</h2>
                    </div>
                    <div className="text-right w-1/2">
                        <h1 className="font-bold text-xl">{settings.doctor_name || 'Dr. Nombre Apellido'}</h1>
                        <p className="text-sm text-gray-600">{settings.specialty || 'Especialidad'}</p>
                        <p className="text-sm text-gray-600">Céd. Prof. {settings.professional_id || '0000000'}</p>
                        <p className="text-sm text-gray-600">{settings.address || 'Dirección del consultorio'}</p>
                        <p className="text-sm text-gray-600">Tel: {settings.phone || ''} | Email: {settings.email || ''}</p>
                    </div>
                </header>

                <Separator className="my-6 border-gray-300" />
                
                <div className="grid grid-cols-3 gap-4 text-sm mb-6">
                    <div><strong>Paciente:</strong> {prescription.patient_details.name}</div>
                    <div><strong>Edad:</strong> {prescription.patient_details.age} años</div>
                    <div><strong>Peso:</strong> {prescription.patient_details.weight} kg</div>
                    <div><strong>Folio:</strong> RX-{String(prescription.id).padStart(6, '0')}</div>
                    <div className="capitalize"><strong>Sexo:</strong> {prescription.patient_details.sex}</div>
                    <div>
                        <strong>Fecha:</strong> {format(new Date(prescription.created_at), "d 'de' MMMM 'de' yyyy", { locale: es })}
                    </div>
                </div>

                <Separator className="my-6 border-gray-300" />

                <div className="space-y-4 flex-grow">
                    <h3 className="font-bold text-lg mb-2">Rx.</h3>
                    {prescription.prescription_items.map((item, index) => (
                    <div key={index} className="pl-4 pb-3 border-b border-dashed">
                        <p className="font-semibold text-md">
                        {index + 1}. {item.medication_details.name}
                        {item.medication_details.commercialName && ` (${item.medication_details.commercialName})`}
                        {' - '}
                        {item.medication_details.dosage}
                        </p>
                        <div className="grid grid-cols-3 gap-x-4 text-sm text-gray-600 mt-1 pl-4">
                            <span>Vía: {item.medication_details.route}</span>
                            <span>Frecuencia: {item.medication_details.frequency}</span>
                            <span>Duración: {item.medication_details.duration}</span>
                        </div>
                        {item.medication_details.indications && (
                        <p className="text-sm text-gray-600 mt-1 pl-4">
                            Indicaciones: {item.medication_details.indications}
                        </p>
                        )}
                    </div>
                    ))}
                </div>

                <footer className="mt-auto pt-12 text-center">
                    {settings.signature_url ? (
                    <Image
                        src={settings.signature_url}
                        alt="Firma del Médico"
                        width={200}
                        height={100}
                        className="mx-auto"
                    />
                    ) : (
                        <div className="h-24"></div>
                    )}
                    <div className="border-t-2 border-gray-400 w-1/2 mx-auto mt-2 pt-1">
                        <p className="text-sm font-semibold">{settings.doctor_name || 'Firma del Médico'}</p>
                    </div>
                </footer>
            </div>
        </div>
    </div>
  );
}
