
'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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

  const fetchImageAsBase64 = async (url: string): Promise<string> => {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
  };

  const generatePdf = async () => {
    if (!data) return;
    const { prescription, settings } = data;
    const isHalfPage = settings.page_layout === 'half';

    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'letter' // 612 x 792 pts
    });

    const docWidth = doc.internal.pageSize.getWidth();
    const docHeight = doc.internal.pageSize.getHeight();
    const margin = 40;
    
    let cursorY = margin;
    
    // If half page, start everything at the vertical midpoint
    if (isHalfPage) {
        cursorY = docHeight / 2 + 20;
    }

    // --- HEADER ---
    try {
        if (settings.logo_url) {
            const logoBase64 = await fetchImageAsBase64(settings.logo_url);
            doc.addImage(logoBase64, 'PNG', margin, cursorY, 60, 60);
        }
    } catch(e) {
        console.error("Error loading logo for PDF", e);
    }

    const headerX = docWidth - margin;
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(settings.doctor_name || 'Dr. Nombre Apellido', headerX, cursorY + 15, { align: 'right' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    let headerCursorY = cursorY + 30;
    const headerLines = [
        settings.specialty || 'Especialidad',
        `Céd. Prof. ${settings.professional_id || '0000000'}`,
        settings.address || 'Dirección del consultorio',
        `Tel: ${settings.phone || ''} | Email: ${settings.email || ''}`
    ];
    headerLines.forEach(line => {
        if(line && line.trim() !== '| Email:') {
            doc.text(line, headerX, headerCursorY, { align: 'right' });
            headerCursorY += 12;
        }
    });

    cursorY = Math.max(cursorY + 80, headerCursorY);
    doc.setDrawColor(220, 220, 220); // Light gray line
    doc.line(margin, cursorY, docWidth - margin, cursorY);
    cursorY += 20;

    // --- PATIENT INFO ---
     autoTable(doc, {
      startY: cursorY,
      body: [
        [
            { content: `Paciente: ${prescription.patient_details.name}`, styles: { fontStyle: 'bold' } },
            `Edad: ${prescription.patient_details.age} años`,
            `Peso: ${prescription.patient_details.weight} kg`,
        ],
        [
            `Folio: RX-${String(prescription.id).padStart(6, '0')}`,
            `Sexo: ${prescription.patient_details.sex}`,
            `Fecha: ${format(new Date(prescription.created_at), "d 'de' MMMM 'de' yyyy", { locale: es })}`
        ]
      ],
      theme: 'plain',
      styles: { fontSize: 9, cellPadding: 2 },
      columnStyles: { 0: { cellWidth: 250 } },
    });

    cursorY = (doc as any).lastAutoTable.finalY + 10;
    doc.line(margin, cursorY, docWidth - margin, cursorY);
    cursorY += 25;

    // --- MEDICATIONS ---
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Rx.', margin, cursorY);
    cursorY += 15;
    
    const medicationBody = prescription.prescription_items.map((item, index) => {
        const med = item.medication_details;
        const mainLine = `${index + 1}. ${med.name} ${med.commercialName ? `(${med.commercialName})` : ''} - ${med.dosage}`;
        const detailsLine = `   Vía: ${med.route}  |  Frecuencia: ${med.frequency}  |  Duración: ${med.duration}`;
        const indicationsLine = med.indications ? `   Indicaciones: ${med.indications}` : '';
        return [mainLine, detailsLine, indicationsLine].filter(Boolean).join('\n');
    });

    autoTable(doc, {
        startY: cursorY,
        body: medicationBody.map(row => [row]),
        theme: 'plain',
        styles: { fontSize: 10, cellPadding: { top: 6, bottom: 6, left: 5 }, halign: 'left' },
        didParseCell: (data) => {
             // Separate styling for different lines within a cell
            if (data.section === 'body' && data.cell.text) {
                const lines = data.cell.text[0].split('\n');
                if (lines[0] && lines[0].match(/^\d+\./)) { // Check if it's the main line
                    data.cell.styles.fontStyle = 'bold';
                    data.cell.styles.fontSize = 11;
                }
            }
        },
        willDrawCell: (data) => {
            if (data.section === 'body') {
                doc.setDrawColor(240, 240, 240); // Lighter gray for dashed line
                doc.setLineDash([2, 2], 0);
                doc.line(data.cell.x, data.cell.y + data.cell.height, data.cell.x + data.cell.width, data.cell.y + data.cell.height);
                doc.setLineDash([], 0);
            }
        }
    });

    cursorY = (doc as any).lastAutoTable.finalY;

    // --- SIGNATURE ---
    const signatureY = isHalfPage ? docHeight - 100 : Math.max(cursorY + 60, docHeight - 120);
    try {
        if (settings.signature_url) {
            const sigBase64 = await fetchImageAsBase64(settings.signature_url);
            doc.addImage(sigBase64, 'PNG', docWidth / 2 - 75, signatureY - 10, 150, 60, undefined, 'FAST');
        }
    } catch(e) {
        console.error("Error loading signature for PDF", e);
    }
    
    const signatureLineY = signatureY + 60;
    doc.setDrawColor(150, 150, 150); // Darker gray for signature line
    doc.line(docWidth/2 - 100, signatureLineY, docWidth/2 + 100, signatureLineY);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(settings.doctor_name || 'Firma del Médico', docWidth / 2, signatureLineY + 12, { align: 'center' });


    doc.save(`receta-${prescription.patient_details.name.replace(/\s/g, '_')}-${prescription.id}.pdf`);
  };

  if (loading) {
    return <div className="flex h-screen items-center justify-center">Cargando receta...</div>;
  }

  if (error) {
    return <div className="flex h-screen items-center justify-center text-red-500">Error: {error}</div>;
  }

  if (!data) {
    return <div className="flex h-screen items-center justify-center">No se encontró la receta.</div>;
  }
  
  const { prescription, settings } = data;
  const layout = settings.page_layout || 'full'; // Default to full page
  const isHalfPage = layout === 'half';

  return (
    <div className="bg-gray-100 min-h-screen p-4 sm:p-8">
       <div className="max-w-4xl mx-auto mb-4 flex justify-end items-center gap-4 print:hidden">
          <p className="text-sm text-muted-foreground">Layout: <span className="font-semibold">{isHalfPage ? 'Media Página' : 'Página Completa'}</span></p>
          <Button onClick={generatePdf} disabled={loading}>
            {loading ? 'Generando...' : <><Printer className="mr-2 h-4 w-4" />Descargar PDF</>}
          </Button>
        </div>
      <div id="printable-area" className={`bg-white shadow-lg max-w-4xl mx-auto print:shadow-none print:m-0`}>
        {/* The printable area is now just a container, the PDF is generated programmatically */}
        <div className={`p-8 font-sans ${isHalfPage ? 'h-[5.5in] flex flex-col justify-end' : ''}`}>
           <header className="flex justify-between items-start mb-8">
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

           <div className="space-y-4">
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

           <footer className="mt-24 text-center">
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

    